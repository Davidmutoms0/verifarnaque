"use client";
import { useEffect, useId, useRef, useState } from "react";
import { ImageUp, LoaderCircle, Lock, QrCode, ScanSearch, X } from "lucide-react";
import { validateImageFile } from "@/lib/image/validate";
import { LIMITS } from "@/lib/analysis/types";
import { parseUrl } from "@/lib/analysis/rules/url";
import { Notice } from "@/components/ui";
import { SensitiveWarning } from "./SensitiveWarning";

type OcrState = { status: "idle" } | { status: "running"; progress: number } | { status: "done" } | { status: "failed"; message: string };

/**
 * Relecture du texte extrait : l'utilisateur peut corriger le texte avant analyse.
 * Composant isolé (testable sans OCR).
 */
export function OcrReview({
  text,
  onTextChange,
  onAnalyze,
  failed,
  error,
}: {
  text: string;
  onTextChange: (t: string) => void;
  onAnalyze: () => void;
  failed?: boolean;
  error?: string | null;
}) {
  const id = useId();
  const tooLong = text.length > LIMITS.textMax;
  return (
    <div className="space-y-3">
      <label htmlFor={id} className="label">
        {failed ? "Saisissez le texte de l'image" : "Texte extrait de l'image — vérifiez-le et corrigez-le si besoin"}
      </label>
      <textarea
        id={id}
        className="field min-h-[180px]"
        value={text}
        onChange={(e) => onTextChange(e.target.value)}
        aria-invalid={tooLong || Boolean(error) || undefined}
        aria-describedby={`${id}-help${error ? ` ${id}-err` : ""}`}
        placeholder="Le texte reconnu apparaîtra ici. Vous pouvez aussi le saisir vous-même."
      />
      <p id={`${id}-help`} className={`text-sm ${tooLong ? "font-semibold text-red-800" : "text-nuit-600"}`}>
        {text.length.toLocaleString("fr-FR")} / {LIMITS.textMax.toLocaleString("fr-FR")} caractères
        {tooLong ? " — texte trop long : gardez la partie qui contient la demande et les liens." : ". La reconnaissance automatique peut se tromper (lettres, chiffres, liens)."}
      </p>
      {error && (
        <p id={`${id}-err`} role="alert" className="font-medium text-red-800">
          {error}
        </p>
      )}
      <SensitiveWarning text={text} onChange={onTextChange} />
      <button type="button" className="btn-primary w-full sm:w-auto" onClick={onAnalyze}>
        <ScanSearch className="h-5 w-5" aria-hidden="true" /> Analyser ce texte
      </button>
    </div>
  );
}

