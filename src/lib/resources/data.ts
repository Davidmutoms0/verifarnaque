/**
 * Ressources d'aide officielles par pays.
 *
 * RÈGLE : chaque ressource a été vérifiée manuellement sur la page source indiquée,
 * à la date `lastVerified`. Ne jamais ajouter de ressource, de numéro ou d'adresse
 * sans l'avoir vérifié sur une source officielle, et mettre à jour la date.
 * Les numéros de téléphone ne sont affichés que s'ils figurent sur la source.
 */

export type SituationId = "ouvert" | "mot_de_passe" | "code_sms" | "banque" | "fichier" | "donnees_perso";

export type ResourceTopic = "assistance" | "signaler_sms" | "signaler_email" | "signaler_site" | "banque" | "conseil" | "victimes";

export interface OfficialResource {
  id: string;
  name: string;
  description: string;
  url: string;
  phone?: { number: string; details: string };
  email?: string;
  topics: ResourceTopic[];
  situations: SituationId[] | "toutes";
  sourceName: string;
  sourceUrl: string;
  lastVerified: string; // AAAA-MM-JJ
}

export interface CountryResources {
  code: string;
  name: string;
  emergency?: { text: string; sourceUrl: string; lastVerified: string };
  resources: OfficialResource[];
}

const VERIFIED = "2026-11-27";

const CYBERMALVEILLANCE_PHISHING = "https://www.cybermalveillance.gouv.fr/tous-nos-contenus/fiches-reflexes/hameconnage-phishing";

