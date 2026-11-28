"use client";
import { useMemo } from "react";
import { EyeOff } from "lucide-react";
import { detectSensitive, maskSensitive, summarizeFindings, type SensitiveType } from "@/lib/analysis/sensitive";

/**
 * Alerte si le texte semble contenir des informations personnelles ou sensibles,
 * avec possibilité de les masquer avant l'analyse. Détection locale, heuristique.
 */
export function SensitiveWarning({ text, onChange }: { text: string; onChange: (masked: string) => void }) {
  const findings = useMemo(() => (text.length > 3 ? detectSensitive(text) : []), [text]);
  const summary = useMemo(() => summarizeFindings(findings), [findings]);
  if (!summary.length) return null;
  const critical = summary.filter((s) => s.critical);
  const criticalTypes = critical.map((s) => s.type) as SensitiveType[];

  return (
    <div
      className={`rounded-xl border p-4 ${critical.length ? "border-amber-500 bg-amber-50 text-amber-950" : "border-nuit-200 bg-nuit-50 text-nuit-800"}`}
      role="status"
      aria-live="polite"
      data-testid="alerte-donnees-sensibles"
    >
      <p className="flex items-center gap-2 font-semibold">
        <EyeOff className="h-5 w-5" aria-hidden="true" />
        {critical.length ? "Votre texte semble contenir des informations sensibles" : "Votre texte contient des coordonnées"}
      </p>
      <ul className="mt-2 list-disc space-y-0.5 pl-6 text-[15px]">
        {summary.map((s) => (
          <li key={s.type}>
            {s.label}
            {s.count > 1 ? ` (${s.count})` : ""}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[15px] leading-relaxed">
        L'analyse de base se fait sur votre appareil. Vous pouvez néanmoins masquer ces éléments : ils ne sont pas nécessaires pour repérer une fraude (un numéro à rappeler peut toutefois être un indice utile).
      </p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        {critical.length > 0 && (
          <button type="button" className="btn-primary btn-sm" onClick={() => onChange(maskSensitive(text, criticalTypes, findings))}>
            Masquer les codes et données bancaires
          </button>
        )}
        <button type="button" className="btn-secondary btn-sm" onClick={() => onChange(maskSensitive(text, undefined, findings))}>
          Tout masquer
        </button>
      </div>
    </div>
  );
}
