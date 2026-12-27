import { describe, expect, it } from "vitest";
import { gradePlay, playData, shownRound } from "./engine";
import { confidenceAt } from "./grade";
import { roundInsights, talkingPoints } from "./insights";
import { EMPTY_STATE, type ChartData, type PlayState, type RaceData, type RaceRound, type RaceTruth } from "./model";
import { ROUNDS, TRUTH, roundById } from "./rounds";
import { chanceBetter, cumulative, metric, srmPValue, wilson } from "./stats";
import { parseNum, plural, withoutKicked } from "./text";

const race = (id: string) => roundById(id) as RaceRound;
const seeds = Array.from({ length: 60 }, (_, i) => 1000 + i * 7919);

describe("statystyka", () => {
  it("przedział Wilsona zawiera odsetek i zwęża się z próbą", () => {
    const [a, b] = wilson(10, 100);
    const [c, d] = wilson(100, 1000);
    expect(a).toBeLessThan(0.1);
    expect(b).toBeGreaterThan(0.1);
    expect(d - c).toBeLessThan(b - a);
  });
  it("szansa na wygraną: równe próby dają ok. 50%, wyraźna różnica blisko 100%", () => {
    const x = { top: 10000, clicks: 0, buys: 50, revenue: 0 };
    expect(chanceBetter(x, x, "perMille")).toBeCloseTo(0.5, 2);
    expect(chanceBetter(x, { ...x, buys: 100 }, "perMille")!).toBeGreaterThan(0.99);
  });
  it("SRM: 56/44 przy dużej próbie to p < 0,001, 50/50 nie", () => {
    expect(srmPValue(5600, 4400)).toBeLessThan(0.001);
    expect(srmPValue(5000, 5000)).toBeGreaterThan(0.9);
  });
});

