"use client";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { ImageUp, Link2, LoaderCircle, Mail, MessageSquareText, ScanSearch, ShieldAlert } from "lucide-react";
import { analyzeLocal } from "@/lib/analysis/engine";
import { AnalysisInputSchema, LIMITS, type AnalysisInput, type AnalysisResult, type InputKind } from "@/lib/analysis/types";
import { extractUrls, parseUrl } from "@/lib/analysis/rules/url";
import { usePublicConfig } from "@/hooks/usePublicConfig";
import { Notice } from "@/components/ui";
import { ResultView, type ResultMeta } from "@/components/result/ResultView";
import { SensitiveWarning } from "./SensitiveWarning";
import { ImageAnalyzer } from "./ImageAnalyzer";

export type Mode = InputKind;

const TABS: { mode: Mode; label: string; Icon: typeof Link2 }[] = [
  { mode: "message", label: "Message", Icon: MessageSquareText },
  { mode: "url", label: "Lien", Icon: Link2 },
  { mode: "sender", label: "Expéditeur", Icon: Mail },
  { mode: "image", label: "Image / QR", Icon: ImageUp },
];

export { PREFILL_KEY } from "@/lib/prefill";
import { PREFILL_KEY } from "@/lib/prefill";

type Phase = { name: "input" } | { name: "loading"; label: string } | { name: "result"; result: AnalysisResult; meta: ResultMeta };

interface FieldErrors {
  text?: string;
  url?: string;
  sender?: string;
  claimedOrg?: string;
}

