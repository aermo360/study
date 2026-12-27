/** Oczywiste obejścia i złe ustawienia, które kiedyś dawały ~100% (audyt 12.2026, C2–C6), oraz limity kosztu w symulacji. */
import { describe, expect, it } from "vitest";
import { gradeFor, simulateFor } from "./engine";
import { meaningfulWords } from "./grade-guards";
import type { Campaign } from "./model";
import type { Scenario } from "./scenario-types";
import { all, scenarioFor } from "./scenarios/registry";

const get = (id: string) => scenarioFor(id, 0)!;
const pct = (s: Scenario, edit: (c: Campaign) => void) => {
  const c = structuredClone(s.reference);
  edit(c);
  return gradeFor(s, c, 1).pct;
};

describe("reguły „guard”", () => {
  it("nie dotykają żadnego wzorca", () => {
    for (const s of all().filter((x) => x.ready)) expect(gradeFor(s, s.reference, 1).items.filter((i) => i.id.startsWith("guard:")), s.id).toEqual([]);
  });

  it("Google: godzina emisji, koszt docelowy 1 zł, język niemiecki i zła domena kosztują punkty", () => {
    const s = get("google-brief-hydraulik");
    expect(pct(s, () => {})).toBeGreaterThanOrEqual(97);
    expect(pct(s, (c) => void (c.google!.schedule = { days: [0, 1, 2, 3, 4, 5, 6], from: 3, to: 4 }))).toBeLessThanOrEqual(92);
    expect(pct(s, (c) => void ((c.google!.focus = "conversions"), (c.google!.target = 1)))).toBeLessThanOrEqual(92);
    expect(pct(s, (c) => void (c.google!.languages = ["de"]))).toBeLessThanOrEqual(92);
    expect(pct(s, (c) => c.adSets.forEach((x) => x.ads.forEach((a) => (a.url = "https://example.com/"))))).toBeLessThanOrEqual(86);
  });

  it("Google: limit stawki dużo niższy niż cena kliknięcia kosztuje punkty", () => {
    const s = get("google-brief-hydraulik");
    expect(pct(s, (c) => void ((c.google!.focus = "clicks"), (c.google!.maxCpc = 0.5)))).toBeLessThan(pct(s, (c) => void ((c.google!.focus = "clicks"), (c.google!.maxCpc = 6))) - 5);
  });

  it("Meta i TikTok: tekst „asdf” i obca domena kosztują punkty", () => {
    for (const id of ["meta-brief-szprycha", "tiktok-brief-kropka"]) {
      const s = get(id);
      const base = pct(s, () => {});
      expect(pct(s, (c) => c.adSets.forEach((x) => x.ads.forEach((a) => Object.assign(a, { primaryText: "asdf", headline: "asdf", spark: undefined })))), id).toBeLessThanOrEqual(base - 7);
      expect(pct(s, (c) => c.adSets.forEach((x) => x.ads.forEach((a) => (a.url = "https://example.com/")))), id).toBeLessThanOrEqual(base - 9);
    }
  });

  it("słowa ze znaczeniem", () => {
    expect(meaningfulWords("asdf")).toBeLessThan(3);
    expect(meaningfulWords("xxx xxx ccc")).toBe(0);
    expect(meaningfulWords("Świece sojowe ręcznie robione w Gdyni")).toBeGreaterThanOrEqual(5);
    expect(meaningfulWords("Свічки ручної роботи")).toBe(3);
  });
});

describe("cel i kierowanie", () => {
  it("Google: „Sprzedaż” przy usłudze z telefonami to pół błędu, jak w pozostałych ocenach", () => {
    const s = get("google-brief-hydraulik");
    const c = structuredClone(s.reference);
    c.objective = "sales";
    const item = gradeFor(s, c, 1).items.find((i) => i.id === "objective")!;
    expect(item.earned).toBe(item.max / 2);
  });

  it("LinkedIn: skasowanie kierowania nie jest naprawą", () => {
    const s = get("linkedin-fix-biuroliczy");
    const wipe = (c: Campaign) => c.adSets.forEach((x) => Object.assign(x.linkedin!, { functions: [], seniorities: [], sizes: [], titles: [], industries: [] }));
    const g = gradeFor(s, (() => { const c = structuredClone(s.reference); wipe(c); return c; })(), 1);
    expect(g.items.find((i) => i.id === "seed:junior")!.ok).toBe(false);
    expect(g.pct).toBeLessThanOrEqual(88);
    const brief = get("linkedin-brief-kadrowo");
    const c = structuredClone(brief.reference);
    wipe(c);
    expect(gradeFor(brief, c, 1).items.find((i) => i.id === "professional")!.earned).toBe(0);
  });
});

describe("LinkedIn: dokładny brief", () => {
  const s = get("linkedin-brief-kadrowo");
  const li = (over: object) => (c: Campaign) => c.adSets.forEach((x) => Object.assign(x.linkedin!, over));
  it("wąski, ale trafny wybór nie traci punktów", () => {
    expect(pct(s, li({ functions: ["hr"] }))).toBeGreaterThanOrEqual(99);
    expect(pct(s, li({ functions: [], seniorities: [], titles: ["hr-director", "hr-manager", "cfo", "ceo", "owner"] }))).toBeGreaterThanOrEqual(99);
  });
  it("branża spoza briefu dalej kosztuje", () => {
    const c = structuredClone(s.reference);
    li({ industries: ["manufacturing"] })(c);
    expect(gradeFor(s, c, 1).items.find((i) => i.id === "breadth")!.ok).toBe(false);
  });
});

describe("symulacja", () => {
  it("leadów jest zawsze co najmniej tyle, ilu klientów", () => {
    for (const s of all().filter((x) => x.ready && x.truth.event === "lead"))
      for (const c of [s.reference, s.start]) {
        const t = simulateFor(s, c, 1, 7).campaign.total;
        if (t.tracked > 0) expect(t.tracked, s.id).toBeGreaterThanOrEqual(t.outcomes);
      }
  });

  it("za niski limit kosztu nie wydaje budżetu, rozsądny niczego nie psuje", () => {
    for (const [id, strategy] of [["meta-brief-szprycha", "cost_cap"], ["tiktok-brief-kropka", "cost_cap"], ["linkedin-brief-kadrowo", "cost_cap"], ["linkedin-brief-kadrowo", "manual"], ["reddit-brief-klawisz", "manual"]]) {
      const s = get(id);
      const spend = (amount: number | null) => {
        const c = structuredClone(s.reference);
        if (amount) c.bidStrategy = strategy;
        c.adSets.forEach((x) => (x.bidAmount = amount));
        return simulateFor(s, c, 1, 7);
      };
      const free = spend(null).campaign.total.spend;
      const low = spend(0.2);
      expect(low.campaign.total.spend, `${id} ${strategy}`).toBeLessThan(free * 0.1);
      expect(low.adSets[0].delivery).toBe("limited_bid");
      expect(spend(5000).campaign.total.spend, id).toBeCloseTo(free, 5);
    }
  });
});
