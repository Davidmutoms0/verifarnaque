"use client";
/**
 * Traitement d'image 100 % local (navigateur) : décodage, QR code et OCR.
 * Aucune image n'est envoyée à un serveur. Les fichiers OCR (moteur et langue)
 * sont servis par l'application elle-même depuis /ocr (aucun CDN externe).
 */
import { LIMITS } from "@/lib/analysis/types";

export async function fileToCanvas(file: File): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, LIMITS.imageMaxPixels / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("canvas");
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close?.();
  return canvas;
}

export async function decodeQr(canvas: HTMLCanvasElement): Promise<string | null> {
  const { default: jsQR } = await import("jsqr");
  const tryDecode = (c: HTMLCanvasElement) => {
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    const data = ctx.getImageData(0, 0, c.width, c.height);
    return jsQR(data.data, data.width, data.height, { inversionAttempts: "attemptBoth" })?.data ?? null;
  };
  let found = tryDecode(canvas);
  if (!found && Math.max(canvas.width, canvas.height) > 1000) {
    // Essai à plus petite échelle (les QR codes très grands se décodent parfois mieux réduits)
    const small = document.createElement("canvas");
    const s = 1000 / Math.max(canvas.width, canvas.height);
    small.width = Math.round(canvas.width * s);
    small.height = Math.round(canvas.height * s);
    small.getContext("2d")!.drawImage(canvas, 0, 0, small.width, small.height);
    found = tryDecode(small);
  }
  return found;
}

export async function runOcr(canvas: HTMLCanvasElement, onProgress?: (p: number) => void): Promise<string> {
  const Tesseract = await import("tesseract.js");
  const worker = await Tesseract.createWorker("fra", 1, {
    workerPath: "/ocr/worker.min.js",
    corePath: "/ocr/core",
    langPath: "/ocr/lang",
    gzip: true,
    workerBlobURL: false,
    cacheMethod: "none",
    logger: (m: { status: string; progress: number }) => {
      if (m.status === "recognizing text") onProgress?.(Math.round(m.progress * 100));
    },
  });
  try {
    const { data } = await worker.recognize(canvas);
    return (data.text ?? "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  } finally {
    await worker.terminate();
  }
}
