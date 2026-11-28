"use client";
import { useRouter } from "next/navigation";
import { ScanSearch } from "lucide-react";
import { PREFILL_KEY } from "@/lib/prefill";

export function TryExampleButton({ kind, content }: { kind: "message" | "url"; content: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className="btn-secondary btn-sm"
      onClick={() => {
        try {
          sessionStorage.setItem(PREFILL_KEY, JSON.stringify(kind === "url" ? { mode: "url", url: content } : { mode: "message", text: content }));
        } catch {
          /* stockage indisponible */
        }
        router.push(`/verifier?mode=${kind}`);
      }}
    >
      <ScanSearch className="h-4 w-4" aria-hidden="true" /> Analyser cet exemple
    </button>
  );
}
