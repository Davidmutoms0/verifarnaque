/**
 * Contenu pédagogique. Tous les exemples sont FICTIFS : organisations inventées
 * (« Banque Exemple »…) et domaines réservés à la démonstration (.example, .test —
 * RFC 2606). Ils ne décrivent aucune campagne réelle en cours.
 */
export interface LearnTopic {
  id: string;
  title: string;
  summary: string;
  signs: string[];
  reflex: string;
  example: { kind: "message" | "url"; channel: string; content: string };
}

export const LEARN_TOPICS: LearnTopic[] = [
  {
    id: "banque",
    title: "Faux messages bancaires et faux conseillers",
    summary: "Un message ou un appel se présente comme votre banque et invoque une opération suspecte pour obtenir un code, une validation ou un virement « de sécurité ».",
    signs: ["Urgence et peur (« opération frauduleuse en cours »)", "Demande de code reçu par SMS ou de validation dans l'application", "Demande de virement vers un « compte sécurisé »"],
    reflex: "Raccrochez et rappelez votre banque avec le numéro au dos de votre carte. Une banque ne demande jamais un code de validation.",
    example: {
      kind: "message",
      channel: "SMS",
      content: "BANQUE EXEMPLE : une opération suspecte de 980€ est en cours. Pour l'annuler, communiquez immédiatement le code reçu par SMS à votre conseiller qui va vous appeler. Ne raccrochez pas.",
    },
  },
  {
    id: "colis",
    title: "Faux colis et frais de livraison",
    summary: "Un SMS annonce un colis bloqué et réclame quelques euros de frais ou une confirmation d'adresse via un lien.",
    signs: ["Petits frais à régler (1 à 3 €)", "Lien vers un site inconnu", "Colis que vous n'attendiez pas"],
    reflex: "Suivez vos colis uniquement depuis le site ou l'application du transporteur, ouverts par vous-même.",
    example: {
      kind: "message",
      channel: "SMS",
      content: "Votre colis est en attente : adresse incomplète. Réglez les frais de réexpédition (1,99€) sous 24h sur colis-suivi-livraison.example/regler",
    },
  },
  {
    id: "organismes",
    title: "Faux organismes publics",
    summary: "Le message imite une administration (remboursement, amende, carte vitale, formation…) et renvoie vers un faux site.",
    signs: ["Remboursement inattendu ou amende majorée", "Adresse qui ne se termine pas par le domaine officiel", "Demande de coordonnées bancaires pour « recevoir » un remboursement"],
    reflex: "Connectez-vous à votre espace personnel en tapant vous-même l'adresse officielle. Un organisme public ne demande pas votre numéro de carte par SMS.",
    example: {
      kind: "message",
      channel: "E-mail",
      content: "Cher assuré, un remboursement de 312,40€ est disponible. Pour le recevoir, confirmez vos coordonnées bancaires avant ce soir sur portail-remboursement.example. Sans réponse, votre dossier sera clôturé.",
    },
  },
  {
    id: "emploi",
    title: "Arnaques à l'emploi",
    summary: "Une offre promet beaucoup d'argent pour des tâches simples, puis demande un dépôt d'argent ou des documents d'identité.",
    signs: ["Rémunération élevée pour peu d'effort", "Recrutement sans entretien, sur WhatsApp ou Telegram", "Demande de payer pour « débloquer » ses gains"],
    reflex: "Un employeur ne vous demande jamais de payer pour travailler. Vérifiez l'entreprise par vous-même.",
    example: {
      kind: "message",
      channel: "Message WhatsApp",
      content: "Bonjour ! Travail à domicile, gagnez jusqu'à 300€ par jour en aimant des vidéos. Tâches simples, aucune expérience. Contactez-moi sur Telegram pour commencer.",
    },
  },
  {
    id: "investissement",
    title: "Faux investissements",
    summary: "Une plateforme ou un « conseiller » promet des rendements élevés et garantis, souvent en cryptoactifs.",
    signs: ["Rendement garanti ou « sans risque »", "Pression pour investir vite", "Retraits impossibles sans payer des frais"],
    reflex: "Aucun placement rémunérateur n'est sans risque. Vérifiez qu'un intermédiaire est autorisé auprès de l'autorité financière de votre pays.",
    example: {
      kind: "message",
      channel: "Réseau social",
      content: "Doublez votre capital en 30 jours grâce à notre robot de trading crypto. Rendement garanti, sans risque. Places limitées : il ne vous reste que 2 heures pour rejoindre le programme.",
    },
  },
  {
    id: "sentiments",
    title: "Arnaques sentimentales",
    summary: "Après des semaines d'échanges chaleureux, la personne rencontrée en ligne a soudain besoin d'argent (billet d'avion, frais médicaux, douane…).",
    signs: ["Relation qui s'emballe très vite", "Refus des appels vidéo", "Demandes d'argent répétées, souvent en cartes cadeaux ou cryptoactifs"],
    reflex: "N'envoyez jamais d'argent à une personne que vous n'avez jamais rencontrée. Parlez-en à un proche.",
    example: {
      kind: "message",
      channel: "Messagerie",
      content: "Mon amour, je suis bloqué à la douane et je dois payer 800€ pour récupérer mes affaires. Peux-tu m'envoyer des cartes cadeaux ? N'en parle à personne, je te rembourse dès mon arrivée.",
    },
  },
  {
    id: "support",
    title: "Faux supports techniques",
    summary: "Une fenêtre alarmante ou un appel annonce un virus et demande d'appeler un numéro ou d'installer un logiciel de contrôle à distance.",
    signs: ["Alerte plein écran avec un numéro à appeler", "Demande d'installer AnyDesk ou TeamViewer", "Paiement pour un « dépannage »"],
    reflex: "Fermez le navigateur (au besoin en redémarrant). Les grandes entreprises n'affichent pas de numéro à appeler dans une alerte.",
    example: {
      kind: "message",
      channel: "Fenêtre de navigateur",
      content: "ALERTE SÉCURITÉ !!! Votre ordinateur est infecté par un virus. Appelez immédiatement le support technique au 08 99 XX XX XX et installez AnyDesk pour qu'un technicien intervienne.",
    },
  },
  {
    id: "qr",
    title: "Faux QR codes et faux paiements",
    summary: "Un QR code collé sur un horodateur, une affiche ou reçu par courrier renvoie vers un faux site de paiement. Lors de ventes entre particuliers, un faux « acheteur » envoie un lien pour « recevoir » l'argent.",
    signs: ["Autocollant collé par-dessus un QR code", "Lien de paiement reçu d'un acheteur", "Demande de saisir sa carte pour « recevoir » un paiement"],
    reflex: "Vérifiez l'adresse affichée après le scan avant toute saisie. On ne saisit jamais sa carte pour recevoir de l'argent.",
    example: {
      kind: "url",
      channel: "QR code sur un horodateur",
      content: "https://paiement-stationnement-rapide.example/payer?zone=4",
    },
  },
];

