import type { Metadata } from "next";
import { PageTitle } from "@/components/ui";

export const metadata: Metadata = { title: "Accessibilité" };

export default function AccessibilitePage() {
  return (
    <div className="container-page max-w-3xl py-8 sm:py-12">
      <PageTitle eyebrow="Informations" title="Accessibilité" intro="VerifArnaque vise le niveau AA des règles WCAG 2.2." />
      <div className="prose-va">
        <h2>Mesures mises en place</h2>
        <ul>
          <li>Navigation complète au clavier, lien d'évitement « Aller au contenu » et focus toujours visible.</li>
          <li>Statuts jamais communiqués par la seule couleur : chaque niveau associe une icône et un libellé.</li>
          <li>Contrastes de texte conformes au niveau AA, typographie lisible et tailles de texte généreuses.</li>
          <li>Zones tactiles d'au moins 44 × 44 pixels.</li>
          <li>Messages d'erreur explicites, reliés aux champs concernés, et annonces des changements d'état aux lecteurs d'écran.</li>
          <li>Respect de la préférence « réduire les animations » du système.</li>
          <li>Mise en page adaptée aux téléphones, tablettes et ordinateurs, et compatible avec le zoom du navigateur.</li>
        </ul>
        <h2>État de conformité</h2>
        <p>
          Aucun audit de conformité externe n'a encore été réalisé : le site ne revendique donc pas de conformité officielle. Les vérifications ont été faites en interne (clavier, contrastes, structure des titres, libellés).
        </p>
        <h2>Limites connues</h2>
        <ul>
          <li>La lecture automatique du texte d'une image (OCR) peut produire des erreurs : le texte extrait est toujours modifiable avant l'analyse.</li>
          <li>L'aperçu d'une image importée est décrit de façon générique.</li>
        </ul>
        <h2>Signaler un problème</h2>
        <p>Aucun canal de contact n'est encore configuré pour cette version. L'exploitant du site doit en indiquer un avant une mise en production.</p>
      </div>
    </div>
  );
}
