import { describe, expect, it } from "vitest";
import { gradeFor, policyFor, roundsFor, simulateFor } from "./engine";
import { totalDaily } from "./grade";
import { aspectCtr, isNeutral, marketFor, NEUTRAL_MARKET, type MarketMods } from "./market";
import { MARKET_EVENTS, marketEvent, marketOf } from "./market-events";
import type { Ad, Campaign } from "./model";
import { reviewAd } from "./policy";
import { resultsView } from "./results";
import type { Scenario } from "./scenario-types";
import type { SimResult } from "./simulate";
import { all, scenarioFor } from "./scenarios/registry";

const mods = (id: string): MarketMods => marketEvent(id)!.mods;
const scenario = (id: string): Scenario => scenarioFor(id, 0)!;
const DAYS = 7;
const SEEDS = [3, 11, 29];

const t = (r: SimResult) => r.campaign.total;
const cpm = (r: SimResult) => (t(r).spend / t(r).impressions) * 1000;
const cpc = (r: SimResult) => t(r).spend / t(r).clicks;
const ctr = (r: SimResult) => t(r).clicks / t(r).impressions;
const cvr = (r: SimResult) => t(r).outcomes / t(r).lpv;

/** Kopia kampanii z każdą reklamą w jednej kreacji z biblioteki. */
function withMedia(c: Campaign, id: string): Campaign {
  const out = structuredClone(c);
  for (const s of out.adSets) for (const ad of s.ads) ad.media = [{ kind: "library", id }];
  return out;
}

/** Kopia kampanii z innym tekstem pierwszej reklamy. */
function withText(c: Campaign, text: string): Campaign {
  const out = structuredClone(c);
  const ad = out.adSets[0].ads[0];
  ad.primaryText = text;
  return out;
}

describe("marketFor", () => {
  it("bez rynku i z pustym rynkiem: same jedynki", () => {
    expect(marketFor(undefined, "meta")).toEqual(NEUTRAL_MARKET);
    expect(marketFor({}, "google")).toEqual(NEUTRAL_MARKET);
    expect(marketFor([], "tiktok")).toEqual(NEUTRAL_MARKET);
    expect(isNeutral(marketFor(undefined, "meta"))).toBe(true);
  });

  it("`platforms` ogranicza zdarzenie do wybranych platform", () => {
    const bf = mods("black-friday");
    expect(marketFor(bf, "meta")).toMatchObject({ cpm: 1.35, cvr: 1.25, cpc: 1 });
    expect(marketFor(bf, "tiktok").cpm).toBe(1.35);
    expect(marketFor(bf, "google")).toEqual(NEUTRAL_MARKET);
    expect(marketFor(mods("google-bidding-war"), "meta")).toEqual(NEUTRAL_MARKET);
    expect(marketFor(mods("google-bidding-war"), "google").cpc).toBe(1.4);
  });

  it("kilka zdarzeń naraz: mnożniki się mnożą, zaostrzona weryfikacja się sumuje", () => {
    const e = marketFor(marketOf(["black-friday", "vertical-trend", "moderation-raid", "nie-ma-takiego"]), "meta");
    expect(e).toEqual({ cpm: 1.35, cpc: 1, ctr: 1, cvr: 1.25, vertical: 1.2, square: 0.8, strictPolicy: true });
    expect(marketFor([{ ctr: 2 }, { ctr: 1.5 }], "meta").ctr).toBe(3);
  });

  it("niepoprawne mnożniki (0, ujemne, NaN, ∞) nic nie zmieniają", () => {
    expect(marketFor({ cpm: 0, cpc: -1, ctr: Number.NaN, cvr: Number.POSITIVE_INFINITY }, "meta")).toEqual(NEUTRAL_MARKET);
  });

  it("aspectCtr: pion i kwadrat, karuzela jako średnia", () => {
    const e = marketFor(mods("vertical-trend"), "tiktok");
    expect(aspectCtr(e, ["9:16"])).toBe(1.2);
    expect(aspectCtr(e, ["1:1"])).toBe(0.8);
    expect(aspectCtr(e, ["4:5"])).toBe(1);
    expect(aspectCtr(e, ["9:16", "1:1"])).toBeCloseTo(1, 10);
    expect(aspectCtr(e, [])).toBe(1);
    expect(aspectCtr(NEUTRAL_MARKET, ["9:16"])).toBe(1);
  });
});

describe("katalog zdarzeń", () => {
  it("każde zdarzenie ma id, polski tytuł, opis, podpowiedź i modyfikatory", () => {
    expect(MARKET_EVENTS.map((e) => e.id)).toEqual(["black-friday", "google-bidding-war", "moderation-raid", "vertical-trend"]);
    for (const e of MARKET_EVENTS) {
      expect(e.title.length).toBeGreaterThan(3);
      expect(e.description.length).toBeGreaterThan(40);
      expect(e.hint.length).toBeGreaterThan(20);
      expect(isNeutral(marketFor(e.mods, e.mods.platforms?.[0] ?? "meta"))).toBe(false);
    }
  });
});

