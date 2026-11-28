/**
 * Repérage d'informations personnelles ou sensibles dans un texte, avant analyse
 * ou avant tout envoi. Fonctionne entièrement en local (navigateur ou serveur).
 * Les détections sont heuristiques : elles peuvent en manquer ou se tromper.
 */

export type SensitiveType =
  | "carte"
  | "iban"
  | "code"
  | "mot_de_passe"
  | "secu"
  | "email"
  | "telephone"
  | "adresse"
  | "nom";

export interface SensitiveFinding {
  type: SensitiveType;
  start: number;
  end: number;
  value: string;
}

export const SENSITIVE_LABELS: Record<SensitiveType, { label: string; mask: string; critical: boolean }> = {
  carte: { label: "Numéro de carte bancaire", mask: "[carte masquée]", critical: true },
  iban: { label: "IBAN / coordonnées bancaires", mask: "[IBAN masqué]", critical: true },
  code: { label: "Code de sécurité ou code reçu", mask: "[code masqué]", critical: true },
  mot_de_passe: { label: "Mot de passe", mask: "[mot de passe masqué]", critical: true },
  secu: { label: "Numéro de sécurité sociale", mask: "[n° sécu masqué]", critical: true },
  email: { label: "Adresse e-mail", mask: "[e-mail masqué]", critical: false },
  telephone: { label: "Numéro de téléphone", mask: "[téléphone masqué]", critical: false },
  adresse: { label: "Adresse postale", mask: "[adresse masquée]", critical: false },
  nom: { label: "Nom ou prénom possible", mask: "[nom masqué]", critical: false },
};

function luhn(digits: string): boolean {
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = digits.charCodeAt(i) - 48;
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

function ibanValid(raw: string): boolean {
  const s = raw.replace(/\s+/g, "").toUpperCase();
  if (s.length < 15 || s.length > 34) return false;
  const rearranged = s.slice(4) + s.slice(0, 4);
  let rem = 0;
  for (const ch of rearranged) {
    const v = /[A-Z]/.test(ch) ? (ch.charCodeAt(0) - 55).toString() : ch;
    for (const d of v) rem = (rem * 10 + Number(d)) % 97;
  }
  return rem === 1;
}

interface Detector {
  type: SensitiveType;
  re: RegExp;
  group?: number;
  validate?: (value: string) => boolean;
}

const NAME_STOPWORDS = new Set(["Client", "Cliente", "Madame", "Monsieur", "Utilisateur", "Utilisatrice", "Abonné", "Abonnée", "Le", "La", "Les", "Vous", "Nous", "Votre", "Mme", "M", "Cher", "Chère"]);

const DETECTORS: Detector[] = [
  { type: "iban", re: /\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]{4}){2,7}(?:[ ]?[A-Z0-9]{1,4})?\b/gi, validate: ibanValid },
  { type: "carte", re: /\b(?:\d[ -]?){12,18}\d\b/g, validate: (v) => {
      const d = v.replace(/\D/g, "");
      return d.length >= 13 && d.length <= 19 && luhn(d);
    } },
  { type: "secu", re: /\b[12][ ]?\d{2}[ ]?(?:0[1-9]|1[0-2]|[2-9]\d)[ ]?(?:\d{2}|2A|2B)[ ]?\d{3}[ ]?\d{3}(?:[ ]?\d{2})?\b/g },
  { type: "mot_de_passe", re: /(?:mot de passe|mdp|password|passwd)\s*(?:est\s*)?[:=]?\s*([^\s,;]{4,64})/gi, group: 1 },
  { type: "code", re: /(?:code|otp|pin|cryptogramme|cvv|cvc)[^\d\n]{0,25}?(\b\d{3,8}\b)/gi, group: 1 },
  { type: "email", re: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,24}\b/gi },
  { type: "telephone", re: /(?:\+|\b00)\d{1,3}[ .-]?(?:\(0\)[ .-]?)?\d(?:[ .-]?\d{2}){4}\b|\b0\d(?:[ .-]?\d{2}){4}\b|\+\d{1,3}(?:[ .-]?\d{2,4}){3,5}\b/g },
  { type: "adresse", re: /\b\d{1,4}(?:\s?(?:bis|ter))?,?\s+(?:rue|avenue|av\.|boulevard|bd|chemin|all[ée]e|impasse|place|route|quai|cours|square)\s+[^\n,.;]{2,40}/gi },
  { type: "nom", re: /\b(?:Bonjour|Bonsoir|Madame|Monsieur|Mme|M\.|Cher|Chère|Salut|Coucou)\s+((?:[A-ZÉÈÀÂÎÔ][a-zéèêëàâîïôöûüç'-]+|[A-ZÉÈÀÂÎÔ]{2,})(?:\s+(?:[A-ZÉÈÀÂÎÔ][a-zéèêëàâîïôöûüç'-]+|[A-ZÉÈÀÂÎÔ]{2,}))?)/g, group: 1,
    validate: (v) => !NAME_STOPWORDS.has(v.split(/\s+/)[0]) },
];

export function detectSensitive(text: string): SensitiveFinding[] {
  const findings: SensitiveFinding[] = [];
  const overlaps = (s: number, e: number) => findings.some((f) => s < f.end && e > f.start);
  for (const d of DETECTORS) {
    d.re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = d.re.exec(text))) {
      const value = d.group ? m[d.group] : m[0];
      if (!value) continue;
      const start = d.group ? m.index + m[0].lastIndexOf(value) : m.index;
      const end = start + value.length;
      if (d.validate && !d.validate(value)) continue;
      if (overlaps(start, end)) continue;
      findings.push({ type: d.type, start, end, value });
      if (m[0].length === 0) d.re.lastIndex++;
    }
  }
  return findings.sort((a, b) => a.start - b.start);
}

/** Remplace les informations détectées (éventuellement filtrées par type) par un libellé neutre. */
export function maskSensitive(text: string, types?: SensitiveType[], findings = detectSensitive(text)): string {
  const selected = findings.filter((f) => !types || types.includes(f.type));
  let out = "";
  let cursor = 0;
  for (const f of selected) {
    out += text.slice(cursor, f.start) + SENSITIVE_LABELS[f.type].mask;
    cursor = f.end;
  }
  return out + text.slice(cursor);
}

export function summarizeFindings(findings: SensitiveFinding[]): { type: SensitiveType; label: string; count: number; critical: boolean }[] {
  const map = new Map<SensitiveType, number>();
  for (const f of findings) map.set(f.type, (map.get(f.type) ?? 0) + 1);
  return [...map.entries()].map(([type, count]) => ({ type, count, label: SENSITIVE_LABELS[type].label, critical: SENSITIVE_LABELS[type].critical }));
}

/**
 * Expurgation stricte pour un signalement : masque toutes les informations
 * détectées et réduit chaque adresse web à son seul nom d'hôte (les chemins et
 * paramètres peuvent contenir des identifiants personnels).
 */
export function redactForReport(text: string): string {
  let out = maskSensitive(text);
  out = out.replace(/\b((?:https?:\/\/)?(?:www\.)?[a-z0-9.-]+\.[a-z]{2,24})([/?#][^\s]*)/gi, (_m, host: string) => `${host}/[…]`);
  return out;
}
