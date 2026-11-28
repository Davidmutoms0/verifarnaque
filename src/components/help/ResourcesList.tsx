import { ExternalLink, Mail, Phone } from "lucide-react";
import { formatDateFr, getCountry, resourcesFor, type SituationId } from "@/lib/resources/data";
import { Notice } from "@/components/ui";
import { OTHER_COUNTRY } from "./CountrySelect";

export function ResourcesList({ country, situation, headingLevel = 2 }: { country: string | null; situation?: SituationId; headingLevel?: 2 | 3 }) {
  const H = headingLevel === 2 ? "h2" : "h3";
  const Hs = headingLevel === 2 ? "h3" : "h4";
  if (!country) {
    return (
      <Notice tone="info" title="Choisissez votre pays">
        Les coordonnées des services d'aide dépendent du pays. Sélectionnez le vôtre pour afficher des ressources officielles vérifiées.
      </Notice>
    );
  }
  if (country === OTHER_COUNTRY) {
    return (
      <Notice tone="neutral" title="Pas encore de ressources vérifiées pour ce pays">
        Nous n'affichons que des ressources dont nous avons vérifié la source officielle. Pour votre pays, contactez directement votre banque (via son application ou le numéro figurant sur votre carte) et, si vous êtes victime, la police locale. Le site officiel du gouvernement de votre pays indique généralement les services compétents.
      </Notice>
    );
  }
  const c = getCountry(country);
  const list = resourcesFor(country, situation);
  if (!c) return null;
  return (
    <section aria-label={`Ressources officielles — ${c.name}`} className="space-y-4">
      <H className="text-xl font-bold">Ressources officielles — {c.name}</H>
      {c.emergency && (
        <Notice tone="danger" title="Urgence">
          {c.emergency.text}{" "}
          <span className="block text-sm">
            Source : {new URL(c.emergency.sourceUrl).hostname} — vérifié le {formatDateFr(c.emergency.lastVerified)}
          </span>
        </Notice>
      )}
      <ul className="grid gap-3 md:grid-cols-2">
        {list.map((r) => (
          <li key={r.id} className="card flex flex-col">
            <Hs className="text-lg font-bold leading-snug">{r.name}</Hs>
            <p className="mt-2 flex-1 leading-relaxed text-nuit-700">{r.description}</p>
            {r.phone && (
              <p className="mt-3 flex items-start gap-2">
                <Phone className="mt-1 h-4 w-4 shrink-0 text-nuit-500" aria-hidden="true" />
                <span>
                  <a href={`tel:${r.phone.number.replace(/[^\d+]/g, "")}`} className="font-semibold text-nuit-900 underline underline-offset-2">
                    {r.phone.number}
                  </a>{" "}
                  <span className="text-sm text-nuit-600">({r.phone.details})</span>
                </span>
              </p>
            )}
            {r.email && (
              <p className="mt-2 flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0 text-nuit-500" aria-hidden="true" />
                <span className="font-mono font-semibold">{r.email}</span>
              </p>
            )}
            <a href={r.url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 font-semibold text-action-700 underline underline-offset-2">
              Site officiel : {new URL(r.url).hostname}
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">(nouvelle fenêtre)</span>
            </a>
            <p className="mt-2 border-t border-nuit-100 pt-2 text-xs text-nuit-600">
              Source de vérification : {r.sourceName} — vérifié le {formatDateFr(r.lastVerified)}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