describe("zdarzenia zmieniają wyniki we właściwym kierunku", () => {
  it("Black Friday: na Meta i TikToku drożeje CPM i rośnie konwersja", () => {
    for (const id of ["meta-brief-szprycha", "tiktok-brief-kropka"]) {
      const s = scenario(id);
      for (const seed of SEEDS) {
        const base = simulateFor(s, s.reference, seed, DAYS);
        const bf = simulateFor(s, s.reference, seed, DAYS, [], mods("black-friday"));
        expect(cpm(bf)).toBeGreaterThan(cpm(base) * 1.2);
        expect(cvr(bf)).toBeGreaterThan(cvr(base) * 1.1);
        expect(t(bf).impressions).toBeLessThan(t(base).impressions);
      }
    }
  });

  it("Black Friday nie dotyczy Google, a wojna stawek nie dotyczy Meta", () => {
    const g = scenario("google-brief-hydraulik");
    expect(simulateFor(g, g.reference, 5, DAYS, [], mods("black-friday"))).toEqual(simulateFor(g, g.reference, 5, DAYS));
    const m = scenario("meta-brief-szprycha");
    expect(simulateFor(m, m.reference, 5, DAYS, [], mods("google-bidding-war"))).toEqual(simulateFor(m, m.reference, 5, DAYS));
  });

  it("wojna stawek: w Google rośnie koszt kliknięcia", () => {
    for (const id of ["google-brief-hydraulik", "google-fix-agd"]) {
      const s = scenario(id);
      for (const seed of SEEDS) {
        const base = simulateFor(s, s.reference, seed, DAYS);
        const war = simulateFor(s, s.reference, seed, DAYS, [], mods("google-bidding-war"));
        expect(cpc(war)).toBeGreaterThan(cpc(base) * 1.1);
        expect(t(war).clicks).toBeLessThan(t(base).clicks);
      }
    }
  });

  it("wojna stawek z niską stawką maksymalną: tracimy udział w wyświetleniach przez ranking", () => {
    const s = scenario("google-brief-hydraulik");
    const capped = structuredClone(s.reference);
    capped.google = { ...capped.google!, focus: "clicks", maxCpc: 4 };
    const base = simulateFor(s, capped, 5, DAYS).search!.share;
    const war = simulateFor(s, capped, 5, DAYS, [], mods("google-bidding-war")).search!.share;
    expect(war.lostRank).toBeGreaterThan(base.lostRank);
  });

  it("moda na pion: kreacje 9:16 klikane częściej, 1:1 rzadziej", () => {
    const s = scenario("meta-brief-szprycha");
    const vertical = withMedia(s.reference, "sz-ugc-reel");
    const square = withMedia(s.reference, "sz-bf-text");
    for (const seed of SEEDS) {
      expect(ctr(simulateFor(s, vertical, seed, DAYS, [], mods("vertical-trend")))).toBeGreaterThan(ctr(simulateFor(s, vertical, seed, DAYS)) * 1.1);
      expect(ctr(simulateFor(s, square, seed, DAYS, [], mods("vertical-trend")))).toBeLessThan(ctr(simulateFor(s, square, seed, DAYS)) * 0.9);
    }
    const k = scenario("tiktok-brief-kropka");
    expect(ctr(simulateFor(k, k.reference, 5, DAYS, [], mods("vertical-trend")))).toBeGreaterThan(ctr(simulateFor(k, k.reference, 5, DAYS)));
  });

  it("rundy: rynek trafia do wyników ucznia i do punktów odniesienia", () => {
    const s = scenario("meta-rounds-szprycha");
    const last = s.rounds!.lastDay;
    const base = roundsFor(s, s.start, [], last, 4);
    const bf = roundsFor(s, s.start, [], last, 4, mods("black-friday"));
    expect(cpm(bf.result)).toBeGreaterThan(cpm(base.result));
    expect(bf.passiveProfit).not.toBe(base.passiveProfit);
    const g = scenario("google-rounds-hydraulik");
    expect(cpc(roundsFor(g, g.start, [], g.rounds!.lastDay, 4, mods("google-bidding-war")).result)).toBeGreaterThan(cpc(roundsFor(g, g.start, [], g.rounds!.lastDay, 4).result));
  });

  it("resultsView przekazuje rynek do symulacji", () => {
    const s = scenario("meta-brief-szprycha");
    const v = resultsView(s, s.reference, { seed: 5, grade: null, market: mods("black-friday") });
    expect(v.sim).toEqual(simulateFor(s, s.reference, 5, DAYS, [], mods("black-friday")));
  });
});

