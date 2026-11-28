import Link from "next/link";
import { LogoMark } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-nuit-100 bg-white pb-24 pt-10 md:pb-10">
      <div className="container-page grid gap-8 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2">
            <LogoMark className="h-8 w-8" />
            <span className="font-bold">VerifArnaque</span>
          </div>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-nuit-600">
            Assistant de prévention pour repérer les signes de fraude. VerifArnaque n'est ni une autorité officielle, ni un antivirus, ni un service de conseil juridique ou bancaire. Un résultat ne garantit jamais qu'un message, un numéro ou un site est sûr.
          </p>
        </div>
        <nav aria-label="Informations">
          <h2 className="text-sm font-bold uppercase tracking-wide text-nuit-500">Informations</h2>
          <ul className="mt-3 space-y-1 text-sm">
            <li><Link className="inline-flex min-h-[44px] items-center text-nuit-700 underline-offset-2 hover:underline" href="/confidentialite">Confidentialité</Link></li>
            <li><Link className="inline-flex min-h-[44px] items-center text-nuit-700 underline-offset-2 hover:underline" href="/accessibilite">Accessibilité</Link></li>
            <li><Link className="inline-flex min-h-[44px] items-center text-nuit-700 underline-offset-2 hover:underline" href="/conditions">Conditions d'utilisation</Link></li>
            <li><Link className="inline-flex min-h-[44px] items-center text-nuit-700 underline-offset-2 hover:underline" href="/limites">Limites du service</Link></li>
          </ul>
        </nav>
        <nav aria-label="Raccourcis">
          <h2 className="text-sm font-bold uppercase tracking-wide text-nuit-500">Raccourcis</h2>
          <ul className="mt-3 space-y-1 text-sm">
            <li><Link className="inline-flex min-h-[44px] items-center text-nuit-700 underline-offset-2 hover:underline" href="/verifier">Vérifier un contenu</Link></li>
            <li><Link className="inline-flex min-h-[44px] items-center text-nuit-700 underline-offset-2 hover:underline" href="/deja-clique">J'ai déjà cliqué ou répondu</Link></li>
            <li><Link className="inline-flex min-h-[44px] items-center text-nuit-700 underline-offset-2 hover:underline" href="/aide">Ressources officielles</Link></li>
            <li><Link className="inline-flex min-h-[44px] items-center text-nuit-700 underline-offset-2 hover:underline" href="/historique">Historique local</Link></li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
