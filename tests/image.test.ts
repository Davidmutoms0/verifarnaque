import { describe, expect, it } from "vitest";
import { sniff, validateImageFile } from "@/lib/image/validate";
import { LIMITS } from "@/lib/analysis/types";

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);

describe("Validation des images", () => {
  it("reconnaît un PNG par sa signature", () => {
    expect(sniff(PNG)).toBe("image/png");
    expect(sniff(new Uint8Array([0x4d, 0x5a, 0x90, 0]))).toBeNull();
  });
  it("refuse un fichier déguisé en image", async () => {
    const f = new File([new Uint8Array([0x4d, 0x5a, 0x90, 0, 1, 2, 3, 4, 5, 6, 7, 8])], "photo.png", { type: "image/png" });
    const r = await validateImageFile(f);
    expect(r.ok).toBe(false);
  });
  it("refuse un fichier trop lourd", async () => {
    const big = new File([new Uint8Array(LIMITS.imageMaxBytes + 1)], "x.png", { type: "image/png" });
    expect((await validateImageFile(big)).ok).toBe(false);
  });
  it("accepte un vrai PNG", async () => {
    const f = new File([PNG], "x.png", { type: "image/png" });
    expect((await validateImageFile(f)).ok).toBe(true);
  });
});
