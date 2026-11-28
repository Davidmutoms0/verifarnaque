/**
 * Analyse STRUCTURELLE d'une adresse web.
 *
 * Garantie de sécurité : ce module ne fait AUCUNE requête réseau. Il ne visite pas,
 * ne résout pas et ne précharge pas l'adresse. Il se contente d'analyser la chaîne
 * de caractères (via l'API URL et la Public Suffix List embarquée par `tldts`).
 */
import { parse as parseDomain } from "tldts";
import type { Signal, UrlInfo } from "../types";
import { deconfuse, levenshtein, truncate } from "../normalize";
import {
  KNOWN_ORGANISATIONS,
  LOW_TRUST_TLDS,
  RESERVED_DEMO_SUFFIXES,
  RISKY_FILE_EXTENSIONS,
  URL_SHORTENERS,
  type KnownOrganisation,
} from "../data/reference-lists";

export interface ParsedUrl {
  ok: true;
  raw: string;
  url: URL;
  hostname: string;
  registrableDomain: string | null;
  domainLabel: string | null; // ex. "ameli-remboursement" pour ameli-remboursement.xyz
  subdomain: string;
  tld: string | null;
  isIp: boolean;
  schemeProvided: boolean;
}

export interface UrlParseError {
  ok: false;
  raw: string;
  reason: string;
  dangerous?: boolean;
}

export interface UrlAnalysis {
  parsed: ParsedUrl | UrlParseError;
  info: UrlInfo | null;
  signals: Signal[];
  notes: string[];
  matchedOrganisation: KnownOrganisation | null;
}

const TRAILING_PUNCT = /[)\]}>.,;:!?»"'’]+$/;

export function parseUrl(input: string): ParsedUrl | UrlParseError {
  const raw = input.trim().replace(TRAILING_PUNCT, "");
  if (!raw) return { ok: false, raw, reason: "Adresse vide." };
  if (/\s/.test(raw)) return { ok: false, raw, reason: "L'adresse contient des espaces." };

  if (/^(javascript|data|vbscript|file|blob):/i.test(raw)) {
    return { ok: false, raw, dangerous: true, reason: "Ce type d'adresse peut exécuter du code ou afficher un contenu caché : ce n'est pas une adresse de site web classique." };
  }
  const schemeMatch = raw.match(/^([a-z][a-z0-9+.-]*):\/\//i);
  let candidate = raw;
  let schemeProvided = true;
  if (schemeMatch) {
    const scheme = schemeMatch[1].toLowerCase();
    if (scheme !== "http" && scheme !== "https") {
      return { ok: false, raw, reason: `Le type d'adresse « ${scheme}:// » n'est pas une adresse web classique.` };
    }
  } else {
    candidate = "http://" + raw;
    schemeProvided = false;
  }

  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return { ok: false, raw, reason: "Le format de l'adresse n'est pas reconnu." };
  }
  const hostname = url.hostname.replace(/\.$/, "").toLowerCase();
  if (!hostname || (!hostname.includes(".") && !/^\[.*\]$/.test(hostname))) {
    return { ok: false, raw, reason: "Le nom de domaine est incomplet." };
  }
  const info = parseDomain(hostname, { allowPrivateDomains: false });
  const isIp = Boolean(info.isIp) || /^\[.*\]$/.test(hostname);
  if (!isIp && !info.isIcann && !isReserved(hostname)) {
    return { ok: false, raw, reason: "L'extension du nom de domaine n'est pas reconnue." };
  }
  return {
    ok: true,
    raw,
    url,
    hostname,
    registrableDomain: isIp ? null : info.domain ?? (isReserved(hostname) ? hostname : null),
    domainLabel: isIp ? null : info.domainWithoutSuffix ?? hostname.split(".")[0],
    subdomain: info.subdomain ?? "",
    tld: info.publicSuffix ?? null,
    isIp,
    schemeProvided,
  };
}

export function isReserved(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return RESERVED_DEMO_SUFFIXES.some((s) => h === s || h.endsWith("." + s));
}

function domainBelongsTo(org: KnownOrganisation, registrable: string | null): boolean {
  if (!registrable) return false;
  return org.domains.includes(registrable);
}

export function findOrganisationForDomain(registrable: string | null): KnownOrganisation | null {
  if (!registrable) return null;
  return KNOWN_ORGANISATIONS.find((o) => o.domains.includes(registrable)) ?? null;
}

function sig(partial: Omit<Signal, "source" | "detector">): Signal {
  return { ...partial, source: "contenu fourni", detector: "regles" };
}

