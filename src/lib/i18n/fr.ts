/**
 * Dictionnaire de l'interface (français). Les autres langues reprendront les mêmes
 * clés (voir src/lib/i18n/index.ts).
 */
export const fr = {
  appName: "VerifArnaque",
  tagline: "Un doute ? Vérifiez avant d'agir.",
  nav: { home: "Accueil", check: "Vérifier", learn: "Apprendre", help: "Aide", clicked: "J'ai déjà cliqué", history: "Historique" },
  verdict: {
    TRES_SUSPECT: { label: "Très suspect", short: "Très suspect" },
    A_VERIFIER: { label: "À vérifier", short: "À vérifier" },
    AUCUN_SIGNAL_EVIDENT: { label: "Aucun signe suspect évident détecté", short: "Aucun signe évident" },
    INCONCLUSIF: { label: "Impossible à déterminer", short: "Indéterminé" },
  },
  confidence: {
    FAIBLE: { label: "Faible", help: "Peu d'éléments disponibles : le résultat peut facilement changer avec plus d'informations." },
    MOYENNE: { label: "Moyenne", help: "Plusieurs éléments ont pu être examinés, mais certains points restent invérifiables." },
    ELEVEE: { label: "Élevée", help: "Plusieurs éléments concordants ont été observés. Ce n'est pas une certitude." },
  },
  severity: { faible: "Indice faible", moyenne: "Indice moyen", forte: "Indice fort" },
  source: { "contenu fourni": "Observé dans votre contenu", "source externe vérifiée": "Source externe consultée" },
  detector: { regles: "Règles locales", ia: "Analyse IA (avec votre accord)", reputation: "Base de réputation" },
} as const;

export type Dictionary = typeof fr;
