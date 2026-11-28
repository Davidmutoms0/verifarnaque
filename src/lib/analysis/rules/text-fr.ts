/**
 * Règles d'analyse de texte — langue : français.
 *
 * Les expressions régulières s'appliquent au texte « replié » (minuscules, sans
 * accents, apostrophes normalisées) produit par `fold()`. Pour ajouter une langue,
 * créez un fichier `text-<langue>.ts` exportant un tableau `TextRule[]` et
 * référencez-le dans `rules/index.ts`.
 *
 * Limites connues : ces règles repèrent des formulations typiques. Elles peuvent
 * signaler à tort un message légitime (faux positif) et ne pas repérer une fraude
 * rédigée autrement (faux négatif). Chaque signal reste un indice, pas une preuve.
 */
import type { Severity, SignalType } from "../types";

export interface TextRule {
  id: string;
  type: SignalType;
  severity: Severity;
  title: string;
  explanation: string;
  patterns: RegExp[];
  /** Ignorer la correspondance si elle est niée (« ne communiquez jamais… »). "jamais" : seule une négation par « jamais » dans la même phrase compte. */
  negatable?: boolean | "jamais";
}

const REQUEST_VERBS =
  "(?:communiqu\\w*|transmet\\w*|transmis|donne[rz]?|envoye[rz]|envoie|indiqu\\w*|renvoye[rz]|renvoie|repond\\w*|dict\\w*|partag\\w*|saisi(?:r|ssez|sez)|confirme[rz]?|entre[rz]|renseign\\w*|fourni(?:r|ssez)|lisez|lire|tape[rz]|recopi\\w*|precise[rz])";

const NOT_A_SECURITY_CODE = "(?! postal| promo| de reduction| client| d'acces wifi| wifi| de suivi| barre| source| civil| penal| de la route| de l'immeuble| d'entree| de la porte| du portail| de la porte d'entree| du batiment| de la boite| vestimentaire| couleur)";

