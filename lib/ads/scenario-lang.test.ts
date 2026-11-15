/**
 * Scenariusze po ukraińsku i rosyjsku: język zmienia tylko teksty (tytuł, brief, klient, opisy błędów, lekcje).
 * Liczby, prawda rynku, wzorzec, szkic startowy i rynek wyszukiwania są identyczne, a ocena tej samej kampanii
 * daje te same punkty w każdym języku.
 */
import { describe, expect, it } from "vitest";
import { gradeFor, policyFor, simulateFor } from "./engine";
import type { Lang } from "./i18n";
import type { Scenario } from "./scenario-types";
import { BOSS, bossScenario, bossSharedBrief } from "./scenarios/boss";
import { all } from "./scenarios/registry";

/** Scenariusz bez tekstów zależnych od języka (to, co musi być identyczne). */
function numbers(s: Scenario) {
  const { title, lead, client, brief, seeds, rounds, ...rest } = s;
  void title;
  void lead;
  const { industry, about, ...clientRest } = client;
  void industry;
  void about;
  const { paragraphs, facts, outcome, ...briefRest } = brief;
  void paragraphs;
  void outcome;
  return {
    ...rest,
    client: clientRest,
    brief: { ...briefRest, factValues: facts.length },
    seeds: seeds?.map((x) => ({ id: x.id, slide: x.slide, start: x.present(s.start), reference: x.present(s.reference) })),
    rounds: rounds && { ...rounds, lessons: rounds.lessons.length },
  };
}

const texts = (s: Scenario) => [s.title, s.lead, s.client.industry, s.client.about, ...s.brief.paragraphs, ...s.brief.facts.flatMap((f) => [f.label, f.value]), s.brief.outcome, ...(s.seeds ?? []).flatMap((x) => [x.label, x.why, x.fix]), ...(s.rounds?.lessons ?? [])];

const points = (g: ReturnType<typeof gradeFor>) => ({ pct: g.pct, points: g.points, items: g.items.map((i) => ({ id: i.id, earned: i.earned, max: i.max, ok: i.ok })) });

describe("scenariusze w języku gracza", () => {
  const pl = all().filter((s) => s.ready);
  for (const lang of ["uk", "ru"] as Lang[]) {
    const tr = all(lang).filter((s) => s.ready);

    it(`${lang}: te same liczby, prawda, wzorzec i szkic; inne teksty`, () => {
      expect(tr.map((s) => s.id)).toEqual(pl.map((s) => s.id));
      tr.forEach((s, i) => {
        expect(numbers(s), s.id).toEqual(numbers(pl[i]));
        expect(s.start, s.id).toEqual(pl[i].start);
        expect(s.reference, s.id).toEqual(pl[i].reference);
        expect(s.search, s.id).toEqual(pl[i].search);
        // Przetłumaczony jest co najmniej tytuł lub zajawka i każdy akapit briefu.
        expect(s.lead, s.id).not.toBe(pl[i].lead);
        s.brief.paragraphs.forEach((p, k) => expect(p, s.id).not.toBe(pl[i].brief.paragraphs[k]));
        expect(texts(s).length, s.id).toBe(texts(pl[i]).length);
      });
    });

    it(`${lang}: ocena i weryfikacja wzorca i szkicu dają te same punkty co po polsku`, () => {
      tr.forEach((s, i) => {
        for (const c of [s.reference, s.start]) {
          expect(points(gradeFor(s, c, 1, undefined, lang)), s.id).toEqual(points(gradeFor(pl[i], c, 1)));
          const findings = (x: ReturnType<typeof policyFor>) => Object.fromEntries(Object.entries(x).map(([id, f]) => [id, f.map((y) => `${y.code}:${y.level}`)]));
          expect(findings(policyFor(s, c, undefined, lang)), s.id).toEqual(findings(policyFor(pl[i], c)));
        }
      });
    });

    it(`${lang}: symulacja nie zależy od języka`, () => {
      const s = tr[0];
      expect(simulateFor(s, s.reference, 7, 7)).toEqual(simulateFor(pl[0], pl[0].reference, 7, 7));
    });

    it(`${lang}: finał z kwotą drużyny ma te same liczby co po polsku`, () => {
      for (const p of ["meta", "tiktok", "google"] as const) {
        expect(numbers(bossScenario(p, 1234, lang))).toEqual(numbers(bossScenario(p, 1234)));
      }
    });
  }

  it("bossSharedBrief: brief wspólny bez kwoty kanału i bez pozycji budżetu", () => {
    const meta = bossScenario("meta", BOSS.totalBudget / 3).brief;
    const shared = bossSharedBrief();
    // To samo, co dawało wycinanie polskim wyrażeniem z briefu Meta, bez akapitu o samej platformie Meta.
    expect(shared.paragraphs).toEqual(meta.paragraphs.slice(0, 4).map((t) => t.replace(/\s*Twoja część na [^.]*zł\./, "")));
    expect(shared.facts).toEqual(meta.facts.filter((f) => !/budżet/i.test(f.label)));
    for (const lang of ["uk", "ru"] as Lang[]) {
      const tr = bossSharedBrief(lang);
      expect(tr.paragraphs.length).toBe(shared.paragraphs.length);
      expect(tr.facts.length).toBe(shared.facts.length);
      expect(tr.paragraphs.join(" ")).not.toMatch(/Twoja część|zł na 7 dni/);
      expect(tr.paragraphs[0]).not.toBe(shared.paragraphs[0]);
    }
  });
});
