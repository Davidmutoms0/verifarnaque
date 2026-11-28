import "server-only";
import { analyzeLocal, NO_REPUTATION_NOTICE, recompute } from "@/lib/analysis/engine";
import type { AnalysisInput, AnalysisResult } from "@/lib/analysis/types";
import { checkReputation, type ReputationOutcome } from "@/lib/providers/reputation";
import { analyzeWithAi, type AiOutcome } from "@/lib/providers/ai";
import { aiConfig, reputationConfig } from "./config";
import { extractUrls } from "@/lib/analysis/rules/url";

export interface ExternalConsent {
  reputation: boolean;
  ai: boolean;
}

export interface AnalyzeDeps {
  reputation: (urls: string[]) => Promise<ReputationOutcome>;
  ai: (text: string) => Promise<AiOutcome>;
}

const defaultDeps: AnalyzeDeps = { reputation: (u) => checkReputation(u), ai: (t) => analyzeWithAi(t) };

/**
 * Analyse côté serveur : règles locales, puis — uniquement avec consentement —
 * vérifications externes. Toute panne externe laisse le résultat local intact.
 */
export async function runAnalysis(
  input: AnalysisInput,
  consent: ExternalConsent,
  options: { fromOcr?: boolean; fromQr?: boolean } = {},
  deps: AnalyzeDeps = defaultDeps,
): Promise<AnalysisResult> {
  let result = analyzeLocal(input, options);
  const extra = [] as AnalysisResult["signals"];
  const limitations = [...result.limitations];
  const notes = [...result.notes];
  const sources = [...result.sources];
  const external = { ...result.external };

  // URLs à vérifier : l'adresse saisie ou celles trouvées dans le texte (chaînes uniquement)
  const urls = input.kind === "url" ? [input.url ?? ""] : input.kind === "sender" ? [] : extractUrls(input.text ?? "");
  const normalizedUrls = urls
    .map((u) => (/^https?:\/\//i.test(u.trim()) ? u.trim() : `http://${u.trim()}`))
    .filter((u) => u.length > 8);

  // 1. Réputation
  const repCfg = reputationConfig();
  if (!normalizedUrls.length) external.reputation = "sans_objet";
  else if (!repCfg.available) external.reputation = "non_configure";
  else if (!consent.reputation) external.reputation = "non_demande";
  else {
    try {
      const rep = await deps.reputation(normalizedUrls);
      external.reputation = rep.status;
      extra.push(...rep.signals);
      sources.push(...rep.sources);
      notes.push(...rep.notes);
    } catch {
      external.reputation = "echec";
    }
  }

  // 2. IA
  const aiCfg = aiConfig();
  const text = input.kind === "message" || input.kind === "image" ? input.text ?? "" : "";
  if (!text.trim()) external.ai = "sans_objet";
  else if (!aiCfg.available) external.ai = "non_configure";
  else if (!consent.ai) external.ai = "non_demande";
  else {
    try {
      const ai = await deps.ai(text);
      external.ai = ai.status;
      extra.push(...ai.signals);
      if (ai.status === "effectue") {
        limitations.push(`Une analyse complémentaire a été réalisée par ${ai.providerName}, avec votre accord. Chaque élément qu'elle signale cite un extrait de votre texte ; elle peut se tromper.`);
        if (ai.rejectedCount > 0) notes.push(`${ai.rejectedCount} élément(s) proposé(s) par l'IA ont été écartés car ils ne citaient pas fidèlement votre texte ou contenaient des affirmations invérifiables.`);
      }
    } catch {
      external.ai = "echec";
    }
  }

  if (external.reputation === "echec") limitations.push("La vérification de réputation en ligne a échoué : le résultat repose uniquement sur l'analyse locale.");
  if (external.ai === "echec") limitations.push("L'analyse IA complémentaire a échoué : le résultat repose uniquement sur l'analyse locale.");
  if (external.ai === "rejete") limitations.push("La réponse de l'analyse IA a été rejetée car elle ne respectait pas le format attendu : elle n'a pas été prise en compte.");

  const reputationDone = external.reputation === "effectue";
  const finalLimitations = reputationDone ? limitations.filter((l) => l !== NO_REPUTATION_NOTICE) : limitations;

  if (extra.length || reputationDone) {
    result = recompute(result, extra, {
      sufficient: result.verdict !== "INCONCLUSIF" || extra.length > 0,
      textLength: (input.text ?? input.url ?? input.sender ?? "").length,
      reputationChecked: reputationDone,
    });
  }
  return { ...result, limitations: [...new Set(finalLimitations)], notes: [...new Set(notes)], sources, external };
}
