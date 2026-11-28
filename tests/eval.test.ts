import { describe, expect, it } from "vitest";
import { CORPUS } from "./eval/corpus";
import { evaluate } from "./eval/run-eval";

/**
 * Garde-fou contre les régressions : le moteur ne doit pas se dégrader sur le
 * corpus connu. Ce chiffre NE mesure PAS l'exactitude réelle (voir docs/EVALUATION.md).
 */
describe("Corpus d'évaluation (non-régression)", () => {
  const e = evaluate(CORPUS);
  it("repère au moins 97 % des fraudes du corpus", () => {
    const missed = e.rows.filter((x) => x.c.expected === "suspect" && !x.ok).map((x) => x.c.id);
    expect(e.detected / e.scams, `manquées : ${missed.join(", ")}`).toBeGreaterThanOrEqual(0.97);
  });
  it("lève au plus 3 % de fausses alertes sur les messages légitimes", () => {
    const fa = e.rows.filter((x) => x.c.expected === "ok" && !x.ok).map((x) => x.c.id);
    expect(e.falseAlarms / e.legit, `fausses alertes : ${fa.join(", ")}`).toBeLessThanOrEqual(0.03);
  });
  it("ne dit jamais « sûr » ni « arnaque confirmée », quel que soit le cas", () => {
    for (const x of e.rows) {
      const txt = (x.r.summary + x.r.safeSteps.join(" ")).toLowerCase();
      expect(txt).not.toMatch(/sûr à 100|100\s?%|arnaque confirmée|sans danger/);
    }
  });
});
