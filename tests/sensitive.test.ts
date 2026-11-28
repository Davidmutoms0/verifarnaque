import { describe, expect, it } from "vitest";
import { detectSensitive, maskSensitive, redactForReport } from "@/lib/analysis/sensitive";

describe("Détection des données sensibles", () => {
  it("repère code, carte (Luhn), IBAN, téléphone et e-mail", () => {
    const t = "Mon code est 482913, carte 4970 1012 3456 7890 ? IBAN FR76 3000 6000 0112 3456 7890 189, tel 06 12 34 56 78, mail jean.dupont@example.com";
    const types = detectSensitive(t).map((f) => f.type);
    expect(types).toEqual(expect.arrayContaining(["code", "iban", "telephone", "email"]));
  });

  it("masque sans laisser de chiffres résiduels", () => {
    expect(maskSensitive("appelez le 06 12 34 56 78")).toBe("appelez le [téléphone masqué]");
    expect(maskSensitive("+33 6 12 34 56 78")).toBe("[téléphone masqué]");
  });

  it("expurgation pour signalement : réduit les liens au nom d'hôte", () => {
    const out = redactForReport("Bonjour Jean Dupont, payez sur https://x.example/pay?user=jean&id=99");
    expect(out).not.toContain("Jean");
    expect(out).not.toContain("user=jean");
    expect(out).toContain("x.example/[…]");
  });
});