export function Verifier({ initialMode = "message" }: { initialMode?: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [phase, setPhase] = useState<Phase>({ name: "input" });
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [sender, setSender] = useState("");
  const [msgSender, setMsgSender] = useState("");
  const [claimedOrg, setClaimedOrg] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [consent, setConsent] = useState({ reputation: false, ai: false });
  const config = usePublicConfig();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const topRef = useRef<HTMLDivElement>(null);
  const ids = { text: useId(), url: useId(), sender: useId(), msgSender: useId(), org: useId(), urlOrg: useId() };

  // Pré-remplissage depuis la page « Apprendre » (exemples fictifs), via sessionStorage
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(PREFILL_KEY);
      if (!raw) return;
      sessionStorage.removeItem(PREFILL_KEY);
      const p = JSON.parse(raw) as { mode: Mode; text?: string; url?: string };
      if (p.mode === "url" && p.url) {
        setMode("url");
        setUrl(p.url);
      } else if (p.text) {
        setMode("message");
        setText(p.text);
      }
    } catch {
      /* ignoré */
    }
  }, []);

  const parsedPreview = useMemo(() => (url.trim() ? parseUrl(url) : null), [url]);
  const textHasLinks = useMemo(() => (text.length > 6 ? extractUrls(text).length > 0 : false), [text]);

  const cfg = config.status === "ready" ? config.config : null;

  function selectMode(m: Mode) {
    setMode(m);
    setErrors({});
  }

  function onTabKey(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index;
    if (e.key === "ArrowRight") next = (index + 1) % TABS.length;
    else if (e.key === "ArrowLeft") next = (index - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = TABS.length - 1;
    else return;
    e.preventDefault();
    selectMode(TABS[next].mode);
    tabRefs.current[next]?.focus();
  }

  function reset() {
    setText("");
    setUrl("");
    setSender("");
    setMsgSender("");
    setClaimedOrg("");
    setErrors({});
    setConsent({ reputation: false, ai: false });
    setPhase({ name: "input" });
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ block: "start" }));
  }

  async function run(input: AnalysisInput, options: { fromOcr?: boolean; fromQr?: boolean } = {}) {
    const parsed = AnalysisInputSchema.safeParse(input);
    if (!parsed.success) {
      const fe: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const k = issue.path[0] as keyof FieldErrors;
        if (k && !fe[k]) fe[k] = issue.message;
      }
      setErrors(fe);
      const firstKey = Object.keys(fe)[0] as keyof FieldErrors | undefined;
      const idMap: Record<keyof FieldErrors, string> = { text: ids.text, url: ids.url, sender: ids.sender, claimedOrg: ids.org };
      if (firstKey) document.getElementById(idMap[firstKey])?.focus();
      return;
    }
    setErrors({});
    const original = input.text ?? input.url ?? input.sender ?? "";
    const wantsReputation = Boolean(cfg?.reputation.available && consent.reputation && (input.kind === "url" || extractUrls(input.text ?? "").length));
    const wantsAi = Boolean(cfg?.ai.available && consent.ai && (input.kind === "message" || input.kind === "image"));

    if (!wantsReputation && !wantsAi) {
      // Analyse entièrement locale : rien ne quitte l'appareil.
      setPhase({ name: "loading", label: "Analyse en cours sur votre appareil…" });
      await new Promise((r) => setTimeout(r, 30));
      const result = analyzeLocal(parsed.data, options);
      if (cfg) {
        // Statut réel des intégrations (non configurées / non demandées)
        result.external = {
          reputation: result.urls.length === 0 ? "sans_objet" : cfg.reputation.available ? "non_demande" : "non_configure",
          ai: input.kind === "message" || input.kind === "image" ? (cfg.ai.available ? "non_demande" : "non_configure") : "sans_objet",
        };
      }
      setPhase({ name: "result", result, meta: { original } });
      window.scrollTo({ top: 0 });
      return;
    }

    setPhase({ name: "loading", label: "Analyse en cours (vérifications en ligne demandées)…" });
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: parsed.data, consent: { reputation: wantsReputation, ai: wantsAi }, options }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) throw new Error(data?.message || `Le service a répondu avec une erreur (${res.status}).`);
      setPhase({ name: "result", result: data.result as AnalysisResult, meta: { original } });
    } catch (e) {
      // Repli : l'analyse locale reste toujours disponible
      const result = analyzeLocal(parsed.data, options);
      result.external = {
        reputation: wantsReputation ? "echec" : result.urls.length ? "non_demande" : "sans_objet",
        ai: wantsAi ? "echec" : "sans_objet",
      };
      result.limitations = [...result.limitations, "Les vérifications en ligne demandées n'ont pas pu être réalisées."];
      setPhase({
        name: "result",
        result,
        meta: { original, networkError: e instanceof Error && e.message !== "Failed to fetch" ? e.message : "Le service en ligne est injoignable (problème de réseau ou service indisponible)." },
      });
    }
    window.scrollTo({ top: 0 });
  }

  // ---------- Rendu ----------
  if (phase.name === "result") {
    return (
      <div ref={topRef}>
        <ResultView result={phase.result} meta={phase.meta} config={config} onReset={reset} />
      </div>
    );
  }

  const externalOptions = (kind: Mode, hasLinks: boolean) => {
    if (config.status === "loading") return null;
    const repAvail = cfg?.reputation.available && (kind === "url" || hasLinks);
    const aiAvail = cfg?.ai.available && (kind === "message" || kind === "image");
    if (!repAvail && !aiAvail) {
      return (
        <p className="flex items-start gap-2 text-sm text-nuit-600">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {config.status === "error"
            ? "Le serveur est injoignable : seule l'analyse locale est disponible. Elle fonctionne normalement."
            : "Vérifications en ligne non configurées sur ce site : l'analyse se fait localement, à partir des éléments présents dans votre contenu."}
        </p>
      );
    }
    return (
      <fieldset className="space-y-3 rounded-xl border border-nuit-100 bg-nuit-50/60 p-4">
        <legend className="px-1 text-sm font-bold text-nuit-800">Vérifications en ligne (facultatives)</legend>
        {repAvail && (
          <label className="flex items-start gap-3">
            <input type="checkbox" className="mt-1 h-6 w-6 shrink-0 accent-action-700" checked={consent.reputation} onChange={(e) => setConsent((c) => ({ ...c, reputation: e.target.checked }))} />
            <span className="text-[15px] leading-relaxed">
              Vérifier aussi la réputation du lien auprès de <strong>{cfg!.reputation.providerName}</strong>.{" "}
              <span className="text-nuit-600">Seules la ou les adresses web seront transmises (par notre serveur), pas le reste du message. Le lien ne sera pas ouvert.</span>
            </span>
          </label>
        )}
        {aiAvail && (
          <label className="flex items-start gap-3">
            <input type="checkbox" className="mt-1 h-6 w-6 shrink-0 accent-action-700" checked={consent.ai} onChange={(e) => setConsent((c) => ({ ...c, ai: e.target.checked }))} />
            <span className="text-[15px] leading-relaxed">
              Demander une analyse complémentaire par IA (<strong>{cfg!.ai.providerName}</strong>).{" "}
              <span className="text-nuit-600">Le texte sera transmis à ce service externe. Masquez d'abord toute information personnelle.</span>
            </span>
          </label>
        )}
      </fieldset>
    );
  };

  const busy = phase.name === "loading";

  return (
    <div ref={topRef} className="space-y-6">
      <div role="tablist" aria-label="Type de contenu à vérifier" className="grid grid-cols-2 gap-2 rounded-2xl bg-white p-1.5 shadow-sm ring-1 ring-nuit-100 sm:grid-cols-4">
        {TABS.map(({ mode: m, label, Icon }, i) => {
          const selected = mode === m;
          return (
            <button
              key={m}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`onglet-${m}`}
              aria-selected={selected}
              aria-controls={`panneau-${m}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => selectMode(m)}
              onKeyDown={(e) => onTabKey(e, i)}
              className={`flex min-h-[52px] items-center justify-center gap-2 rounded-xl px-3 text-[15px] font-semibold transition-colors ${
                selected ? "bg-nuit-900 text-white" : "text-nuit-700 hover:bg-nuit-50"
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              {label}
            </button>
          );
        })}
      </div>

      {busy && (
        <div role="status" aria-live="polite" className="card flex items-center gap-3">
          <LoaderCircle className="h-6 w-6 animate-spin text-action-700" aria-hidden="true" />
          <span className="font-medium">{phase.label}</span>
        </div>
      )}

      <div id={`panneau-${mode}`} role="tabpanel" aria-labelledby={`onglet-${mode}`} hidden={busy} className="card space-y-5">
        {mode === "message" && (
          <form
            noValidate
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              run({ kind: "message", text, sender: msgSender || undefined, claimedOrg: claimedOrg || undefined });
            }}
          >
            <div>
              <label htmlFor={ids.text} className="label">
                Collez ou saisissez le message reçu
              </label>
              <Notice tone="warning">Ne saisissez jamais votre mot de passe ni un code reçu par SMS.</Notice>
              <textarea
                id={ids.text}
                className="field mt-3 min-h-[200px]"
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  if (errors.text) setErrors((x) => ({ ...x, text: undefined }));
                }}
                placeholder="Exemple : « Votre colis est en attente, réglez les frais de livraison sur… »"
                aria-invalid={Boolean(errors.text) || text.length > LIMITS.textMax || undefined}
                aria-describedby={`${ids.text}-count${errors.text ? ` ${ids.text}-err` : ""}`}
              />
              <p id={`${ids.text}-count`} className={`mt-2 text-sm ${text.length > LIMITS.textMax ? "font-semibold text-red-800" : "text-nuit-600"}`}>
                {text.length.toLocaleString("fr-FR")} / {LIMITS.textMax.toLocaleString("fr-FR")} caractères
                {text.length > LIMITS.textMax && " — texte trop long : gardez la partie qui contient la demande et les liens."}
              </p>
              {errors.text && (
                <p id={`${ids.text}-err`} role="alert" className="mt-1 font-medium text-red-800">
                  {errors.text}
                </p>
              )}
            </div>

            <SensitiveWarning text={text} onChange={setText} />

            <details className="group rounded-xl border border-nuit-100 p-4">
              <summary className="flex min-h-[44px] cursor-pointer items-center font-semibold text-nuit-800">Ajouter l'expéditeur ou l'organisation annoncée (facultatif)</summary>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor={ids.msgSender} className="label">
                    Numéro ou adresse de l'expéditeur
                  </label>
                  <input id={ids.msgSender} className="field" value={msgSender} onChange={(e) => setMsgSender(e.target.value)} maxLength={LIMITS.senderMax} autoComplete="off" inputMode="email" />
                </div>
                <div>
                  <label htmlFor={ids.org} className="label">
                    Organisation qui prétend vous écrire
                  </label>
                  <input id={ids.org} className="field" value={claimedOrg} onChange={(e) => setClaimedOrg(e.target.value)} maxLength={LIMITS.claimedOrgMax} placeholder="Ex. : ma banque, La Poste, Ameli…" autoComplete="off" />
                </div>
              </div>
            </details>

            {externalOptions("message", textHasLinks)}

            <button type="submit" className="btn-primary w-full sm:w-auto" disabled={busy}>
              <ScanSearch className="h-5 w-5" aria-hidden="true" /> Analyser le message
            </button>
          </form>
        )}

        {mode === "url" && (
          <form
            noValidate
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              run({ kind: "url", url, claimedOrg: claimedOrg || undefined });
            }}
          >
            <div>
              <label htmlFor={ids.url} className="label">
                Adresse web (lien) à vérifier
              </label>
              <input
                id={ids.url}
                className="field font-mono"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  if (errors.url) setErrors((x) => ({ ...x, url: undefined }));
                }}
                placeholder="exemple : https://colis-suivi.example/abc"
                inputMode="url"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                aria-invalid={Boolean(errors.url) || undefined}
                aria-describedby={`${ids.url}-help${errors.url ? ` ${ids.url}-err` : ""}`}
              />
              <p id={`${ids.url}-help`} className="help">
                Copiez l'adresse sans l'ouvrir (appui long sur le lien puis « Copier le lien »). VerifArnaque ne l'ouvrira jamais.
              </p>
              {errors.url && (
                <p id={`${ids.url}-err`} role="alert" className="mt-1 font-medium text-red-800">
                  {errors.url}
                </p>
              )}
              {parsedPreview && (
                <div className="mt-3 rounded-xl bg-nuit-50 p-3" aria-live="polite">
                  {parsedPreview.ok ? (
                    <>
                      <p className="text-sm text-nuit-600">Nom de domaine qui sera analysé :</p>
                      <p className="break-all font-mono text-lg font-semibold" translate="no">
                        {parsedPreview.registrableDomain ?? parsedPreview.hostname}
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-nuit-700">{parsedPreview.reason}</p>
                  )}
                </div>
              )}
            </div>
            <div>
              <label htmlFor={ids.urlOrg} className="label">
                Organisation que ce lien prétend représenter (facultatif)
              </label>
              <input id={ids.urlOrg} className="field" value={claimedOrg} onChange={(e) => setClaimedOrg(e.target.value)} maxLength={LIMITS.claimedOrgMax} placeholder="Ex. : Ameli, La Poste, ma banque…" autoComplete="off" />
            </div>
            {externalOptions("url", true)}
            <button type="submit" className="btn-primary w-full sm:w-auto" disabled={busy}>
              <ScanSearch className="h-5 w-5" aria-hidden="true" /> Analyser le lien
            </button>
          </form>
        )}

        {mode === "sender" && (
          <form
            noValidate
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              run({ kind: "sender", sender, claimedOrg: claimedOrg || undefined });
            }}
          >
            <Notice tone="info" title="À savoir">
              Un numéro ou une adresse affichés peuvent être usurpés : ils ne suffisent jamais à confirmer l'identité de la personne qui vous contacte. VerifArnaque n'appelle et n'écrit jamais au numéro ou à l'adresse analysés.
            </Notice>
            <div>
              <label htmlFor={ids.sender} className="label">
                Numéro de téléphone ou adresse e-mail de l'expéditeur
              </label>
              <input
                id={ids.sender}
                className="field font-mono"
                value={sender}
                onChange={(e) => {
                  setSender(e.target.value);
                  if (errors.sender) setErrors((x) => ({ ...x, sender: undefined }));
                }}
                placeholder="06 XX XX XX XX ou nom@exemple.fr"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                aria-invalid={Boolean(errors.sender) || undefined}
                aria-describedby={errors.sender ? `${ids.sender}-err` : undefined}
              />
              {errors.sender && (
                <p id={`${ids.sender}-err`} role="alert" className="mt-1 font-medium text-red-800">
                  {errors.sender}
                </p>
              )}
            </div>
            <div>
              <label htmlFor={ids.org} className="label">
                Qui prétend vous contacter ? (facultatif)
              </label>
              <input id={ids.org} className="field" value={claimedOrg} onChange={(e) => setClaimedOrg(e.target.value)} maxLength={LIMITS.claimedOrgMax} placeholder="Ex. : ma banque, la CAF, un livreur…" autoComplete="off" />
            </div>
            <button type="submit" className="btn-primary w-full sm:w-auto" disabled={busy}>
              <ScanSearch className="h-5 w-5" aria-hidden="true" /> Analyser l'expéditeur
            </button>
          </form>
        )}

        {mode === "image" && (
          <ImageAnalyzer
            externalNotice={externalOptions("image", true)}
            onAnalyzeText={(t) => run({ kind: "image", text: t }, { fromOcr: true })}
            onAnalyzeUrl={(u) => run({ kind: "url", url: u }, { fromQr: true })}
          />
        )}
      </div>
    </div>
  );
}