describe("rundy", () => {
  it("każda runda ma prawdę, a decyzja i typ z prawdy są na liście opcji", () => {
    for (const r of ROUNDS) {
      const t = TRUTH[r.id];
      expect(t, r.id).toBeDefined();
      expect(r.decisions.map((d) => d.id)).toContain(t.decision);
      expect(r.predictions.map((d) => d.id)).toContain(t.prediction);
      for (const q of r.questions) expect(t.answers[q.id], `${r.id}:${q.id}`).toBeDefined();
    }
  });

  it("dane są deterministyczne i prefiks się nie zmienia", () => {
    const r = race("klik-czy-zakup");
    const a = playData(r, 42, 5) as RaceData;
    const b = playData(r, 42, 10) as RaceData;
    expect(b.days.slice(0, 5)).toEqual(a.days);
  });

  it("klik czy zakup: A ma wyższy CTR, a B do 10. dnia zwykle ma ≥ 95% szansy na niższy koszt zakupu", () => {
    const r = race("klik-czy-zakup");
    let sure = 0;
    for (const s of seeds) {
      const d = playData(r, s, 10) as RaceData;
      const A = cumulative(d, "A", 10, null);
      const B = cumulative(d, "B", 10, null);
      expect(metric(A, "ctr", 24)!).toBeGreaterThan(metric(B, "ctr", 24)!);
      if ((chanceBetter(A, B, "perMille") ?? 0) >= 0.95) sure++;
    }
    expect(sure / seeds.length).toBeGreaterThan(0.85);
  });

  it("test A/A: w części przebiegów ktoś „wygrywa” na ≥ 90% w pierwszych dniach (pułapka podglądania)", () => {
    const r = race("aa");
    let fake = 0;
    for (const s of seeds) {
      const d = playData(r, s, 14) as RaceData;
      for (let day = 2; day <= 6; day++) {
        const p = chanceBetter(cumulative(d, "A", day, null), cumulative(d, "A2", day, null), "perMille") ?? 0.5;
        if (p >= 0.9 || p <= 0.1) {
          fake++;
          break;
        }
      }
    }
    expect(fake).toBeGreaterThan(seeds.length * 0.1);
  });

  it("segmenty: razem prawie remis, a w segmentach do 10. dnia zwykle wyraźna różnica", () => {
    const r = race("segmenty");
    const t = TRUTH.segmenty as RaceTruth;
    let sure = 0;
    for (const s of seeds) {
      const d = playData(r, s, 10) as RaceData;
      const all = metric(cumulative(d, "A", 10, null), "perMille", 24)! / metric(cumulative(d, "B", 10, null), "perMille", 24)!;
      expect(Math.abs(all - 1)).toBeLessThan(0.45);
      if ((confidenceAt(r, t, d) ?? 0) >= 0.95) sure++;
    }
    expect(sure / seeds.length).toBeGreaterThan(0.7);
  });

  it("SRM: B dostaje ok. 44% wejść, a jego konwersja wygląda na wyższą", () => {
    const r = race("srm");
    const d = playData(r, 7, 5) as RaceData;
    const A = cumulative(d, "A", 5, null);
    const B = cumulative(d, "B", 5, null);
    expect((B.top / (A.top + B.top)) * 100).toBeGreaterThan(42);
    expect((B.top / (A.top + B.top)) * 100).toBeLessThan(46);
    expect(srmPValue(A.top, B.top)).toBeLessThan(0.001);
  });

  it("przy planie 50/50 test podziału ruchu rzadko podnosi alarm (≤ 5% przebiegów przy p < 0,01)", () => {
    for (const id of ["klik-czy-zakup", "segmenty", "dostawa"]) {
      const r = race(id);
      let alarms = 0;
      for (const s of seeds) {
        const d = playData(r, s, r.maxDays) as RaceData;
        if (srmPValue(cumulative(d, "A", r.maxDays, null).top, cumulative(d, "B", r.maxDays, null).top) < 0.01) alarms++;
      }
      expect(alarms / seeds.length, id).toBeLessThanOrEqual(0.05);
    }
  });

  it("dostawa: B ma więcej zakupów i niższy koszyk, a przychód na 1000 wyświetleń średnio taki sam", () => {
    const r = race("dostawa");
    let more = 0;
    let lowerAov = 0;
    let ratio = 0;
    for (const s of seeds) {
      const d = playData(r, s, 21) as RaceData;
      const A = cumulative(d, "A", 21, null);
      const B = cumulative(d, "B", 21, null);
      if (B.buys > A.buys) more++;
      if (metric(B, "aov", 24)! < metric(A, "aov", 24)!) lowerAov++;
      ratio += metric(B, "revMille", 24)! / metric(A, "revMille", 24)!;
    }
    expect(more / seeds.length).toBeGreaterThan(0.85);
    expect(lowerAov / seeds.length).toBeGreaterThan(0.95);
    expect(Math.abs(ratio / seeds.length - 1)).toBeLessThan(0.05);
  });

  it("wykresy: B traci najwięcej widzów w 9. sekundzie, CPA przebija cel w 5. tygodniu", () => {
    for (const s of seeds.slice(0, 20)) {
      const hook = playData(roundById("haczyk")!, s, 0) as ChartData;
      const fat = playData(roundById("zmeczenie")!, s, 0) as ChartData;
      const st: PlayState = { ...EMPTY_STATE, prediction: "B", decision: "B", answers: {} };
      const g = gradePlay(roundById("haczyk")!, st, s);
      expect(g.key.bdrop).toBe(9);
      expect(hook.kind).toBe("chart");
      const g2 = gradePlay(roundById("zmeczenie")!, { ...EMPTY_STATE, decision: "w4", answers: {} }, s);
      expect(g2.key.week).toBe(5);
      expect(fat.kind).toBe("chart");
    }
  });

  it("wzorcowy gracz (czeka na 95% pewności i minimalną długość testu) zdobywa średnio ≥ 95 pkt w każdej rundzie", () => {
    for (const r of ROUNDS) {
      const t = TRUTH[r.id];
      let sum = 0;
      for (const s of seeds.slice(0, 20)) {
        let day = 0;
        if (r.kind === "race") {
          const rt = t as RaceTruth;
          day = rt.minDays ?? 1;
          while (day < r.maxDays && rt.confidence && (confidenceAt(r, rt, playData(r, s, day) as RaceData) ?? 1) < 0.95) day++;
        }
        const base: PlayState = { ...EMPTY_STATE, prediction: t.prediction, decision: t.decision, day, stopped: true, answers: {} };
        const key = gradePlay(r, base, s).key;
        const g = gradePlay(r, { ...base, answers: key }, s);
        expect(g.max, r.id).toBe(100);
        sum += g.points;
      }
      expect(sum / 20, r.id).toBeGreaterThanOrEqual(95);
    }
  });

  it("„brak różnicy” w teście A/A po 2 dniach to połowa punktów za decyzję", () => {
    const g = gradePlay(race("aa"), { ...EMPTY_STATE, decision: "same", day: 2, stopped: true, answers: {} }, 9);
    expect(g.lines.find((l) => l.id === "decision")!.earned).toBe(38);
  });

  it("trafny zwycięzca przy słabych danych dostaje połowę punktów za decyzję", () => {
    const r = race("klik-czy-zakup");
    const g = gradePlay(r, { ...EMPTY_STATE, prediction: "B", decision: "B", day: 1, stopped: true, answers: {} }, 5);
    const line = g.lines.find((l) => l.id === "decision")!;
    if ((g.confidence ?? 1) < 0.95) expect(line.earned).toBe(25);
  });
});

