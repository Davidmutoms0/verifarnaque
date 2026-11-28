"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./Logo";

const LINKS = [
  { href: "/", label: "Accueil" },
  { href: "/verifier", label: "Vérifier" },
  { href: "/apprendre", label: "Apprendre" },
  { href: "/aide", label: "Aide" },
  { href: "/deja-clique", label: "J'ai déjà cliqué" },
];

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function SiteHeader() {
  const pathname = usePathname() ?? "/";
  return (
    <header className="sticky top-0 z-30 border-b border-nuit-100 bg-white/95 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link href="/" className="inline-flex min-h-[44px] items-center rounded-lg" aria-label="VerifArnaque — accueil">
          <Logo />
        </Link>
        <nav aria-label="Navigation principale" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={isActive(pathname, l.href) ? "page" : undefined}
                  className={`inline-flex min-h-[44px] items-center rounded-lg px-3 text-[15px] font-medium transition-colors ${
                    isActive(pathname, l.href) ? "bg-nuit-50 text-nuit-900 underline decoration-action-500 decoration-2 underline-offset-8" : "text-nuit-700 hover:bg-nuit-50"
                  }`}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <Link href="/verifier" className="btn-primary btn-sm hidden md:inline-flex">
          Vérifier maintenant
        </Link>
        <Link href="/historique" className="btn-ghost btn-sm md:hidden" aria-label="Historique local">
          Historique
        </Link>
      </div>
    </header>
  );
}
