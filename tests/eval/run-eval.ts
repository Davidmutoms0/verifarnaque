/**
 * Mesure le moteur local sur le corpus d'évaluation.
 * Usage : npx tsx tests/eval/run-eval.ts [--verbose]
 */
import { analyzeLocal } from "../../src/lib/analysis/engine";
import { CORPUS, type EvalCase } from "./corpus";

export function evaluate(cases: EvalCase[]) {
  const rows = cases.map((c) => {
    const r = analyzeLocal(c.input);
    const alert = r.verdict === "TRES_SUSPECT" || r.verdict === "A_VERIFIER";
    const ok = c.expected === "suspect" ? alert : !alert;
    return { c, r, ok };
  });
  const scams = rows.filter((x) => x.c.expected === "suspect");
  const legit = rows.filter((x) => x.c.expected === "ok");
  return {
    rows,
    total: rows.length,
    correct: rows.filter((x) => x.ok).length,
    detected: scams.filter((x) => x.ok).length,
    scams: scams.length,
    falseAlarms: legit.filter((x) => !x.ok).length,
    legit: legit.length,
  };
}

const pct = (a: number, b: number) => (b ? ((100 * a) / b).toFixed(1) + " %" : "—");

if (process.argv[1]?.includes("run-eval")) {
  const verbose = process.argv.includes("--verbose");
  for (const set of ["dev", "holdout"] as const) {
    const e = evaluate(CORPUS.filter((c) => c.set === set));
    console.log(`\n== ${set} : ${e.total} cas ==`);
    console.log(`Exactitude globale  : ${e.correct}/${e.total} (${pct(e.correct, e.total)})`);
    console.log(`Fraudes repérées     : ${e.detected}/${e.scams} (${pct(e.detected, e.scams)})`);
    console.log(`Fausses alertes      : ${e.falseAlarms}/${e.legit} (${pct(e.falseAlarms, e.legit)})`);
    for (const x of e.rows.filter((x) => !x.ok || verbose)) {
      console.log(`  ${x.ok ? "✓" : "✗"} ${x.c.id} [${x.c.category}] attendu=${x.c.expected} → ${x.r.verdict}/${x.r.confidence} | ${x.r.signals.map((s) => `${s.type}:${s.severity}`).join(", ")}`);
    }
  }
}
