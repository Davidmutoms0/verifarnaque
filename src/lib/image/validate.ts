import { LIMITS } from "@/lib/analysis/types";

export const ACCEPTED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;

export type ImageValidation = { ok: true; type: (typeof ACCEPTED_IMAGE_TYPES)[number] } | { ok: false; error: string };

/** Vérifie la taille, le type déclaré ET la signature binaire (« magic bytes »). */
export async function validateImageFile(file: File): Promise<ImageValidation> {
  if (file.size === 0) return { ok: false, error: "Le fichier est vide." };
  if (file.size > LIMITS.imageMaxBytes) {
    return { ok: false, error: `L'image est trop lourde (${(file.size / 1024 / 1024).toFixed(1)} Mo). La taille maximale est de ${LIMITS.imageMaxBytes / 1024 / 1024} Mo.` };
  }
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type as (typeof ACCEPTED_IMAGE_TYPES)[number])) {
    return { ok: false, error: "Format non accepté. Importez une image PNG, JPEG ou WebP (capture d'écran ou photo)." };
  }
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const sniffed = sniff(head);
  if (!sniffed || sniffed !== file.type) {
    return { ok: false, error: "Le contenu du fichier ne correspond pas à une image valide." };
  }
  return { ok: true, type: sniffed };
}

export function sniff(b: Uint8Array): (typeof ACCEPTED_IMAGE_TYPES)[number] | null {
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "image/webp";
  return null;
}
