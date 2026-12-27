import { describe, expect, it } from "vitest";
import type { Campaign } from "./ads/model";
import { allScenarios } from "./ads/scenarios";
import { REMOVED, retentionCutoff, scrubAnswers, scrubCampaign, scrubGrade } from "./retention-rules";
import type { Question } from "./tests/model";

describe("dane studentów po pół roku", () => {
  it("granica to 6 miesięcy kalendarzowych wstecz, także z końca miesiąca", () => {
    expect(retentionCutoff(new Date("2026-12-27T10:00:00Z")).toISOString()).toBe("2026-06-27T10:00:00.000Z");
    expect(retentionCutoff(new Date("2027-08-31T00:00:00Z")).toISOString()).toBe("2027-02-28T00:00:00.000Z");
  });

  it("w kampanii znikają teksty studenta, a zostają budżety i wybory", () => {
    for (const s of allScenarios()) {
      const ref = (s as { reference?: Campaign }).reference ?? s.start;
      const clean = scrubCampaign(ref);
      const texts = ref.adSets.flatMap((a) => a.ads.flatMap((x) => [x.primaryText, x.headline, x.url, ...(x.rsa?.headlines.map((h) => h.text) ?? [])])).filter((x) => x.length > 8);
      const out = JSON.stringify(clean);
      for (const t of texts) expect(out, s.id).not.toContain(JSON.stringify(t).slice(1, -1));
      expect(clean.adSets.map((a) => a.budget)).toEqual(ref.adSets.map((a) => a.budget));
      expect(clean.objective).toBe(ref.objective);
    }
  });

  it("ocena zachowuje punkty, odpowiedzi z klucza zostają, otwarte znikają", () => {
    const g = scrubGrade({ pct: 80, points: 80, items: [{ id: "a", label: "A", earned: 1, max: 2, ok: false, why: "„mój tekst”", fix: "x" }] });
    expect(g).toEqual({ pct: 80, points: 80, items: [{ id: "a", label: "A", earned: 1, max: 2, ok: false, why: "", fix: "" }] });
    const q = [{ id: "n", kind: "number" }, { id: "o", kind: "open" }, { id: "p", kind: "open" }] as Question[];
    expect(scrubAnswers(q, { n: "42", o: "Jestem Ola", p: " " })).toEqual({ n: "42", o: REMOVED, p: "" });
  });
});