export interface QuizQuestion {
  id: string;
  scenario: string;
  question: string;
  options: string[];
  correct: number;
  explanation: string;
}

export const QUIZ: QuizQuestion[] = [
  {
    id: "q1",
    scenario: "« Votre conseiller » vous appelle : une opération suspecte est en cours. Il vous demande de lui lire le code que vous allez recevoir par SMS pour l'annuler.",
    question: "Que faites-vous ?",
    options: ["Je lis le code pour annuler l'opération", "Je raccroche et j'appelle ma banque avec le numéro au dos de ma carte", "Je demande au conseiller son nom puis je donne le code"],
    correct: 1,
    explanation: "Un code reçu par SMS sert à valider une opération. Le communiquer revient à autoriser quelqu'un à agir à votre place. Une banque ne le demande jamais.",
  },
  {
    id: "q2",
    scenario: "Un lien commence par https:// et le navigateur affiche un cadenas.",
    question: "Le site est-il forcément honnête ?",
    options: ["Oui, le cadenas le garantit", "Non, le cadenas indique seulement que la connexion est chiffrée"],
    correct: 1,
    explanation: "La plupart des faux sites utilisent aussi « https ». Il faut surtout regarder le nom de domaine.",
  },
  {
    id: "q3",
    scenario: "Vous recevez un lien : https://banque-exemple.securite-client.example/connexion",
    question: "Quel est le domaine réellement visité ?",
    options: ["banque-exemple", "securite-client.example", "connexion"],
    correct: 1,
    explanation: "Le domaine principal est la partie juste avant l'extension finale. Ici, « banque-exemple » n'est qu'un sous-domaine choisi par le propriétaire de securite-client.example.",
  },
  {
    id: "q4",
    scenario: "Un message de votre « fils » : « Coucou, j'ai changé de numéro, mon téléphone est cassé. Tu peux me faire un virement urgent ? »",
    question: "Quelle est la meilleure réaction ?",
    options: ["Faire le virement, c'est urgent", "Appeler mon fils sur son numéro habituel avant toute chose", "Répondre en demandant le montant exact"],
    correct: 1,
    explanation: "Cette fraude au « nouveau numéro » est très répandue. Un appel au numéro habituel permet de lever le doute.",
  },
  {
    id: "q5",
    scenario: "Un site de vente vous demande de payer une facture avec des coupons prépayés achetés en bureau de tabac.",
    question: "Est-ce un mode de paiement normal pour une entreprise ?",
    options: ["Oui, c'est courant", "Non, c'est un signal d'alerte fort"],
    correct: 1,
    explanation: "Coupons prépayés et cartes cadeaux sont quasi impossibles à annuler. Une entreprise ou une administration sérieuse ne les exige pas.",
  },
  {
    id: "q6",
    scenario: "VerifArnaque indique « Aucun signe suspect évident détecté » pour un message.",
    question: "Cela veut-il dire que le message est sûr ?",
    options: ["Oui, il est garanti", "Non, cela signifie seulement qu'aucun indice connu n'a été repéré"],
    correct: 1,
    explanation: "Aucun outil ne peut garantir qu'un message est légitime. En cas de doute, vérifiez auprès de l'organisation par un canal officiel.",
  },
];
