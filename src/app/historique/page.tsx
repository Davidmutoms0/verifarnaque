import type { Metadata } from "next";
import { HistoryManager } from "@/components/history/HistoryManager";
import { PageTitle } from "@/components/ui";

export const metadata: Metadata = { title: "Historique local" };

export default function HistoriquePage() {
  return (
    <div className="container-page max-w-3xl py-8 sm:py-12">
      <PageTitle eyebrow="Facultatif" title="Historique local" intro="Gardez une trace de vos vérifications sur cet appareil, si vous le souhaitez." />
      <HistoryManager />
    </div>
  );
}
