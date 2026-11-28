/**
 * Indications prudentes sur un numéro de téléphone ou une adresse e-mail d'expéditeur.
 * Aucun appel, SMS ou e-mail n'est jamais envoyé : seule la chaîne saisie est analysée.
 */
import { parse as parseDomain } from "tldts";
import type { Signal } from "../types";
import { FREE_MAIL_PROVIDERS, KNOWN_ORGANISATIONS, type KnownOrganisation } from "../data/reference-lists";
import { analyzeUrl, isReserved } from "./url";
import { fold } from "../normalize";

export interface SenderAnalysis {
  kind: "phone" | "email" | "unknown";
  normalized: string;
  signals: Signal[];
  notes: string[];
  limitations: string[];
  valid: boolean;
  domain?: string | null;
}

const sig = (p: Omit<Signal, "source" | "detector">): Signal => ({ ...p, source: "contenu fourni", detector: "regles" });

export const SPOOFING_LIMITATION =
  "Un numéro ou une adresse d'expéditeur affichés peuvent être usurpés : ils ne suffisent jamais à confirmer l'identité de la personne qui vous contacte. Même si le numéro affiché est celui de votre banque, raccrochez et rappelez via le numéro figurant sur votre carte ou dans votre application.";

export function findOrganisationByName(name?: string): KnownOrganisation | null {
  if (!name || name.trim().length < 2) return null;
  const folded = fold(name).trim();
  return findOrganisationsInText(folded)[0] ?? KNOWN_ORGANISATIONS.find((o) => fold(o.name).includes(folded)) ?? null;
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Repère les organisations connues mentionnées dans un texte replié (`fold`). */
export function findOrganisationsInText(folded: string): KnownOrganisation[] {
  const t = ` ${folded} `;
  return KNOWN_ORGANISATIONS.filter((o) =>
    o.keywords.some((k) => new RegExp(`(?:^|[^a-z0-9])${escapeRe(k.trim())}(?:[^a-z0-9]|$)`).test(t)),
  );
}

export function analyzeSender(raw: string, claimedOrg?: string): SenderAnalysis {
  const input = raw.trim();
  const org = findOrganisationByName(claimedOrg);
  if (input.includes("@")) return analyzeEmail(input, org, claimedOrg);
  const digits = input.replace(/[\s.\-()/]/g, "");
  if (/^\+?\d{3,15}$/.test(digits)) return analyzePhone(digits, org, claimedOrg);
  return {
    kind: "unknown",
    normalized: input,
    signals: [],
    notes: ["Le format saisi ne ressemble ni à un numéro de téléphone ni à une adresse e-mail."],
    limitations: [SPOOFING_LIMITATION],
    valid: false,
  };
}

function analyzePhone(digits: string, org: KnownOrganisation | null, claimedOrg?: string): SenderAnalysis {
  const signals: Signal[] = [];
  const notes: string[] = [];
  let national = digits;
  let isFrench = false;
  if (digits.startsWith("+33")) {
    national = "0" + digits.slice(3);
    isFrench = true;
  } else if (digits.startsWith("0033")) {
    national = "0" + digits.slice(4);
    isFrench = true;
  } else if (/^0\d{9}$/.test(digits)) {
    isFrench = true;
  }
  const valid = (isFrench && /^0\d{9}$/.test(national)) || /^\+\d{8,15}$/.test(digits) || /^00\d{8,15}$/.test(digits) || /^\d{4,6}$/.test(digits);

  if (isFrench && /^089/.test(national)) {
    signals.push(
      sig({
        type: "numero_surtaxe",
        title: "Numéro à valeur ajoutée (généralement surtaxé)",
        evidence: `Numéro : ${formatFr(national)}`,
        explanation: "Les numéros commençant par 089 sont des numéros à valeur ajoutée, souvent facturés plus cher qu'un appel normal. Méfiez-vous si un message ou un appel inattendu vous incite à rappeler un tel numéro.",
        severity: "moyenne",
      }),
    );
  } else if (isFrench && /^08[12]/.test(national)) {
    notes.push("Les numéros commençant par 081 ou 082 peuvent être facturés au-delà du prix d'un appel normal. Ils sont aussi utilisés par des services légitimes.");
  }

  if (!isFrench && (digits.startsWith("+") || digits.startsWith("00"))) {
    signals.push(
      sig({
        type: "numero_international",
        title: "Numéro étranger",
        evidence: `Indicatif : ${digits.startsWith("+") ? digits.slice(0, 4) : "00" + digits.slice(2, 5)}…`,
        explanation: "Un numéro étranger n'est pas suspect en soi. Mais un appel bref ou un SMS inattendu depuis l'étranger peut viser à vous faire rappeler un numéro coûteux. Ne rappelez pas un numéro inconnu sans vérifier.",
        severity: "faible",
      }),
    );
  }

  if (/^\d{4,6}$/.test(digits)) {
    notes.push("Il s'agit d'un numéro court, souvent utilisé par des entreprises pour envoyer des SMS. Un annuaire inversé des numéros courts (par exemple surmafacture.fr, référencé par la plateforme 33700) permet d'identifier son titulaire.");
  }

  if (isFrench && /^0[67]/.test(national) && (org || claimedOrg)) {
    signals.push(
      sig({
        type: "incoherence_expediteur_lien",
        title: "Organisation annoncée, mais numéro de mobile ordinaire",
        evidence: `${claimedOrg ? `Organisation annoncée : ${claimedOrg} — ` : ""}numéro ${formatFr(national)}`,
        explanation: "Les administrations, banques et grandes entreprises envoient rarement leurs messages depuis un numéro de mobile de particulier (06/07). Cela ne prouve rien, mais justifie une vérification par un canal officiel.",
        severity: "moyenne",
      }),
    );
  }

  return {
    kind: "phone",
    normalized: isFrench ? formatFr(national) : digits,
    signals,
    notes,
    limitations: [SPOOFING_LIMITATION],
    valid,
  };
}

function analyzeEmail(input: string, org: KnownOrganisation | null, claimedOrg?: string): SenderAnalysis {
  const signals: Signal[] = [];
  const notes: string[] = [];
  const m = input.match(/^[^\s@<>"]+@([^\s@<>"]+)$/) || input.match(/<\s*[^\s@<>"]+@([^\s@<>"]+)\s*>/);
  if (!m) {
    return { kind: "email", normalized: input, signals, notes: ["L'adresse e-mail saisie n'est pas dans un format reconnu."], limitations: [SPOOFING_LIMITATION], valid: false };
  }
  const host = m[1].toLowerCase().replace(/\.$/, "");
  const parsed = parseDomain(host);
  const domain = parsed.domain ?? host;
  const valid = Boolean(parsed.isIcann || isReserved(host));

  // Réutilise l'analyse structurelle de domaine (ressemblance, caractères trompeurs…)
  const urlA = analyzeUrl(host);
  for (const s of urlA.signals) {
    if (["domaine_ressemblant", "caracteres_trompeurs", "extension_domaine", "adresse_ip"].includes(s.type)) {
      signals.push({ ...s, explanation: s.explanation.replace("Le nom de domaine", "Le domaine de l'adresse e-mail") });
    }
  }

  const free = FREE_MAIL_PROVIDERS.has(domain) || FREE_MAIL_PROVIDERS.has(host);
  const localPart = input.replace(/^.*</, "").split("@")[0];
  const localOrg = findOrganisationsInText(fold(localPart.replace(/[._+-]/g, " ")))[0] ?? null;
  if (free && !org && !claimedOrg && localOrg) {
    signals.push(
      sig({
        type: "messagerie_gratuite",
        title: "Nom d'organisation dans une adresse de messagerie gratuite",
        evidence: `Adresse : ${truncateAddr(input)}`,
        explanation: `L'adresse évoque ${localOrg.name} mais utilise une messagerie gratuite (${domain}). N'importe qui peut créer une telle adresse ; une organisation sérieuse n'envoie pas ses communications officielles depuis ce type de messagerie.`,
        severity: "forte",
      }),
    );
  } else if (free && (org || claimedOrg)) {
    signals.push(
      sig({
        type: "messagerie_gratuite",
        title: "Organisation annoncée, mais adresse de messagerie gratuite",
        evidence: `${claimedOrg ? `Organisation annoncée : ${claimedOrg} — ` : ""}domaine ${domain}`,
        explanation: "Une banque, une administration ou une grande entreprise n'utilise pas une messagerie gratuite (Gmail, Outlook, Yahoo…) pour ses communications officielles.",
        severity: "forte",
      }),
    );
  } else if (org && !org.domains.includes(domain) && !signals.some((s) => s.type === "domaine_ressemblant")) {
    signals.push(
      sig({
        type: "incoherence_expediteur_lien",
        title: "Domaine de l'expéditeur différent de ceux habituellement utilisés",
        evidence: `Domaine : ${domain} — organisation annoncée : ${org.name}`,
        explanation: `${domain} ne fait pas partie des domaines habituellement utilisés par ${org.name} selon notre liste indicative. Certaines organisations passent par des prestataires d'envoi : vérifiez par un canal officiel.`,
        severity: "moyenne",
      }),
    );
  } else if (free) {
    notes.push("Cette adresse utilise une messagerie gratuite. C'est normal pour un particulier, inhabituel pour une organisation.");
  }

  const local = input.split("@")[0];
  if (/\d{5,}/.test(local) || /^[a-z0-9]{18,}$/i.test(local)) {
    signals.push(
      sig({
        type: "structure_url",
        title: "Adresse d'expéditeur peu lisible",
        evidence: `Partie avant @ : ${local.slice(0, 40)}`,
        explanation: "Une suite de chiffres ou de caractères aléatoires peut indiquer une adresse créée automatiquement pour un envoi en masse.",
        severity: "faible",
      }),
    );
  }

  if (urlA.matchedOrganisation && !free) {
    notes.push(`Le domaine ${domain} fait partie des domaines habituellement utilisés par ${urlA.matchedOrganisation.name} (liste indicative). L'adresse d'expédition peut néanmoins être falsifiée : cela ne confirme pas l'origine du message.`);
  }
  if (isReserved(host)) notes.push("Ce domaine est réservé aux exemples et ne correspond à aucun service réel.");

  return {
    kind: "email",
    normalized: input,
    signals,
    notes,
    limitations: [
      SPOOFING_LIMITATION,
      "L'adresse visible dans votre messagerie peut différer de l'adresse technique réelle de l'expéditeur. VerifArnaque n'analyse que ce que vous avez saisi.",
    ],
    valid,
    domain,
  };
}

function truncateAddr(s: string): string {
  return s.length > 80 ? s.slice(0, 79) + "…" : s;
}

function formatFr(national: string): string {
  return national.replace(/(\d{2})(?=\d)/g, "$1 ").trim();
}