describe("analityka prowadzącego", () => {
  it("liczy decyzje, dni zatrzymania, intuicję i fałszywych zwycięzców", () => {
    const r = race("klik-czy-zakup");
    const mk = (playerId: number, prediction: string, decision: string, day: number) => {
      const base: PlayState = { ...EMPTY_STATE, prediction, decision, day, stopped: true, answers: {} };
      return { playerId, state: { ...base, result: gradePlay(r, base, 1000 + playerId) } };
    };
    const plays = [mk(1, "B", "B", 12), mk(2, "A", "B", 12), mk(3, "A", "A", 3), mk(4, "B", "A", 2), { playerId: 5, state: { ...EMPTY_STATE, prediction: "A", day: 4 } }];
    const ins = roundInsights(r, plays);
    expect(ins.started).toBe(5);
    expect(ins.finished).toBe(4);
    expect(ins.correctDecisionPct).toBe(50);
    expect(ins.correctPredictionPct).toBe(40);
    expect(ins.decisions.find((d) => d.id === "B")).toMatchObject({ count: 2, right: true });
    expect(ins.intuition).toEqual({ bothRight: 1, dataFixed: 1, dataMisled: 1, bothWrong: 1 });
    expect(ins.stopDays.find((d) => d.day === 12)).toEqual({ day: 12, right: 2, wrong: 0 });
    expect(ins.falseWinners).toBeGreaterThanOrEqual(2);
    expect(ins.avgDay).toBe(7.3);
  });
});

describe("deck asm-cw-3", () => {
  it("odnośnik każdej rundy prowadzi do slajdu z jej omówieniem", async () => {
    const { readFileSync } = await import("node:fs");
    const raw = readFileSync("content/decks/asm-cw-3.mdx", "utf8");
    const body = raw.replace(/^---\n[\s\S]*?\n---\n/, "");
    const slides = body.split(/\n---\n/);
    for (const r of ROUNDS) {
      expect(r.slide?.deck, r.id).toBe("asm-cw-3");
      expect(slides[r.slide!.slide - 1], r.id).toContain(`Runda ${r.n} · omówienie`);
    }
  });
});

