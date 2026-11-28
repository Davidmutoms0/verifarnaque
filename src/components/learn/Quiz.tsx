"use client";
import { useId, useRef, useState } from "react";
import { CircleAlert, Info, RotateCcw } from "lucide-react";
import { QUIZ } from "@/lib/learn/content";

export function Quiz() {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(() => QUIZ.map(() => null));
  const [finished, setFinished] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const groupId = useId();
  const q = QUIZ[index];
  const chosen = answers[index];
  const score = answers.filter((a, i) => a === QUIZ[i].correct).length;

  function focusHeading() {
    requestAnimationFrame(() => headingRef.current?.focus());
  }

  if (finished) {
    return (
      <div className="card" aria-live="polite">
        <h3 ref={headingRef} tabIndex={-1} className="text-xl font-bold outline-none">
          Quiz terminé : {score} bonne{score > 1 ? "s" : ""} réponse{score > 1 ? "s" : ""} sur {QUIZ.length}
        </h3>
        <p className="mt-2 text-nuit-700">L'important n'est pas le score : retenez surtout de prendre le temps de vérifier par un canal officiel.</p>
        <button
          type="button"
          className="btn-secondary mt-4"
          onClick={() => {
            setAnswers(QUIZ.map(() => null));
            setIndex(0);
            setFinished(false);
            focusHeading();
          }}
        >
          <RotateCcw className="h-5 w-5" aria-hidden="true" /> Recommencer
        </button>
      </div>
    );
  }

  return (
    <div className="card">
      <p className="text-sm font-semibold text-nuit-600">
        Question {index + 1} sur {QUIZ.length}
      </p>
      <h3 ref={headingRef} tabIndex={-1} className="mt-1 text-lg font-bold outline-none">
        {q.question}
      </h3>
      <p className="mt-2 rounded-lg bg-nuit-50 p-3 leading-relaxed text-nuit-800">{q.scenario}</p>
      <fieldset className="mt-4" aria-describedby={chosen !== null ? `${groupId}-fb` : undefined}>
        <legend className="sr-only">{q.question}</legend>
        <div className="space-y-2">
          {q.options.map((opt, i) => {
            const isChosen = chosen === i;
            const isCorrect = i === q.correct;
            const reveal = chosen !== null;
            return (
              <label
                key={i}
                className={`flex min-h-[52px] cursor-pointer items-center gap-3 rounded-xl border-2 px-4 py-2 ${
                  reveal && isCorrect ? "border-action-700 bg-action-50" : reveal && isChosen ? "border-red-400 bg-red-50" : "border-nuit-100 hover:border-nuit-300"
                }`}
              >
                <input
                  type="radio"
                  name={`${groupId}-q`}
                  className="h-5 w-5 accent-action-700"
                  checked={isChosen}
                  disabled={reveal}
                  onChange={() => setAnswers((a) => a.map((v, j) => (j === index ? i : v)))}
                />
                <span className="flex-1">{opt}</span>
                {reveal && isCorrect && <span className="text-sm font-bold text-action-800">Bonne réponse</span>}
                {reveal && isChosen && !isCorrect && <span className="text-sm font-bold text-red-800">Votre réponse</span>}
              </label>
            );
          })}
        </div>
      </fieldset>
      <div id={`${groupId}-fb`} aria-live="polite">
        {chosen !== null && (
          <p className={`mt-4 flex gap-2 rounded-xl p-3 ${chosen === q.correct ? "bg-action-50 text-action-800" : "bg-amber-50 text-amber-950"}`}>
            {chosen === q.correct ? <Info className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" /> : <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />}
            <span>
              <strong>{chosen === q.correct ? "Exact. " : "Pas tout à fait. "}</strong>
              {q.explanation}
            </span>
          </p>
        )}
      </div>
      <div className="mt-4 flex justify-end">
        <button
          type="button"
          className="btn-primary"
          disabled={chosen === null}
          onClick={() => {
            if (index + 1 < QUIZ.length) setIndex(index + 1);
            else setFinished(true);
            focusHeading();
          }}
        >
          {index + 1 < QUIZ.length ? "Question suivante" : "Voir le résultat"}
        </button>
      </div>
    </div>
  );
}
