import "server-only";
import { randomUUID } from "node:crypto";
import { appendFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { reportsConfig } from "@/lib/server/config";
import { redactForReport } from "@/lib/analysis/sensitive";
import type { ReportPayload, StoredReport } from "./schema";

/**
 * Service de signalement FACULTATIF.
 * - Aucun signalement n'est publié : ils sont tous stockés « en_attente_moderation ».
 * - Le texte est expurgé une seconde fois côté serveur (le client ne fait pas foi).
 * - Aucune adresse IP ni identifiant n'est enregistré avec le signalement.
 */
export class ReportsUnavailableError extends Error {
  constructor(public reason: string) {
    super("reports_unavailable");
  }
}

export function buildStoredReport(payload: ReportPayload, now = new Date()): StoredReport {
  return {
    id: randomUUID(),
    receivedAt: now.toISOString(),
    status: "en_attente_moderation",
    inputKind: payload.inputKind,
    verdict: payload.verdict,
    signalTypes: [...new Set(payload.signalTypes)],
    domains: [...new Set(payload.domains.map((d) => d.toLowerCase()))],
    country: payload.country ?? null,
    redactedText: redactForReport(payload.redactedText),
  };
}

export async function submitReport(payload: ReportPayload, fetchImpl: typeof fetch = fetch): Promise<StoredReport> {
  const cfg = reportsConfig();
  if (!cfg.available) throw new ReportsUnavailableError(cfg.reason);
  const report = buildStoredReport(payload);

  if (cfg.backend === "file") {
    const path = resolve(process.cwd(), cfg.path);
    await mkdir(dirname(path), { recursive: true });
    await appendFile(path, JSON.stringify(report) + "\n", { encoding: "utf8", mode: 0o600 });
    return report;
  }

  // Supabase : insertion via l'API REST avec la clé de service (côté serveur uniquement).
  // La table a la RLS activée sans aucune politique publique (voir supabase/migrations).
  const res = await fetchImpl(`${cfg.url}/rest/v1/reports`, {
    method: "POST",
    redirect: "error",
    headers: {
      "Content-Type": "application/json",
      apikey: cfg.key,
      Authorization: `Bearer ${cfg.key}`,
      Prefer: "return=minimal",
    },
    body: JSON.stringify({
      id: report.id,
      received_at: report.receivedAt,
      status: report.status,
      input_kind: report.inputKind,
      verdict: report.verdict,
      signal_types: report.signalTypes,
      domains: report.domains,
      country: report.country,
      redacted_text: report.redactedText,
    }),
  });
  if (!res.ok) throw new Error(`reports_http_${res.status}`);
  return report;
}

/**
 * Préparation de l'espace de modération (non exposé dans l'interface tant qu'il
 * n'est pas protégé par une authentification) : statuts prévus.
 */
export const MODERATION_STATUSES = ["en_attente_moderation", "valide", "rejete"] as const;
