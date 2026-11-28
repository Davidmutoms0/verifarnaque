/** Logo provisoire : bouclier + loupe (sans coche, pour ne pas suggérer une certification). */
export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" focusable="false">
      <path d="M24 3 6 9.5v12.2C6 33.6 13.7 42.6 24 45c10.3-2.4 18-11.4 18-23.3V9.5L24 3Z" fill="#162647" />
      <path d="M24 7.3 10 12.4v9.5c0 9.6 6 17 14 19 8-2 14-9.4 14-19v-9.5L24 7.3Z" fill="#1f325c" />
      <circle cx="22" cy="21.5" r="7.2" fill="none" stroke="#5eead4" strokeWidth="3.2" />
      <path d="m27.3 27 6 6" stroke="#5eead4" strokeWidth="3.6" strokeLinecap="round" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark />
      <span className="text-lg font-extrabold tracking-tight text-nuit-900">
        Verif<span className="text-action-700">Arnaque</span>
      </span>
    </span>
  );
}
