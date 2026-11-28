// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runAnalysis } from "@/lib/server/analyze-service";
import { validateAiSignals } from "@/lib/providers/ai";
import { checkReputation } from "@/lib/providers/reputation";
import { checkRateLimit, resetRateLimits } from "@/lib/server/rate-limit";
import { publicConfig } from "@/lib/server/config";
import { NO_REPUTATION_NOTICE } from "@/lib/analysis/engine";

const ENV_KEYS = ["REPUTATION_PROVIDER", "GOOGLE_SAFE_BROWSING_API_KEY", "AI_PROVIDER", "AI_API_KEY", "REPORTS_BACKEND", "REPORTS_FILE_PATH"];
const saved: Record<string, string | undefined> = {};
beforeEach(() => {
  for (const k of ENV_KEYS) {
    saved[k] = process.env[k];
    delete process.env[k];
  }
  resetRateLimits();
});
afterEach(() => {
  for (const k of ENV_KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
});

const phishing = { kind: "message" as const, text: "Votre colis est bloqué. Payez 1,99 € de frais de livraison avant ce soir : https://suivi-colis.example/pay" };

describe("Service d'analyse (intégrations externes)", () => {
  it("clé absente → statut « non configuré », jamais simulé", async () => {
    const reputation = vi.fn();
    const ai = vi.fn();
    const r = await runAnalysis(phishing, { reputation: true, ai: true }, {}, { reputation, ai });
    expect(reputation).not.toHaveBeenCalled();
    expect(ai).not.toHaveBeenCalled();
    expect(r.external).toEqual({ reputation: "non_configure", ai: "non_configure" });
    expect(r.limitations).toContain(NO_REPUTATION_NOTICE);
    expect(r.sources).toEqual([]);
    expect(r.signals.every((s) => s.source === "contenu fourni")).toBe(true);
  });

  it("panne de l'API externe → l'analyse locale aboutit quand même", async () => {
    process.env.REPUTATION_PROVIDER = "google_safe_browsing";
    process.env.GOOGLE_SAFE_BROWSING_API_KEY = "test";
    process.env.AI_PROVIDER = "openai_compatible";
    process.env.AI_API_KEY = "test";
    const deps = { reputation: vi.fn().mockRejectedValue(new Error("timeout")), ai: vi.fn().mockRejectedValue(new Error("500")) };
    const r = await runAnalysis(phishing, { reputation: true, ai: true }, {}, deps);
    expect(r.external).toEqual({ reputation: "echec", ai: "echec" });
    expect(["A_VERIFIER", "TRES_SUSPECT"]).toContain(r.verdict);
    expect(r.signals.length).toBeGreaterThan(0);
    expect(r.limitations.join(" ")).toMatch(/a échoué/);
    expect(r.limitations).toContain(NO_REPUTATION_NOTICE);
  });

  it("sans consentement → aucune requête externe", async () => {
    process.env.REPUTATION_PROVIDER = "google_safe_browsing";
    process.env.GOOGLE_SAFE_BROWSING_API_KEY = "test";
    const reputation = vi.fn();
    const r = await runAnalysis(phishing, { reputation: false, ai: false }, {}, { reputation, ai: vi.fn() });
    expect(reputation).not.toHaveBeenCalled();
    expect(r.external.reputation).toBe("non_demande");
  });

  it("réputation positive réelle → source affichée avec date", async () => {
    process.env.REPUTATION_PROVIDER = "google_safe_browsing";
    process.env.GOOGLE_SAFE_BROWSING_API_KEY = "test";
    const reputation = vi.fn().mockResolvedValue({
      status: "effectue",
      signals: [{ type: "reputation_signalee", title: "Lien répertorié", evidence: "suivi-colis.example", explanation: "Présent dans la base.", severity: "forte", source: "source externe vérifiée", detector: "reputation" }],
      sources: [{ name: "Google Safe Browsing", url: "https://safebrowsing.google.com/", checkedAt: "2026-11-27T10:00:00.000Z" }],
      notes: [],
    });
    const r = await runAnalysis(phishing, { reputation: true, ai: false }, {}, { reputation, ai: vi.fn() });
    expect(r.verdict).toBe("TRES_SUSPECT");
    expect(r.confidence).toBe("ELEVEE");
    expect(r.sources[0].checkedAt).toBeTruthy();
    expect(r.limitations).not.toContain(NO_REPUTATION_NOTICE);
  });

  it("checkReputation sans configuration → non configuré", async () => {
    expect((await checkReputation(["https://a.example"])).status).toBe("non_configure");
  });

  it("/api/config n'expose jamais de clé", () => {
    process.env.AI_PROVIDER = "openai_compatible";
    process.env.AI_API_KEY = "sk-secret-123";
    expect(JSON.stringify(publicConfig())).not.toContain("sk-secret-123");
  });
});

describe("Validation des réponses de l'IA", () => {
  const src = "Votre compte sera suspendu. Envoyez le code reçu par SMS immédiatement.";
  it("accepte une citation exacte du texte", () => {
    const raw = JSON.stringify({ signals: [{ type: "demande_code", evidence: "Envoyez le code reçu par SMS", explanation: "Une organisation ne demande jamais ce code.", severity: "forte" }] });
    const v = validateAiSignals(raw, src);
    expect(v.signals).toHaveLength(1);
    expect(v.signals[0].detector).toBe("ia");
  });
  it("rejette une citation inventée, une fausse source ou un type interdit", () => {
    const raw = JSON.stringify({
      signals: [
        { type: "urgence", evidence: "texte qui n'existe pas", explanation: "Inventé.", severity: "forte" },
        { type: "urgence", evidence: "compte sera suspendu", explanation: "Selon la base de données de signalements, c'est une arnaque confirmée.", severity: "forte" },
        { type: "reputation_signalee", evidence: "compte sera suspendu", explanation: "Réputation.", severity: "forte" },
      ],
    });
    const v = validateAiSignals(raw, src);
    expect(v.signals).toHaveLength(0);
    expect(v.rejected).toBe(3);
  });
  it("réponse non JSON → invalide", () => {
    expect(validateAiSignals("Ce message est sûr.", src).invalid).toBe(true);
  });
});

describe("Limitation de fréquence", () => {
  it("bloque au-delà de la limite puis libère après une minute", () => {
    const t0 = 1_000_000;
    for (let i = 0; i < 3; i++) expect(checkRateLimit("k", 3, t0 + i).ok).toBe(true);
    const blocked = checkRateLimit("k", 3, t0 + 10);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfter).toBeGreaterThan(0);
    expect(checkRateLimit("k", 3, t0 + 61_000).ok).toBe(true);
  });
});

