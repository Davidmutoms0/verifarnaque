import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

// Politique de sécurité du contenu :
// - aucun script, police ou image tiers ;
// - connect-src limité au domaine de l'application (le navigateur ne contacte jamais
//   les liens analysés ni les fournisseurs externes, qui sont appelés par le serveur) ;
// - 'wasm-unsafe-eval' est requis pour l'OCR local (WebAssembly).
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${isProd ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' blob: data:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  // frame-ancestors volontairement non défini ici pour permettre l'aperçu intégré ;
  // à définir en production via FRAME_ANCESTORS si besoin (voir README).
  ...(process.env.FRAME_ANCESTORS ? [`frame-ancestors ${process.env.FRAME_ANCESTORS}`] : []),
].join("; ");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  allowedDevOrigins: ["*.e2b.app"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        ],
      },
      {
        source: "/api/:path*",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
    ];
  },
};

export default nextConfig;
