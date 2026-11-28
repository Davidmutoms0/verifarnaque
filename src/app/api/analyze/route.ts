import { NextResponse } from "next/server";
import { z } from "zod";
import { AnalysisInputSchema } from "@/lib/analysis/types";
import { runAnalysis } from "@/lib/server/analyze-service";
import { checkRateLimit, clientKey } from "@/lib/server/rate-limit";
import { rateLimitValue } from "@/lib/server/config";
import { safeLog } from "@/lib/server/safe-log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BodySchema = z
  .object({
    input: AnalysisInputSchema,
    consent: z.object({ reputation: z.boolean(), ai: z.boolean() }).strict().default({ reputation: false, ai: false }),
    options: z.object({ fromOcr: z.boolean().optional(), fromQr: z.boolean().optional() }).strict().default({}),
  })
  .strict();

const MAX_BODY_BYTES = 20_000;

export async function POST(req: Request) {
  const rl = checkRateLimit(clientKey(req, "analyze"), rateLimitValue("RATE_LIMIT_ANALYZE_PER_MIN", 20));
  if (!rl.ok) {
    return NextResponse.json(
      { ok: false, error: "trop_de_requetes", message: "Trop de demandes en peu de temps. Réessayez dans une minute." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfter) } },
    );
  }
  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) {
    return NextResponse.json({ ok: false, error: "trop_long", message: "Le contenu envoyé est trop volumineux." }, { status: 413 });
  }
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return NextResponse.json({ ok: false, error: "format_invalide", message: "Requête illisible." }, { status: 400 });
  }
  const parsed = BodySchema.safeParse(json);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return NextResponse.json({ ok: false, error: "entree_invalide", message: first?.message ?? "Entrée invalide." }, { status: 400 });
  }
  const started = Date.now();
  const result = await runAnalysis(parsed.data.input, parsed.data.consent, parsed.data.options);
  // Journal technique sans contenu : type d'entrée, verdict, statut des intégrations, durée.
  safeLog("analyse", {
    kind: parsed.data.input.kind,
    verdict: result.verdict,
    reputation: result.external.reputation,
    ai: result.external.ai,
    ms: Date.now() - started,
  });
  return NextResponse.json({ ok: true, result });
}
