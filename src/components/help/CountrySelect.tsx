"use client";
import { useId } from "react";
import { COUNTRY_RESOURCES } from "@/lib/resources/data";

export const OTHER_COUNTRY = "AUTRE";

export function CountrySelect({ value, onChange, label = "Votre pays" }: { value: string | null; onChange: (code: string | null) => void; label?: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <select id={id} className="field max-w-sm" value={value ?? ""} onChange={(e) => onChange(e.target.value || null)}>
        <option value="">— Choisir un pays —</option>
        {COUNTRY_RESOURCES.map((c) => (
          <option key={c.code} value={c.code}>
            {c.name}
          </option>
        ))}
        <option value={OTHER_COUNTRY}>Autre pays</option>
      </select>
      <p className="help">Votre choix est mémorisé uniquement sur cet appareil. Il n'est jamais déduit automatiquement.</p>
    </div>
  );
}
