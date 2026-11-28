"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ClipboardCopy, Globe, History, RotateCcw, ShieldAlert } from "lucide-react";
import type { AnalysisResult } from "@/lib/analysis/types";
import { t } from "@/lib/i18n";
import { ConfidenceMeter, SEVERITY_STYLE, VERDICT_STYLE } from "./verdict-style";
import { ReportPanel } from "./ReportPanel";
import { Notice } from "@/components/ui";
import type { ConfigState } from "@/hooks/usePublicConfig";
import { isHistoryEnabled, saveToHistory } from "@/lib/history/local";

const STATUS_TEXT = {
  reputation: {
    non_configure: "Non configurée sur ce site : la réputation du site n'a pas été vérifiée en ligne.",
    non_demande: "Non demandée : aucune adresse n'a été transmise à un service externe.",
    effectue: "Effectuée (voir les sources ci-dessous).",
    echec: "Échec : le service était indisponible. Le résultat repose sur l'analyse locale.",
    sans_objet: "Sans objet : aucun lien à vérifier.",
  },
  ai: {
    non_configure: "Non configurée sur ce site.",
    non_demande: "Non demandée : votre texte n'a été transmis à aucun service d'IA.",
    effectue: "Effectuée avec votre accord. Chaque élément cité provient de votre texte.",
    echec: "Échec : le service était indisponible. Le résultat repose sur l'analyse locale.",
    rejete: "Réponse rejetée car non conforme : elle n'a pas été prise en compte.",
    sans_objet: "Sans objet.",
  },
} as const;

export interface ResultMeta {
  /** Contenu analysé (gardé en mémoire uniquement, pour un éventuel signalement volontaire) */
  original: string;
  networkError?: string | null;
}

