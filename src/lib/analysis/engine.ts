/**
 * Moteur d'analyse locale de VerifArnaque.
 *
 * - Isomorphe : s'exécute dans le navigateur (par défaut, aucune donnée ne quitte
 *   l'appareil) ou sur le serveur (quand l'utilisateur consent à une vérification externe).
 * - Ne fait AUCUNE requête réseau et ne visite jamais les liens analysés.
 * - Le texte analysé est traité comme une donnée non fiable : il n'est jamais interprété
 *   comme une instruction, seulement comparé à des motifs.
 */
import {
  type AnalysisInput,
  type AnalysisResult,
  type Confidence,
  type ExternalCheckStatus,
  type Signal,
  type UrlInfo,
  type Verdict,
} from "./types";
import { countWords, excerpt, fold } from "./normalize";
import { TEXT_RULES, type TextRule } from "./rules";
import { analyzeUrl, extractUrls } from "./rules/url";
import { analyzeSender, findOrganisationByName, findOrganisationsInText } from "./rules/sender";
import { URL_SHORTENERS } from "./data/reference-lists";

export const NO_REPUTATION_NOTICE =
  "Analyse fondée sur les éléments présents dans votre contenu. La réputation du site n'a pas été vérifiée en ligne.";

export const NO_SIGNAL_DISCLAIMER =
  "Aucun signe suspect évident n'a été détecté dans ce contenu. Cela ne confirme pas que son expéditeur ou son lien est légitime. En cas de doute, vérifiez auprès de l'organisation par un canal officiel.";

const SEVERITY_WEIGHT = { faible: 1, moyenne: 2, forte: 3 } as const;

export interface LocalAnalysisOptions {
  /** Le texte provient d'une reconnaissance automatique (OCR) */
  fromOcr?: boolean;
  /** Le texte provient d'un QR code */
  fromQr?: boolean;
  now?: Date;
}

function isNegated(folded: string, start: number, end: number): boolean {
  let prefix = folded.slice(Math.max(0, start - 60), start);
  const cut = Math.max(prefix.lastIndexOf("."), prefix.lastIndexOf("!"), prefix.lastIndexOf("?"), prefix.lastIndexOf("\n"));
  if (cut !== -1) prefix = prefix.slice(cut + 1);
  const window = prefix + folded.slice(start, Math.min(folded.length, end + 25));
  return /\bjamais\b|\baucune?\b|\bne\b[^.!?\n]{0,40}\bpas\b|\bn'[^.!?\n]{0,40}\bpas\b|\bne\b[^.!?\n]{0,40}\bpersonne\b|\ba personne\b|\ba quiconque\b/.test(window);
}

/** Négation stricte (« jamais ») dans la même phrase : messages de prévention. */
function isNegatedByNever(folded: string, start: number, end: number): boolean {
  let prefix = folded.slice(Math.max(0, start - 80), start);
  const cut = Math.max(prefix.lastIndexOf("."), prefix.lastIndexOf("!"), prefix.lastIndexOf("?"), prefix.lastIndexOf("\n"));
  if (cut !== -1) prefix = prefix.slice(cut + 1);
  let suffix = folded.slice(end, Math.min(folded.length, end + 25));
  const sc = suffix.search(/[.!?\n]/);
  if (sc !== -1) suffix = suffix.slice(0, sc);
  return /\bjamais\b/.test(prefix + folded.slice(start, end) + suffix);
}

/** Applique les règles de texte et renvoie au plus un signal par règle. */
export function analyzeTextRules(text: string, rules: TextRule[] = TEXT_RULES): Signal[] {
  const folded = fold(text);
  const signals: Signal[] = [];
  for (const rule of rules) {
    let hit: { start: number; end: number } | null = null;
    for (const pattern of rule.patterns) {
      const re = new RegExp(pattern.source, pattern.flags.includes("g") ? pattern.flags : pattern.flags + "g");
      let m: RegExpExecArray | null;
      while ((m = re.exec(folded))) {
        const start = m.index;
        const end = m.index + m[0].length;
        if (m[0].length === 0) re.lastIndex++;
        if (rule.negatable === true && isNegated(folded, start, end)) continue;
        if (rule.negatable === "jamais" && isNegatedByNever(folded, start, end)) continue;
        hit = { start, end };
        break;
      }
      if (hit) break;
    }
    if (hit) {
      signals.push({
        type: rule.type,
        title: rule.title,
        evidence: excerpt(text, hit.start, hit.end),
        explanation: rule.explanation,
        severity: rule.severity,
        source: "contenu fourni",
        detector: "regles",
      });
    }
  }
  // Une demande explicite de code rend redondante la simple mention d'un code.
  if (signals.some((s) => s.type === "demande_code" && s.severity === "forte")) {
    return signals.filter((s) => !(s.type === "demande_code" && s.severity !== "forte"));
  }
  return signals;
}