export const TEXT_RULES_FR: TextRule[] = [
  {
    id: "code-request",
    negatable: true,
    type: "demande_code",
    severity: "forte",
    title: "Demande de communiquer un code de sécurité",
    explanation:
      "Un code reçu par SMS ou dans une application sert à valider un paiement ou une connexion. Aucun organisme sérieux ne vous demandera de le communiquer : la personne qui l'obtient peut agir à votre place.",
    patterns: [
      new RegExp(`\\b${REQUEST_VERBS}\\b.{0,50}\\bcodes?\\b${NOT_A_SECURITY_CODE}`),
      new RegExp(`\\bcodes?\\b.{0,30}\\b(?:recu|que vous allez recevoir|qui (?:va|vient) (?:vous )?(?:etre envoye|arriver))\\b.{0,40}\\b${REQUEST_VERBS}`),
      /\bcodes?\b.{0,60}\b(?:me|nous|lui|au conseiller|a l'agent)\s+(?:le |la |les |l')?(?:lire|dicter|communiquer|transmettre|donner|envoyer|indiquer|confirmer|repeter)(?!\w)/,
    ],
  },
  {
    id: "code-mention",
    type: "demande_code",
    severity: "faible",
    title: "Mention d'un code de validation ou à usage unique",
    explanation:
      "Le message parle d'un code de validation. C'est normal si vous venez de faire une démarche. Si vous ne l'avez pas demandé, quelqu'un essaie peut-être d'utiliser votre compte. Et si une personne vous demande de lui lire ou transmettre ce code, c'est un signe classique de fraude.",
    patterns: [/\b(?:otp|code a usage unique|mot de passe a usage unique|code (?:de |d')?(?:validation|verification|confirmation|securite|activation|authentification)|code (?:recu )?par sms|pass securite|securipass|cle digitale|certicode)(?!\w)/],
  },
  {
    id: "credentials",
    negatable: true,
    type: "demande_identifiants",
    severity: "forte",
    title: "Demande de mot de passe ou d'identifiants",
    explanation:
      "Un organisme légitime ne vous demande jamais votre mot de passe par message. Une demande de saisie d'identifiants via un lien est la technique de base de l'hameçonnage.",
    patterns: [
      new RegExp(`\\b${REQUEST_VERBS}\\b.{0,60}\\b(?:mot de passe|mots de passe|identifiants?|mdp|password)\\b`),
      new RegExp(`\\b(?:mot de passe|identifiants?|mdp|password)\\b.{0,60}\\b${REQUEST_VERBS}\\b`),
    ],
  },
  {
    id: "account-update",
    type: "demande_identifiants",
    severity: "moyenne",
    title: "Demande de vérifier, débloquer ou mettre à jour un compte",
    explanation:
      "Les faux messages invitent souvent à « vérifier » ou « mettre à jour » un compte via un lien, pour récupérer ensuite vos informations. Passez plutôt par l'application ou le site officiel, ouvert par vous-même.",
    patterns: [/\b(?:verifi|confirm|mettre a jour|mettez a jour|mise a jour|actualis|reactiv|debloqu|regularis|valid)\w*\b.{0,40}\b(?:votre |vos |le |la |les )?(?:compte|informations|donnees|coordonnees|profil|dossier|identite|situation|adresse)(?!\w)/],
  },
  {
    id: "bank-data",
    negatable: true,
    type: "donnees_bancaires",
    severity: "forte",
    title: "Demande de données bancaires",
    explanation:
      "Numéro de carte, cryptogramme, date d'expiration ou code confidentiel ne doivent jamais être communiqués à la suite d'un message. Ces informations permettent de payer à votre place.",
    patterns: [/\b(?:numero de (?:votre |la )?carte|numeros? de carte bancaire|cryptogramme|cvv|cvc|date d'expiration|coordonnees bancaires|informations bancaires|donnees bancaires|code pin|code confidentiel|identifiants? bancaires?)(?!\w)/],
  },
  {
    id: "unusual-payment",
    negatable: true,
    type: "paiement_inhabituel",
    severity: "forte",
    title: "Paiement par carte cadeau, coupon ou transfert difficile à annuler",
    explanation:
      "Cartes cadeaux, coupons prépayés (PCS, Transcash, Neosurf…) et transferts d'argent internationaux sont quasi impossibles à annuler. Aucune administration ni entreprise sérieuse n'exige ce mode de paiement.",
    patterns: [/\b(?:cartes? cadeaux?|cartes? prepayees?|coupons? (?:pcs|transcash|neosurf|paysafecard|prepaye)|recharges? (?:pcs|transcash|neosurf)|pcs mastercard|transcash|neosurf|paysafecard|cartes? (?:google play|itunes|apple|steam|amazon)|western union|moneygram|mandat cash|ria money|virement de securite|virements? (?:vers un |sur un )?compte (?:de securite|securise|refuge|temporaire)|coffre[- ]fort numerique)(?!\w)/],
  },
  {
    id: "crypto",
    negatable: true,
    type: "paiement_inhabituel",
    severity: "moyenne",
    title: "Mention de cryptoactifs",
    explanation:
      "Les cryptoactifs (bitcoin, USDT…) sont souvent utilisés dans les fraudes à l'investissement ou aux faux services, car les transferts sont rapides et difficiles à récupérer.",
    patterns: [/\b(?:bitcoins?|btc|crypto(?:monnaies?|actifs?|s)?|usdt|tether|ethereum|portefeuille (?:crypto|numerique)|wallet)(?!\w)/],
  },
  {
    id: "money-request",
    negatable: "jamais",
    type: "demande_argent",
    severity: "moyenne",
    title: "Demande de paiement ou d'envoi d'argent",
    explanation:
      "Le message demande de payer ou d'envoyer de l'argent. Vérifiez toujours la demande par un autre moyen avant de payer, surtout si le paiement est inattendu.",
    patterns: [
      /\b(?:envoyer|envoie|envoyez|virer|vire|virez|virement|preter|prete|pretez|avancer|avance|payer|payez|paie|regler|reglez|verser|versez|acquitter)\b.{0,40}(?:\bargent\b|\beuros?\b|€|\bsomme\b|\bfrais\b|\bmontant\b|\bfacture\b|\bamende\b)/,
      /(?:\d+[.,]?\d*\s?(?:€|eur\b|euros?\b)).{0,40}\b(?:a payer|a regler|restant|dus?|impaye|en attente)(?!\w)/,
      /\b(?:besoin|besoin urgent) (?:de |d')?(?:\d[\d\s.,]*|quelques centaines d')\s?(?:€|eur\b|euros?\b)/,
    ],
  },
  {
    id: "urgency",
    type: "urgence",
    severity: "faible",
    title: "Pression sur le temps ou urgence",
    explanation:
      "Imposer un délai très court pousse à agir sans réfléchir ni vérifier. C'est l'un des ressorts les plus fréquents des tentatives de fraude.",
    patterns: [/\b(?:urgent|urgente|(?<!cas d')(?<!toute )(?<!d')urgence|immediatement|sans delai|des maintenant|au plus vite|dans les plus brefs delais|dernier (?:rappel|avertissement|delai)|derniere (?:relance|chance|notification)|sous (?:24|48|72) ?h|dans les (?:24|48|72) ?(?:h|heures)|(?:24|48|72) ?heures|avant minuit|avant ce soir|d'ici ce soir|aujourd'hui (?:seulement|uniquement|avant)|expir\\w* (?:aujourd'hui|bientot|ce soir|demain|dans|le \\d)|(?:jusqu'a|avant) minuit|des aujourd'hui|dernier jour|derniers jours|action (?:immediate )?requise|reponse immediate|delai de (?:\d+|quelques)|il ne vous reste|plus que \d+ ?(?:h|heures|jours|minutes))(?!\w)/],
  },
  {
    id: "threat",
    type: "menace",
    severity: "moyenne",
    title: "Menace de sanction, de blocage ou de poursuites",
    explanation:
      "Annoncer un blocage de compte, une amende majorée ou des poursuites vise à faire peur pour obtenir une réaction rapide. Un vrai organisme vous laisse le temps de vérifier par ses canaux officiels.",
    patterns: [/\b(?:suspendu|suspendue|suspension|bloque|bloquee|blocage|desactive|desactivee|desactivation|resilie|resiliation|cloture|poursuites?(?: judiciaires)?|huissier|commissaire de justice|majoration|majoree|penalites?|plainte|tribunal|arrestation|mandat d'arret|convocation|saisie|mise en demeure|condamnation|supprime|supprimee|suppression|definitivement (?:supprime|ferme|bloque)e?|coupee?|coupure|interruption)(?!\w)/],
  },
  {
    id: "bank-alert",
    type: "menace",
    severity: "moyenne",
    title: "Alerte de fraude ou d'opération suspecte annoncée",
    explanation:
      "Les escrocs se font souvent passer pour le « service fraude » de votre banque et invoquent une opération suspecte pour obtenir un code ou une validation. Raccrochez et contactez votre banque par son application ou le numéro de votre carte.",
    patterns: [/\b(?:service (?:anti-?)?fraudes?|operations? suspectes?|transactions? suspectes?|tentative de (?:paiement|connexion|fraude)|paiement suspect|activite (?:suspecte|inhabituelle)|connexion inhabituelle|votre conseiller (?:va|vous)|conseiller\b.{0,40}\bva vous (?:appeler|contacter|rappeler)|securis\w* (?:votre|vos) (?:compte|comptes|epargne|argent|economies|acces)|comptes? (?:sont |est )?(?:exposes?|compromis|pirates?|en danger)|tentatives? de piratage|restez en ligne|je vais vous guider|nouvel appareil|si ce n'est pas vous|coursier\b.{0,40}\bcarte|compte securise|suivez (?:ses|mes|les) instructions)(?!\w)/],
  },
  {
    id: "tech-support",
    type: "menace",
    severity: "forte",
    title: "Alerte de virus avec demande d'appeler ou de contacter un support",
    explanation:
      "Les faux supports techniques affichent une alerte alarmante (virus, piratage) et demandent d'appeler un numéro. Microsoft, Apple ou votre opérateur n'affichent pas ce type de message avec un numéro à appeler.",
    patterns: [/\b(?:virus|infecte|infection|pirate|piratage|cheval de troie|logiciel malveillant|ordinateur (?:est )?bloque)\b.{0,80}\b(?:appel|appelez|contactez|telephonez|numero|support|assistance|technicien)\w*/],
  },
  {
    id: "too-good",
    type: "gain_trop_beau",
    severity: "moyenne",
    title: "Gain, remboursement ou offre trop beaux pour être vrais",
    explanation:
      "Les promesses de gain, de lot ou de remboursement inattendu servent d'appât pour obtenir vos coordonnées bancaires ou des frais « de déblocage ».",
    patterns: [/\b(?:vous avez (?:ete )?(?:gagne|selectionne|tire au sort)|felicitations,? (?:vous avez|vous etes|votre (?:profil|numero|candidature|compte)|tu as gagne|tu es)|heureux gagnant|grand gagnant|gagnant (?:du|de notre|d'un)|cadeau (?:gratuit|exclusif)|remboursement (?:de|d'un montant|en attente|disponible|exceptionnel)|trop[- ]percu|heritage|rendement garanti|sans (?:aucun )?risque|doubler (?:votre|vos)|gains? (?:garantis?|rapides?|assures?)|revenus? passifs?|devenir riche|profit garanti|capital garanti|gains? (?:de|jusqu'a) \\d+ ?(?:€|euros?|%)|\\d+ ?% (?:net|nets|garantis?)|clients? (?:sont )?gagnants|opportunite unique|\d+ ?% (?:par (?:mois|semaine|jour)|de rendement))(?!\w)/],
  },
  {
    id: "job-offer",
    type: "gain_trop_beau",
    severity: "moyenne",
    title: "Offre d'emploi ou de revenus inhabituelle",
    explanation:
      "Les fausses offres d'emploi promettent beaucoup d'argent pour des tâches simples (« liker » des vidéos, missions en ligne). Elles finissent souvent par une demande de dépôt d'argent ou de documents d'identité.",
    patterns: [/\b(?:gagne[rz]? (?:jusqu'a |entre )?\d+ ?(?:€|euros?)|\d+ ?(?:€|euros?) (?:par|la|le|de l') ?(?:jour|heure|tache|mission|test|avis)|(?:paye|payee|remunere|remuneree) \d+ ?(?:€|euros?)|travail (?:a domicile|depuis chez vous|depuis chez soi)|chez soi|(?:aucune|sans) (?:competence|experience|diplome)s? (?:requise?s?|necessaires?)?|taches? simples?|(?:aimer|liker|noter) des (?:videos|produits|hotels)|missions? remunerees?|recrutons? (?:urgemment|immediatement))(?!\w)/],
  },
  {
    id: "delivery-fees",
    negatable: "jamais",
    type: "frais_livraison",
    severity: "moyenne",
    title: "Colis bloqué ou frais de livraison à régler",
    explanation:
      "Les faux messages de livraison demandent de petits frais (1 à 3 €) ou une confirmation d'adresse via un lien, pour récupérer vos coordonnées bancaires. Vérifiez le suivi sur le site du transporteur, ouvert par vous-même.",
    patterns: [
      /\b(?:colis|livraison|livreur|expedition|douane|envoi)\b.{0,80}\b(?:frais|payer|paiement|regler|reglement|en attente|bloque|retenu|suspendu|adresse (?:incomplete|incorrecte|erronee)|reprogrammer|replanifier|echec)(?!\w)/,
      /\b(?:frais|payer|regler)\b.{0,40}\b(?:de )?(?:livraison|reexpedition|douane|port)(?!\w)/,
    ],
  },
  {
    id: "download",
    negatable: true,
    type: "telechargement",
    severity: "moyenne",
    title: "Demande de télécharger un fichier ou d'installer une application",
    explanation:
      "Installer une application ou ouvrir un fichier envoyé par message peut donner accès à votre appareil. N'installez des applications que depuis le magasin officiel et à votre initiative.",
    patterns: [
      /\b(?:telecharge[rz]?|installe[rz]?|installation|ouvrez la piece jointe)\b.{0,40}\b(?:application|appli|logiciel|fichier|piece jointe|programme|apk|mise a jour|document)(?!\w)/,
      /\.apk\b/,
    ],
  },
  {
    id: "remote-access",
    negatable: true,
    type: "acces_distance",
    severity: "forte",
    title: "Logiciel de prise de contrôle à distance mentionné",
    explanation:
      "AnyDesk, TeamViewer et outils similaires permettent à une autre personne de contrôler votre appareil. Ne les installez jamais à la demande de quelqu'un qui vous a contacté.",
    patterns: [/\b(?:anydesk|teamviewer|quicksupport|quick support|rustdesk|supremo|ultraviewer|ammyy|logmein|controle a distance|acces a distance|prise en main a distance|partage d'ecran)(?!\w)/],
  },
  {
    id: "relative-impersonation",
    type: "usurpation_proche",
    severity: "forte",
    title: "Possible usurpation d'un proche (« j'ai changé de numéro »)",
    explanation:
      "Un message d'un « enfant » ou d'un proche qui annonce un nouveau numéro puis demande de l'aide financière est une fraude très répandue. Appelez votre proche sur son numéro habituel avant toute action.",
    patterns: [
      /\b(?:maman|papa|mamie|papi|mamy|papy|mam|pap)\b.{0,140}\b(?:nouveau numero|change de numero|changer de numero|telephone (?:est )?(?:casse|tombe|perdu|vole|hs)|nouveau (?:telephone|portable)|ancien numero)(?!\w)/,
      /\b(?:c'est moi|c'est ton fils|c'est ta fille|c'est ton petit|c'est ta petite)\b.{0,100}\b(?:numero|telephone)(?!\w)/,
    ],
  },
  {
    id: "secrecy",
    type: "secret_isolement",
    severity: "moyenne",
    title: "Demande de discrétion ou d'isolement",
    explanation:
      "Demander de ne rien dire à ses proches ou à sa banque, ou de ne pas raccrocher, empêche de vérifier et de demander conseil. C'est un signe d'alerte important.",
    patterns: [/\b(?:n'en parlez (?:a personne|pas)|n'en parle (?:a personne|pas)|ne (?:le )?dites (?:rien|a personne)|ne dis rien|restez discret|reste discret|gardez le secret|garde le secret|ne prevenez pas|ne contactez pas (?:votre )?(?:banque|agence|conseiller)|ne raccrochez pas|ne raccroche pas)(?!\w)/],
  },
  {
    id: "channel-switch",
    type: "changement_canal",
    severity: "faible",
    title: "Invitation à poursuivre sur une autre messagerie",
    explanation:
      "Demander de poursuivre la conversation sur WhatsApp, Telegram ou une autre messagerie permet d'échapper aux protections de la plateforme d'origine.",
    patterns: [
      /\b(?:whatsapp|telegram|viber|signal|messenger)\b.{0,40}\b(?:contact|ecri|rejoin|ajout|discut|repond|parl)\w*/,
      /\b(?:contact|ecri|rejoin|ajout|discut|repond|parl)\w*\b.{0,40}\b(?:whatsapp|telegram|viber)(?!\w)/,
    ],
  },
  {
    id: "money-mule",
    type: "mule_financiere",
    severity: "forte",
    title: "Proposition de recevoir et de transférer de l'argent pour quelqu'un",
    explanation:
      "Recevoir de l'argent sur son compte pour le reverser à un tiers (contre une commission) est le schéma des « mules financières ». Cela sert à blanchir l'argent de fraudes et peut engager votre responsabilité pénale.",
    patterns: [
      /\b(?:recevoir|recevez|recevrez|reception(?:ner)?|encaisser|encaissez)\b.{0,50}\b(?:virements?|argent|fonds|paiements?|sommes?|cheques?|mandats?)\b.{0,90}\b(?:revers|transfer|renvoy|renvoi|retransf|redistribu|convert)\w*/,
      /\b(?:agent|gestionnaire|assistant|responsable)\w* (?:de |des )?(?:transferts? de fonds|paiements?|transactions? financieres?)(?!\w)/,
      /\b(?:pret\w*|lou\w*|utilis\w*|mettre a disposition) (?:de )?(?:votre|ton) compte (?:bancaire|en banque)\b/,
    ],
  },
  {
    id: "documents-request",
    negatable: true,
    type: "demande_documents",
    severity: "moyenne",
    title: "Demande de documents d'identité ou de RIB par message",
    explanation:
      "Une copie de pièce d'identité, de carte Vitale ou de RIB permet d'usurper votre identité (ouverture de comptes, crédits). Ne l'envoyez qu'à un organisme que vous avez vous-même contacté, par son espace officiel.",
    patterns: [
      /\b(?:copie|photo|scan|recto|verso|retourner|envoyer|envoyez|transmettre|transmettez|joindre|joignez|fournir|fournissez)\b.{0,50}\b(?:piece d'identite|carte d'identite|passeport|permis de conduire|justificatif de domicile|carte vitale|\brib\b|releve d'identite bancaire|avis d'imposition|numero fiscal)/,
      /\b(?:confirme[rz]?|communique[rz]?|donne[rz]?|indique[rz]?|envoye[rz]?)\b.{0,30}\b(?:votre )?(?:numero fiscal|numero de securite sociale|numero de secu)\b/,
      /\b(?:confirme[rz]?|verifie[rz]?|renseigne[rz]?|mettre a jour|mettez a jour)\b.{0,30}\b(?:votre |vos )?(?:identite|rib|iban)(?!\w)/,
    ],
  },
  {
    id: "scarcity",
    type: "rarete_artificielle",
    severity: "faible",
    title: "Offre présentée comme limitée ou réservée",
    explanation:
      "« Places limitées », « réservé aux 50 premiers » : la rareté artificielle pousse à décider vite, sans comparer ni vérifier. Indice faible à lui seul, mais fréquent dans les fraudes à l'investissement.",
    patterns: [/\b(?:places? (?:tres )?limitees?|nombre de places limite|offre (?:limitee|reservee|exclusive)|reserve(?:e|es)? aux \d+ premiers|(?:\d+ )?premiers? (?:inscrits|epargnants|clients|participants)|stock limite|derniere(?:s)? places?|(?:clients|personnes) selectionne(?:e)?s)(?!\w)/],
  },
  {
    id: "cpf",
    type: "sollicitation_cpf",
    severity: "moyenne",
    title: "Sollicitation au sujet de votre compte formation (CPF)",
    explanation:
      "Les droits CPF n'expirent pas du jour au lendemain, et le service officiel Mon Compte Formation ne démarche pas par SMS ou téléphone pour vous faire utiliser vos droits. Consultez votre compte uniquement via l'application ou le site officiel.",
    patterns: [/\b(?:cpf|compte (?:personnel de )?formation)\b.{0,80}\b(?:expir|perd|utilis|appel|conseiller|rappel|dernier|euros?|€)\w*/],
  },
  {
    id: "advance-fee",
    type: "demande_argent",
    severity: "moyenne",
    title: "Paiement demandé avant de recevoir un gain, un emploi ou de l'argent",
    explanation:
      "Devoir payer d'abord (kit de démarrage, frais de dossier, de déblocage ou de validation) pour obtenir un emploi, un gain ou retirer son propre argent est un schéma classique d'escroquerie.",
    patterns: [
      /\b(?:avant de (?:commencer|recevoir|retirer)|pour (?:commencer|debloquer|recevoir|retirer|valider|liberer|activer))\b.{0,60}\b(?:achet|pay|regl|vers|frais|depot)\w*/,
      /\bfrais (?:de |d')(?:deblocage|validation|activation|dossier|inscription|retrait|liberation|traitement)\b/,
      /\b(?:achet|pay|regl)\w* (?:le |un |votre )?kit\b/,
    ],
  },
  {
    id: "romance-money",
    type: "demande_argent",
    severity: "moyenne",
    title: "Demande d'argent dans une relation à distance",
    explanation:
      "Une personne rencontrée en ligne, jamais vue en vrai, qui finit par demander de l'argent (billet, frais médicaux, douane, blocage à l'étranger) : c'est le schéma de l'arnaque sentimentale.",
    patterns: [/\b(?:mon amour|mon ange|mon coeur|mon cœur|ma cherie|mon cheri|ma belle|mon bebe|bebe|ma princesse)\b.{0,200}\b(?:argent|euros?|€|virement|western union|cartes?|billet|frais|payer|envoyer|envoie|aide[rz]?)(?!\w)/],
  },
  {
    id: "celebrity-investment",
    type: "gain_trop_beau",
    severity: "moyenne",
    title: "Investissement associé à une célébrité",
    explanation:
      "Les fausses publicités utilisent le nom de célébrités ou de dirigeants connus pour promouvoir des placements miracles. Ces personnalités ne recommandent pas de plateformes par message.",
    patterns: [/\b(?:elon musk|bernard arnault|xavier niel|warren buffett|mark zuckerberg|jeff bezos|bill gates)\b.{0,100}\b(?:invest|plateforme|crypto|trading|gagn|placement|rendement)\w*/],
  },
  {
    id: "too-cheap-renovation",
    type: "gain_trop_beau",
    severity: "moyenne",
    title: "Travaux ou aides présentés comme quasi gratuits",
    explanation:
      "« Isolation à 1 € », « panneaux solaires gratuits », démarchage au nom d'une aide publique : ces offres servent souvent à obtenir vos informations fiscales ou à vous faire signer des travaux. Vérifiez sur le site officiel France Rénov'.",
    patterns: [/\b(?:isolation|renovation|travaux|pompe a chaleur|chaudiere|panneaux solaires?)\b.{0,30}\b(?:a 1 ?(?:€|euro)|gratuite?s?|offerte?s?)/, /\b(?:eligible|eligibilite)\b.{0,40}\b(?:maprimerenov|prime renov|aide (?:de l'etat|gouvernementale))/],
  },
  {
    id: "qr-payment",
    type: "paiement_inhabituel",
    severity: "moyenne",
    title: "QR code menant à un paiement",
    explanation:
      "Des QR codes frauduleux sont collés sur des horodateurs, bornes de recharge ou affiches pour rediriger vers un faux site de paiement. Payez via l'application officielle ou la borne elle-même.",
    patterns: [/\b(?:scann|flash)\w*\b.{0,40}\bqr\b.{0,100}\b(?:pay|regl|carte|ticket|stationnement|recharge)\w*/, /\bqr ?code\b.{0,60}\b(?:pour payer|paiement|regler)\b/],
  },
  {
    id: "reply-keyword",
    type: "autre",
    severity: "faible",
    title: "Invitation à répondre par un mot-clé",
    explanation:
      "« Répondez OUI », « envoyez OK » : répondre confirme que votre numéro est actif et peut déclencher des sollicitations ou des services payants.",
    patterns: [/\b(?:repond\w*|envoye[rz]?|envoie|tape[rz]?|ecri\w*)\s+(?:simplement |juste )?["«“]?\s?(?:oui|ok|1|go|stop)\s?["»”]?(?=\s|$|[.,!])/],
  },
  {
    id: "unexpected-transaction",
    type: "menace",
    severity: "moyenne",
    title: "Achat ou paiement inattendu avec invitation à réagir",
    explanation:
      "Annoncer un achat ou un paiement que vous n'avez pas fait, puis vous inviter à appeler un numéro ou à cliquer « si ce n'est pas vous », est une technique courante pour vous mettre en contact avec un faux conseiller.",
    patterns: [/\b(?:commande|paiement|achat|transaction|prelevement|virement|debit)\b.{0,80}\b(?:si vous n'etes pas a l'origine|si vous ne (?:le |la )?reconnaissez pas|si ce n'est pas vous|si vous n'avez pas (?:effectue|passe|fait))\b.{0,80}(?:(?:\+33|0)\s?[1-9](?:[\s.-]?\d{2}){4}|https?:|www\.|\bcliqu\w*|\blien\b|\bici\b)/],
  },
  {
    id: "call-number",
    type: "changement_canal",
    severity: "faible",
    title: "Numéro de téléphone à rappeler",
    explanation:
      "Inviter à rappeler un numéro indiqué dans le message permet de vous faire parler à un faux conseiller. Utilisez plutôt le numéro officiel que vous trouvez vous-même (carte, contrat, site officiel).",
    patterns: [/\b(?:appel\w*|contact\w*|compos\w*|rappel\w*|telephon\w*)\b.{0,40}(?:\+33|0)\s?[1-9](?:[\s.-]?\d{2}){4}/],
  },
  {
    id: "generic-greeting",
    type: "formule_generique",
    severity: "faible",
    title: "Formule d'appel impersonnelle",
    explanation:
      "« Cher client » ou « Cher utilisateur » au lieu de votre nom peut indiquer un envoi en masse. Beaucoup de messages légitimes l'utilisent aussi : c'est un indice faible.",
    patterns: [/\b(?:cher(?:e|\(e\))? (?:client|cliente|utilisateur|utilisatrice|abonne|abonnee|membre|beneficiaire|usager|assure|assuree|contribuable)|bonjour (?:client|cher client|madame,? monsieur))(?!\w)/],
  },
];
