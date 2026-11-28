import type { Metadata } from "next";
import { PageTitle } from "@/components/ui";

export const metadata: Metadata = { title: "Conditions d'utilisation" };

export default function ConditionsPage() {
  return (
    <div className="container-page max-w-3xl py-8 sm:py-12">
      <PageTitle eyebrow="Informations" title="Conditions d'utilisation" />
      <div className="prose-va">
        <h2>Nature du service</h2>
        <p>
          VerifArnaque est un assistant de prévention gratuit qui aide à repérer des signes de fraude dans un message, un lien ou un numéro. Ce n'est ni une autorité officielle, ni un antivirus, ni un service de conseil juridique, bancaire ou technique. Il n'a aucun lien avec les organisations citées dans les exemples ou les analyses.
        </p>
        <h2>Portée des résultats</h2>
        <ul>
          <li>Un résultat est une aide à la décision fondée sur des indices. Il ne constitue ni une preuve, ni une garantie.</li>
          <li>« Aucun signe suspect évident détecté » ne signifie pas qu'un contenu est sûr.</li>
          <li>« Très suspect » ne signifie pas qu'une fraude est confirmée.</li>
          <li>Vous restez seul juge des suites à donner. En cas de doute, contactez l'organisation concernée par un canal officiel.</li>
        </ul>
        <h2>Utilisation acceptable</h2>
        <ul>
          <li>N'utilisez pas le service pour transmettre des informations personnelles concernant d'autres personnes au-delà de ce qui est nécessaire.</li>
          <li>Les signalements doivent être faits de bonne foi. Les envois abusifs ou automatisés sont limités et peuvent être rejetés.</li>
        </ul>
        <h2>Responsabilité</h2>
        <p>
          Le service est fourni tel quel. Malgré le soin apporté, il peut se tromper, être incomplet ou indisponible. Il ne peut ni récupérer de l'argent, ni supprimer un logiciel malveillant, ni intervenir auprès d'une banque ou d'une administration.
        </p>
        <p>Ces conditions sont un modèle à compléter par l'exploitant du site (identité de l'éditeur, hébergeur, droit applicable) avant une mise en production.</p>
      </div>
    </div>
  );
}
