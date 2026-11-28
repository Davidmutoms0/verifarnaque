// Copie les fichiers nécessaires à l'OCR local (Tesseract.js) dans /public/ocr.
// Objectif : que l'OCR fonctionne entièrement sur l'appareil, sans CDN externe.
import { cpSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const nm = join(root, "node_modules");
const out = join(root, "public", "ocr");
mkdirSync(join(out, "core"), { recursive: true });
mkdirSync(join(out, "lang"), { recursive: true });

const files = [
  [join(nm, "tesseract.js/dist/worker.min.js"), join(out, "worker.min.js")],
  ...[
    "tesseract-core.wasm.js",
    "tesseract-core-simd.wasm.js",
    "tesseract-core-lstm.wasm.js",
    "tesseract-core-simd-lstm.wasm.js",
  ].map((f) => [join(nm, "tesseract.js-core", f), join(out, "core", f)]),
  [join(nm, "@tesseract.js-data/fra/4.0.0_best_int/fra.traineddata.gz"), join(out, "lang", "fra.traineddata.gz")],
];

let missing = 0;
for (const [src, dst] of files) {
  if (!existsSync(src)) {
    console.warn(`[ocr] Fichier introuvable : ${src}`);
    missing++;
    continue;
  }
  cpSync(src, dst);
}
console.log(missing ? `[ocr] ${missing} fichier(s) manquant(s) : l'OCR sera indisponible.` : "[ocr] Fichiers OCR locaux prêts.");