function formattingSignals(text: string): Signal[] {
  const letters = text.match(/\p{L}/gu) || [];
  const upper = text.match(/\p{Lu}/gu) || [];
  const out: Signal[] = [];
  const bangs = text.match(/!{2,}/);
  if ((letters.length >= 40 && upper.length / letters.length > 0.6) || bangs) {
    out.push({
      type: "urgence",
      title: "Mise en forme insistante",
      evidence: bangs ? `« ${bangs[0]} »` : "Texte majoritairement en MAJUSCULES",
      explanation: "Majuscules et points d'exclamation répétés servent à créer un sentiment d'urgence. C'est un indice faible à lui seul.",
      severity: "faible",
      source: "contenu fourni",
      detector: "regles",
    });
  }
  return out;
}

function premiumNumberSignals(text: string): Signal[] {
  const m = text.match(/(?:\+33\s?|0)8\s?9(?:[\s.-]?\d){7}/);
  if (!m) return [];
  return [
    {
      type: "numero_surtaxe",
      title: "Numéro surtaxé à rappeler",
      evidence: `Numéro : ${m[0]}`,
      explanation: "Les numéros commençant par 089 sont des numéros à valeur ajoutée, souvent surtaxés. Être invité à rappeler un tel numéro à la suite d'un message inattendu est un procédé connu.",
      severity: "moyenne",
      source: "contenu fourni",
      detector: "regles",
    },
  ];
}

interface Assembled {
  signals: Signal[];
  urls: UrlInfo[];
  notes: string[];
  limitations: string[];
  sufficient: boolean;
  insufficientReason?: string;
  textLength: number;
}

function analyzeMessage(text: string, sender?: string, claimedOrg?: string): Assembled {
  const signals: Signal[] = [];
  const notes: string[] = [];
  const limitations: string[] = [];
  const urls: UrlInfo[] = [];
  const trimmed = text.trim();

  signals.push(...analyzeTextRules(trimmed));
  signals.push(...formattingSignals(trimmed));
  signals.push(...premiumNumberSignals(trimmed));

  const folded = fold(trimmed);
  const mentioned = findOrganisationsInText(folded);
  const claimed = findOrganisationByName(claimedOrg);
  const orgs = claimed ? [claimed, ...mentioned.filter((o) => o !== claimed)] : mentioned;

  // Liens présents dans le message : analyse structurelle uniquement
  const found = extractUrls(trimmed);
  for (const raw of found) {
    const a = analyzeUrl(raw);
    if (a.info) urls.push(a.info);
    for (const s of a.signals) {
      if (!signals.some((x) => x.type === s.type && x.evidence === s.evidence)) signals.push(s);
    }
    notes.push(...a.notes.filter((n) => !notes.includes(n)));

    // Incohérence : organisation mentionnée mais lien vers un autre domaine
    const reg = a.info?.registrableDomain ?? null;
    const isShortener = a.info ? URL_SHORTENERS.has(a.info.hostname) || (reg ? URL_SHORTENERS.has(reg) : false) : false;
    if (orgs.length && reg && !isShortener && !a.matchedOrganisation && !a.signals.some((s) => s.type === "domaine_ressemblant")) {
      const org = orgs[0];
      if (!org.domains.includes(reg)) {
        signals.push({
          type: "incoherence_expediteur_lien",
          title: "Le lien ne correspond pas à l'organisation citée",
          evidence: `Organisation citée : ${org.name} — domaine du lien : ${reg}`,
          explanation: `Le message se présente comme venant de ${org.name}, mais le lien mène vers ${reg}, qui ne fait pas partie des domaines habituellement utilisés par cet organisme (liste indicative).${org.public ? " Les sites publics français se terminent en général par .gouv.fr ou un domaine institutionnel connu." : ""}`,
          severity: "forte",
          source: "contenu fourni",
          detector: "regles",
        });
      }
    }
  }

  if (orgs.length) {
    signals.push({
      type: "organisme_mentionne",
      title: "Organisation connue citée",
      evidence: `Mention de : ${orgs.slice(0, 3).map((o) => o.name).join(", ")}`,
      explanation: "Les fraudeurs imitent souvent des organismes connus pour inspirer confiance. Cette mention n'est pas suspecte en soi : vérifiez simplement le message auprès de l'organisme, via son site ou son application officiels.",
      severity: "faible",
      source: "contenu fourni",
      detector: "regles",
    });
  }

  if (sender && sender.trim()) {
    const s = analyzeSender(sender, claimedOrg ?? orgs[0]?.name);
    signals.push(...s.signals);
    notes.push(...s.notes);
    limitations.push(...s.limitations);
  }

  if (found.length) limitations.push("Les liens n'ont pas été ouverts : le contenu des pages n'a pas été examiné.");

  const words = countWords(trimmed);
  const sufficient = words >= 5 && trimmed.length >= 25;
  return {
    signals,
    urls,
    notes,
    limitations,
    sufficient: sufficient || found.length > 0,
    insufficientReason: "Le texte est trop court pour en tirer des conclusions. Collez le message complet si possible.",
    textLength: trimmed.length,
  };
}