export const COUNTRY_RESOURCES: CountryResources[] = [
  {
    code: "FR",
    name: "France",
    emergency: {
      text: "En cas d'urgence, appelez le 17 ou le 112, ou envoyez un SMS au 114 en cas de difficulté à parler ou entendre.",
      sourceUrl: "https://www.17cyber.gouv.fr/",
      lastVerified: VERIFIED,
    },
    resources: [
      {
        id: "fr-17cyber",
        name: "17Cyber",
        description: "Assistance en ligne pour les victimes de cybermalveillance : diagnostic de votre situation et recommandations. Service proposé par la Police nationale, la Gendarmerie nationale et Cybermalveillance.gouv.fr.",
        url: "https://www.17cyber.gouv.fr/",
        topics: ["assistance"],
        situations: "toutes",
        sourceName: "17cyber.gouv.fr",
        sourceUrl: "https://www.17cyber.gouv.fr/",
        lastVerified: VERIFIED,
      },
      {
        id: "fr-cybermalveillance-phishing",
        name: "Cybermalveillance.gouv.fr — Hameçonnage, que faire ?",
        description: "Fiche réflexe officielle : reconnaître l'hameçonnage et les démarches si vous avez transmis des informations.",
        url: CYBERMALVEILLANCE_PHISHING,
        topics: ["conseil"],
        situations: "toutes",
        sourceName: "Cybermalveillance.gouv.fr",
        sourceUrl: CYBERMALVEILLANCE_PHISHING,
        lastVerified: VERIFIED,
      },
      {
        id: "fr-33700",
        name: "33700 — SMS et appels indésirables",
        description: "Plateforme de signalement des SMS et appels indésirables. Vous pouvez aussi transférer un SMS suspect par SMS au 33700 (service gratuit).",
        url: "https://www.33700.fr/",
        phone: { number: "33700", details: "par SMS, service gratuit" },
        topics: ["signaler_sms"],
        situations: ["ouvert", "code_sms", "mot_de_passe", "banque", "fichier", "donnees_perso"],
        sourceName: "Cybermalveillance.gouv.fr (fiche hameçonnage) et 33700.fr",
        sourceUrl: CYBERMALVEILLANCE_PHISHING,
        lastVerified: VERIFIED,
      },
      {
        id: "fr-signal-spam",
        name: "Signal Spam",
        description: "Signalement des courriels douteux (spam, hameçonnage).",
        url: "https://www.signal-spam.fr/",
        topics: ["signaler_email"],
        situations: ["ouvert", "mot_de_passe", "donnees_perso"],
        sourceName: "Cybermalveillance.gouv.fr (fiche hameçonnage)",
        sourceUrl: CYBERMALVEILLANCE_PHISHING,
        lastVerified: VERIFIED,
      },
      {
        id: "fr-phishing-initiative",
        name: "Phishing Initiative",
        description: "Signalement de l'adresse d'un site d'hameçonnage pour le faire bloquer.",
        url: "https://phishing-initiative.fr/contrib/",
        topics: ["signaler_site"],
        situations: ["ouvert", "mot_de_passe", "banque"],
        sourceName: "Cybermalveillance.gouv.fr (fiche hameçonnage)",
        sourceUrl: CYBERMALVEILLANCE_PHISHING,
        lastVerified: VERIFIED,
      },
      {
        id: "fr-info-escroqueries",
        name: "Info Escroqueries (ministère de l'Intérieur)",
        description: "Conseils pour vos démarches en cas d'escroquerie.",
        url: "https://www.police-nationale.interieur.gouv.fr/actualite/info-escroqueries-plate-forme-pour-signaler-escroqueries-sur-internet",
        phone: { number: "0 805 805 817", details: "appel et service gratuits, du lundi au vendredi de 9h à 18h30" },
        topics: ["conseil"],
        situations: ["banque", "donnees_perso", "code_sms", "fichier"],
        sourceName: "Cybermalveillance.gouv.fr (fiche hameçonnage)",
        sourceUrl: CYBERMALVEILLANCE_PHISHING,
        lastVerified: VERIFIED,
      },
      {
        id: "fr-perceval",
        name: "Fraude à la carte bancaire (Perceval) — Service Public",
        description: "Démarches en cas de paiement frauduleux avec votre carte : faire opposition au plus vite, puis signaler la fraude en ligne (démarche « Perceval »).",
        url: "https://www.service-public.gouv.fr/particuliers/vosdroits/F31324",
        topics: ["banque"],
        situations: ["banque", "code_sms"],
        sourceName: "Service-public.gouv.fr",
        sourceUrl: "https://www.service-public.gouv.fr/particuliers/vosdroits/F31324",
        lastVerified: VERIFIED,
      },
      {
        id: "fr-internet-signalement",
        name: "Signalement d'escroquerie en ligne (internet-signalement.gouv.fr)",
        description: "Signalement d'une escroquerie en ligne ou d'un contenu illicite sur Internet.",
        url: "https://www.internet-signalement.gouv.fr/",
        topics: ["signaler_site"],
        situations: ["banque", "donnees_perso"],
        sourceName: "17cyber.gouv.fr",
        sourceUrl: "https://www.17cyber.gouv.fr/",
        lastVerified: VERIFIED,
      },
      {
        id: "fr-arnaques-internet",
        name: "Arnaques sur internet — Service Public",
        description: "Guide officiel des démarches selon votre situation (piratage de compte, message frauduleux, dépôt de plainte…).",
        url: "https://www.service-public.gouv.fr/particuliers/vosdroits/N31138",
        topics: ["conseil"],
        situations: "toutes",
        sourceName: "Service-public.gouv.fr",
        sourceUrl: "https://www.service-public.gouv.fr/particuliers/vosdroits/N31138",
        lastVerified: VERIFIED,
      },
      {
        id: "fr-france-victimes",
        name: "France Victimes",
        description: "Numéro d'aide aux victimes du ministère de la Justice : accompagnement gratuit, notamment pour les démarches de plainte.",
        url: "https://www.france-victimes.fr/",
        phone: { number: "116 006", details: "appel et service gratuits, 7 jours sur 7 de 9h à 19h" },
        topics: ["victimes"],
        situations: ["banque", "donnees_perso"],
        sourceName: "Cybermalveillance.gouv.fr (fiche hameçonnage)",
        sourceUrl: CYBERMALVEILLANCE_PHISHING,
        lastVerified: VERIFIED,
      },
    ],
  },
  {
    code: "BE",
    name: "Belgique",
    resources: [
      {
        id: "be-safeonweb",
        name: "Safeonweb (Centre pour la Cybersécurité Belgique)",
        description: "Conseils officiels et aide en cas d'arnaque en ligne.",
        url: "https://safeonweb.be/fr/au-secours",
        topics: ["assistance", "conseil"],
        situations: "toutes",
        sourceName: "safeonweb.be",
        sourceUrl: "https://safeonweb.be/fr/au-secours",
        lastVerified: VERIFIED,
      },
      {
        id: "be-suspect",
        name: "Transférer un message suspect à Safeonweb",
        description: "Transférez le message suspect (e-mail) à l'adresse indiquée par Safeonweb.",
        url: "https://safeonweb.be/fr/au-secours-jai-clique-sur-un-faux-lien",
        email: "suspect@safeonweb.be",
        topics: ["signaler_email"],
        situations: "toutes",
        sourceName: "safeonweb.be — « Au secours ! J'ai cliqué sur un faux lien »",
        sourceUrl: "https://safeonweb.be/fr/au-secours-jai-clique-sur-un-faux-lien",
        lastVerified: VERIFIED,
      },
      {
        id: "be-cardstop",
        name: "Card Stop",
        description: "Blocage de carte si vous avez communiqué vos coordonnées bancaires ou de carte de crédit. Contactez aussi votre banque.",
        url: "https://www.cardstop.be/fr/home.html",
        phone: { number: "078 170 170", details: "+32 78 170 170 depuis l'étranger" },
        topics: ["banque"],
        situations: ["banque", "code_sms"],
        sourceName: "safeonweb.be — « Au secours ! J'ai cliqué sur un faux lien »",
        sourceUrl: "https://safeonweb.be/fr/au-secours-jai-clique-sur-un-faux-lien",
        lastVerified: VERIFIED,
      },
    ],
  },
  {
    code: "CH",
    name: "Suisse",
    emergency: {
      text: "En cas d'urgence aiguë, contactez le numéro d'urgence de la police : 112 ou 117.",
      sourceUrl: "https://www.bacs.admin.ch/fr/annoncez-a-l-ofcs",
      lastVerified: VERIFIED,
    },
    resources: [
      {
        id: "ch-ofcs",
        name: "Office fédéral de la cybersécurité (OFCS)",
        description: "Centre de compétences de la Confédération en matière de cybersécurité ; informations et alertes pour la population.",
        url: "https://www.bacs.admin.ch/fr",
        topics: ["conseil"],
        situations: "toutes",
        sourceName: "bacs.admin.ch",
        sourceUrl: "https://www.bacs.admin.ch/fr",
        lastVerified: VERIFIED,
      },
      {
        id: "ch-ofcs-report",
        name: "Annoncer un cyberincident à l'OFCS",
        description: "Déclaration volontaire : après quelques questions, une première évaluation automatisée avec les mesures à prendre (les annonces ne sont pas traitées 24 h sur 24).",
        url: "https://www.bacs.admin.ch/fr/annoncez-a-l-ofcs",
        topics: ["signaler_site", "signaler_email", "signaler_sms"],
        situations: "toutes",
        sourceName: "bacs.admin.ch — « Annoncez à l'OFCS »",
        sourceUrl: "https://www.bacs.admin.ch/fr/annoncez-a-l-ofcs",
        lastVerified: VERIFIED,
      },
    ],
  },
  {
    code: "CA",
    name: "Canada",
    resources: [
      {
        id: "ca-cafc",
        name: "Centre antifraude du Canada",
        description: "Informations sur les fraudes et marche à suivre si vous êtes victime.",
        url: "https://antifraudcentre-centreantifraude.ca/index-fra.htm",
        topics: ["conseil"],
        situations: "toutes",
        sourceName: "antifraudcentre-centreantifraude.ca",
        sourceUrl: "https://antifraudcentre-centreantifraude.ca/index-fra.htm",
        lastVerified: VERIFIED,
      },
      {
        id: "ca-cafc-report",
        name: "Signaler une fraude ou un cybercrime",
        description: "Signalement en ligne (possible de façon anonyme) ou par téléphone. Si vous êtes victime, communiquez aussi avec votre service de police local.",
        url: "https://antifraudcentre-centreantifraude.ca/report-signalez-fra.htm",
        phone: { number: "1-888-495-8501", details: "sans frais, du lundi au vendredi de 10 h à 16 h 45 (heure de l'Est)" },
        topics: ["signaler_site", "signaler_email", "signaler_sms"],
        situations: "toutes",
        sourceName: "Centre antifraude du Canada — « Signaler les cas de fraude »",
        sourceUrl: "https://antifraudcentre-centreantifraude.ca/report-signalez-fra.htm",
        lastVerified: VERIFIED,
      },
    ],
  },
];

export function getCountry(code: string | null | undefined): CountryResources | null {
  if (!code) return null;
  return COUNTRY_RESOURCES.find((c) => c.code === code) ?? null;
}

export function resourcesFor(code: string | null | undefined, situation?: SituationId): OfficialResource[] {
  const c = getCountry(code);
  if (!c) return [];
  if (!situation) return c.resources;
  return c.resources.filter((r) => r.situations === "toutes" || r.situations.includes(situation));
}

export function formatDateFr(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const months = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  return `${d} ${months[m - 1]} ${y}`;
}