export function ResultView({ result, meta, config, onReset }: { result: AnalysisResult; meta: ResultMeta; config: ConfigState; onReset: () => void }) {
  const style = VERDICT_STYLE[result.verdict];
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [copyStatus, setCopyStatus] = useState<"idle" | "ok" | "error">("idle");
  const [historyEnabled, setHistoryEnabledState] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    headingRef.current?.focus();
    setHistoryEnabledState(isHistoryEnabled());
  }, []);

  const adviceText = () =>
    [
      `VerifArnaque — résultat : ${t.verdict[result.verdict].label} (confiance ${t.confidence[result.confidence].label.toLowerCase()})`,
      "",
      result.summary,
      "",
      "Conseils :",
      ...result.safeSteps.map((s) => `- ${s}`),
      "",
      "Ce résultat est une aide à la prévention, pas une garantie.",
    ].join("\n");

  async function copyAdvice() {
    const text = adviceText();
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(ta);
        if (!ok) throw new Error("copy");
      }
      setCopyStatus("ok");
    } catch {
      setCopyStatus("error");
    }
  }

  return (
    <div className="space-y-6" data-testid="resultat">
      {meta.networkError && (
        <Notice tone="warning" title="La vérification en ligne n'a pas abouti" role="alert">
          {meta.networkError} Le résultat ci-dessous repose uniquement sur l'analyse locale, réalisée sur votre appareil.
        </Notice>
      )}

      {/* Verdict */}
      <section aria-labelledby="verdict-titre" className={`rounded-carte border-2 p-5 sm:p-6 ${style.box}`}>
        <div className="flex items-start gap-4">
          <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${style.iconBox}`}>
            <style.Icon className="h-8 w-8" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold uppercase tracking-wide text-nuit-600">Résultat de l'analyse</p>
            <h2 id="verdict-titre" ref={headingRef} tabIndex={-1} className={`text-2xl font-extrabold leading-tight sm:text-3xl ${style.text} outline-none`}>
              {t.verdict[result.verdict].label}
            </h2>
          </div>
        </div>
        <p className="mt-4 text-lg leading-relaxed text-nuit-900">{result.summary}</p>
        <div className="mt-5 rounded-xl bg-white/70 p-4">
          <p className="flex flex-wrap items-center gap-3 font-semibold">
            <span>Confiance dans l'analyse : {t.confidence[result.confidence].label}</span>
            <ConfidenceMeter confidence={result.confidence} />
          </p>
          <p className="mt-1 text-sm text-nuit-700">
            {t.confidence[result.confidence].help} Elle mesure la quantité d'éléments examinés, pas la sécurité du contenu.
          </p>
        </div>
      </section>

      {/* Domaines analysés : texte brut, jamais cliquable */}
      {result.urls.length > 0 && (
        <section aria-labelledby="domaines-titre" className="card">
          <h2 id="domaines-titre" className="flex items-center gap-2 text-lg font-bold">
            <Globe className="h-5 w-5 text-nuit-500" aria-hidden="true" /> {result.urls.length > 1 ? "Adresses analysées (non ouvertes)" : "Adresse analysée (non ouverte)"}
          </h2>
          <ul className="mt-3 space-y-3">
            {result.urls.map((u, i) => (
              <li key={i} className="rounded-xl bg-nuit-50 p-3">
                <p className="text-sm text-nuit-600">Nom de domaine principal</p>
                <p className="break-all font-mono text-lg font-semibold text-nuit-900" translate="no">
                  {u.registrableDomain ?? u.hostname}
                </p>
                {u.hostname !== u.registrableDomain && (
                  <p className="mt-1 break-all text-sm text-nuit-700" translate="no">
                    Hôte complet : <span className="font-mono">{u.hostname}</span>
                  </p>
                )}
                <p className="mt-1 break-all text-sm text-nuit-600" translate="no">
                  Adresse saisie : <span className="font-mono">{u.input}</span>
                </p>
              </li>
            ))}
          </ul>
          <p className="help">Le domaine principal est la partie juste avant l'extension (.fr, .com…). C'est lui qui indique le site réellement visité.</p>
        </section>
      )}

      {/* Indicateurs */}
      <section aria-labelledby="signaux-titre">
        <h2 id="signaux-titre" className="text-xl font-bold">
          {result.signals.length ? `Ce que nous avons observé (${result.signals.length})` : "Ce que nous avons observé"}
        </h2>
        {result.signals.length === 0 ? (
          <p className="card mt-3 text-nuit-700">
            Aucun indicateur particulier n'a été repéré par les règles d'analyse. Cela ne confirme pas que le contenu est légitime.
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {result.signals.map((s, i) => {
              const sev = SEVERITY_STYLE[s.severity];
              return (
                <li key={i} className="card">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${sev.chip}`}>
                      <sev.Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      {t.severity[s.severity]}
                    </span>
                    <span className="text-xs font-medium text-nuit-600">
                      {t.source[s.source]} · {t.detector[s.detector]}
                    </span>
                  </div>
                  <h3 className="mt-2 text-lg font-bold leading-snug">{s.title}</h3>
                  <p className="mt-2 text-sm font-semibold text-nuit-600">Élément observé :</p>
                  <p className="mt-1 break-words rounded-lg border-l-4 border-nuit-300 bg-nuit-50 px-3 py-2 font-mono text-[15px] text-nuit-900" translate="no">
                    {s.evidence}
                  </p>
                  <p className="mt-3 leading-relaxed text-nuit-700">
                    <span className="font-semibold text-nuit-900">Pourquoi c'est important : </span>
                    {s.explanation}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {result.notes.length > 0 && (
        <section aria-label="Remarques" className="space-y-2">
          {result.notes.map((n, i) => (
            <Notice key={i} tone="neutral">
              {n}
            </Notice>
          ))}
        </section>
      )}

      {/* Actions recommandées */}
      <section aria-labelledby="conseils-titre" className="card border-action-100">
        <h2 id="conseils-titre" className="text-xl font-bold">Que faire maintenant ?</h2>
        <ol className="mt-3 space-y-3">
          {result.safeSteps.map((step, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-action-700 text-sm font-bold text-white" aria-hidden="true">
                {i + 1}
              </span>
              <span className="leading-relaxed text-nuit-800">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* Boutons */}
      <section aria-label="Actions" className="grid gap-3 sm:grid-cols-2">
        <button type="button" className="btn-primary" onClick={onReset}>
          <RotateCcw className="h-5 w-5" aria-hidden="true" /> Vérifier un autre message
        </button>
        <Link href="/deja-clique" className="btn-secondary">
          <ShieldAlert className="h-5 w-5" aria-hidden="true" /> J'ai déjà cliqué ou répondu
        </Link>
        <button type="button" className="btn-secondary" onClick={copyAdvice}>
          <ClipboardCopy className="h-5 w-5" aria-hidden="true" /> Copier les conseils
        </button>
        {historyEnabled ? (
          <button
            type="button"
            className="btn-secondary"
            disabled={saved}
            onClick={() => {
              if (saveToHistory(result)) setSaved(true);
            }}
          >
            <History className="h-5 w-5" aria-hidden="true" /> {saved ? "Enregistré dans l'historique local" : "Enregistrer dans l'historique local"}
          </button>
        ) : (
          <Link href="/historique" className="btn-ghost border-2 border-dashed border-nuit-200">
            <History className="h-5 w-5" aria-hidden="true" /> Historique local (facultatif, désactivé)
          </Link>
        )}
      </section>
      <p role="status" aria-live="polite" className="min-h-[1.5rem] text-sm font-medium">
        {copyStatus === "ok" && <span className="text-action-800">Conseils copiés dans le presse-papiers.</span>}
        {copyStatus === "error" && <span className="text-red-800">La copie automatique a échoué. Sélectionnez le texte des conseils pour le copier manuellement.</span>}
        {saved && <span className="text-action-800"> Résumé enregistré sur cet appareil (sans le contenu du message).</span>}
      </p>

      <ReportPanel result={result} original={meta.original} config={config} />

      {/* Transparence : vérifications réalisées et limites */}
      <section aria-labelledby="limites-titre" className="card bg-nuit-50/60">
        <h2 id="limites-titre" className="text-lg font-bold">Vérifications réalisées et limites</h2>
        <dl className="mt-3 space-y-2 text-[15px]">
          <div>
            <dt className="font-semibold">Analyse par règles locales</dt>
            <dd className="text-nuit-700">Effectuée.</dd>
          </div>
          <div>
            <dt className="font-semibold">Réputation du lien en ligne</dt>
            <dd className="text-nuit-700">{STATUS_TEXT.reputation[result.external.reputation]}</dd>
          </div>
          <div>
            <dt className="font-semibold">Analyse IA complémentaire</dt>
            <dd className="text-nuit-700">{STATUS_TEXT.ai[result.external.ai]}</dd>
          </div>
        </dl>
        {result.sources.length > 0 && (
          <>
            <h3 className="mt-4 font-semibold">Sources réellement consultées</h3>
            <ul className="mt-1 space-y-1 text-[15px] text-nuit-700">
              {result.sources.map((s, i) => (
                <li key={i}>
                  {s.name} ({s.url}) — vérifié le {new Date(s.checkedAt).toLocaleString("fr-FR")}
                </li>
              ))}
            </ul>
          </>
        )}
        <h3 className="mt-4 font-semibold">Limites</h3>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-[15px] text-nuit-700">
          {result.limitations.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-nuit-600">Analyse réalisée le {new Date(result.analyzedAt).toLocaleString("fr-FR")}. {saved ? "Un résumé (sans le contenu) a été enregistré sur cet appareil à votre demande." : "Rien n'a été enregistré."}</p>
      </section>
    </div>
  );
}
