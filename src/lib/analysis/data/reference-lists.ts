/**
 * Listes de référence utilisées par l'analyse locale.
 *
 * IMPORTANT : ces listes servent uniquement à repérer des incohérences ou des
 * ressemblances. Elles sont indicatives et NON exhaustives : une organisation peut
 * utiliser d'autres domaines légitimes. Elles ne sont jamais présentées à
 * l'utilisateur comme des « liens officiels » et un domaine présent dans la liste
 * n'est jamais présenté comme « sûr ».
 */

export interface KnownOrganisation {
  /** Nom affiché */
  name: string;
  /** Mots-clés (en minuscules, sans accents) permettant de repérer une mention dans un texte */
  keywords: string[];
  /** Domaines enregistrables habituellement utilisés (liste non exhaustive) */
  domains: string[];
  /** Organisme public : ses domaines se terminent normalement par .gouv.fr ou un domaine institutionnel */
  public?: boolean;
  /** Mots-clés suffisamment distinctifs pour la détection de domaines ressemblants */
  lookalikeLabels?: string[];
}

export const KNOWN_ORGANISATIONS: KnownOrganisation[] = [
  { name: "Assurance Maladie (ameli)", keywords: ["ameli", "assurance maladie", "carte vitale", "securite sociale"], domains: ["ameli.fr"], public: true, lookalikeLabels: ["ameli"] },
  { name: "CAF", keywords: ["caf ", "caisse d'allocations familiales", "allocations familiales"], domains: ["caf.fr"], public: true },
  { name: "Impôts (DGFiP)", keywords: ["impots.gouv", "impots", "dgfip", "finances publiques", "remboursement d'impot"], domains: ["impots.gouv.fr"], public: true, lookalikeLabels: ["impots"] },
  { name: "ANTAI (amendes)", keywords: ["antai", "amende", "avis de contravention", "contravention"], domains: ["antai.gouv.fr"], public: true, lookalikeLabels: ["antai"] },
  { name: "Service-Public.fr", keywords: ["service-public", "service public", "servicepublic"], domains: ["service-public.gouv.fr", "service-public.fr"], public: true, lookalikeLabels: ["servicepublic"] },
  { name: "France Rénov' / MaPrimeRénov'", keywords: ["maprimerenov", "ma prime renov", "france renov"], domains: ["maprimerenov.gouv.fr", "france-renov.gouv.fr"], public: true, lookalikeLabels: ["maprimerenov", "francerenov"] },
  { name: "Assurance retraite", keywords: ["assurance retraite", "cnav", "caisse de retraite"], domains: ["lassuranceretraite.fr", "info-retraite.fr"], public: true, lookalikeLabels: ["assuranceretraite", "inforetraite"] },
  { name: "ANTS", keywords: ["ants", "permis de conduire", "carte grise", "certificat d'immatriculation"], domains: ["ants.gouv.fr"], public: true },
  { name: "France Travail", keywords: ["france travail", "pole emploi"], domains: ["francetravail.fr"], public: true, lookalikeLabels: ["francetravail"] },
  { name: "Mon Compte Formation (CPF)", keywords: ["compte formation", "cpf", "moncompteformation"], domains: ["moncompteformation.gouv.fr"], public: true, lookalikeLabels: ["moncompteformation"] },
  { name: "La Poste / Colissimo", keywords: ["la poste", "colissimo"], domains: ["laposte.fr", "colissimo.fr", "laposte.net"], lookalikeLabels: ["laposte", "colissimo"] },
  { name: "Chronopost", keywords: ["chronopost"], domains: ["chronopost.fr"], lookalikeLabels: ["chronopost"] },
  { name: "DHL", keywords: ["dhl"], domains: ["dhl.com", "dhl.fr", "dhl.de"], lookalikeLabels: ["dhl"] },
  { name: "UPS", keywords: [" ups "], domains: ["ups.com"] },
  { name: "Mondial Relay", keywords: ["mondial relay"], domains: ["mondialrelay.fr", "mondialrelay.com"], lookalikeLabels: ["mondialrelay"] },
  { name: "Amazon", keywords: ["amazon"], domains: ["amazon.fr", "amazon.com", "amazon.de", "amazon.co.uk"], lookalikeLabels: ["amazon"] },
  { name: "PayPal", keywords: ["paypal"], domains: ["paypal.com", "paypal.me"], lookalikeLabels: ["paypal"] },
  { name: "Netflix", keywords: ["netflix"], domains: ["netflix.com"], lookalikeLabels: ["netflix"] },
  { name: "Apple", keywords: ["apple", "icloud", "itunes"], domains: ["apple.com", "icloud.com"], lookalikeLabels: ["apple", "icloud"] },
  { name: "Microsoft", keywords: ["microsoft", "outlook", "office 365", "windows"], domains: ["microsoft.com", "live.com", "outlook.com", "office.com"], lookalikeLabels: ["microsoft", "outlook"] },
  { name: "Google", keywords: ["google", "gmail"], domains: ["google.com", "google.fr", "gmail.com"], lookalikeLabels: ["google"] },
  { name: "EDF", keywords: ["edf"], domains: ["edf.fr"] },
  { name: "Orange", keywords: ["orange"], domains: ["orange.fr", "orange.com"] },
  { name: "Leboncoin", keywords: ["leboncoin", "bon coin"], domains: ["leboncoin.fr"], lookalikeLabels: ["leboncoin"] },
  { name: "Vinted", keywords: ["vinted"], domains: ["vinted.fr", "vinted.com"], lookalikeLabels: ["vinted"] },
  { name: "Crédit Agricole", keywords: ["credit agricole"], domains: ["credit-agricole.fr"], lookalikeLabels: ["creditagricole", "credit-agricole"] },
  { name: "Société Générale", keywords: ["societe generale"], domains: ["societegenerale.fr"], lookalikeLabels: ["societegenerale"] },
  { name: "La Banque Postale", keywords: ["banque postale"], domains: ["labanquepostale.fr"], lookalikeLabels: ["labanquepostale"] },
  { name: "LCL", keywords: ["lcl"], domains: ["lcl.fr"] },
  { name: "Caisse d'Épargne", keywords: ["caisse d'epargne", "caisse epargne"], domains: ["caisse-epargne.fr"], lookalikeLabels: ["caisse-epargne", "caisseepargne"] },
  { name: "Crédit Mutuel", keywords: ["credit mutuel"], domains: ["creditmutuel.fr"], lookalikeLabels: ["creditmutuel"] },
  { name: "Hello bank!", keywords: ["hello bank"], domains: ["hellobank.fr"], lookalikeLabels: ["hellobank"] },
  { name: "Boursorama / BoursoBank", keywords: ["boursorama", "boursobank"], domains: ["boursorama.com", "boursobank.com"], lookalikeLabels: ["boursorama", "boursobank"] },
  { name: "Banque Populaire", keywords: ["banque populaire"], domains: ["banquepopulaire.fr"], lookalikeLabels: ["banquepopulaire"] },
];

