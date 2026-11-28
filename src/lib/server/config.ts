import "server-only";

/**
 * Lecture centralisée de la configuration serveur.
 * Les clés ne sont JAMAIS renvoyées au navigateur : seules des informations de
 * disponibilité (booléens, nom du fournisseur) sont exposées par /api/config.
 */
export interface PublicConfig {
  reputation: { available: boolean; providerName: string | null; reason?: string };
  ai: { available: boolean; providerName: string | null; reason?: string };
  reports: { available: boolean; reason?: string };
}

const env = (k: string) => (process.env[k] ?? "").trim();

export function reputationConfig() {
  const provider = env("REPUTATION_PROVIDER");
  if (provider === "google_safe_browsing") {
    const key = env("GOOGLE_SAFE_BROWSING_API_KEY");
    if (!key) return { available: false as const, providerName: "Google Safe Browsing", reason: "Clé API absente (GOOGLE_SAFE_BROWSING_API_KEY)." };
    return { available: true as const, provider: "google_safe_browsing" as const, providerName: "Google Safe Browsing", key };
  }
  return { available: false as const, providerName: null, reason: provider ? `Fournisseur inconnu : ${provider}` : "Aucun fournisseur de réputation configuré." };
}

export function aiConfig() {
  const provider = env("AI_PROVIDER");
  if (provider === "openai_compatible") {
    const key = env("AI_API_KEY");
    const baseUrl = env("AI_BASE_URL") || "https://api.openai.com/v1";
    const model = env("AI_MODEL") || "gpt-4o-mini";
    if (!key) return { available: false as const, providerName: "IA (compatible OpenAI)", reason: "Clé API absente (AI_API_KEY)." };
    if (!/^https:\/\//.test(baseUrl)) return { available: false as const, providerName: "IA (compatible OpenAI)", reason: "AI_BASE_URL doit commencer par https://." };
    let host = "";
    try {
      host = new URL(baseUrl).hostname;
    } catch {
      return { available: false as const, providerName: "IA (compatible OpenAI)", reason: "AI_BASE_URL invalide." };
    }
    return { available: true as const, provider: "openai_compatible" as const, providerName: `IA ${model} (${host})`, key, baseUrl, model };
  }
  return { available: false as const, providerName: null, reason: "Aucun fournisseur d'IA configuré." };
}

export function reportsConfig() {
  const backend = env("REPORTS_BACKEND") || "none";
  if (backend === "file") {
    // Sur un hébergement « serverless » (Vercel…), le disque est éphémère : un
    // signalement écrit dans un fichier serait perdu. On le déclare indisponible
    // plutôt que de confirmer un envoi qui ne serait pas conservé.
    if (env("VERCEL") || env("AWS_LAMBDA_FUNCTION_NAME") || env("NETLIFY")) {
      return { available: false as const, reason: "Le stockage par fichier n'est pas fiable sur cet hébergement : configurez Supabase (REPORTS_BACKEND=supabase)." };
    }
    return { available: true as const, backend: "file" as const, path: env("REPORTS_FILE_PATH") || "./data/reports.jsonl" };
  }
  if (backend === "supabase") {
    const url = env("SUPABASE_URL");
    const key = env("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !key) return { available: false as const, reason: "SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY manquant." };
    if (!/^https:\/\//.test(url)) return { available: false as const, reason: "SUPABASE_URL doit commencer par https://." };
    return { available: true as const, backend: "supabase" as const, url: url.replace(/\/+$/, ""), key };
  }
  return { available: false as const, reason: "Aucun service de signalement n'est configuré." };
}

export function publicConfig(): PublicConfig {
  const r = reputationConfig();
  const a = aiConfig();
  const rep = reportsConfig();
  return {
    reputation: { available: r.available, providerName: r.providerName, reason: r.available ? undefined : r.reason },
    ai: { available: a.available, providerName: a.providerName, reason: a.available ? undefined : a.reason },
    reports: { available: rep.available, reason: rep.available ? undefined : rep.reason },
  };
}

export function rateLimitValue(key: string, fallback: number): number {
  const n = Number(env(key));
  return Number.isFinite(n) && n > 0 ? n : fallback;
}
