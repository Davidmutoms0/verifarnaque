import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { MobileNav } from "@/components/MobileNav";

export const metadata: Metadata = {
  title: { default: "VerifArnaque — Un doute ? Vérifiez avant d'agir.", template: "%s · VerifArnaque" },
  description: "Analysez un message, un lien ou une capture d'écran et découvrez les signes à vérifier avant d'agir. Sans compte, sans conservation par défaut.",
  robots: { index: true, follow: true },
  referrer: "no-referrer",
  // Évite que le navigateur transforme numéros, adresses ou e-mails analysés en liens cliquables
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f1c36",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="min-h-screen">
        <a href="#contenu" className="sr-only z-50 rounded-lg bg-white px-4 py-3 font-semibold text-nuit-900 focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
          Aller au contenu
        </a>
        <SiteHeader />
        <main id="contenu" tabIndex={-1} className="pb-8 outline-none">
          {children}
        </main>
        <SiteFooter />
        <MobileNav />
      </body>
    </html>
  );
}