describe("Route /api/report", () => {
  const payload = { consent: true, redactedText: "Payez sur https://x.example/pay?u=jean, appelez le 06 12 34 56 78", inputKind: "message", verdict: "A_VERIFIER", signalTypes: ["frais_livraison"], domains: ["x.example"] };
  const req = (body: unknown, ip = "1.2.3.4") =>
    new Request("http://localhost/api/report", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": ip }, body: JSON.stringify(body) });

  it("503 si aucun service n'est configuré", async () => {
    const { POST } = await import("@/app/api/report/route");
    const res = await POST(req(payload));
    expect(res.status).toBe(503);
    expect((await res.json()).ok).toBe(false);
  });

  it("201 seulement après enregistrement réel, contenu expurgé, statut en attente de modération", async () => {
    const dir = mkdtempSync(join(tmpdir(), "va-"));
    process.env.REPORTS_BACKEND = "file";
    process.env.REPORTS_FILE_PATH = join(dir, "r.jsonl");
    try {
      const { POST } = await import("@/app/api/report/route");
      const res = await POST(req(payload));
      expect(res.status).toBe(201);
      const body = await res.json();
      expect(body.status).toBe("en_attente_moderation");
      const stored = JSON.parse(readFileSync(join(dir, "r.jsonl"), "utf8").trim());
      expect(stored.id).toBe(body.id);
      expect(stored.redactedText).not.toMatch(/06 12|jean/);
      expect(stored).not.toHaveProperty("ip");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("400 sans consentement ou avec le champ piège rempli", async () => {
    process.env.REPORTS_BACKEND = "file";
    process.env.REPORTS_FILE_PATH = join(tmpdir(), "va-never.jsonl");
    const { POST } = await import("@/app/api/report/route");
    expect((await POST(req({ ...payload, consent: false }, "5.5.5.5"))).status).toBe(400);
    expect((await POST(req({ ...payload, website: "spam" }, "5.5.5.6"))).status).toBe(400);
  });
});