/** Détecte une ressemblance avec une organisation connue (sans jamais en déduire la légitimité). */
function lookalikeSignals(p: ParsedUrl, display: string): Signal[] {
  const out: Signal[] = [];
  if (!p.registrableDomain || !p.domainLabel) return out;
  const label = p.domainLabel.toLowerCase();
  const labelFlat = label.replace(/-/g, "");
  const sub = p.subdomain.toLowerCase();
  const path = (p.url.pathname + p.url.search).toLowerCase();

  for (const org of KNOWN_ORGANISATIONS) {
    if (domainBelongsTo(org, p.registrableDomain)) continue;
    const labels = org.lookalikeLabels ?? [];
    for (const brand of labels) {
      const b = brand.replace(/-/g, "");
      if (labelFlat.includes(b)) {
        out.push(
          sig({
            type: "domaine_ressemblant",
            title: "Nom de domaine qui imite une organisation connue",
            evidence: `Domaine principal : ${p.registrableDomain}`,
            explanation: `Le nom de domaine contient « ${brand} », mais ${p.registrableDomain} ne fait pas partie des domaines habituellement utilisés par ${org.name} (liste indicative). Les fraudeurs ajoutent souvent un mot (« securite », « remboursement »…) au nom d'une marque pour tromper.`,
            severity: "forte",
          }),
        );
        return out;
      }
      if (b.length >= 5) {
        const d = deconfuse(labelFlat);
        const dist = levenshtein(d, b);
        // Comparaison aussi mot par mot (« amaz0n-support ») et après remplacement
        // des caractères trompeurs (0→o, 1→l…) dans le nom complet.
        const tokenClose = label.split("-").some((t) => {
          const dt = deconfuse(t);
          const td = levenshtein(dt, b);
          return t !== b && (dt === b || td === 1 || (td === 2 && b.length >= 8));
        });
        if (d === b || dist === 1 || (dist === 2 && b.length >= 8) || tokenClose || d.includes(b)) {
          out.push(
            sig({
              type: "domaine_ressemblant",
              title: "Nom de domaine très proche d'une organisation connue",
              evidence: `Domaine principal : ${p.registrableDomain}`,
              explanation: `« ${p.domainLabel} » ressemble à « ${brand} » (${org.name}) à un ou deux caractères près. C'est une technique fréquente pour faire passer un faux site pour le vrai.`,
              severity: "forte",
            }),
          );
          return out;
        }
      }
      if (sub && sub.split(/[.-]/).some((t) => t === b || (b.length >= 5 && t.length >= 4 && (deconfuse(t) === b || levenshtein(deconfuse(t), b) === 1)))) {
        out.push(
          sig({
            type: "domaine_ressemblant",
            title: "Nom d'organisation placé avant le vrai domaine",
            evidence: display,
            explanation: `« ${brand} » apparaît au début de l'adresse, mais le domaine réellement visité serait ${p.registrableDomain}. Seule la partie située juste avant l'extension (.fr, .com…) indique le site réel.`,
            severity: "forte",
          }),
        );
        return out;
      }
      if (path.includes(b)) {
        out.push(
          sig({
            type: "domaine_ressemblant",
            title: "Nom d'organisation présent dans le chemin de l'adresse",
            evidence: display,
            explanation: `« ${brand} » apparaît après le nom de domaine. Cela ne prouve pas que le site appartient à ${org.name} : le site réel serait ${p.registrableDomain}.`,
            severity: "moyenne",
          }),
        );
        return out;
      }
    }
  }

  // Imitation d'un domaine public français (.gouv.fr)
  const h = p.hostname;
  if (/gouv/.test(h) && !h.endsWith(".gouv.fr") && !isReserved(h)) {
    out.push(
      sig({
        type: "domaine_ressemblant",
        title: "Adresse qui imite un site public",
        evidence: `Domaine principal : ${p.registrableDomain}`,
        explanation: "L'adresse contient « gouv » mais ne se termine pas par « .gouv.fr ». En France, les sites de l'administration utilisent en général des adresses se terminant par .gouv.fr (ou des domaines institutionnels connus).",
        severity: "forte",
      }),
    );
  }
  return out;
}

