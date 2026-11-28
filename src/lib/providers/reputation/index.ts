import "server-only";
import type { Signal, SourceRef } from "@/lib/analysis/types";
import { reputationConfig } from "@/lib/server/config";
import { googleSafeBrowsingLookup } from "./google-safe-browsing";

/**
 * Interface d'un fournisseur de réputation de liens.
 * Règles :
 * - appelé UNIQUEMENT depuis le serveur, vers un point d'accès FIXE (aucune URL
 *   fournie par l'utilisateur n'est jamais contactée) ;
 * - transmet seulement la chaîne de l'adresse, jamais le contenu du message ;
 * - l'absence de correspondance n'est JAMAIS présentée comme une preuve de sécurité.
 */
export interface ReputationMatch {
  url: string;
  threatType: string;
}

export interface ReputationOutcome {
  status: "non_configure" | "effectue" | "echec";
  signals: Signal[];
  sources: SourceRef[];
  notes: string[];
}

const THREAT_LABELS: Record<string, string> = {
  MALWARE: "logiciel malveillant",
  SOCIAL_ENGINEERING: "hameçonnage / ingénierie sociale",
  UNWANTED_SOFTWARE: "logiciel indésirable",
  POTENTIALLY_HARMFUL_APPLICATION: "application potentiellement dangereuse",
};

export async function checkReputation(urls: string[], now = new Date()): Promise<ReputationOutcome> {
  const cfg = reputationConfig();
  if (!cfg.available) {
    return { status: "non_configure", signals: [], sources: [], notes: [] };
  }
  const unique = [...new Set(urls)].slice(0, 10);
  if (!unique.length) return { status: "effectue", signals: [], sources: [], notes: [] };

  try {
    const matches = await googleSafeBrowsingLookup(unique, cfg.key);
    const checkedAt = now.toISOString();
    const source: SourceRef = { name: cfg.providerName, url: "https://safebrowsing.google.com/", checkedAt };
    const signals: Signal[] = matches.map((m) => ({
      type: "reputation_signalee",
      title: `Lien répertorié par ${cfg.providerName}`,
      evidence: `${m.url} — catégorie : ${THREAT_LABELS[m.threatType] ?? m.threatType}`,
      explanation: `Ce lien figure dans la base ${cfg.providerName} (catégorie « ${THREAT_LABELS[m.threatType] ?? m.threatType} ») au moment de la vérification. Ne l'ouvrez pas.`,
      severity: "forte",
      source: "source externe vérifiée",
      detector: "reputation",
    }));
    const notes = matches.length
      ? []
      : [
          `Aucune correspondance dans la base ${cfg.providerName} au moment de la vérification. Cela ne prouve pas que le lien est sûr : les sites frauduleux récents n'y figurent souvent pas encore.`,
        ];
    return { status: "effectue", signals, sources: [source], notes };
  } catch {
    return { status: "echec", signals: [], sources: [], notes: [] };
  }
}