/** Services de raccourcissement d'adresses courants (liste non exhaustive). */
export const URL_SHORTENERS = new Set([
  "bit.ly", "bitly.com", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly", "cutt.ly",
  "rebrand.ly", "shorturl.at", "tiny.cc", "s.id", "rb.gy", "t.ly", "v.gd", "bl.ink", "short.io",
  "urlz.fr", "lnkd.in", "qrco.de", "shorturl.com", "tr.ee", "u.to", "clck.ru", "x.co", "trib.al",
  "soo.gd", "shor.by", "linktr.ee", "surl.li", "is.gd", "kutt.it", "1url.fr", "goo.su",
]);

/**
 * Extensions de domaine fréquemment associées à des campagnes de fraude dans les
 * observations publiques des acteurs de la sécurité. Elles sont aussi utilisées par
 * des sites légitimes : ce signal reste FAIBLE et n'est jamais décisif à lui seul.
 */
export const LOW_TRUST_TLDS = new Set([
  "xyz", "top", "click", "zip", "mov", "icu", "buzz", "rest", "cfd", "sbs", "cyou", "monster",
  "quest", "lol", "bond", "beauty", "hair", "skin", "makeup", "autos", "boats", "yachts", "mom",
  "work", "support", "gq", "cf", "ml", "tk", "ga", "site", "online", "store", "shop", "live", "fun", "space", "website", "pw", "loan", "win", "bid", "party", "review", "country", "stream", "download", "racing", "cam",
]);

/** Fournisseurs de messagerie gratuite (une organisation sérieuse les utilise rarement pour ses communications officielles). */
export const FREE_MAIL_PROVIDERS = new Set([
  "gmail.com", "googlemail.com", "outlook.com", "outlook.fr", "hotmail.com", "hotmail.fr", "live.com", "live.fr",
  "yahoo.com", "yahoo.fr", "aol.com", "icloud.com", "me.com", "gmx.com", "gmx.fr", "mail.com", "protonmail.com",
  "proton.me", "laposte.net", "orange.fr", "wanadoo.fr", "free.fr", "sfr.fr", "neuf.fr", "yandex.com", "zoho.com",
]);

/** Domaines et extensions réservés à la démonstration (RFC 2606 / RFC 6761). */
export const RESERVED_DEMO_SUFFIXES = ["example", "test", "invalid", "localhost", "example.com", "example.net", "example.org"];

/** Extensions de fichiers pouvant installer ou exécuter un programme. */
export const RISKY_FILE_EXTENSIONS = new Set([
  "apk", "exe", "msi", "scr", "bat", "cmd", "com", "js", "jse", "vbs", "vbe", "ps1", "jar", "dmg", "pkg",
  "iso", "img", "hta", "lnk", "zip", "rar", "7z", "xapk", "appx", "msix",
]);
