import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { gradeRound } from "./grade";
import { withoutKicked } from "../abtest/text";
import { roundInsights, talkingPoints } from "./insights";
import { blockTops, EMPTY_STATE, MAX_POINTS, type Device, type PlayState, type Round, type Truth } from "./model";
import { playRound, shownRound } from "./engine";
import { ROUNDS, roundById, SIGNAL_OPTIONS } from "./rounds";
import { chanceBetter, evidenceOf, simulateTest } from "./sim";
import { TRUTH } from "./truth";

const seeds = Array.from({ length: 60 }, (_, i) => 1000 + i * 7919);
const DEVICES: Device[] = ["phone", "desktop"];
const bestChange = (t: Truth) => Object.entries(t.changes).sort((a, b) => b[1].score - a[1].score)[0][0];

function perfect(r: Round): PlayState {
  const t = TRUTH[r.id];
  return { ...EMPTY_STATE, step: 3, element: t.element.best, signal: t.signal.best, hypothesis: t.hypothesis, change: bestChange(t) };
}

function worst(r: Round): PlayState {
  const t = TRUTH[r.id];
  const wrong = (opts: Array<{ id: string }>, bad: (id: string) => boolean) => opts.find((o) => bad(o.id))!.id;
  return {
    ...EMPTY_STATE,
    step: 3,
    element: wrong(r.suspects, (id) => id !== t.element.best && !t.element.ok?.includes(id) && !t.element.full?.includes(id)),
    signal: wrong(r.signals, (id) => id !== t.signal.best && !t.signal.ok?.includes(id)),
    hypothesis: wrong(r.hypotheses, (id) => id !== t.hypothesis),
    change: wrong(r.changes, (id) => t.changes[id].score === 0),
  };
}

