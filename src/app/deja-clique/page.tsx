import type { Metadata } from "next";
import { ClickedHelp } from "@/components/help/ClickedHelp";
import { PageTitle } from "@/components/ui";

export const metadata: Metadata = { title: "J'ai déjà cliqué ou répondu" };

export default function DejaCliquePage() {
  return (
    <div className="container-page max-w-3xl py-8 sm:py-12">
      <PageTitle
        eyebrow="Aide après une interaction"
        title="J'ai déjà cliqué ou répondu"
        intro="Cela arrive à tout le monde. Respirez : des étapes simples permettent souvent de limiter les conséquences."
      />
      <ClickedHelp />
      <p className="mt-10 text-sm text-nuit-600">
        Ces conseils sont généraux et ne remplacent pas l'avis de votre banque, des services officiels ou d'un professionnel. VerifArnaque ne peut ni récupérer de l'argent, ni supprimer une infection.
      </p>
    </div>
  );
}
