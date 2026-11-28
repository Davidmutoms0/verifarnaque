/**
 * Utilitaires de normalisation de texte.
 * `fold` conserve exactement la longueur de la chaîne (1 caractère -> 1 caractère),
 * ce qui permet de retrouver l'extrait original à partir d'une correspondance.
 */

const DIACRITICS = /[\u0300-\u036f]/g;

export function fold(input: string): string {
  let out = "";
  for (const ch of input) {
    // Les caractères hors BMP (emoji) occupent 2 unités : on conserve la longueur.
    if (ch.length > 1) {
      out += " ".repeat(ch.length);
      continue;
    }
    let c = ch.normalize("NFD").replace(DIACRITICS, "").toLowerCase();
    if (ch === "\u2019" || ch === "\u2018" || ch === "`" || ch === "\u00b4") c = "'";
    else if (ch === "\u00a0" || ch === "\u202f") c = " ";
    else if (ch === "\u0153") c = "o"; // œ
    else if (ch === "\u00e6") c = "a"; // æ
    out += c.length === 1 ? c : c.length === 0 ? " " : c[0];
  }
  return out;
}

/** Extrait lisible autour d'une correspondance, sans dépasser `max` caractères. */
export function excerpt(text: string, start: number, end: number, max = 110): string {
  const matchLen = end - start;
  if (matchLen >= max) return clean(text.slice(start, start + max)) + "…";
  const room = Math.floor((max - matchLen) / 2);
  let s = Math.max(0, start - room);
  let e = Math.min(text.length, end + room);
  // Évite de couper un mot en deux
  if (s > 0) {
    const sp = text.lastIndexOf(" ", start);
    if (sp > s - 15 && sp >= 0 && sp < start) s = sp + 1;
  }
  if (e < text.length) {
    const sp = text.indexOf(" ", end);
    if (sp !== -1 && sp < e + 15) e = sp;
  }
  return (s > 0 ? "…" : "") + clean(text.slice(s, e)) + (e < text.length ? "…" : "");
}

function clean(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

export function truncate(s: string, max = 120): string {
  return s.length > max ? s.slice(0, max - 1) + "…" : s;
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

/** Remplace les substitutions visuelles fréquentes (0→o, 1→l, rn→m…) pour comparer des noms de domaine. */
export function deconfuse(label: string): string {
  return label
    .toLowerCase()
    .replace(/rn/g, "m")
    .replace(/vv/g, "w")
    .replace(/0/g, "o")
    .replace(/[1!|]/g, "l")
    .replace(/3/g, "e")
    .replace(/4/g, "a")
    .replace(/5/g, "s")
    .replace(/7/g, "t")
    .replace(/8/g, "b")
    .replace(/-/g, "");
}

export function countWords(text: string): number {
  return (text.trim().match(/[\p{L}\p{N}]+/gu) || []).length;
}
