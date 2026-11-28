import type { ReactNode } from "react";
import { CircleAlert, Info, TriangleAlert } from "lucide-react";

type Tone = "info" | "warning" | "danger" | "neutral";

const TONES: Record<Tone, { box: string; Icon: typeof Info; label: string }> = {
  info: { box: "border-nuit-200 bg-nuit-50 text-nuit-800", Icon: Info, label: "Information" },
  warning: { box: "border-amber-400 bg-amber-50 text-amber-950", Icon: TriangleAlert, label: "Attention" },
  danger: { box: "border-red-300 bg-red-50 text-red-900", Icon: CircleAlert, label: "Important" },
  neutral: { box: "border-slate-200 bg-slate-50 text-slate-800", Icon: Info, label: "Information" },
};

export function Notice({ tone = "info", title, children, role }: { tone?: Tone; title?: string; children: ReactNode; role?: "status" | "alert" }) {
  const { box, Icon, label } = TONES[tone];
  return (
    <div className={`flex gap-3 rounded-xl border p-4 ${box}`} role={role}>
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 text-[15px] leading-relaxed">
        <span className="sr-only">{label} : </span>
        {title && <p className="font-semibold">{title}</p>}
        <div className={title ? "mt-1" : ""}>{children}</div>
      </div>
    </div>
  );
}

export function PageTitle({ eyebrow, title, intro }: { eyebrow?: string; title: string; intro?: ReactNode }) {
  return (
    <div className="mb-6 sm:mb-8">
      {eyebrow && <p className="text-sm font-semibold uppercase tracking-wide text-action-700">{eyebrow}</p>}
      <h1 className="mt-1 text-[1.75rem] font-extrabold leading-tight tracking-tight text-nuit-900 sm:text-4xl">{title}</h1>
      {intro && <div className="mt-3 max-w-2xl text-lg leading-relaxed text-nuit-700">{intro}</div>}
    </div>
  );
}
