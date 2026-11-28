"use client";
import Link from "next/link";
import { useEffect, useId, useMemo, useState } from "react";
import { Flag, LoaderCircle, Send } from "lucide-react";
import type { AnalysisResult } from "@/lib/analysis/types";
import { LIMITS } from "@/lib/analysis/types";
import { redactForReport } from "@/lib/analysis/sensitive";
import { Notice } from "@/components/ui";
import type { ConfigState } from "@/hooks/usePublicConfig";
import { getStoredCountry } from "@/lib/country";

type SendState =
  | { status: "idle" }
  | { status: "sending" }
  | { status: "sent"; id: string; receivedAt: string }
  | { status: "error"; message: string };

/**
 * Signalement volontaire. Le bouton n'est proposé que si le serveur indique qu'un
 * service de réception est configuré ; « reçu » n'est affiché qu'après confirmation
 * explicite du serveur (HTTP 201 + ok: true).
 */
export function ReportPanel({ result, original, config }: { result: AnalysisResult; original: string; config: ConfigState }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [consent, setConsent] = useState(false);
  const [country, setCountry] = useState<string | undefined>(undefined);
  const [honeypot, setHoneypot] = useState("");
  const [state, setState] = useState<SendState>({ status: "idle" });
  const ids = { text: useId(), consent: useId(), err: useId() };

  const redacted = useMemo(() => redactForReport(original).slice(0, LIMITS.reportTextMax), [original]);
  useEffect(() => {
    setText(redacted);
    setCountry(getStoredCountry() ?? undefined);
  }, [redacted]);

  if (config.status === "loading") return null;
  if (config.status === "error" || !config.config.reports.available) {
    return (
      <Notice tone="neutral" title="Signalement à VerifArnaque : non disponible">
        Aucun service de réception des signalements n'est configuré sur ce site, aucun envoi n'est donc possible ici. Vous pouvez signaler ce contenu aux services officiels :{" "}
        <Link href="/aide" className="font-semibold text-action-700 underline underline-offset-2">
          voir les ressources officielles
        </Link>
        .
      </Notice>
    );
  }

  if (state.status === "sent") {
    return (
      <Notice tone="info" title="Signalement reçu par le serveur" role="status">
        Le serveur a confirmé la réception le {new Date(state.receivedAt).toLocaleString("fr-FR")} (référence {state.id.slice(0, 8)}). Il sera examiné avant toute utilisation et ne sera jamais publié automatiquement.
      </Notice>
    );
  }

  async function send() {
    if (!consent) {
      setState({ status: "error", message: "Cochez la case d'accord pour envoyer le signalement." });
      return;
    }
    if (!text.trim()) {
      setState({ status: "error", message: "Le contenu du signalement est vide." });
      return;
    }
    setState({ status: "sending" });
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          consent: true,
          redactedText: text.slice(0, LIMITS.reportTextMax),
          inputKind: result.inputKind,
          verdict: result.verdict,
          signalTypes: [...new Set(result.signals.map((s) => s.type))],
          domains: result.urls.map((u) => u.registrableDomain ?? u.hostname).filter((d) => /^[a-z0-9.-]+$/i.test(d)),
          ...(country ? { country } : {}),
          ...(honeypot ? { website: honeypot } : {}),
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.status === 201 && data?.ok === true && typeof data.id === "string") {
        setState({ status: "sent", id: data.id, receivedAt: data.receivedAt });
      } else {
        setState({ status: "error", message: (data && data.message) || "Le signalement n'a pas pu être envoyé." });
      }
    } catch {
      setState({ status: "error", message: "Connexion impossible : le signalement n'a pas été envoyé." });
    }
  }

  if (!open) {
    return (
      <button type="button" className="btn-ghost w-full border-2 border-nuit-100 sm:w-auto" onClick={() => setOpen(true)}>
        <Flag className="h-5 w-5" aria-hidden="true" /> Signaler ce contenu
      </button>
    );
  }

  return (
    <section aria-labelledby="signalement-titre" className="card">
      <h2 id="signalement-titre" className="flex items-center gap-2 text-lg font-bold">
        <Flag className="h-5 w-5" aria-hidden="true" /> Signaler ce contenu (facultatif)
      </h2>
      <div className="mt-3 space-y-2 text-[15px] leading-relaxed text-nuit-700">
        <p className="font-semibold text-nuit-900">Ce qui sera transmis :</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>le texte ci-dessous, après masquage automatique des noms, numéros, adresses e-mail et postales, codes et coordonnées bancaires détectés ;</li>
          <li>les adresses web réduites à leur seul nom de domaine ;</li>
          <li>le résultat de l'analyse (verdict et types d'indices) et, si vous l'avez choisi, votre pays.</li>
        </ul>
        <p>Aucun compte, aucune adresse IP ni identifiant ne sont associés au signalement. Il reste privé, en attente de modération, et n'est jamais publié automatiquement.</p>
      </div>

      <label htmlFor={ids.text} className="label mt-4">
        Aperçu expurgé (vous pouvez encore le modifier)
      </label>
      <textarea id={ids.text} className="field min-h-[140px] font-mono text-sm" value={text} onChange={(e) => setText(e.target.value)} maxLength={LIMITS.reportTextMax} />
      <p className="help">Supprimez tout ce qui vous concerne personnellement. Le serveur applique à nouveau le masquage automatique.</p>

      {/* Champ piège anti-robots, invisible pour les humains et les lecteurs d'écran */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Site web
          <input tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
        </label>
      </div>

      <div className="mt-4 flex items-start gap-3">
        <input id={ids.consent} type="checkbox" className="mt-1 h-6 w-6 shrink-0 accent-action-700" checked={consent} onChange={(e) => setConsent(e.target.checked)} aria-describedby={state.status === "error" ? ids.err : undefined} />
        <label htmlFor={ids.consent} className="text-[15px] leading-relaxed">
          J'accepte d'envoyer ce contenu expurgé à VerifArnaque pour aider à repérer les fraudes. Je comprends qu'il sera examiné avant toute utilisation.
        </label>
      </div>

      {state.status === "error" && (
        <p id={ids.err} role="alert" className="mt-3 font-medium text-red-800">
          {state.message}
        </p>
      )}

      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <button type="button" className="btn-primary" onClick={send} disabled={state.status === "sending"}>
          {state.status === "sending" ? <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" /> : <Send className="h-5 w-5" aria-hidden="true" />}
          {state.status === "sending" ? "Envoi en cours…" : "Envoyer le signalement"}
        </button>
        <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>
          Annuler
        </button>
      </div>
    </section>
  );
}
