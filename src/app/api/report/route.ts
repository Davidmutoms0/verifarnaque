import { NextResponse } from "next/server";
import { ReportPayloadSchema } from "@/lib/reports/schema";
import { ReportsUnavailableError, submitReport } from "@/lib/reports/service";
import { checkRateLimit, clientKey } from "@/lib/server/rate-limit";
import { rateLimitValue, reportsConfig } from "@/lib/server/config";
import { safeLog } from "@/lib/server/safe-log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const unavailable = (reason: string) =>
  NextResponse.json(
    { ok: false, error: "signalement_indisponible", message: "Le signalement n'est pas disponible : aucun service de réception n'est configuré.", reason },
    { status: 503 },
  );

export async function POST(req: Request) {
  const cfg = reportsConfig();
  if (!cfg.available) return unavailable(cfg.reason);

  const rl = checkRateLimit(clientKey(req, "report"), rateLimitValue("RATE_LIMIT_REPORT_PER_MIN", 5));
  if (!rl.ok) {
    return NextResponse.json(
      { ok: false, error: "trop_de_requetes", message: "Trop de signalements en peu de temps. Réessayez plus tard." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfter) } },
    );
  }
  const raw = await req.text();
  if (raw.length > 12_000) return NextResponse.json({ ok: false, error: "trop_long", message: "Signalement trop volumineux." }, { status: 413 });
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return NextResponse.json({ ok: false, error: "format_invalide", message: "Requête illisible." }, { status: 400 });
  }
  const parsed = ReportPayloadSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "entree_invalide", message: parsed.error.issues[0]?.message ?? "Signalement invalide." }, { status: 400 });
  }
  try {
    const stored = await submitReport(parsed.data);
    safeLog("signalement_recu", { kind: stored.inputKind, verdict: stored.verdict });
    return NextResponse.json({ ok: true, id: stored.id, receivedAt: stored.receivedAt, status: stored.status }, { status: 201 });
  } catch (e) {
    if (e instanceof ReportsUnavailableError) return unavailable(e.reason);
    safeLog("signalement_echec", { error: e instanceof Error ? e.message : "inconnu" });
    return NextResponse.json({ ok: false, error: "echec_enregistrement", message: "Le serveur n'a pas pu enregistrer le signalement. Il n'a pas été envoyé." }, { status: 502 });
  }
}
