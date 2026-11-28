"use client";
import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { clearHistory, deleteHistoryItem, getHistory, isHistoryEnabled, setHistoryEnabled, type HistoryItem } from "@/lib/history/local";
import { VerdictBadge } from "@/components/result/verdict-style";
import { Notice } from "@/components/ui";
import { t } from "@/lib/i18n";

const KIND_LABEL = { message: "Message", url: "Lien", sender: "Expéditeur", image: "Image" } as const;

export function HistoryManager() {
  const [ready, setReady] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [status, setStatus] = useState("");

  useEffect(() => {
    const sync = () => {
      setEnabled(isHistoryEnabled());
      setItems(getHistory());
    };
    sync();
    setReady(true);
    window.addEventListener("va-history-change", sync);
    return () => window.removeEventListener("va-history-change", sync);
  }, []);

  if (!ready) return null;

  return (
    <div className="space-y-6">
      <section className="card space-y-4" aria-labelledby="hist-reglage">
        <h2 id="hist-reglage" className="text-xl font-bold">Réglage</h2>
        <p className="leading-relaxed text-nuit-700">
          L'historique est <strong>désactivé par défaut</strong>. Si vous l'activez, vous pourrez enregistrer, résultat par résultat, un résumé de l'analyse (type de contenu, verdict, confiance, titres des indices, nom de domaine) <strong>sur cet appareil uniquement</strong>. Le texte du message, les images et les numéros ne sont jamais enregistrés. Rien n'est envoyé au serveur.
        </p>
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            className="mt-1 h-6 w-6 shrink-0 accent-action-700"
            checked={enabled}
            onChange={(e) => {
              setHistoryEnabled(e.target.checked);
              setStatus(e.target.checked ? "Historique local activé." : "Historique local désactivé et effacé.");
            }}
          />
          <span className="text-[16px] font-semibold">J'active l'historique local sur cet appareil</span>
        </label>
        <p className="text-sm text-nuit-600">Désactiver l'historique efface immédiatement tous les résumés enregistrés.</p>
      </section>

      <p role="status" aria-live="polite" className="min-h-[1.25rem] text-sm font-medium text-action-800">
        {status}
      </p>

      {enabled && (
        <section aria-labelledby="hist-liste" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="hist-liste" className="text-xl font-bold">
              Résumés enregistrés ({items.length})
            </h2>
            {items.length > 0 && (
              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => {
                  clearHistory();
                  setStatus("Historique effacé.");
                }}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" /> Tout effacer
              </button>
            )}
          </div>
          {items.length === 0 ? (
            <Notice tone="neutral">Aucun résumé enregistré. Après une analyse, utilisez le bouton « Enregistrer dans l'historique local ».</Notice>
          ) : (
            <ul className="space-y-3">
              {items.map((i) => (
                <li key={i.id} className="card">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <VerdictBadge verdict={i.verdict} size="sm" />
                      <span className="text-sm text-nuit-600">
                        {KIND_LABEL[i.inputKind]} · confiance {t.confidence[i.confidence].label.toLowerCase()} · {new Date(i.savedAt).toLocaleString("fr-FR")}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn-ghost btn-sm"
                      onClick={() => {
                        deleteHistoryItem(i.id);
                        setStatus("Résumé supprimé.");
                      }}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" /> Supprimer<span className="sr-only"> ce résumé</span>
                    </button>
                  </div>
                  {i.domains.length > 0 && (
                    <p className="mt-2 break-all font-mono text-sm" translate="no">
                      {i.domains.join(", ")}
                    </p>
                  )}
                  {i.signalTitles.length > 0 && (
                    <ul className="mt-2 list-disc pl-5 text-sm text-nuit-700">
                      {i.signalTitles.map((s, k) => (
                        <li key={k}>{s}</li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