describe("uczciwa punktacja (audyt 12.2026)", () => {
  const play = (id: string, s: number, day: number, decision: string) => {
    const r = race(id);
    const base: PlayState = { ...EMPTY_STATE, prediction: TRUTH[id].prediction, decision, day, stopped: true, answers: {} };
    return gradePlay(r, { ...base, answers: gradePlay(r, base, s).key }, s);
  };

  it("podglądanie (stop przy pierwszych 95%) nie opłaca się bardziej niż trzymanie się planu", () => {
    for (const id of ["klik-czy-zakup", "segmenty"]) {
      const r = race(id);
      const t = TRUTH[id] as RaceTruth;
      let peek = 0;
      let plan = 0;
      for (const s of seeds.slice(0, 40)) {
        const until = (from: number) => {
          let day = from;
          while (day < r.maxDays && (confidenceAt(r, t, playData(r, s, day) as RaceData) ?? 1) < 0.95) day++;
          return day;
        };
        peek += play(id, s, until(1), t.decision).points;
        plan += play(id, s, until(7), t.decision).points;
      }
      expect(plan, id).toBeGreaterThan(peek + 40 * 5);
    }
  });

  it("dostawa: „bez różnicy w zakupach” liczy się, gdy dane gracza nie doszły do 95%, i tylko wtedy", () => {
    const r = race("dostawa");
    let clear = 0;
    let unclear = 0;
    for (const s of seeds.slice(0, 60)) {
      const d = playData(r, s, 14) as RaceData;
      const p = chanceBetter(cumulative(d, "A", 14, null), cumulative(d, "B", 14, null), r.primary, false) ?? 0;
      const g = play("dostawa", s, 14, "same");
      expect(g.correctDecision).toBe(p < 0.95);
      if (p < 0.95) unclear++;
      else clear++;
      expect(play("dostawa", s, 14, "A").correctDecision).toBe(true);
    }
    expect(clear).toBeGreaterThan(0);
    expect(unclear).toBeGreaterThan(0);
  });

  it("zły podział ruchu zauważony pierwszego dnia dostaje komplet za decyzję", () => {
    const line = play("srm", 7, 1, "srm").lines.find((l) => l.id === "decision")!;
    expect(line.earned).toBe(line.max);
  });
});