describe("rundy i klucz", () => {
  it("sześć rund, unikalne id, kolejne numery", () => {
    expect(ROUNDS.map((r) => r.n)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(new Set(ROUNDS.map((r) => r.id)).size).toBe(ROUNDS.length);
  });

  it.each(ROUNDS.map((r) => [r.id, r] as const))("%s: klucz pasuje do opcji, a wyjaśnienia do istniejących odpowiedzi", (_id, r) => {
    const t = TRUTH[r.id];
    expect(t).toBeDefined();
    const ids = (o: Array<{ id: string }>) => o.map((x) => x.id);
    expect(ids(r.suspects)).toContain(t.element.best);
    for (const id of t.element.ok ?? []) expect(ids(r.suspects)).toContain(id);
    expect(ids(r.signals)).toContain(t.signal.best);
    expect(ids(r.hypotheses)).toContain(t.hypothesis);
    expect(Object.keys(t.changes).sort()).toEqual(ids(r.changes).sort());
    expect(Object.values(t.changes).filter((c) => c.score === MAX_POINTS.change)).toHaveLength(1);
    for (const c of Object.values(t.changes)) expect(c.score).toBeLessThanOrEqual(MAX_POINTS.change);
    if (Object.values(t.changes).some((c) => c.skip)) expect(t.ghost && t.changes[t.ghost]).toBeTruthy();
    for (const id of Object.keys(t.why.element)) expect(ids(r.suspects)).toContain(id);
    for (const id of Object.keys(t.why.signal)) expect(ids(r.signals)).toContain(id);
    for (const id of Object.keys(t.why.hypothesis)) expect(ids(r.hypotheses)).toContain(id);
    for (const id of Object.keys(t.why.change)) expect(ids(r.changes)).toContain(id);
    // Każda błędna hipoteza ma wyjaśnienie i nazwę pułapki.
    for (const h of r.hypotheses.filter((h) => h.id !== t.hypothesis)) {
      expect(t.why.hypothesis[h.id], `${r.id}:${h.id}`).toBeTruthy();
      expect(t.traps[h.id], `${r.id}:${h.id}`).toBeTruthy();
    }
    expect(r.hypotheses.length).toBeGreaterThanOrEqual(3);
    expect(r.changes.length).toBeGreaterThanOrEqual(3);
  });

  it.each(ROUNDS.map((r) => [r.id, r] as const))("%s: dowody odnoszą się do bloków makiety, liczby są spójne", (_id, r) => {
    const blocks = new Set(r.blocks.map((b) => b.id));
    expect(blocks.size).toBe(r.blocks.length);
    for (const s of r.suspects) if (s.id !== "none") expect(blocks, s.id).toContain(s.id);
    expect(r.signals).toBe(SIGNAL_OPTIONS);
    for (const d of DEVICES) {
      for (const h of r.evidence.clicks[d]) {
        expect(blocks, h.el).toContain(h.el);
        expect(h.dead + h.rage).toBeLessThanOrEqual(h.all);
      }
      const reach = r.blocks.map((b) => r.evidence.scroll[d].reach[b.id]);
      expect(reach.every((x) => typeof x === "number")).toBe(true);
      for (let i = 1; i < reach.length; i++) expect(reach[i]).toBeLessThanOrEqual(reach[i - 1]);
      const steps = r.evidence.funnel.steps.map((s) => s[d]);
      for (let i = 1; i < steps.length; i++) expect(steps[i]).toBeLessThanOrEqual(steps[i - 1]);
    }
    expect(r.evidence.recordings.length).toBeGreaterThanOrEqual(2);
    expect(r.evidence.signals.map((s) => s.id).sort()).toEqual(["dead", "excessive", "quickback", "rage"]);
  });

  it("historie rund zgadzają się z danymi: błąd w zamówieniu jest poza ekranem przy przycisku, newsletter pod linią zgięcia tylko na telefonie", () => {
    const pay = roundById("platnosc")!;
    const { tops } = blockTops(pay.blocks, "phone");
    const at = (id: string) => pay.blocks.findIndex((b) => b.id === id);
    const buttonBottom = tops[at("button")] + pay.blocks[at("button")].h.phone;
    const alertBottom = tops[at("alert")] + pay.blocks[at("alert")].h.phone;
    // Gdy przycisk jest na dole ekranu, widać pas [buttonBottom − fold, buttonBottom]: komunikat jest wyżej.
    expect(alertBottom).toBeLessThan(buttonBottom - pay.evidence.scroll.phone.fold);
    expect(blockTops(pay.blocks, "desktop").total).toBeLessThanOrEqual(pay.evidence.scroll.desktop.fold);

    const news = roundById("newsletter")!;
    const i = news.blocks.findIndex((b) => b.id === "newsletter");
    expect(blockTops(news.blocks, "phone").tops[i]).toBeGreaterThan(news.evidence.scroll.phone.fold);
    expect(blockTops(news.blocks, "desktop").tops[i]).toBeLessThan(news.evidence.scroll.desktop.fold);
    // Kto widzi formularz, zapisuje się podobnie na obu urządzeniach.
    const [, seen, signup] = news.evidence.funnel.steps;
    expect(Math.abs(signup.phone / seen.phone - signup.desktop / seen.desktop)).toBeLessThan(0.01);

    // Pułapka: baner ma najwięcej kliknięć, ale prawie żadnych martwych i wściekłych.
    const decoy = roundById("baner")!;
    const top = [...decoy.evidence.clicks.phone].sort((a, b) => b.all - a.all)[0];
    expect(top.el).toBe("hero");
    expect((top.dead + top.rage) / top.all).toBeLessThan(0.03);
    for (const s of decoy.evidence.signals) expect(Math.max(s.phone, s.desktop)).toBeLessThanOrEqual(s.norm);
  });

  it("w każdej rundzie z problemem właściwy sygnał frustracji jest co najmniej dwa razy powyżej normy", () => {
    for (const r of ROUNDS) {
      const k = TRUTH[r.id].signal.best;
      const s = r.evidence.signals.find((x) => x.id === k);
      if (!s) continue; // „fold” i „calm” to nie sygnały z pulpitu
      expect(Math.max(s.phone, s.desktop), r.id).toBeGreaterThanOrEqual(2 * s.norm);
    }
  });
});

describe("symulacja", () => {
  it("dowody z szumem są deterministyczne, różne dla różnych graczy i zachowują spójność", () => {
    const r = roundById("dostawa")!;
    expect(evidenceOf(r, 7)).toEqual(evidenceOf(r, 7));
    expect(evidenceOf(r, 7)).not.toEqual(evidenceOf(r, 8));
    for (const s of seeds.slice(0, 20)) {
      for (const round of ROUNDS) {
        const e = evidenceOf(round, s);
        for (const d of DEVICES) {
          for (const h of e.clicks[d]) {
            expect(h.dead).toBeLessThanOrEqual(h.all);
            expect(h.rage).toBeLessThanOrEqual(h.all);
          }
          const reach = round.blocks.map((b) => e.scroll[d].reach[b.id]);
          for (let i = 1; i < reach.length; i++) expect(reach[i]).toBeLessThanOrEqual(reach[i - 1]);
          const steps = e.funnel.steps.map((x) => x[d]);
          for (let i = 1; i < steps.length; i++) expect(steps[i]).toBeLessThanOrEqual(steps[i - 1]);
        }
        // Szum nie zmienia obrazu: najczęściej klikany element na telefonie zostaje ten sam.
        const top = (hs: typeof e.clicks.phone) => [...hs].sort((a, b) => b.all - a.all)[0].el;
        expect(top(e.clicks.phone)).toBe(top(round.evidence.clicks.phone));
      }
    }
  });

  it("szansa na wygraną: równe próby ok. 50%, wyraźna różnica blisko 100%", () => {
    expect(chanceBetter({ sessions: 1000, conv: 50 }, { sessions: 1000, conv: 50 })).toBeCloseTo(0.5, 5);
    expect(chanceBetter({ sessions: 5000, conv: 100 }, { sessions: 5000, conv: 200 })).toBeGreaterThan(0.99);
  });

  it("najlepsza zmiana zwykle wygrywa test (≥ 80% przebiegów), a zmiana bez efektu rzadko (≤ 10%)", () => {
    for (const r of ROUNDS) {
      const t = TRUTH[r.id];
      const best = bestChange(t);
      if (t.changes[best].skip) continue;
      const wins = seeds.filter((s) => simulateTest(r, best, t.changes[best].uplift, false, s).verdict === "win").length;
      expect(wins / seeds.length, r.id).toBeGreaterThanOrEqual(0.8);
      const flat = seeds.filter((s) => simulateTest(r, best, 0, false, s).verdict === "win").length;
      expect(flat / seeds.length, r.id).toBeLessThanOrEqual(0.1);
    }
  });

  it("test jest deterministyczny dla gracza i zmiany", () => {
    const r = roundById("zdjecie")!;
    expect(simulateTest(r, "gallery", 0.14, false, 5)).toEqual(simulateTest(r, "gallery", 0.14, false, 5));
  });
});

describe("ocena", () => {
  it("wzorcowy detektyw dostaje 100 pkt w każdej rundzie, najgorsze wybory 0", () => {
    for (const r of ROUNDS) {
      const best = gradeRound(r, TRUTH[r.id], perfect(r), 42);
      expect(best.points, r.id).toBe(100);
      expect(best.max).toBe(100);
      expect(best.correct).toEqual({ element: true, signal: true, hypothesis: true, change: true });
      expect(best.why).toEqual([]);
      const bad = gradeRound(r, TRUTH[r.id], worst(r), 42);
      expect(bad.points, r.id).toBe(0);
      expect(bad.why.length, r.id).toBeGreaterThanOrEqual(3);
    }
  });

  it("odpowiedź „blisko” to połowa punktów; słabsza zmiana daje część punktów", () => {
    const r = roundById("platnosc")!;
    const res = gradeRound(r, TRUTH.platnosc, { ...perfect(r), element: "button", change: "mask" }, 1);
    expect(res.lines.find((l) => l.id === "element")!.earned).toBe(Math.round(MAX_POINTS.element / 2));
    expect(res.lines.find((l) => l.id === "change")!.earned).toBe(15);
    expect(res.correct.element).toBe(false);
    expect(res.test.tested).toBe("mask");
  });

  it("„nie testujemy” w rundzie-pułapce: pełne punkty i pokazany test pokusy jako „co by było”", () => {
    const r = roundById("baner")!;
    const res = gradeRound(r, TRUTH.baner, perfect(r), 3);
    expect(res.test.skipped).toBe(true);
    expect(res.test.tested).toBe(TRUTH.baner.ghost);
    expect(res.test.trueUplift).toBeLessThan(0);
    const removed = gradeRound(r, TRUTH.baner, { ...perfect(r), change: "remove" }, 3);
    expect(removed.test.skipped).toBe(false);
    expect(removed.lines.find((l) => l.id === "change")!.earned).toBe(0);
  });

  it("punkty nie zależą od szumu testu", () => {
    const r = roundById("tiktok")!;
    const pts = new Set(seeds.map((s) => gradeRound(r, TRUTH.tiktok, { ...perfect(r), hypothesis: "quality" }, s).points));
    expect([...pts]).toEqual([70]);
  });
});

describe("analityka prowadzącego", () => {
  it("liczy wybory, trafność, najczęstsze błędy i obejrzane dowody", () => {
    const r = roundById("zdjecie")!;
    const t = TRUTH.zdjecie;
    const done = (s: PlayState): PlayState => ({ ...s, result: gradeRound(r, t, s, 9) });
    const plays = [
      { playerId: 1, state: done({ ...perfect(r), seen: ["clicks", "recordings"] }) },
      { playerId: 2, state: done({ ...perfect(r), hypothesis: "distract", signal: "volume", seen: ["clicks"] }) },
      { playerId: 3, state: done({ ...perfect(r), hypothesis: "distract", seen: ["clicks", "signals"] }) },
      { playerId: 4, state: { ...EMPTY_STATE, step: 1, element: "image", signal: "volume", seen: ["clicks"] } },
      { playerId: 5, state: { ...EMPTY_STATE } },
    ];
    const ins = roundInsights(r, plays);
    expect(ins.started).toBe(4);
    expect(ins.finished).toBe(3);
    expect(ins.bestPct.element).toBe(100);
    expect(ins.bestPct.signal).toBe(50);
    expect(ins.bestPct.hypothesis).toBe(33);
    expect(ins.bars.hypothesis.find((b) => b.id === "distract")).toMatchObject({ count: 2, verdict: "wrong", trap: "korelacja ≠ przyczyna" });
    expect(ins.bars.element.find((b) => b.id === "thumbs")!.verdict).toBe("ok");
    expect(ins.topWrong[0]).toMatchObject({ count: 2 });
    expect(ins.seen.clicks).toBe(100);
    expect(ins.seen.recordings).toBe(25);
    const points = talkingPoints(r, ins);
    expect(points.some((p) => p.includes("najjaśniejszą plamę"))).toBe(true);
    expect(points.some((p) => p.includes("nagrania"))).toBe(true);
  });
});

describe("klucz nie trafia do przeglądarki", () => {
  it("komponenty klienta nie importują klucza ani silnika oceny", () => {
    const dir = path.resolve(__dirname, "../../components/clarity");
    const files = readdirSync(dir).filter((f) => f.endsWith(".tsx"));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      const src = readFileSync(path.join(dir, f), "utf8");
      expect(src, f).not.toMatch(/lib\/clarity\/(truth|engine|grade|insights|data)/);
    }
    // Publiczne rundy nie zawierają omówień z klucza.
    const pub = JSON.stringify(ROUNDS);
    for (const t of Object.values(TRUTH)) expect(pub.includes(t.reveal)).toBe(false);
  });
});

