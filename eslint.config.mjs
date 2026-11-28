import { FlatCompat } from "@eslint/eslintrc";
const compat = new FlatCompat({ baseDirectory: import.meta.dirname });
export default [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    rules: {
      // Le français utilise abondamment l'apostrophe dans le texte : règle non pertinente ici.
      "react/no-unescaped-entities": "off",
    },
  },
  { ignores: [".next/**", "public/ocr/**", "node_modules/**"] },
];