describe("drobne poprawki z audytu 12.2026", () => {
  const played = (id: string, playerId: number, decision: string, day: number, seed: number) => {
    const r = race(id);
    const base: PlayState = { ...EMPTY_STATE, prediction: TRUTH[id].prediction, decision, day, stopped: true, answers: {} };
    return { playerId, state: { ...base, result: gradePlay(r, base, seed) } };
  };

  it("fałszywy zwycięzca to tylko ogłoszona wygrana bez pokrycia: nie „zostajemy przy A” i nie próg 99 zł przy 95%", () => {
    const n = (id: string, plays: ReturnType<typeof played>[]) => roundInsights(race(id), plays).falseWinners;
    expect(n("srm", [played("srm", 1, "A", 5, 7)])).toBe(0);
    expect(n("srm", [played("srm", 1, "B", 14, 7)])).toBe(1);
    expect(n("dostawa", [played("dostawa", 1, "A", 14, 7)])).toBe(0);
    expect(n("aa", [played("aa", 1, "A", 14, 7), played("aa", 2, "same", 14, 7)])).toBe(1);
    const b = seeds.slice(0, 40).map((s) => played("dostawa", 1, "B", 14, s));
    const sure = b.find((p) => p.state.result!.pSecond! >= 0.95)!;
    const unsure = b.find((p) => p.state.result!.pSecond! < 0.95)!;
    expect(n("dostawa", [sure])).toBe(0);
    expect(n("dostawa", [unsure])).toBe(1);
    // Wykres nie ma progu 95%, więc nie ma też fałszywych zwycięzców.
    const hook = roundById("haczyk")!;
    const st: PlayState = { ...EMPTY_STATE, prediction: "A", decision: "A" };
    expect(roundInsights(hook, [{ playerId: 1, state: { ...st, result: gradePlay(hook, st, 1) } }]).falseWinners).toBe(0);
  });

  it("wyrzuceni gracze nie liczą się do statystyk", () => {
    const rows = [{ playerId: 1 }, { playerId: 2 }, { playerId: 3 }];
    expect(withoutKicked(rows, [{ id: 1, kicked: false }, { id: 2, kicked: true }])).toEqual([{ playerId: 1 }]);
  });

  it("wnioski do omówienia odmieniają liczebniki", () => {
    const one = talkingPoints(race("klik-czy-zakup"), roundInsights(race("klik-czy-zakup"), [played("klik-czy-zakup", 1, "A", 1, 7)])).join(" ");
    expect(one).toContain("1 osoba z 1 ogłosiła zwycięzcę");
    expect(one).toContain("1 osoba zatrzymała test");
    expect([1, 2, 5, 12, 22, 25].map((n) => plural(n, "osoba", "osoby", "osób"))).toEqual(["osoba", "osoby", "osób", "osób", "osoby", "osób"]);
    const g = gradePlay(race("srm"), { ...EMPTY_STATE, decision: "srm", day: 1, stopped: true, answers: {} }, 7);
    expect(g.lines.find((l) => l.id === "budget")!.note).toContain("1 dzień");
  });

  it("pole liczbowe rozumie typowe zapisy, a dwuznaczne odrzuca", () => {
    const ok: Array<[string, number]> = [["ok. 44", 44], ["44zł", 44], ["44 zl", 44], ["3,8x", 3.8], ["3.8×", 3.8], ["9 sek", 9], ["5 tydz.", 5], ["w 5. tygodniu", 5], ["1 234,5 zł", 1234.5], ["12,5 %", 12.5]];
    for (const [s, n] of ok) expect(parseNum(s), s).toBe(n);
    for (const s of ["", "  ", "nie wiem", "40-45", "44/45", "44 45", "-5"]) expect(parseNum(s), s).toBeNull();
  });

  it("etykiety decyzji nie podpowiadają uzasadnienia", () => {
    for (const r of ROUNDS) for (const d of r.decisions) expect(d.label, `${r.id}:${d.id}`).not.toMatch(/\((?![AB]\))|wyższy|niższy|więcej|kosztuje|przekroczeniem celu|podział/);
  });

  it("przed typem gracz nie dostaje decyzji ani pytań, a slajdu z rozwiązaniem przed końcem rundy", () => {
    const r = race("srm");
    const before = shownRound(r, EMPTY_STATE);
    expect([before.decisions, before.questions, before.slide, before.lesson]).toEqual([[], [], undefined, ""]);
    const mid = shownRound(r, { ...EMPTY_STATE, prediction: "A", day: 1 });
    expect([mid.decisions.length, mid.slide]).toEqual([r.decisions.length, undefined]);
    const done = played("srm", 1, "srm", 1, 7).state;
    expect(shownRound(r, done)).toEqual(r);
  });

  it("dostawa: przychód B odczytany z tabeli (po zaokrągleniu) przechodzi zawsze, przychód A tylko czasem", () => {
    const r = race("dostawa");
    let other = 0;
    for (const s of seeds) {
      const d = playData(r, s, 14) as RaceData;
      const rev = (v: string) => Math.round(metric(cumulative(d, v, 14, null), "revMille", 24)!);
      const earned = (x: number) => gradePlay(r, { ...EMPTY_STATE, decision: "A", day: 14, stopped: true, answers: { revB: x } }, s).lines.find((l) => l.id === "q:revB")!.earned;
      expect(earned(rev("B"))).toBe(25);
      if (earned(rev("A"))) other++;
    }
    expect(other / seeds.length).toBeLessThan(0.3);
  });

  it("test A/A: po 14 dniach ok. 1/6 osób nadal widzi szansę poza 10–90%, tak jak mówi omówienie", () => {
    const r = race("aa");
    let out = 0;
    const N = 600;
    for (let i = 0; i < N; i++) {
      const d = playData(r, 5000 + i * 7919, 14) as RaceData;
      const p = chanceBetter(cumulative(d, "A", 14, null), cumulative(d, "A2", 14, null), "perMille")!;
      if (p >= 0.9 || p <= 0.1) out++;
    }
    expect(out / N).toBeGreaterThan(0.12);
    expect(out / N).toBeLessThan(0.22);
    expect(TRUTH.aa.reveal).toContain("co szósta osoba");
  });

  it("zmęczenie: typ „wcześniej” zgadza się z 5. tygodniem, a historia tłumaczy inne liczby niż w rundzie 2", () => {
    const r = roundById("zmeczenie")!;
    expect(r.predictions.find((p) => p.id === "early")!.label).not.toContain("miesiąca");
    expect(r.story).not.toContain("Zwycięska reklama z rundy 2");
  });
});