describe("odpowiedzi nie zdradzają się same, a dane sobie nie przeczą (audyt 12.2026)", () => {
  it("klikanie pierwszej odpowiedzi daje średnio najwyżej połowę punktów", () => {
    let sum = 0;
    for (const s of seeds)
      for (const r of ROUNDS) {
        const p = playRound(r, s);
        sum += gradeRound(r, TRUTH[r.id], { ...EMPTY_STATE, step: 3, element: p.suspects[0].id, signal: p.signals[0].id, hypothesis: p.hypotheses[0].id, change: p.changes[0].id }, s).points;
      }
    expect(sum / seeds.length / ROUNDS.length).toBeLessThan(50);
  });

  it("kolejność jest stała dla gracza, różna między graczami, a „Żaden…” zostaje na końcu", () => {
    const r = roundById("baner")!;
    const order = (s: number) => playRound(r, s).hypotheses.map((o) => o.id).join();
    expect(order(5)).toBe(order(5));
    expect(new Set(seeds.map(order)).size).toBeGreaterThan(5);
    for (const s of seeds) expect(playRound(r, s).suspects.at(-1)!.id).toBe("none");
  });

  it("właściwa hipoteza i zmiana nie są najdłuższe", () => {
    for (const r of ROUNDS) {
      const longest = (o: Array<{ id: string; label: string }>) => [...o].sort((a, b) => b.label.length - a.label.length)[0].id;
      expect(longest(r.hypotheses), r.id).not.toBe(TRUTH[r.id].hypothesis);
      expect(longest(r.changes), r.id).not.toBe(bestChange(TRUTH[r.id]));
    }
  });

  it("odsetek sesji z sygnałem mieści się w liczbie kliknięć, a koszyk na mapie zgadza się z lejkiem", () => {
    for (const r of ROUNDS)
      for (const d of DEVICES) {
        for (const k of ["dead", "rage"] as const) {
          const s = r.evidence.signals.find((x) => x.id === k)!;
          const clicks = r.evidence.clicks[d].reduce((a, h) => a + h[k], 0);
          expect((s[d] / 100) * r.evidence.sessions[d], `${r.id} ${d} ${k}`).toBeLessThanOrEqual(clicks);
        }
        const added = r.evidence.funnel.steps.find((x) => x.label === "Dodanie do koszyka");
        const button = r.evidence.clicks[d].find((h) => h.el === "button");
        if (added && button) expect(button.all / added[d], `${r.id} ${d}`).toBeLessThan(1.3);
      }
  });

  it("sprawa 3: miejsce przy cenie i link w stopce to równorzędne wskazania", () => {
    const r = roundById("dostawa")!;
    for (const element of ["footer", "price"]) expect(gradeRound(r, TRUTH.dostawa, { ...perfect(r), element }, 1).points).toBe(100);
  });
});

