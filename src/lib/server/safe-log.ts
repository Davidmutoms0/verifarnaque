import "server-only";

/**
 * Journalisation technique SANS contenu utilisateur.
 * N'accepte qu'un nom d'événement et des métadonnées non sensibles (codes, durées).
 */
export function safeLog(event: string, meta: Record<string, string | number | boolean | undefined> = {}) {
  if (process.env.NODE_ENV === "test") return;
  const clean: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(meta)) if (v !== undefined) clean[k] = typeof v === "string" ? v.slice(0, 80) : v;
  console.info(`[verifarnaque] ${event}`, JSON.stringify(clean));
}
