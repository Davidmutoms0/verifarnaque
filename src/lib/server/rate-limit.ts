import "server-only";
import { createHash } from "node:crypto";

/**
 * Limitation de fréquence en mémoire (fenêtre glissante d'une minute).
 * L'adresse IP n'est conservée que sous forme d'empreinte tronquée, en mémoire,
 * pendant une minute. Pour un déploiement multi-instances, remplacer par un
 * stockage partagé (Redis, etc.).
 */
const buckets = new Map<string, number[]>();

export function clientKey(req: Request, scope: string): string {
  const fwd = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = fwd || req.headers.get("x-real-ip") || "inconnu";
  return scope + ":" + createHash("sha256").update(ip).digest("hex").slice(0, 16);
}

export function checkRateLimit(key: string, limitPerMinute: number, now = Date.now()): { ok: boolean; retryAfter: number } {
  const windowStart = now - 60_000;
  const hits = (buckets.get(key) ?? []).filter((t) => t > windowStart);
  if (hits.length >= limitPerMinute) {
    buckets.set(key, hits);
    return { ok: false, retryAfter: Math.ceil((hits[0] + 60_000 - now) / 1000) };
  }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 10_000) {
    for (const [k, v] of buckets) if (!v.some((t) => t > windowStart)) buckets.delete(k);
  }
  return { ok: true, retryAfter: 0 };
}

export function resetRateLimits() {
  buckets.clear();
}