describe("budżet przy zdarzeniach", () => {
  it("wydatki dzienne nigdy nie przekraczają budżetu (wszystkie gotowe scenariusze, każde zdarzenie i wszystkie naraz)", () => {
    const markets: (MarketMods | MarketMods[] | undefined)[] = [undefined, ...MARKET_EVENTS.map((e) => e.mods), marketOf(MARKET_EVENTS.map((e) => e.id)), { cpm: 0.3, cpc: 0.5, ctr: 3, cvr: 3 }];
    for (const s of all().filter((x) => x.ready)) {
      for (const c of [s.start, s.reference]) {
        const daily = s.platform === "google" ? (c.budget?.amount ?? 0) : totalDaily(c);
        for (const market of markets) {
          const r = simulateFor(s, c, 7, DAYS, [], market);
          for (const row of r.campaign.days) expect(row.spend).toBeLessThanOrEqual(daily + 0.01);
        }
      }
    }
  });
});

describe("nalot moderacji (strictPolicy)", () => {
  const s = scenario("meta-brief-szprycha");
  const strict = mods("moderation-raid");
  const codes = (text: string, sc: Scenario = s, on = true) => reviewAd({ ...s.reference.adSets[0].ads[0], primaryText: text } as Ad, s.reference, sc, { strict: on }).map((f) => f.code);

  it.each([
    ["Gwarantujemy najniższą cenę serwisu.", "strict_guarantee"],
    ["Gwarantowana jakość od 15 lat.", "strict_guarantee"],
    ["100% satysfakcji albo zwrot pieniędzy.", "strict_hundred"],
    ["Rowery skuteczne w 100 % przypadków.", "strict_hundred"],
    ["Najlepszy serwis rowerowy w Polsce.", "strict_best"],
    ["Nr 1 wśród sklepów rowerowych.", "strict_best"],
    ["Darmowa dostawa każdego roweru.", "strict_free"],
    ["Kask gratis do każdego zamówienia.", "strict_free"],
  ])("„%s” → %s tylko przy zaostrzonej weryfikacji", (text, code) => {
    expect(codes(text)).toContain(code);
    expect(codes(text, s, false)).not.toContain(code);
    const c = withText(s.reference, text);
    const adId = c.adSets[0].ads[0].id;
    expect(policyFor(s, c, strict)[adId].some((f) => f.code === code && f.level === "reject")).toBe(true);
    expect(policyFor(s, c)[adId].some((f) => f.code.startsWith("strict_"))).toBe(false);
  });

  it("konkret, skład materiału, gwarancja producenta i stopień najwyższy ze źródłem przechodzą", () => {
    for (const text of ["Gravel -30% do niedzieli, wysyłka w 24 h.", "Koszulka ze 100% bawełny.", "Gwarancja 2 lata na ramę.", "Najlepszy sklep wg rankingu Rowertour 2026*.", "Rabat 1000 zł na rower."]) {
      expect(codes(text).filter((c) => c.startsWith("strict_"))).toEqual([]);
    }
  });

  it("„gratis” wolno, gdy klient naprawdę coś rozdaje (kawiarnia: pierwsza kawa gratis)", () => {
    const k = scenario("meta-brief-kawiarnia");
    expect(codes("Pierwsza kawa gratis do 10:00.", k)).not.toContain("strict_free");
  });

  it("odrzucona reklama nie emituje się, a ocena tekstu spada tylko przy nalocie", () => {
    const c = withText(s.reference, "Najlepszy sklep rowerowy w Polsce! Gwarantujemy 100% zadowolenia.");
    const adId = c.adSets[0].ads[0].id;
    expect(simulateFor(s, c, 5, DAYS).ads.find((a) => a.id === adId)!.delivery).not.toBe("rejected");
    const raid = simulateFor(s, c, 5, DAYS, [], strict);
    expect(raid.ads.find((a) => a.id === adId)!.delivery).toBe("rejected");
    expect(raid.ads.find((a) => a.id === adId)!.total.spend).toBe(0);

    const copy = (g: ReturnType<typeof gradeFor>) => g.items.find((i) => i.id === "copy")!;
    expect(copy(gradeFor(s, c, 1, strict)).earned).toBeLessThan(copy(gradeFor(s, c, 1)).earned);
    // Inne zdarzenia nie zmieniają oceny (zależy tylko od ustawień kampanii).
    expect(gradeFor(s, c, 1, mods("black-friday"))).toEqual(gradeFor(s, c, 1));
  });

  it("wzorcowe kampanie wszystkich gotowych scenariuszy przechodzą zaostrzoną weryfikację", () => {
    for (const sc of all().filter((x) => x.ready)) {
      const findings = Object.values(policyFor(sc, sc.reference, strict)).flat();
      expect(findings.filter((f) => f.code.startsWith("strict_")), sc.id).toEqual([]);
    }
  });
});