export function analyzeUrl(input: string): UrlAnalysis {
  const parsed = parseUrl(input);
  if (!parsed.ok) {
    const signals: Signal[] = parsed.dangerous
      ? [
          sig({
            type: "url_masquee",
            title: "Adresse capable d'exécuter du code",
            evidence: truncate(parsed.raw, 60),
            explanation: "Les adresses commençant par « javascript: », « data: » ou similaires ne mènent pas à un site web classique et peuvent exécuter du code. Ne les ouvrez pas.",
            severity: "forte",
          }),
        ]
      : [];
    return { parsed, info: null, signals, notes: [parsed.reason], matchedOrganisation: null };
  }
  const p = parsed;
  const signals: Signal[] = [];
  const notes: string[] = [];
  const display = truncate(p.raw, 140);
  const info: UrlInfo = {
    input: truncate(p.raw, 300),
    hostname: p.hostname,
    registrableDomain: p.registrableDomain,
    scheme: p.url.protocol.replace(":", ""),
  };

  // 1. Raccourcisseur
  if (URL_SHORTENERS.has(p.hostname) || (p.registrableDomain && URL_SHORTENERS.has(p.registrableDomain))) {
    signals.push(
      sig({
        type: "lien_raccourci",
        title: "Lien raccourci : destination impossible à vérifier",
        evidence: `Service de raccourcissement : ${p.hostname}`,
        explanation: "Un lien raccourci masque l'adresse réelle du site. VerifArnaque ne l'ouvre pas, donc sa destination ne peut pas être vérifiée. Les raccourcisseurs ont des usages légitimes mais servent aussi à cacher de faux sites.",
        severity: "moyenne",
      }),
    );
  }

  // 2. Adresse IP
  if (p.isIp) {
    signals.push(
      sig({
        type: "adresse_ip",
        title: "Adresse composée de chiffres au lieu d'un nom de site",
        evidence: `Hôte : ${p.hostname}`,
        explanation: "Les sites d'organisations sérieuses utilisent un nom de domaine. Une adresse IP brute dans un message est inhabituelle et empêche d'identifier le propriétaire du site.",
        severity: "forte",
      }),
    );
  }

  // 3. Identifiants dans l'URL (user@host) : masque la vraie destination
  if (p.url.username || p.url.password || /^[a-z]+:\/\/[^/]*@/i.test(p.schemeProvided ? p.raw : "http://" + p.raw)) {
    signals.push(
      sig({
        type: "url_masquee",
        title: "Adresse construite pour cacher la vraie destination",
        evidence: display,
        explanation: `Le symbole « @ » dans une adresse fait ignorer tout ce qui le précède : le site réellement visé serait ${p.hostname}. C'est une technique de dissimulation connue.`,
        severity: "forte",
      }),
    );
  }

  // 4. Caractères trompeurs (punycode / non ASCII)
  const rawHost = (() => {
    const m = (p.schemeProvided ? p.raw : "http://" + p.raw).match(/^[a-z]+:\/\/(?:[^@/]*@)?([^/:?#]+)/i);
    return m ? m[1] : p.hostname;
  })();
  if (p.hostname.split(".").some((l) => l.startsWith("xn--")) || /[^\x00-\x7f]/.test(rawHost)) {
    signals.push(
      sig({
        type: "caracteres_trompeurs",
        title: "Caractères spéciaux pouvant imiter des lettres",
        evidence: `Hôte : ${rawHost}${rawHost !== p.hostname ? ` (forme technique : ${p.hostname})` : ""}`,
        explanation: "Le nom de domaine contient des caractères non latins ou accentués. Certains ressemblent à s'y méprendre à des lettres ordinaires (par exemple un « а » cyrillique au lieu d'un « a »).",
        severity: "moyenne",
      }),
    );
  }

  // 5. Ressemblance avec une organisation connue
  if (!p.isIp) signals.push(...lookalikeSignals(p, display));

  // 6. Fichier à télécharger
  const lastSegment = p.url.pathname.split("/").filter(Boolean).pop() ?? "";
  const ext = lastSegment.includes(".") ? lastSegment.split(".").pop()!.toLowerCase() : "";
  if (ext && RISKY_FILE_EXTENSIONS.has(ext)) {
    signals.push(
      sig({
        type: "fichier_executable",
        title: "Le lien semble mener à un fichier à installer ou ouvrir",
        evidence: `Fichier : ${truncate(lastSegment, 80)}`,
        explanation: `Un fichier « .${ext} » peut installer un programme ou contenir un logiciel malveillant. N'installez jamais une application à partir d'un lien reçu par message : passez par le magasin d'applications officiel.`,
        severity: "forte",
      }),
    );
  }

  // 7. Port non standard
  if (p.url.port && !["80", "443"].includes(p.url.port)) {
    signals.push(
      sig({
        type: "structure_url",
        title: "Port technique inhabituel",
        evidence: `Port : ${p.url.port}`,
        explanation: "L'adresse précise un numéro de port inhabituel. C'est rare pour un site grand public.",
        severity: "moyenne",
      }),
    );
  }

  // 8. Extension de domaine peu courante
  if (p.tld && LOW_TRUST_TLDS.has(p.tld.split(".").pop()!)) {
    signals.push(
      sig({
        type: "extension_domaine",
        title: "Extension de domaine souvent utilisée dans des fraudes",
        evidence: `Extension : .${p.tld}`,
        explanation: "Cette extension est bon marché et fréquemment utilisée pour des sites éphémères. Beaucoup de sites légitimes l'utilisent aussi : ce n'est qu'un indice.",
        severity: "faible",
      }),
    );
  }

  // 9. Structure complexe
  const labels = p.hostname.split(".");
  const hyphens = (p.domainLabel?.match(/-/g) || []).length;
  if (labels.length >= 5 || hyphens >= 3) {
    signals.push(
      sig({
        type: "structure_url",
        title: "Adresse longue ou complexe",
        evidence: `Hôte : ${truncate(p.hostname, 90)}`,
        explanation: "Beaucoup de sous-parties ou de tirets rendent l'adresse difficile à lire. Les fraudeurs s'en servent pour noyer un faux domaine dans un texte qui paraît officiel.",
        severity: "faible",
      }),
    );
  }
  const keywordHit = (p.hostname + p.url.pathname).toLowerCase().match(/(login|signin|verif|verify|secure|securit|update|confirm|account|compte|paiement|payment|remboursement|refund|livraison|colis|suivi|wallet|unlock|debloc)/);
  if (keywordHit && !findOrganisationForDomain(p.registrableDomain)) {
    signals.push(
      sig({
        type: "structure_url",
        title: "Mot incitatif dans l'adresse",
        evidence: `Mot repéré : « ${keywordHit[1]} »`,
        explanation: "Des mots comme « sécurité », « vérification », « remboursement » ou « colis » sont souvent ajoutés aux adresses de faux sites pour inspirer confiance. Ils sont aussi utilisés par des sites légitimes.",
        severity: "faible",
      }),
    );
  }
  if (p.raw.length > 160 || /%[0-9a-f]{2}.*%[0-9a-f]{2}.*%[0-9a-f]{2}/i.test(p.raw)) {
    signals.push(
      sig({
        type: "structure_url",
        title: "Adresse très longue ou encodée",
        evidence: `${p.raw.length} caractères`,
        explanation: "Une adresse très longue ou remplie de codes (%xx) est difficile à vérifier à l'œil nu.",
        severity: "faible",
      }),
    );
  }

  // 10. Connexion non chiffrée (seulement si le protocole est explicitement http)
  if (p.schemeProvided && p.url.protocol === "http:") {
    signals.push(
      sig({
        type: "connexion_non_chiffree",
        title: "Adresse en « http » non sécurisé",
        evidence: "Protocole : http://",
        explanation: "La connexion ne serait pas chiffrée. Attention : l'inverse n'est pas une garantie, la plupart des faux sites utilisent aussi « https » et le cadenas.",
        severity: "faible",
      }),
    );
  }

  // Notes informatives (jamais présentées comme une garantie)
  const org = findOrganisationForDomain(p.registrableDomain);
  if (org) {
    notes.push(
      `Le domaine ${p.registrableDomain} fait partie des domaines habituellement utilisés par ${org.name} selon notre liste indicative. Cela ne garantit pas que ce lien précis est légitime : en cas de doute, ouvrez vous-même le site ou l'application officielle.`,
    );
  }
  if (isReserved(p.hostname)) {
    notes.push("Ce domaine est réservé à la documentation et aux exemples : il ne correspond à aucun site réel.");
  }
  if (p.url.protocol === "https:" && signals.length === 0) {
    notes.push("Le « https » et le cadenas indiquent seulement que la connexion est chiffrée, pas que le site est honnête.");
  }

  return { parsed: p, info, signals, notes, matchedOrganisation: org };
}

/**
 * Extrait les adresses web d'un texte libre (sans jamais les ouvrir).
 * Reconnaît : http(s)://…, www.…, et domaines nus avec une extension reconnue.
 */
export function extractUrls(text: string, max = 10): string[] {
  const found: string[] = [];
  const seen = new Set<string>();
  const re = /(?:https?:\/\/[^\s<>"'«»]+)|(?:\bwww\.[^\s<>"'«»]+)|(?:(?<![@\w.-])(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}(?:\/[^\s<>"'«»]*)?)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) && found.length < max) {
    const candidate = m[0].replace(TRAILING_PUNCT, "");
    // Évite d'extraire le domaine d'une adresse e-mail
    const after = text[m.index + m[0].length];
    if (after === "@") continue;
    const p = parseUrl(candidate);
    if (!p.ok) continue;
    // Domaine nu : on exige une extension ICANN reconnue et un label plausible
    if (!/^https?:\/\//i.test(candidate) && !/^www\./i.test(candidate)) {
      if (p.isIp) continue;
      if (/^\d+([.,]\d+)+$/.test(candidate)) continue; // nombres type 1.250,00
    }
    const key = p.hostname + p.url.pathname;
    if (seen.has(key)) continue;
    seen.add(key);
    found.push(candidate);
  }
  return found;
}
