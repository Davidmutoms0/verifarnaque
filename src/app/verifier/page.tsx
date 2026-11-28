import type { Metadata } from "next";
import { Verifier, type Mode } from "@/components/verify/Verifier";
import { PageTitle } from "@/components/ui";

export const metadata: Metadata = { title: "Vérifier un contenu" };

const MODES: Mode[] = ["message", "url", "sender", "image"];

export default async function VerifierPage({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const { mode } = await searchParams;
  const initialMode = MODES.includes(mode as Mode) ? (mode as Mode) : "message";
  return (
    <div className="container-page max-w-3xl py-8 sm:py-12">
      <PageTitle
        eyebrow="Vérifier"
        title="Qu'avez-vous reçu ?"
        intro="Choisissez le type de contenu. Aucun compte n'est nécessaire et rien n'est conservé par défaut."
      />
      <Verifier key={initialMode} initialMode={initialMode} />
    </div>
  );
}