function dedupe(signals: Signal[]): Signal[] {
  const seen = new Set<string>();
  return signals.filter((s) => {
    const k = `${s.type}|${s.title}|${s.evidence}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export function scoreSignals(signals: Signal[]) {
  let score = 0;
  let strong = 0;
  for (const s of signals) {
    if (s.type === "organisme_mentionne") {
      score += 0.5;
      continue;
    }
    score += SEVERITY_WEIGHT[s.severity];
    if (s.severity === "forte") strong++;
  }
  const externalHit = signals.some((s) => s.detector === "reputation");
  return { score, strong, externalHit };
}

export function decide(
  signals: Signal[],
  ctx: { kind: AnalysisInput["kind"]; sufficient: boolean; textLength: number; reputationChecked: boolean },
): { verdict: Verdict; confidence: Confidence } {
  const { score, strong, externalHit } = scoreSignals(signals);
  if (externalHit) return { verdict: "TRES_SUSPECT", confidence: "ELEVEE" };

  const deceptiveDomain = signals.some(
    (s) => s.severity === "forte" && ["domaine_ressemblant", "url_masquee", "adresse_ip", "caracteres_trompeurs"].includes(s.type),
  );
  if (strong >= 2 || (strong >= 1 && score >= 5) || (deceptiveDomain && score >= 4) || score >= 7) {
    const confidence: Confidence = (strong >= 2 && signals.length >= 3) || (strong >= 1 && score >= 9) ? "ELEVEE" : "MOYENNE";
    return { verdict: "TRES_SUSPECT", confidence };
  }
  if (score >= 2 || strong >= 1) {
    const confidence: Confidence = score >= 4 || ctx.textLength >= 160 ? "MOYENNE" : "FAIBLE";
    return { verdict: "A_VERIFIER", confidence };
  }
  if (!ctx.sufficient || ctx.kind === "sender") return { verdict: "INCONCLUSIF", confidence: "FAIBLE" };

  // Absence de signal : la confiance ne dépasse jamais « moyenne »
  let confidence: Confidence = "FAIBLE";
  if ((ctx.kind === "message" || ctx.kind === "image") && ctx.textLength >= 200) confidence = "MOYENNE";
  if (ctx.kind === "url" && ctx.reputationChecked) confidence = "MOYENNE";
  return { verdict: "AUCUN_SIGNAL_EVIDENT", confidence };
}

function buildSummary(verdict: Verdict, signals: Signal[], insufficientReason?: string): string {
  const ranked = [...signals]
    .filter((s) => s.type !== "organisme_mentionne")
    .sort((a, b) => SEVERITY_WEIGHT[b.severity] - SEVERITY_WEIGHT[a.severity]);
  const top = ranked.slice(0, 3).map((s) => s.title.charAt(0).toLowerCase() + s.title.slice(1));
  switch (verdict) {
    case "TRES_SUSPECT":
      return `Ce contenu réunit plusieurs signes typiques des tentatives de fraude (${top.join(" ; ")}). Ne cliquez pas, ne répondez pas et ne transmettez aucune information avant d'avoir vérifié par un canal officiel.`;
    case "A_VERIFIER":
      return `Ce contenu présente au moins un élément qui mérite une vérification (${top.join(" ; ")}). Avant d'agir, vérifiez auprès de l'organisation par un canal que vous trouvez vous-même.`;
    case "AUCUN_SIGNAL_EVIDENT":
      return NO_SIGNAL_DISCLAIMER;
    case "INCONCLUSIF":
    default:
      return `Impossible à déterminer avec les informations disponibles. ${insufficientReason ?? ""}`.trim();
  }
}

export function buildSafeSteps(verdict: Verdict, signals: Signal[]): string[] {
  const has = (t: Signal["type"]) => signals.some((s) => s.type === t);
  const steps: string[] = [];
  if (verdict === "TRES_SUSPECT" || verdict === "A_VERIFIER") {
    steps.push("Ne cliquez pas sur le lien et ne répondez pas au message tant que vous n'avez pas vérifié.");
  }
  steps.push("Vérifiez en passant par le site ou l'application officielle de l'organisme, en saisissant vous-même l'adresse ou en utilisant vos favoris.");
  steps.push("Contactez l'organisme via un numéro ou un canal trouvé indépendamment (carte bancaire, contrat, courrier, site officiel), jamais via les coordonnées du message.");
  steps.push("Ne communiquez jamais un code reçu par SMS, un mot de passe ou vos coordonnées bancaires, même à une personne qui se présente comme votre banque ou un agent public.");
  if (has("paiement_inhabituel")) steps.push("Ne payez jamais par carte cadeau, coupon prépayé ou cryptoactif à la demande d'une personne ou d'un prétendu organisme.");
  if (has("acces_distance")) steps.push("N'installez aucun logiciel de contrôle à distance à la demande de quelqu'un qui vous a contacté.");
  if (has("usurpation_proche")) steps.push("Appelez votre proche sur son numéro habituel (celui que vous connaissez) avant toute action.");
  if (has("lien_raccourci")) steps.push("Ne suivez pas un lien raccourci dont vous ne pouvez pas vérifier la destination.");
  if (has("fichier_executable") || has("telechargement")) steps.push("N'ouvrez pas le fichier et n'installez pas d'application à partir d'un lien reçu par message.");
  if (has("numero_surtaxe") || has("numero_international")) steps.push("Ne rappelez pas un numéro inconnu indiqué dans un message inattendu.");
  if (verdict === "AUCUN_SIGNAL_EVIDENT") steps.unshift("Restez attentif : si le message vous demande d'agir (payer, vous connecter, rappeler), vérifiez d'abord par un canal officiel.");
  if (verdict === "INCONCLUSIF") steps.unshift("Si vous avez un doute, ne donnez suite qu'après avoir vérifié auprès de l'organisation par un canal officiel.");
  return steps;
}

/** Analyse locale complète, sans aucun appel externe. */
export function analyzeLocal(input: AnalysisInput, options: LocalAnalysisOptions = {}): AnalysisResult {
  const now = options.now ?? new Date();
  let assembled: Assembled;

  if (input.kind === "url") {
    const a = analyzeUrl(input.url ?? "");
    assembled = {
      signals: a.signals,
      urls: a.info ? [a.info] : [],
      notes: a.notes,
      limitations: ["L'adresse n'a pas été ouverte : le contenu de la page n'a pas été examiné."],
      sufficient: a.parsed.ok,
      insufficientReason: a.parsed.ok ? undefined : `L'adresse n'a pas pu être analysée : ${a.parsed.reason}`,
      textLength: (input.url ?? "").length,
    };
    if (a.parsed.ok && input.claimedOrg) {
      const org = findOrganisationByName(input.claimedOrg);
      const reg = a.info?.registrableDomain;
      if (org && reg && !org.domains.includes(reg) && !a.signals.some((s) => s.type === "domaine_ressemblant" || s.type === "lien_raccourci")) {
        assembled.signals.push({
          type: "incoherence_expediteur_lien",
          title: "Le lien ne correspond pas à l'organisation annoncée",
          evidence: `Organisation annoncée : ${org.name} — domaine du lien : ${reg}`,
          explanation: `${reg} ne fait pas partie des domaines habituellement utilisés par ${org.name} (liste indicative).`,
          severity: "forte",
          source: "contenu fourni",
          detector: "regles",
        });
      }
    }
  } else if (input.kind === "sender") {
    const s = analyzeSender(input.sender ?? "", input.claimedOrg);
    assembled = {
      signals: s.signals,
      urls: [],
      notes: s.notes,
      limitations: s.limitations,
      sufficient: s.valid,
      insufficientReason: s.valid
        ? "Un numéro ou une adresse seuls ne permettent pas de conclure. Analysez aussi le contenu du message si vous l'avez."
        : "Le numéro ou l'adresse saisis ne sont pas dans un format reconnu.",
      textLength: (input.sender ?? "").length,
    };
  } else {
    assembled = analyzeMessage(input.text ?? "", input.sender, input.claimedOrg);
  }

  const signals = dedupe(assembled.signals);
  const external: ExternalCheckStatus = { reputation: "non_demande", ai: "non_demande" };
  const { verdict, confidence } = decide(signals, {
    kind: input.kind,
    sufficient: assembled.sufficient,
    textLength: assembled.textLength,
    reputationChecked: false,
  });

  const limitations = [
    "Analyse automatique par règles : elle peut manquer une fraude bien rédigée ou signaler à tort un message légitime.",
    ...assembled.limitations,
    NO_REPUTATION_NOTICE,
  ];
  if (options.fromOcr) limitations.push("Le texte provient d'une reconnaissance automatique (OCR) et peut contenir des erreurs.");
  if (options.fromQr) limitations.push("L'adresse provient d'un QR code. Un QR code peut être recouvert par un faux autocollant : vérifiez qu'il n'a pas été collé par-dessus l'original.");

  return {
    verdict,
    confidence,
    summary: buildSummary(verdict, signals, assembled.insufficientReason),
    signals: sortSignals(signals),
    safeSteps: buildSafeSteps(verdict, signals),
    limitations: [...new Set(limitations)],
    sources: [],
    urls: assembled.urls,
    inputKind: input.kind,
    analyzedAt: now.toISOString(),
    external,
    notes: [...new Set(assembled.notes)],
  };
}

export function sortSignals(signals: Signal[]): Signal[] {
  return [...signals].sort((a, b) => {
    const d = SEVERITY_WEIGHT[b.severity] - SEVERITY_WEIGHT[a.severity];
    if (d) return d;
    if (a.type === "organisme_mentionne") return 1;
    if (b.type === "organisme_mentionne") return -1;
    return 0;
  });
}

/** Recalcule verdict, synthèse et étapes après ajout de signaux externes. */
export function recompute(
  base: AnalysisResult,
  extraSignals: Signal[],
  ctx: { sufficient: boolean; textLength: number; reputationChecked: boolean },
): AnalysisResult {
  const signals = sortSignals(dedupe([...base.signals, ...extraSignals]));
  const { verdict, confidence } = decide(signals, { kind: base.inputKind, ...ctx });
  const insufficient = base.verdict === "INCONCLUSIF" ? base.summary.replace("Impossible à déterminer avec les informations disponibles.", "").trim() : undefined;
  return {
    ...base,
    signals,
    verdict,
    confidence,
    summary: buildSummary(verdict, signals, insufficient),
    safeSteps: buildSafeSteps(verdict, signals),
  };
}

export function isSufficient(result: AnalysisResult): boolean {
  return result.verdict !== "INCONCLUSIF" || result.signals.length > 0;
}
