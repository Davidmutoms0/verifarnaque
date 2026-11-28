"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, House, LifeBuoy, ScanSearch } from "lucide-react";
import { isActive } from "./SiteHeader";

const ITEMS = [
  { href: "/", label: "Accueil", Icon: House },
  { href: "/verifier", label: "Vérifier", Icon: ScanSearch },
  { href: "/apprendre", label: "Apprendre", Icon: BookOpen },
  { href: "/aide", label: "Aide", Icon: LifeBuoy },
];

/** Navigation basse sur téléphone. */
export function MobileNav() {
  const pathname = usePathname() ?? "/";
  return (
    <nav aria-label="Navigation principale (mobile)" className="fixed inset-x-0 bottom-0 z-30 border-t border-nuit-100 bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid grid-cols-4">
        {ITEMS.map(({ href, label, Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-[60px] flex-col items-center justify-center gap-1 text-xs font-semibold ${active ? "text-action-700" : "text-nuit-600"}`}
              >
                <Icon className="h-6 w-6" aria-hidden="true" strokeWidth={active ? 2.4 : 2} />
                <span className={active ? "underline decoration-2 underline-offset-4" : ""}>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
