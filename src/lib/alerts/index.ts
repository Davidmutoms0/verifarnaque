/**
 * Alertes officielles locales — PRÉPARÉ, NON ACTIVÉ.
 *
 * La page d'accueil n'affiche une section « Alertes » que si cette fonction renvoie
 * des éléments. Aucun flux vérifié n'est branché pour l'instant : elle renvoie donc
 * une liste vide et la section reste masquée. Pour l'activer, implémenter un
 * connecteur vers une source officielle (flux publié par l'organisme lui-même),
 * conserver le lien d'origine et la date de publication, et ne jamais réécrire
 * une alerte comme si elle émanait de VerifArnaque.
 */
export interface VerifiedAlert {
  title: string;
  publishedAt: string;
  sourceName: string;
  sourceUrl: string;
  country: string;
}

export async function getVerifiedAlerts(): Promise<VerifiedAlert[]> {
  return [];
}