export function ImageAnalyzer({
  onAnalyzeText,
  onAnalyzeUrl,
  externalNotice,
}: {
  onAnalyzeText: (text: string) => void;
  onAnalyzeUrl: (url: string) => void;
  externalNotice?: React.ReactNode;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [qr, setQr] = useState<{ status: "idle" | "searching" | "none" | "found"; value?: string }>({ status: "idle" });
  const [ocr, setOcr] = useState<OcrState>({ status: "idle" });
  const [text, setText] = useState("");
  const [textError, setTextError] = useState<string | null>(null);
  const runId = useRef(0);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  function reset() {
    runId.current++;
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    setFileError(null);
    setQr({ status: "idle" });
    setOcr({ status: "idle" });
    setText("");
    setTextError(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function handleFile(file: File | undefined) {
    if (!file) return;
    reset();
    const myRun = ++runId.current;
    const v = await validateImageFile(file);
    if (!v.ok) {
      setFileError(v.error);
      return;
    }
    setPreview(URL.createObjectURL(file));
    let canvas: HTMLCanvasElement;
    try {
      const { fileToCanvas } = await import("@/lib/image/process");
      canvas = await fileToCanvas(file);
    } catch {
      setFileError("Cette image n'a pas pu être lue par votre navigateur. Essayez une autre capture d'écran.");
      return;
    }
    // 1. QR code (rapide)
    setQr({ status: "searching" });
    try {
      const { decodeQr } = await import("@/lib/image/process");
      const value = await decodeQr(canvas);
      if (myRun !== runId.current) return;
      setQr(value ? { status: "found", value } : { status: "none" });
    } catch {
      if (myRun === runId.current) setQr({ status: "none" });
    }
    // 2. OCR (plus long)
    setOcr({ status: "running", progress: 0 });
    try {
      const { runOcr } = await import("@/lib/image/process");
      const result = await runOcr(canvas, (p) => myRun === runId.current && setOcr({ status: "running", progress: p }));
      if (myRun !== runId.current) return;
      if (result.replace(/\s/g, "").length < 4) {
        setOcr({ status: "failed", message: "Aucun texte lisible n'a été trouvé dans cette image." });
      } else {
        setText(result.slice(0, LIMITS.textMax + 500));
        setOcr({ status: "done" });
      }
    } catch {
      if (myRun === runId.current) setOcr({ status: "failed", message: "La lecture automatique du texte (OCR) a échoué sur cet appareil." });
    }
  }

  const qrUrl = qr.status === "found" && qr.value ? parseUrl(qr.value) : null;

  return (
    <div className="space-y-5">
      <Notice tone="info">
        <span className="inline-flex items-start gap-2">
          <Lock className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>L'image est lue directement sur votre appareil (texte et QR code). Elle n'est envoyée à aucun serveur et n'est pas conservée. Une adresse trouvée dans un QR code n'est jamais ouverte.</span>
        </span>
      </Notice>

      {!preview && (
        <div>
          <label htmlFor={inputId} className="flex min-h-[160px] cursor-pointer flex-col items-center justify-center gap-2 rounded-carte border-2 border-dashed border-nuit-300 bg-white p-6 text-center hover:border-action-700 focus-within:border-action-700">
            <ImageUp className="h-10 w-10 text-action-700" aria-hidden="true" />
            <span className="text-lg font-semibold">Choisir une capture d'écran ou une photo</span>
            <span className="text-sm text-nuit-600">PNG, JPEG ou WebP — {LIMITS.imageMaxBytes / 1024 / 1024} Mo maximum</span>
          </label>
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            aria-describedby={fileError ? `${inputId}-err` : undefined}
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
          {fileError && (
            <p id={`${inputId}-err`} role="alert" className="mt-3 font-medium text-red-800">
              {fileError}
            </p>
          )}
        </div>
      )}

      {preview && (
        <div className="card space-y-4">
          <div className="flex items-start justify-between gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Aperçu de l'image importée" className="max-h-64 w-auto max-w-full rounded-lg border border-nuit-100 object-contain" />
            <button type="button" className="btn-ghost btn-sm shrink-0" onClick={reset}>
              <X className="h-4 w-4" aria-hidden="true" /> Changer d'image
            </button>
          </div>

          <div role="status" aria-live="polite" className="space-y-2 text-[15px]">
            {qr.status === "searching" && (
              <p className="flex items-center gap-2 text-nuit-700">
                <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> Recherche d'un QR code…
              </p>
            )}
            {ocr.status === "running" && (
              <p className="flex items-center gap-2 text-nuit-700">
                <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> Lecture du texte en cours sur votre appareil… {ocr.progress > 0 ? `${ocr.progress} %` : "(préparation)"}
              </p>
            )}
          </div>

          {qr.status === "found" && qr.value && (
            <div className="rounded-xl border border-nuit-200 bg-nuit-50 p-4">
              <p className="flex items-center gap-2 font-semibold">
                <QrCode className="h-5 w-5" aria-hidden="true" /> QR code détecté — contenu extrait (non ouvert)
              </p>
              <p className="mt-2 break-all font-mono text-[15px]" translate="no">
                {qr.value.slice(0, 500)}
              </p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                {qrUrl?.ok ? (
                  <button type="button" className="btn-primary btn-sm" onClick={() => onAnalyzeUrl(qr.value!)}>
                    Analyser cette adresse
                  </button>
                ) : (
                  <button type="button" className="btn-primary btn-sm" onClick={() => onAnalyzeText(qr.value!)}>
                    Analyser ce contenu
                  </button>
                )}
              </div>
            </div>
          )}
          {qr.status === "none" && <p className="text-sm text-nuit-600">Aucun QR code détecté dans l'image.</p>}

          {ocr.status === "failed" && (
            <Notice tone="warning" title="Lecture du texte impossible" role="alert">
              {ocr.message} Vous pouvez recopier le texte du message ci-dessous, ou réessayer avec une capture plus nette.
            </Notice>
          )}

          {(ocr.status === "done" || ocr.status === "failed") && (
            <>
              {externalNotice}
              <OcrReview
                text={text}
                failed={ocr.status === "failed"}
                error={textError}
                onTextChange={(t) => {
                  setText(t);
                  setTextError(null);
                }}
                onAnalyze={() => {
                  if (!text.trim()) return setTextError("Le texte est vide : saisissez ou corrigez le texte à analyser.");
                  if (text.length > LIMITS.textMax) return setTextError(`Le texte dépasse ${LIMITS.textMax.toLocaleString("fr-FR")} caractères.`);
                  onAnalyzeText(text);
                }}
              />
            </>
          )}
        </div>
      )}
    </div>
  );
}
