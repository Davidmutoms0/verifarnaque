import type { Metadata } from "next";
import { PageTitle } from "@/components/ui";

export const metadata: Metadata = { title: "Confidentialité" };

export default function ConfidentialitePage() {
  return (
    <div className="container-page max-w-3xl py-8 sm:py-12">
      <PageTitle eyebrow="Informations" title="Confidentialité" intro="VerifArnaque est conçu pour fonctionner avec le moins de données possible." />
      <div className="prose-va">
        <h2>Ce qui se passe par défaut</h2>
        <ul>
          <li><strong>Aucun compte</strong> n'est nécessaire.</li>
          <li><strong>L'analyse de base s'exécute dans votre navigateur</strong> : le texte d'un message, une adresse web ou un numéro saisis ne sont pas envoyés à nos serveurs pour cette analyse.</li>
          <li><strong>Les images</strong> (captures d'écran, QR codes) sont lues sur votre appareil. Elles ne sont envoyées à aucun serveur et ne sont pas conservées.</li>
          <li><strong>Rien n'est enregistré</strong> : ni le contenu analysé, ni le résultat. Quitter ou recharger la page efface tout.</li>
          <li><strong>Aucun traceur publicitaire</strong> et aucune mesure d'audience tierce ne sont utilisés. Le site ne charge aucune ressource externe (polices, scripts, images).</li>
        </ul>
        <h2>Ce qui n'arrive qu'avec votre accord</h2>
        <ul>
          <li><strong>Vérification de réputation d'un lien</strong> (si elle est configurée sur ce site) : seule l'adresse web est transmise à notre serveur, qui interroge le fournisseur indiqué. Le lien n'est jamais ouvert.</li>
          <li><strong>Analyse IA complémentaire</strong> (si elle est configurée) : le texte est transmis au fournisseur indiqué pour cette seule analyse. Masquez d'abord vos informations personnelles.</li>
          <li><strong>Signalement</strong> (si un service est configuré) : un texte expurgé (noms, numéros, adresses, codes masqués ; liens réduits au nom de domaine), le verdict et, si vous le choisissez, votre pays. Aucune adresse IP ni identifiant ne lui est associé. Les signalements restent privés, en attente de modération, et ne sont jamais publiés automatiquement.</li>
          <li><strong>Historique local</strong> : uniquement si vous l'activez, un résumé sans le contenu du message est enregistré dans votre navigateur. Vous pouvez l'effacer à tout moment depuis la page « Historique ».</li>
        </ul>
        <h2>Données techniques</h2>
        <p>
          Le serveur ne journalise jamais le contenu analysé. Les journaux techniques se limitent au type d'analyse, au verdict, au statut des intégrations et à la durée de traitement. Pour limiter les abus, le nombre de requêtes par minute est contrôlé à l'aide d'une empreinte tronquée de l'adresse IP, conservée en mémoire pendant une minute seulement.
        </p>
        <h2>Stockage local</h2>
        <p>
          Le site peut enregistrer dans votre navigateur : votre choix de pays, l'activation de l'historique et les résumés que vous avez choisi d'enregistrer. Vous pouvez tout supprimer en désactivant l'historique ou en effaçant les données du site dans votre navigateur.
        </p>
        <h2>Ce que nous ne demandons jamais</h2>
        <p>Mot de passe, code reçu par SMS, code de carte, numéro complet de carte bancaire ou pièce d'identité : ne les saisissez jamais, ici comme ailleurs.</p>
      </div>
    </div>
  );
}
