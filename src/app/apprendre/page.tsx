import type { Metadata } from "next";
import { LEARN_TOPICS } from "@/lib/learn/content";
import { TryExampleButton } from "@/components/learn/TryExampleButton";
import { Quiz } from "@/components/learn/Quiz";
import { PageTitle } from "@/components/ui";

export const metadata: Metadata = { title: "Apprendre à repérer les arnaques" };

export default function ApprendrePage() {
  return (
    <div className="container-page py-8 sm:py-12">
      <PageTitle
        eyebrow="Apprendre"
        title="Repérer les arnaques les plus courantes"
        intro="Des repères courts pour reconnaître les principales techniques. Tous les exemples sont fictifs : organisations inventées et adresses réservées à la démonstration."
      />
      <nav aria-label="Sommaire" className="mb-8">
        <ul className="flex flex-wrap gap-2">
          {LEARN_TOPICS.map((t) => (
            <li key={t.id}>
              <a href={`#${t.id}`} className="inline-flex min-h-[44px] items-center rounded-full border border-nuit-200 bg-white px-4 text-sm font-medium text-nuit-800 hover:border-nuit-400">
                {t.title}
              </a>
            </li>
          ))}
          <li>
            <a href="#quiz" className="inline-flex min-h-[44px] items-center rounded-full bg-nuit-900 px-4 text-sm font-semibold text-white">
              Quiz
            </a>
          </li>
        </ul>
      </nav>

      <div className="grid gap-5 lg:grid-cols-2">
        {LEARN_TOPICS.map((t) => (
          <article key={t.id} id={t.id} className="card flex flex-col scroll-mt-24">
            <h2 className="text-xl font-bold">{t.title}</h2>
            <p className="mt-2 leading-relaxed text-nuit-700">{t.summary}</p>
            <h3 className="mt-4 text-sm font-bold uppercase tracking-wide text-nuit-500">Signes typiques</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-nuit-800">
              {t.signs.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            <figure className="mt-4 rounded-xl border border-dashed border-nuit-300 bg-nuit-50 p-4">
              <figcaption className="text-xs font-bold uppercase tracking-wide text-nuit-600">
                Exemple fictif — {t.example.channel}
              </figcaption>
              <p className="mt-2 break-words font-mono text-[14px] leading-relaxed text-nuit-900" translate="no">
                {t.example.content}
              </p>
            </figure>
            <p className="mt-4 rounded-xl bg-action-50 p-3 leading-relaxed text-action-800">
              <strong>Le bon réflexe : </strong>
              {t.reflex}
            </p>
            <div className="mt-4">
              <TryExampleButton kind={t.example.kind} content={t.example.content} />
            </div>
          </article>
        ))}
      </div>

      <section id="quiz" aria-labelledby="quiz-titre" className="mx-auto mt-14 max-w-2xl scroll-mt-24">
        <h2 id="quiz-titre" className="text-2xl font-extrabold tracking-tight">Petit quiz (facultatif)</h2>
        <p className="mb-4 mt-1 text-nuit-700">Six questions pour vérifier les bons réflexes. Aucune réponse n'est enregistrée.</p>
        <Quiz />
      </section>
    </div>
  );
}