describe("drobne poprawki z audytu 12.2026", () => {
  it("każda odpowiedź poniżej pełnych punktów ma wyjaśnienie", () => {
    const missing: string[] = [];
    for (const r of ROUNDS) {
      const t = TRUTH[r.id];
      const full = (k: { best: string; full?: string[] }) => [k.best, ...(k.full ?? [])];
      for (const o of r.suspects) if (!full(t.element).includes(o.id) && !t.why.element[o.id]) missing.push(`${r.id} element ${o.id}`);
      for (const o of r.signals) if (o.id !== t.signal.best && !t.why.signal[o.id]) missing.push(`${r.id} signal ${o.id}`);
      for (const o of r.changes) if (t.changes[o.id].score < MAX_POINTS.change && !t.why.change[o.id]) missing.push(`${r.id} change ${o.id}`);
    }
    expect(missing).toEqual([]);
  });

  it("mapa przewijania zgadza się z linią zgięcia: co widać bez przewijania, widzi większość osób", () => {
    for (const r of ROUNDS)
      for (const d of DEVICES) {
        const { tops } = blockTops(r.blocks, d);
        const { fold, reach } = r.evidence.scroll[d];
        r.blocks.forEach((b, i) => {
          const min = tops[i] <= 0.8 * fold ? 90 : tops[i] <= fold ? 75 : 0;
          expect(reach[b.id], `${r.id} ${d} ${b.id}`).toBeGreaterThanOrEqual(min);
        });
      }
  });

  it("sygnał, który nie jest odpowiedzią, nie przeskakuje losowo progu „powyżej normy”", () => {
    for (const r of ROUNDS) {
      const flags = Object.fromEntries(r.evidence.signals.map((s) => [s.id, 0]));
      for (const s of seeds) for (const x of evidenceOf(r, s).signals) if (Math.max(x.phone, x.desktop) >= 2 * x.norm) flags[x.id]++;
      for (const [id, n] of Object.entries(flags)) expect(n === 0 || n === seeds.length, `${r.id} ${id}: ${n}`).toBe(true);
    }
  });

  it("teksty zgadzają się z danymi: udział telefonów, koszyk w sprawie 3, miasto marki", () => {
    const zoom = roundById("zdjecie")!;
    const { phone, desktop } = zoom.evidence.sessions;
    expect(zoom.notes[0].text).toContain(`${Math.round((phone / (phone + desktop)) * 10) * 10}% wejść`);
    expect(TRUTH.zdjecie.why.signal.volume).not.toContain("ponad 3/4");
    expect(roundById("dostawa")!.story).toContain("5,5%");
    expect(JSON.stringify(ROUNDS)).not.toContain("Wrocław");
    expect(JSON.stringify(ROUNDS)).toContain("Krakowa");
  });

  it("wyłączenie reklamy nie dostaje testu A/B, bo nie zmienia strony", () => {
    const r = roundById("tiktok")!;
    const state = { ...perfect(r), change: "stop" };
    const res = gradeRound(r, TRUTH.tiktok, state, 3);
    expect(res.test.untestable).toBe(true);
    expect(gradeRound(r, TRUTH.tiktok, perfect(r), 3).test.untestable).toBeFalsy();
    const ins = roundInsights(r, [{ playerId: 1, state: { ...state, result: res } }]);
    expect(ins.verdicts).toEqual({ win: 0, lose: 0, flat: 0, skipped: 0 });
  });

  it("hipotezy i zmiany idą do przeglądarki dopiero w swoim kroku", () => {
    const r = roundById("platnosc")!;
    const n = (step: number) => {
      const v = shownRound(r, { ...EMPTY_STATE, step }, 5);
      return [v.hypotheses.length, v.changes.length, v.lesson];
    };
    expect(n(0)).toEqual([0, 0, ""]);
    expect(n(1)).toEqual([4, 0, ""]);
    expect(n(2)).toEqual([4, 4, ""]);
    const res = gradeRound(r, TRUTH.platnosc, perfect(r), 5);
    expect(shownRound(r, { ...perfect(r), result: res }, 5)).toEqual(playRound(r, 5));
  });

  it("wyrzuceni gracze nie liczą się do statystyk, a wnioski odmieniają liczebniki", () => {
    const rows = [{ playerId: 1 }, { playerId: 2 }];
    expect(withoutKicked(rows, [{ id: 1, kicked: true }, { id: 2, kicked: false }])).toEqual([{ playerId: 2 }]);
    const r = roundById("zdjecie")!;
    const ins = roundInsights(r, [{ playerId: 1, state: { ...EMPTY_STATE, step: 1, element: "image", signal: "volume", seen: ["clicks"] } }]);
    const text = talkingPoints(r, { ...ins, verdicts: { win: 0, lose: 0, flat: 1, skipped: 2 } }).join(" ");
    expect(text).toContain("Nikt nie obejrzał nagrań");
    expect(text).toContain("1 osoba uznała");
    expect(text).toContain("1 test skończył się");
    expect(text).toContain("2 osoby zdecydowały");
    expect(text).not.toMatch(/0% osób|test\(ów\)| os\./);
  });
});
