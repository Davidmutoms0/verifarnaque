"use client";
import { CountrySelect } from "./CountrySelect";
import { ResourcesList } from "./ResourcesList";
import { useCountry } from "@/hooks/useCountry";

export function HelpPageClient() {
  const [country, setCountry, ready] = useCountry();
  return (
    <div className="space-y-6">
      <div className="card">
        <CountrySelect value={country} onChange={setCountry} label="Dans quel pays vous trouvez-vous ?" />
      </div>
      {ready && <ResourcesList country={country} />}
    </div>
  );
}
