import type { Metadata } from "next";
import Link from "next/link";
import { HelpPageClient } from "@/components/help/HelpPageClient";
import { Notice, PageTitle } from "@/components/ui";

export const metadata: Metadata = { title: "Aide et ressources officielles" };

export default function AidePage() {
  return (
    <div className="container-page max-w-4xl py-8 sm:py-12">
      <PageTitle
        eyebrow="Aide"
        title="Ressources officielles"
        intro="Les services d'aide et de signalement dépendent de votre pays. Choisissez-le pour afficher des ressources dont la source a été vérifiée."
      />
      <HelpPageClient />
      <div className="mt-10 space-y-3">
        <Notice tone="neutral" title="Comment ces ressources sont-elles choisies ?">
          Chaque ressource a été vérifiée manuellement sur une page officielle, indiquée avec sa date de vérification. VerifArnaque n'affiche aucun numéro ni adresse qui n'aurait pas été vérifié. Les coordonnées pouvant évoluer, la page de l'organisme fait toujours foi.
        </Notice>
        <p className="text-nuit-700">
          Vous avez déjà cliqué, répondu ou payé ?{" "}
          <Link href="/deja-clique" className="font-semibold text-action-700 underline underline-offset-2">
            Voir les étapes adaptées à votre situation
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
