import "server-only";
import type { ReputationMatch } from "./index";

/** Point d'accès FIXE : aucune adresse fournie par l'utilisateur n'est contactée. */
const ENDPOINT = "https://safebrowsing.googleapis.com/v4/threatMatches:find";
const TIMEOUT_MS = 5000;

export async function googleSafeBrowsingLookup(urls: string[], apiKey: string, fetchImpl: typeof fetch = fetch): Promise<ReputationMatch[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetchImpl(`${ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      redirect: "error",
      signal: controller.signal,
      body: JSON.stringify({
        client: { clientId: "verifarnaque", clientVersion: "0.1.0" },
        threatInfo: {
          threatTypes: ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE", "POTENTIALLY_HARMFUL_APPLICATION"],
          platformTypes: ["ANY_PLATFORM"],
          threatEntryTypes: ["URL"],
          threatEntries: urls.map((url) => ({ url })),
        },
      }),
    });
    if (!res.ok) throw new Error(`reputation_http_${res.status}`);
    const data = (await res.json()) as { matches?: { threat?: { url?: string }; threatType?: string }[] };
    return (data.matches ?? [])
      .filter((m) => typeof m.threat?.url === "string" && typeof m.threatType === "string")
      .map((m) => ({ url: m.threat!.url!, threatType: m.threatType! }));
  } finally {
    clearTimeout(timer);
  }
}
