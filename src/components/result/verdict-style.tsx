import { CircleHelp, Info, OctagonAlert, ScanSearch, TriangleAlert } from "lucide-react";
import type { Confidence, Severity, Verdict } from "@/lib/analysis/types";
import { t } from "@/lib/i18n";

/** Chaque niveau combine couleur + icône + libellé (jamais la couleur seule). */
export const VERDICT_STYLE: Record<Verdict, { box: string; iconBox: string; text: string; Icon: typeof Info }> = {
  TRES_SUSPECT: { box: "border-red-600 bg-red-50", iconBox: "bg-red-600 text-white", text: "text-red-900", Icon: OctagonAlert },
  A_VERIFIER: { box: "border-amber-500 bg-amber-50", iconBox: "bg-amber-500 text-amber-950", text: "text-amber-950", Icon: TriangleAlert },
  AUCUN_SIGNAL_EVIDENT: { box: "border-nuit-300 bg-nuit-50", iconBox: "bg-nuit-700 text-white", text: "text-nuit-900", Icon: ScanSearch },
  INCONCLUSIF: { box: "border-slate-400 bg-slate-100", iconBox: "bg-slate-600 text-white", text: "text-slate-900", Icon: CircleHelp },
};

export const SEVERITY_STYLE: Record<Severity, { chip: string; Icon: typeof Info }> = {
  forte: { chip: "bg-red-100 text-red-900 ring-red-300", Icon: OctagonAlert },
  moyenne: { chip: "bg-amber-100 text-amber-950 ring-amber-300", Icon: TriangleAlert },
  faible: { chip: "bg-slate-100 text-slate-800 ring-slate-300", Icon: Info },
};

export function VerdictBadge({ verdict, size = "md" }: { verdict: Verdict; size?: "sm" | "md" }) {
  const s = VERDICT_STYLE[verdict];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-semibold ${s.box} ${s.text} ${size === "sm" ? "text-xs" : "text-sm"}`}>
      <s.Icon className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} aria-hidden="true" />
      {t.verdict[verdict].label}
    </span>
  );
}

export function ConfidenceMeter({ confidence }: { confidence: Confidence }) {
  const level = confidence === "FAIBLE" ? 1 : confidence === "MOYENNE" ? 2 : 3;
  return (
    <span className="inline-flex items-center gap-1" aria-hidden="true">
      {[1, 2, 3].map((i) => (
        <span key={i} className={`h-2.5 w-6 rounded-full ${i <= level ? "bg-nuit-700" : "bg-nuit-100"}`} />
      ))}
    </span>
  );
}
