import { describe, expect, it } from "vitest";
import { getDeck } from "../decks";
import { hasHidden } from "./creatives/hidden";
import { CREATIVES, creativeOf } from "./creatives/library";
import { changeObjective, createWithObjective } from "./draft";
import { ctxFor, gradeFor, policyFor, roundsFor, simulateFor, validateFor } from "./engine";
import { validDecision } from "./rounds";
import { estimateAudience } from "./estimate";
import { creativeQualityFor, daypartFactor, fatigue, learningState, seasonality, sparkFactor } from "./factors";
import { ageShare, overlapUsers, usersIn } from "./geo";
import { commonErrors, gradeCampaign, gradeFix, publishFactor, SLIDES } from "./grade";
import type { Campaign } from "./model";
import { metaPlatform } from "./platforms/meta";
import { ALL_HOURS, tiktokPlatform } from "./platforms/tiktok";
import { adStrength, createGoogleCampaign, googlePlatform } from "./platforms/google";
import { redditPlatform, redditTone } from "./platforms/reddit";
import { LI_FUNNEL, linkedinPlatform } from "./platforms/linkedin";
import { communityPrecision, redditAudience } from "./communities";
import { rejectedAds } from "./policy";
import { excludes, formatKeyword, matches, parseKeyword, parseKeywordList } from "./keywords";
import { actualCpc, keywordInfo, qualityScore, termMatches } from "./search";
import { plural, zl } from "./format";
import { applyAll } from "./draft";
import { decisionSchema } from "./schema";
import { reviewAd } from "./policy";
import { BRIEF_DAYS, clampRoundsDay, resultsView } from "./results";
import { hashSeed, mulberry32, noise } from "./rng";
import { campaignSchema } from "./schema";
import { publicScenario } from "./scenario-types";
import { all, presetBlocksFor, presets, SCENARIO_LIST, scenarioFor } from "./scenarios/registry";
import { belowMinimum, BOSS, bossScenario, normalizeSplit, splitAmounts, splitScore, type BossSplit } from "./scenarios/boss";
import { ZAMKNIECI } from "./scenarios/boss-zamknieci";

const clone = <T,>(x: T): T => structuredClone(x);

describe("rng", () => {
  it("jest deterministyczny i ograniczony", () => {
    expect(hashSeed("a", 1)).toBe(hashSeed("a", 1));
    expect(hashSeed("a", 1)).not.toBe(hashSeed("a", 2));
    const r = mulberry32(42);
    for (let i = 0; i < 1000; i++) {
      const n = noise(r, 0.1);
      expect(n).toBeGreaterThanOrEqual(0.9);
      expect(n).toBeLessThanOrEqual(1.1);
    }
  });
});

describe("geo i odbiorcy", () => {
  it("promień zmniejsza grupę, miasto mieści się w kraju", () => {
    expect(usersIn({ id: "PL-WRO", radiusKm: 2 })).toBeLessThan(usersIn({ id: "PL-WRO" }));
    expect(overlapUsers({ id: "PL-WRO" }, { id: "PL" })).toBe(usersIn({ id: "PL-WRO" }));
    expect(overlapUsers({ id: "DE" }, { id: "PL" })).toBe(0);
    expect(ageShare(13, 65)).toBeCloseTo(1, 5);
  });
  it("zawężanie zmniejsza szacunek, a Advantage+ go poszerza", () => {
    const base = { advantagePlus: false, locations: [{ id: "PL" }], ageMin: 18, ageMax: 65, gender: "all" as const, interests: [] };
    const broad = estimateAudience(base).users;
    const narrow = estimateAudience({ ...base, ageMin: 25, ageMax: 34, gender: "male", interests: ["mtb"] }).users;
    const adv = estimateAudience({ ...base, advantagePlus: true, ageMin: 25, ageMax: 34, gender: "male", interests: ["mtb"] }).users;
    expect(narrow).toBeLessThan(broad);
    expect(adv).toBeGreaterThan(narrow);
    expect(estimateAudience(base).label).toBe("Bardzo szeroka");
  });
});

describe("czynniki", () => {
  it("wypalenie, faza nauki, sezon", () => {
    expect(fatigue(1)).toBe(1);
    expect(fatigue(6)).toBeLessThan(0.5);
    expect(learningState(3, 10, 50)).toBe("learning");
    expect(learningState(8, 10, 50)).toBe("learning_limited");
    expect(learningState(2, 60, 50)).toBe("active");
    expect(seasonality("2026-11-27")).toBeGreaterThan(seasonality("2026-10-10"));
  });
});

describe("scenariusze", () => {
  const scenarios = all();

  it.each(scenarios.map((s) => [s.id, s] as const))("%s: wzorzec przechodzi walidację i schemat", (_, s) => {
    // W rundach kampania już trwa, więc start w przeszłości jest w porządku.
    const errors = validateFor(s, s.reference).filter((i) => i.level === "error" && !(s.kind === "rounds" && i.path.endsWith(".start")));
    expect(errors).toEqual([]);
    expect(campaignSchema.safeParse(s.reference).success).toBe(true);
    expect(campaignSchema.safeParse(s.start).success).toBe(true);
  });

  it.each(scenarios.filter((s) => s.kind !== "rounds").map((s) => [s.id, s] as const))("%s: wzorzec dostaje co najmniej 90%", (_, s) => {
    const g = gradeFor(s, s.reference, 1);
    expect(g.items.filter((i) => !i.ok).map((i) => `${i.id}: ${i.why}`)).toEqual([]);
    expect(g.pct).toBeGreaterThanOrEqual(90);
  });

  it("kreacje scenariuszy istnieją i mają ukryte cechy", () => {
    for (const s of scenarios) for (const id of [...s.creatives, ...s.truth.bestCreatives]) expect(hasHidden(id), id).toBe(true);
    for (const c of CREATIVES) expect(hasHidden(c.id), c.id).toBe(true);
  });

  it("wariant gracza jest stały, a warianty się różnią", () => {
    expect(scenarioFor("meta-brief-kawiarnia", 7)).toEqual(scenarioFor("meta-brief-kawiarnia", 7));
    expect(scenarioFor("meta-brief-kawiarnia", 0)?.truth.geo).not.toEqual(scenarioFor("meta-brief-kawiarnia", 1)?.truth.geo);
  });

  it.each(scenarios.filter((s) => s.kind !== "rounds").map((s) => [`${s.id} (${s.brief.budget.amount} zł)`, s] as const))("%s: wzorzec jest opłacalny w symulacji", (_, s) => {
    expect(simulateFor(s, s.reference, 7, 7).profit).toBeGreaterThan(0);
  });

  it("każdy scenariusz: wariant z ziarna gracza jest stały, a scenariusze z kilkoma wariantami różnią się między nimi", () => {
    const ids = [...new Set(scenarios.map((s) => s.id))];
    for (const id of ids) {
      // JSON: funkcje w błędach do znalezienia („napraw konto”) to nowe domknięcia przy każdym budowaniu.
      expect(JSON.stringify(scenarioFor(id, 7)), id).toBe(JSON.stringify(scenarioFor(id, 7)));
      const variants = scenarios.filter((s) => s.id === id);
      if (variants.length > 1) expect(JSON.stringify(variants[1]), id).not.toBe(JSON.stringify(variants[0]));
    }
  });

  it("publiczny scenariusz nie zdradza rozwiązania", () => {
    for (const s of scenarios) {
      const p = publicScenario(s) as Record<string, unknown>;
      expect(p.reference).toBeUndefined();
      expect(p.truth).toBeUndefined();
      expect(p.seeds).toBeUndefined();
      expect(JSON.stringify(p)).not.toContain("ideal");
    }
  });

  it("odnośniki do slajdów istnieją", async () => {
    const refs = [
      ...Object.values(SLIDES),
      ...Object.values(tiktokPlatform.slides ?? {}),
      ...Object.values(googlePlatform.slides ?? {}),
      ...Object.values(redditPlatform.slides ?? {}),
      ...Object.values(linkedinPlatform.slides ?? {}),
      ...scenarios.flatMap((s) => (s.seeds ?? []).flatMap((x) => (x.slide ? [x.slide] : []))),
    ];
    for (const r of refs) {
      const deck = await getDeck(r.deck);
      expect(deck, r.deck).not.toBeNull();
      expect(r.slide).toBeLessThanOrEqual(deck!.slides.length);
    }
  });
});

describe.each(all().filter((x) => x.kind === "fix").map((x) => [x.id, x] as const))("napraw konto: %s", (_, s) => {
  it("każdy błąd jest w zepsutym koncie i nie ma go we wzorcu", () => {
    for (const seed of s.seeds!) {
      expect(seed.present(s.start), seed.id).toBe(true);
      expect(seed.present(s.reference), seed.id).toBe(false);
    }
  });

  it("zepsute konto dostaje mało punktów, naprawione dużo i 0 błędów walidacji", () => {
    expect(gradeFix(s.start, ctxFor(s)).pct).toBeLessThanOrEqual(40);
    expect(gradeFix(s.reference, ctxFor(s)).pct).toBeGreaterThanOrEqual(90);
    expect(validateFor(s, s.reference).filter((i) => i.level === "error")).toEqual([]);
  });

  it("każdy błąd jest wykrywany osobno: naprawa jednego nie naprawia pozostałych", () => {
    for (const seed of s.seeds!) {
      const others = s.seeds!.filter((x) => x.id !== seed.id && x.present(s.start));
      expect(others.length, seed.id).toBe(s.seeds!.length - 1);
    }
  });
});

describe("napraw konto Meta", () => {
  const s = scenarioFor("meta-fix-kwiaciarnia", 0)!;

  it("walidacja blokuje publikację zepsutego konta (data końca w przeszłości)", () => {
    expect(validateFor(s, s.start).some((i) => i.level === "error" && i.message.includes("przeszłości"))).toBe(true);
  });
});

describe("weryfikacja reklam", () => {
  const s = scenarioFor("meta-brief-szprycha", 0)!;
  const base = s.reference.adSets[0].ads[0];
  const check = (primaryText: string) => reviewAd({ ...base, primaryText }, s.reference, s);

  it("odrzuca obietnice zdrowotne i cechy osobiste", () => {
    expect(check("Schudnij 5 kg w 14 dni na rowerze").some((f) => f.code === "health" && f.level === "reject")).toBe(true);
    expect(check("Masz nadwagę? Wsiadaj na rower").some((f) => f.code === "personal")).toBe(true);
  });
  it("przepuszcza zwykły tekst, ostrzega przed krzykiem", () => {
    expect(check("Akcesoria taniej o 30% do niedzieli.")).toEqual([]);
    expect(check("WSZYSTKO TANIEJ!!! KUPUJ TERAZ!!!").map((f) => f.code).sort()).toEqual(["caps", "punctuation"]);
  });
  it("odrzuca literówkę w domenie", () => {
    const f = reviewAd({ ...base, url: "https://szprycah.pl" }, s.reference, s);
    expect(f.some((x) => x.code === "landing")).toBe(true);
  });
  it("policyFor zwraca uwagi dla każdej reklamy", () => {
    expect(Object.keys(policyFor(s, s.reference))).toHaveLength(2);
  });
});

describe("symulacja", () => {
  const s = scenarioFor("meta-brief-szprycha", 0)!;

  it("jest deterministyczna i nie przekracza budżetu", () => {
    const a = simulateFor(s, s.reference, 123, 7);
    const b = simulateFor(s, s.reference, 123, 7);
    expect(a).toEqual(b);
    expect(a.campaign.total.spend).toBeLessThanOrEqual(s.brief.budget.amount * 7 / 8 + 0.01);
    expect(a.campaign.total.impressions).toBeGreaterThan(0);
    expect(a.campaign.days).toHaveLength(7);
  });

  it("cel „Ruch” przy sprzedaży daje więcej kliknięć i mniej zakupów", () => {
    const traffic = changeObjective(metaPlatform, clone(s.reference), "traffic");
    traffic.adSets[0].performanceGoal = "link_clicks";
    const sales = simulateFor(s, s.reference, 5, 7).campaign.total;
    const clicks = simulateFor(s, traffic, 5, 7).campaign.total;
    expect(clicks.clicks).toBeGreaterThan(sales.clicks);
    expect(clicks.outcomes).toBeLessThan(sales.outcomes * 0.6);
  });

  it("bez piksela zakupy są, ale kolumna „Wyniki” jest pusta", () => {
    const c = clone(s.reference);
    c.adSets[0].pixel = false;
    const t = simulateFor(s, c, 5, 7).campaign.total;
    expect(t.outcomes).toBeGreaterThan(0);
    expect(t.tracked).toBe(0);
  });

  it("odrzucona reklama nie wydaje pieniędzy", () => {
    const c = clone(s.reference);
    c.adSets[0].ads[1].primaryText = "Schudnij 5 kg w 14 dni!";
    const r = simulateFor(s, c, 5, 7);
    const rejected = r.ads.find((a) => a.id === c.adSets[0].ads[1].id)!;
    expect(rejected.total.spend).toBe(0);
    expect(rejected.delivery).toBe("rejected");
  });

  it("cały świat zamiast Polski przepala budżet", () => {
    const c = clone(s.reference);
    c.adSets[0].audience.locations = [{ id: "WORLD" }];
    expect(simulateFor(s, c, 5, 7).campaign.total.outcomes).toBeLessThan(simulateFor(s, s.reference, 5, 7).campaign.total.outcomes * 0.1);
  });

  it("w małej grupie rośnie częstotliwość i spada CTR", () => {
    const k = scenarioFor("meta-brief-kawiarnia", 0)!;
    const c = clone(k.reference);
    c.adSets[0].budget = { kind: "daily", amount: 300 };
    c.adSets[0].audience.locations = [{ id: "PL-WRO", radiusKm: 1 }];
    c.adSets[0].ads = [c.adSets[0].ads[0]];
    const days = simulateFor(k, c, 9, 7).ads[0].days;
    const ctr = (d: (typeof days)[number]) => d.clicks / Math.max(d.impressions, 1);
    expect(ctr(days[6])).toBeLessThan(ctr(days[0]) * 0.8);
  });

  it("wąski zestaw kończy w ograniczonej fazie nauki", () => {
    const r = scenarioFor("meta-rounds-szprycha", 0)!;
    const res = simulateFor(r, r.start, 1, 9);
    expect(res.adSets.find((x) => x.id === "s-mtb")!.delivery).toBe("learning_limited");
  });
});

describe("rundy", () => {
  const r = scenarioFor("meta-rounds-szprycha", 0)!;

  it("decyzje wzorcowe dają większy zysk niż brak decyzji", () => {
    for (const seed of [1, 2, 3, 99]) {
      const out = roundsFor(r, r.start, [], 12, seed);
      expect(out.oracleProfit, `ziarno ${seed}`).toBeGreaterThan(out.passiveProfit + 50);
    }
  });

  it("wzorcowe decyzje dostają ok. 100%, brak decyzji mało", () => {
    expect(roundsFor(r, r.start, r.rounds!.ideal, 12, 4).grade.pct).toBeGreaterThanOrEqual(95);
    expect(roundsFor(r, r.start, [], 12, 4).grade.pct).toBeLessThanOrEqual(35);
  });

  it("spokojne zmiany bez zysku nie dają punktów: szkodliwa decyzja zostaje poniżej 10", () => {
    expect(roundsFor(r, r.start, [], 12, 4).grade.pct).toBeLessThan(10);
    const harmful = r.start.adSets.map((x) => roundsFor(r, r.start, [{ day: 4, kind: "toggle", target: x.id, on: false }], 12, 4)).filter((o) => o.result.profit <= o.passiveProfit);
    expect(harmful.length).toBeGreaterThan(0);
    for (const o of harmful) expect(o.grade.pct).toBeLessThan(10);
  });

  it("duży skok budżetu obniża ocenę higieny", () => {
    const g = roundsFor(r, r.start, [{ day: 4, kind: "budget", target: "s-broad", amount: 300 }], 12, 4).grade;
    expect(g.items.find((i) => i.id === "jumps")!.ok).toBe(false);
  });
});

describe("edytor i ocena", () => {
  it("nowa kampania z celem ma domyślny cel skuteczności", () => {
    const c = createWithObjective(metaPlatform, "sales", "2026-11-23", "Strona", { campaign: "c", adSet: "s", ad: "a" });
    expect(c.adSets[0].performanceGoal).toBe("conversions");
    expect(c.adSets[0].pixel).toBe(true);
    const t = changeObjective(metaPlatform, c, "awareness");
    expect(t.adSets[0].conversionLocation).toBe("none");
    expect(t.adSets[0].performanceGoal).toBe("reach");
  });

  it("pusta kampania dostaje mało punktów", () => {
    const s = scenarioFor("meta-brief-szprycha", 0)!;
    const c = createWithObjective(metaPlatform, "awareness", s.today, s.client.page, { campaign: "c", adSet: "s", ad: "a" });
    expect(gradeCampaign(c, ctxFor(s)).pct).toBeLessThan(50);
  });

  it("kara za kolejne publikacje ma dolną granicę", () => {
    expect(publishFactor(1)).toBe(1);
    expect(publishFactor(2)).toBeCloseTo(0.9);
    expect(publishFactor(10)).toBe(0.7);
  });

  it("najczęstsze błędy liczą odsetek", () => {
    const s = scenarioFor("meta-fix-kwiaciarnia", 0)!;
    const ctx = ctxFor(s);
    const list = commonErrors([gradeFix(s.start, ctx), gradeFix(s.reference, ctx)]);
    expect(list[0].failPct).toBe(50);
  });

  it("schemat odrzuca za duże dane", () => {
    const s = scenarioFor("meta-brief-szprycha", 0)!;
    const c: Campaign = clone(s.reference);
    c.adSets[0].ads[0].primaryText = "x".repeat(3001);
    expect(campaignSchema.safeParse(c).success).toBe(false);
    expect(creativeOf("sz-ugc-reel")?.aspect).toBe("9:16");
  });
});

describe("TikTok", () => {
  const brief = scenarioFor("tiktok-brief-kropka", 0)!;
  const fix = scenarioFor("tiktok-fix-sznurowka", 0)!;
  const ctx = ctxFor(brief);

  it("wzorzec briefu: co najmniej 90 pkt, 0 błędów walidacji i zysk", () => {
    for (const v of [0, 1, 2]) {
      const s = scenarioFor("tiktok-brief-kropka", v)!;
      expect(gradeFor(s, s.reference, 1).points).toBeGreaterThanOrEqual(90);
      expect(validateFor(s, s.reference).filter((i) => i.level === "error")).toEqual([]);
      expect(simulateFor(s, s.reference, 7, 7).profit).toBeGreaterThan(0);
    }
    expect(simulateFor(fix, fix.reference, 7, 7).profit).toBeGreaterThan(0);
  });

  it("warianty gracza mają różne budżety", () => {
    expect(scenarioFor("tiktok-brief-kropka", 0)!.brief.budget.amount).not.toBe(scenarioFor("tiktok-brief-kropka", 1)!.brief.budget.amount);
  });

  it("kreacja bez hooka wypada gorzej niż z hookiem, a na TikToku kara jest większa niż w Meta", () => {
    const hook = { hook: 0.9, native: 0.85, text: 0.1, relevance: 0.9 };
    const noHook = { ...hook, hook: 0.15 };
    const tt = tiktokPlatform.bench.creative;
    expect(creativeQualityFor(noHook, tt)).toBeLessThan(creativeQualityFor(hook, tt) * 0.6);
    const ttDrop = creativeQualityFor(noHook, tt) / creativeQualityFor(hook, tt);
    const metaDrop = creativeQualityFor(noHook) / creativeQualityFor(hook);
    expect(ttDrop).toBeLessThan(metaDrop);
  });

  it("w symulacji spot bez hooka i kreacja niepionowa dają mniej zamówień niż UGC 9:16", () => {
    const one = (media: string) => {
      const c = clone(brief.reference);
      c.adSets[0].ads = [{ ...c.adSets[0].ads[1], media: [{ kind: "library", id: media }] }];
      return simulateFor(brief, c, 11, 7).campaign.total;
    };
    const ugc = one("kr-drop-test");
    const spot = one("kr-spot");
    const square = one("kr-product-sq");
    const landscape = one("kr-banner");
    expect(spot.outcomes).toBeLessThan(ugc.outcomes * 0.75);
    expect(square.outcomes).toBeLessThan(ugc.outcomes * 0.75);
    expect(landscape.outcomes).toBeLessThan(ugc.outcomes * 0.6);
    expect(spot.clicks / spot.impressions).toBeLessThan(ugc.clicks / ugc.impressions);
  });

  it("ocena: brak hooka, niepionowa kreacja i brak Spark Ads obniżają punkty", () => {
    const c = clone(brief.reference);
    c.adSets[0].ads = [{ ...c.adSets[0].ads[1], spark: false, media: [{ kind: "library", id: "kr-banner" }] }];
    const g = gradeFor(brief, c, 1);
    const bad = g.items.filter((i) => !i.ok).map((i) => i.id);
    expect(bad).toEqual(expect.arrayContaining(["hook", "spark", "placements"]));
    expect(g.pct).toBeLessThan(85);
  });

  it("TikTok ma niższy CPM niż Meta, ale kreacje męczą się szybciej", () => {
    expect(tiktokPlatform.bench.cpm).toBeLessThan(metaPlatform.bench.cpm);
    expect(fatigue(3, tiktokPlatform.bench.fatigue)).toBeLessThan(fatigue(3));
  });

  it("Spark Ads daje premię natywnej kreacji, a nie „spotowi”", () => {
    expect(sparkFactor(true, 0.9)).toBeGreaterThan(1.1);
    expect(sparkFactor(true, 0.1)).toBe(1);
    expect(sparkFactor(false, 0.9)).toBe(1);
  });

  it("dayparting: noc to mały ruch, droższe wyświetlenia i słabsza konwersja; cały tydzień = bez zmian", () => {
    const night = Array.from({ length: 7 }, (_, d) => [1, 2, 3, 4, 5].map((h) => d * 24 + h)).flat();
    const f = daypartFactor(night);
    expect(f.volume).toBeLessThan(0.1);
    expect(f.cpm).toBeGreaterThan(1.5);
    expect(f.cvr).toBeLessThan(0.7);
    expect(daypartFactor(ALL_HOURS)).toEqual({ volume: expect.closeTo(1, 5), cpm: expect.closeTo(1, 5), cvr: expect.closeTo(1, 5) });
    expect(daypartFactor(null)).toEqual({ volume: 1, cpm: 1, cvr: 1 });
  });

  it("walidacja: tekst ponad 100 znaków i budżet poniżej minimum blokują publikację, Spark wymaga filmu", () => {
    const c = clone(brief.reference);
    c.adSets[0].budget = { kind: "daily", amount: 30 };
    c.adSets[0].end = null;
    c.adSets[0].ads[1].primaryText = "x".repeat(101);
    c.adSets[0].ads[0].format = "carousel";
    const errors = validateFor(brief, c).filter((i) => i.level === "error").map((i) => i.path);
    expect(errors).toEqual(expect.arrayContaining(["adSets.0.budget", "adSets.0.ads.1.primaryText", "adSets.0.ads.0.media"]));
  });

  it("Pangle przy sprzedaży obniża jakość ruchu i ocenę", () => {
    const c = clone(fix.reference);
    c.adSets[0].placements = { advantage: false, selected: ["tiktok", "pangle"] };
    expect(gradeCampaign(c, ctxFor(fix)).items.find((i) => i.id === "network")!.ok).toBe(false);
    expect(simulateFor(fix, c, 3, 7).campaign.total.outcomes).toBeLessThan(simulateFor(fix, fix.reference, 3, 7).campaign.total.outcomes);
  });

  it("schemat przyjmuje pola TikToka i odrzuca złe godziny", () => {
    const c = clone(fix.start);
    expect(campaignSchema.safeParse(c).success).toBe(true);
    c.adSets[0].dayparting = [200];
    expect(campaignSchema.safeParse(c).success).toBe(false);
  });

  it("nowa kampania TikTok: cele i lokalizacja optymalizacji z definicji platformy", () => {
    const c = createWithObjective(tiktokPlatform, "sales", "2027-01-11", "Kropka", { campaign: "c", adSet: "s", ad: "a" });
    expect(c.adSets[0].conversionLocation).toBe("website");
    expect(c.adSets[0].performanceGoal).toBe("conversions");
    expect(tiktokPlatform.objectives.map((o) => o.id)).toEqual(["reach", "traffic", "video_views", "community", "leads", "sales"]);
    expect(ctx.platform.id).toBe("tiktok");
  });

  it("kreacje TikToka w bibliotece są pionowe tam, gdzie powinny", () => {
    for (const id of ["kr-creator-spark", "kr-drop-test", "sn-unbox", "sn-legit"]) expect(creativeOf(id)?.aspect, id).toBe("9:16");
    expect(creativeOf("kr-banner")?.aspect).toBe("16:9");
  });
});

describe("Google Ads", () => {
  const brief = scenarioFor("google-brief-hydraulik", 0)!;
  const fix = scenarioFor("google-fix-agd", 0)!;
  const market = { brief: brief.brief, search: brief.search! };
  const pool = brief.search!.queries;
  const matched = (raw: string) => pool.filter((q) => matches(parseKeyword(raw)!, q.text, q.related)).length;

  it("wzorzec: co najmniej 90 pkt, 0 błędów walidacji i zysk (każdy wariant miasta)", () => {
    for (const v of [0, 1, 2]) {
      const s = scenarioFor("google-brief-hydraulik", v)!;
      const g = gradeFor(s, s.reference, 1);
      expect(g.points).toBeGreaterThanOrEqual(90);
      expect(validateFor(s, s.reference).filter((i) => i.level === "error")).toEqual([]);
      expect(simulateFor(s, s.reference, 7, 7).profit).toBeGreaterThan(0);
    }
    expect(scenarioFor("google-brief-hydraulik", 1)!.brief.budget.amount).not.toBe(scenarioFor("google-brief-hydraulik", 0)!.brief.budget.amount);
    expect(simulateFor(fix, fix.reference, 7, 7).profit).toBeGreaterThan(simulateFor(fix, fix.start, 7, 7).profit);
  });

  it("zapis słów kluczowych jak w panelu", () => {
    expect(parseKeyword("[Hydraulik Wrocław]")).toEqual({ text: "hydraulik wrocław", match: "exact" });
    expect(parseKeyword('"hydraulik 24h"')).toEqual({ text: "hydraulik 24h", match: "phrase" });
    expect(parseKeyword("hydraulik")).toEqual({ text: "hydraulik", match: "broad" });
    expect(formatKeyword({ text: "a b", match: "phrase" })).toBe('"a b"');
    expect(parseKeywordList("hydraulik\n[hydraulik]\nhydraulik\n\n")).toEqual(["hydraulik", "[hydraulik]"]);
  });

  it("dopasowanie ścisłe łapie mniej zapytań niż do wyrażenia, a to mniej niż przybliżone", () => {
    const exact = matched("[hydraulik wrocław]");
    const phrase = matched('"hydraulik wrocław"');
    const broad = matched("hydraulik wrocław");
    expect(exact).toBeGreaterThan(0);
    expect(exact).toBeLessThan(phrase);
    expect(phrase).toBeLessThan(broad);
    // Przybliżone łapie też pracę i „zrób to sam”, ścisłe nie.
    expect(matches(parseKeyword("hydraulik wrocław")!, "praca hydraulik wrocław")).toBe(true);
    expect(matches(parseKeyword("[hydraulik wrocław]")!, "praca hydraulik wrocław")).toBe(false);
    expect(matches(parseKeyword("[hydraulik wrocław]")!, "wrocław hydraulik")).toBe(true);
  });

  it("wykluczające słowo kluczowe usuwa zapytanie z kampanii", () => {
    const c = clone(brief.reference);
    c.google!.negatives = [];
    const before = termMatches(c, market).find((t) => t.query.text === "praca hydraulik wrocław");
    expect(before?.keyword).not.toBeNull();
    c.google!.negatives = ['"praca"'];
    const after = termMatches(c, market).find((t) => t.query.text === "praca hydraulik wrocław");
    expect(after?.keyword).toBeNull();
    expect(after?.blocked?.text).toBe("praca");
    expect(excludes(parseKeyword("[praca]")!, "praca hydraulik wrocław")).toBe(false);
    // Po wykluczeniu zapytanie nie kosztuje nic w symulacji.
    const r = simulateFor(brief, c, 3, 7);
    expect(r.search!.terms.find((t) => t.text === "praca hydraulik wrocław")).toBeUndefined();
  });

  it("wyższy Wynik jakości obniża CPC przy tym samym rankingu", () => {
    const rank = 60;
    const competitor = 56;
    const high = actualCpc(rank, 8, competitor, rank / 8);
    const low = actualCpc(rank, 4, competitor, rank / 4);
    expect(high).toBeLessThan(low);
    expect(qualityScore({ ctr: "above", relevance: "above", landing: "above" })).toBe(10);
    expect(qualityScore({ ctr: "below", relevance: "below", landing: "below" })).toBe(1);
  });

  it("składowe Wyniku jakości: słowo w nagłówkach i właściwa podstrona", () => {
    const good = keywordInfo(brief.reference, market).find((k) => k.raw === '"udrażnianie rur"')!;
    expect(good.relevance).toBe("above");
    expect(good.landing).toBe("above");
    const c = clone(brief.reference);
    c.adSets[1].ads[0].rsa!.headlines = c.adSets[1].ads[0].rsa!.headlines.map((h) => ({ ...h, text: "Szybko i tanio" }));
    c.adSets[1].ads[0].url = "https://szybkikran.pl/kariera";
    const bad = keywordInfo(c, market).find((k) => k.raw === '"udrażnianie rur"')!;
    expect(bad.relevance).toBe("below");
    expect(bad.landing).toBe("below");
    expect(bad.qs).toBeLessThan(good.qs);
  });

  it("za mały budżet obniża udział w wyświetleniach (utracony z powodu budżetu)", () => {
    const full = simulateFor(brief, brief.reference, 5, 7).search!.share;
    const c = clone(brief.reference);
    c.budget = { kind: "daily", amount: 20 };
    const poor = simulateFor(brief, c, 5, 7).search!.share;
    expect(poor.won).toBeLessThan(full.won * 0.5);
    expect(poor.lostBudget).toBeGreaterThan(0.4);
    expect(simulateFor(brief, c, 5, 7).campaign.total.spend).toBeLessThanOrEqual(20 * 7 + 0.01);
  });

  it("sieć reklamowa i „zainteresowanie” zjadają budżet bez klientów", () => {
    const base = simulateFor(brief, brief.reference, 5, 7);
    const c = clone(brief.reference);
    c.google!.display = true;
    c.google!.locationMode = "interest";
    const worse = simulateFor(brief, c, 5, 7);
    expect(worse.search!.display!.cost).toBeGreaterThan(0);
    expect(worse.campaign.total.outcomes).toBeLessThan(base.campaign.total.outcomes);
    expect(gradeFor(brief, c, 1).pct).toBeLessThan(gradeFor(brief, brief.reference, 1).pct);
  });

  it("same przybliżone bez wykluczeń: wyłapuje to ocena (Google nie ostrzega)", () => {
    const c = clone(brief.reference);
    c.google!.negatives = [];
    for (const s of c.adSets) s.keywords = (s.keywords ?? []).map((k) => parseKeyword(k)!.text);
    const g = gradeFor(brief, c, 1);
    expect(g.items.find((i) => i.id === "matching")!.ok).toBe(false);
    // Google nie ostrzega przed dopasowaniem przybliżonym bez wykluczeń: wyłapuje to dopiero ocena.
    expect(validateFor(brief, c).some((i) => i.path === "google.negatives")).toBe(false);
    expect(simulateFor(brief, c, 5, 7).search!.terms.some((t) => t.text.includes("praca"))).toBe(true);
  });

  it("walidacja: limity znaków RSA, brak celów konwersji, za mało nagłówków", () => {
    const c = clone(brief.reference);
    c.adSets[0].ads[0].rsa!.headlines[0].text = "x".repeat(31);
    c.adSets[0].ads[0].rsa!.descriptions[0].text = "y".repeat(91);
    c.google!.conversionGoals = [];
    const errors = validateFor(brief, c).filter((i) => i.level === "error").map((i) => i.path);
    expect(errors).toContain("adSets.0.ads.0.headlines.0");
    expect(errors).toContain("adSets.0.ads.0.descriptions.0");
    expect(errors).toContain("google.conversionGoals");
    const fresh = createGoogleCampaign("leads", "2027-01-11", { campaign: "c", adSet: "s", ad: "a" });
    const freshErrors = validateFor(brief, fresh).filter((i) => i.level === "error").map((i) => i.path);
    expect(freshErrors).toEqual(expect.arrayContaining(["budget", "adSets.0.keywords", "adSets.0.ads.0.headlines", "adSets.0.ads.0.url"]));
    // Domyślnie Google włącza sieć reklamową i „zainteresowanie”: to pułapki, które student ma wyłączyć.
    expect(fresh.google!.display).toBe(true);
    expect(fresh.google!.locationMode).toBe("interest");
  });

  it("siła reklamy: niekompletna, słaba i doskonała", () => {
    expect(adStrength(undefined, []).level).toBe("incomplete");
    const ref = brief.reference.adSets[0];
    expect(["good", "excellent"]).toContain(adStrength(ref.ads[0].rsa, ref.keywords ?? []).level);
    const broken = fix.start.adSets[0];
    expect(adStrength(broken.ads[0].rsa, broken.keywords ?? []).level).toBe("poor");
  });

  it("schemat przyjmuje kampanię Google, publiczny scenariusz nie zdradza puli zapytań", () => {
    expect(campaignSchema.safeParse(brief.reference).success).toBe(true);
    const p = publicScenario(brief) as Record<string, unknown>;
    expect(p.search).toBeUndefined();
    expect(JSON.stringify(p)).not.toContain("intent");
    expect((p.ideas as unknown[]).length).toBeGreaterThan(5);
  });

  it("decyzje Google: wykluczenie, słowo kluczowe i stawka", () => {
    for (const d of [
      { day: 4, kind: "negative", target: "c-gh", text: '"praca"' },
      { day: 4, kind: "keyword", target: "g-gh-1", text: "[hydraulik 24h]" },
      { day: 4, kind: "bid", target: "c-gh", amount: 40 },
    ]) expect(decisionSchema.safeParse(d).success).toBe(true);
    const c = clone(brief.reference);
    c.google!.negatives = [];
    const after = applyAll(c, [
      { day: 4, kind: "negative", target: "c-gh", text: '"praca"' },
      { day: 4, kind: "keyword", target: "g-gh-1", text: "[hydraulik 24h]" },
      { day: 4, kind: "bid", target: "c-gh", amount: 40 },
    ], 4);
    expect(after.google!.negatives).toEqual(['"praca"']);
    expect(after.adSets[0].keywords).toContain("[hydraulik 24h]");
    expect(after.google!.target).toBe(40);
  });

  it("rundy: wykluczenia z raportu haseł dają wyraźnie więcej zysku niż brak decyzji", () => {
    const s = scenarioFor("google-rounds-hydraulik", 0)!;
    const none = roundsFor(s, s.start, [], 12, 11);
    const ideal = roundsFor(s, s.start, s.rounds!.ideal, 12, 11);
    expect(none.oracleProfit).toBeGreaterThan(none.passiveProfit * 1.2);
    expect(ideal.grade.pct).toBeGreaterThanOrEqual(90);
    expect(none.grade.pct).toBeLessThanOrEqual(40);
    // Po 3 dniach raport haseł pokazuje śmieciowe zapytania, które student może wykluczyć.
    expect(roundsFor(s, s.start, [], 3, 11).result.search!.terms.some((t) => /praca|jak samemu/.test(t.text))).toBe(true);
    expect(validDecision({ day: 4, kind: "negative", target: s.start.id, text: '"praca"' }, s.start, 3, 12)).toBeNull();
    expect(validDecision({ day: 4, kind: "negative", target: s.start.id, text: "  " }, s.start, 3, 12)).not.toBeNull();
  });
});

describe("widok wyników (wspólny dla gry i piaskownicy)", () => {
  it("brief: 7 dni symulacji, ocena z publikacji, bez punktów odniesienia", () => {
    const s = scenarioFor("meta-brief-szprycha", 0)!;
    const grade = gradeFor(s, s.reference, 1);
    const v = resultsView(s, s.reference, { seed: 5, grade });
    expect(v.day).toBe(BRIEF_DAYS);
    expect(v.final).toBe(true);
    expect(v.grade).toEqual(grade);
    expect(v.passiveProfit).toBeNull();
    expect(v.sim).toEqual(simulateFor(s, s.reference, 5, BRIEF_DAYS));
  });

  it("rundy: dzień przycięty do zakresu, ocena i lekcje dopiero w ostatnim dniu", () => {
    const s = scenarioFor("meta-rounds-szprycha", 0)!;
    const r = s.rounds!;
    expect(clampRoundsDay(s, 0)).toBe(r.firstDay);
    expect(clampRoundsDay(s, 99)).toBe(r.lastDay);
    const mid = resultsView(s, s.start, { seed: 5, grade: null, day: r.firstDay });
    expect(mid.final).toBe(false);
    expect(mid.grade).toBeNull();
    const end = resultsView(s, s.start, { seed: 5, grade: null, day: r.lastDay });
    expect(end.final).toBe(true);
    expect(end.grade).toEqual(roundsFor(s, s.start, [], r.lastDay, 5).grade);
    expect(end.oracleProfit).not.toBeNull();
    expect(end.lessons).toEqual(r.lessons);
  });
});

describe("audyt 2026-11-13: luki w ocenie", () => {
  it("kampania, w której nic się nie wyświetla, nie przechodzi walidacji i dostaje 0%", () => {
    for (const s of all().filter((x) => x.kind !== "rounds")) {
      for (const base of [s.reference, s.start]) {
        if (base.adSets.length === 0) continue;
        for (const off of [
          (c: Campaign) => void (c.on = false),
          (c: Campaign) => c.adSets.forEach((x) => (x.on = false)),
          (c: Campaign) => c.adSets.forEach((x) => x.ads.forEach((a) => (a.on = false))),
        ]) {
          const c = clone(base);
          off(c);
          expect(validateFor(s, c).some((i) => i.level === "error" && i.path === "adSets"), s.id).toBe(true);
          expect(gradeFor(s, c, 1).pct, s.id).toBe(0);
        }
      }
    }
  });

  it("wykluczenia Google nie obejmują odmian, a dopasowanie nie łączy różnych słów", () => {
    expect(excludes(parseKeyword("hydraulika")!, "hydraulik wrocław")).toBe(false);
    expect(excludes(parseKeyword("hydraulika")!, "kurs hydraulika")).toBe(true);
    expect(excludes(parseKeyword("darmo")!, "darmowa diagnoza lodówki")).toBe(false);
    expect(excludes(parseKeyword("narzędzia")!, "narzedzia hydrauliczne")).toBe(true);
    expect(matches(parseKeyword('"serwis agd"')!, "serwisant agd praca")).toBe(false);
    expect(matches(parseKeyword('"naprawa pralek"')!, "naprawa pralki samsung")).toBe(true);
    expect(matches(parseKeyword('"hydraulik wrocław"')!, "pogotowie hydrauliczne wrocław")).toBe(false);
  });

  it("AGD: cel kampanii nie jest błędem nie do naprawienia", () => {
    const s = scenarioFor("google-fix-agd", 0)!;
    expect(s.start.objective).toBe(s.reference.objective);
  });

  it("Sznurówka: poprawka według wskazówki usuwa błąd „za wąskie targetowanie”", () => {
    const s = scenarioFor("tiktok-fix-sznurowka", 0)!;
    const c = clone(s.start);
    Object.assign(c.adSets[0].audience, { ageMin: 18, ageMax: 34, gender: "all" });
    c.adSets[0].devices = "all";
    expect(s.seeds!.find((x) => x.id === "narrow")!.present(c)).toBe(false);
  });

  it("Szprycha: kwota z briefu rozłożona na mniej dni albo budżet dzienny na 8 dni to dobry budżet", () => {
    for (const v of [0, 1, 2]) {
      const s = scenarioFor("meta-brief-szprycha", v)!;
      const total = s.brief.budget.amount;
      const week = clone(s.reference);
      week.adSets.forEach((x) => ((x.budget = { kind: "lifetime", amount: total / week.adSets.length }), (x.end = "2026-11-29")));
      week.campaignBudget = false;
      const daily = clone(s.reference);
      daily.campaignBudget = false;
      daily.adSets.forEach((x) => ((x.budget = { kind: "daily", amount: total / 8 / daily.adSets.length }), (x.end = "2026-11-30")));
      for (const c of [week, daily]) expect(gradeFor(s, c, 1).items.find((i) => i.id === "budget")!.why).toContain("tak jak w briefie");
    }
  });

  it("Ziarno: wzorzec ma piksel, a wyświetlenia strony bez piksela dają ostrzeżenie", () => {
    const s = scenarioFor("meta-brief-kawiarnia", 0)!;
    expect(s.reference.adSets[0].pixel).toBe(true);
    const c = clone(s.reference);
    c.adSets[0].pixel = false;
    expect(validateFor(s, c).some((i) => i.level === "warning" && i.path.endsWith(".pixel"))).toBe(true);
  });

  it("odmiana po liczebniku", () => {
    expect([1, 2, 5, 12, 22, 25].map((n) => plural(n, "zestaw", "zestawy", "zestawów"))).toEqual(["zestaw", "zestawy", "zestawów", "zestawów", "zestawy", "zestawów"]);
    const s = scenarioFor("meta-fix-kwiaciarnia", 0)!;
    expect(gradeFor(s, s.start, 1).items.find((i) => i.id === "general")).toBeDefined();
  });
});


describe("gra „Wojna agencji”: krótkie zlecenia", () => {
  const SHORT = ["meta-brief-pazurek", "tiktok-brief-knot", "google-brief-karton", "tiktok-fix-skarpetkowo", "reddit-brief-kosc"];

  it("są w liście scenariuszy, trwają ok. 10 minut i nie trafiły do zestawów zajęć", () => {
    for (const id of SHORT) {
      const s = SCENARIO_LIST.find((x) => x.id === id);
      expect(s, id).toBeDefined();
      expect(s!.minutes).toBe(10);
    }
    expect(new Set(SHORT.map((id) => scenarioFor(id, 0)!.platform))).toEqual(new Set(["meta", "tiktok", "google", "reddit"]));
    // Wyjątek: dzień PPC na PWr (deck pem-ppc) używa krótkich briefów jako zadań dla szybszych i w bloku social. Bossów nie ma nigdzie.
    const SHORT_ALLOWED = new Set(["pwr-ppc", "meta-wszystkie", "wszystkie"]);
    for (const p of presets) {
      for (const id of Object.values(BOSS.scenarioIds)) expect(p.scenarios).not.toContain(id);
      if (!SHORT_ALLOWED.has(p.id)) for (const id of SHORT) expect(p.scenarios, p.id).not.toContain(id);
    }
  });

  it("plan bloków zestawu wskazuje tylko jego zadania, każdy blok ma jedno ćwiczenie i działa tylko dla pełnego zestawu", () => {
    for (const p of presets.filter((x) => x.blocks)) {
      expect(Object.keys(p.blocks!).sort(), p.id).toEqual([...p.scenarios].sort());
      const nums = [...new Set(Object.values(p.blocks!).map((b) => b.block))];
      for (const n of nums) {
        expect(p.blockNames?.[n], `${p.id}: nazwa bloku ${n}`).toBeTruthy();
        expect(Object.values(p.blocks!).filter((b) => b.block === n && !b.extra).length, `${p.id}: ćwiczenia w bloku ${n}`).toBe(1);
      }
      expect(presetBlocksFor([...p.scenarios].reverse())?.blocks).toBe(p.blocks);
      expect(presetBlocksFor(p.scenarios.slice(1))).toBeNull();
    }
    expect(presetBlocksFor(["google-brief-hydraulik", "google-fix-agd"])).toBeNull();
  });

  it("zestawy zajęć mają unikalne id i wskazują tylko gotowe scenariusze", () => {
    expect(new Set(presets.map((p) => p.id)).size).toBe(presets.length);
    for (const p of presets) for (const id of p.scenarios) expect(SCENARIO_LIST.some((s) => s.id === id), `${p.id}: ${id}`).toBe(true);
  });

  it("wzorce przechodzą każdy wariant (90%+, 0 błędów walidacji, zysk), a warianty mają różne budżety", () => {
    for (const id of SHORT) {
      const variants = [0, 1, 2].map((v) => scenarioFor(id, v)!);
      for (const s of variants) {
        expect(gradeFor(s, s.reference, 1).pct, `${id}/${s.brief.budget.amount}`).toBeGreaterThanOrEqual(90);
        expect(validateFor(s, s.reference).filter((i) => i.level === "error"), id).toEqual([]);
        expect(simulateFor(s, s.reference, 7, 7).profit, id).toBeGreaterThan(0);
      }
      if (scenarioFor(id, 0)!.kind === "brief") expect(variants[1].brief.budget.amount, id).not.toBe(variants[0].brief.budget.amount);
    }
  });

  it("słabe kreacje (spot z logo, poziomy film, cennik, stock) wypadają gorzej niż wzorcowe", () => {
    const swap = (id: string, media: string[]) => {
      const s = scenarioFor(id, 0)!;
      const c = clone(s.reference);
      c.adSets[0].ads.forEach((a, i) => (a.media = [{ kind: "library", id: media[i % media.length] }]));
      return { s, c };
    };
    for (const [id, weak] of [
      ["meta-brief-pazurek", ["pz-price", "pz-stock"]],
      ["tiktok-brief-knot", ["kn-spot", "kn-lifestyle"]],
      ["reddit-brief-kosc", ["dc-catalog", "dc-stock"]],
    ] as const) {
      const { s, c } = swap(id, [...weak]);
      expect(gradeFor(s, c, 1).pct, id).toBeLessThan(gradeFor(s, s.reference, 1).pct);
      expect(simulateFor(s, c, 7, 7).campaign.total.outcomes, id).toBeLessThan(simulateFor(s, s.reference, 7, 7).campaign.total.outcomes);
    }
  });

  it("Lekki Karton: przybliżone słowa bez wykluczeń łapią pracę, darmowe kartony i wynajem busa; wykluczenia z wzorca je usuwają", () => {
    const s = scenarioFor("google-brief-karton", 0)!;
    const market = { brief: s.brief, search: s.search! };
    const junk = (c: Campaign) => termMatches(c, market).filter((x) => x.keyword && ["job", "free", "diy", "shop", "elsewhere"].includes(x.query.intent)).length;
    const broad = clone(s.reference);
    broad.adSets.forEach((g) => (g.keywords = (g.keywords ?? []).map((k) => parseKeyword(k)!.text)));
    expect(junk(broad)).toBe(0);
    broad.google!.negatives = [];
    expect(junk(broad)).toBeGreaterThan(4);
    expect(gradeFor(s, broad, 1).items.find((i) => i.id === "matching")!.ok).toBe(false);
  });

  it("Skarpetkowo: pięć błędów, zepsute konto traci pieniądze, naprawione zarabia", () => {
    const s = scenarioFor("tiktok-fix-skarpetkowo", 0)!;
    expect(s.seeds!.length).toBe(5);
    expect(simulateFor(s, s.start, 7, 7).profit).toBeLessThan(0);
    expect(simulateFor(s, s.reference, 7, 7).profit).toBeGreaterThan(0);
  });
});

describe("gra „Wojna agencji”: finał (boss)", () => {
  const PLATFORMS = ["meta", "tiktok", "google"] as const;
  const trio = PLATFORMS.map((p) => scenarioFor(BOSS.scenarioIds[p], 0)!);

  it("trzy scenariusze to ten sam klient, produkt i termin, na trzech platformach", () => {
    expect(trio.map((s) => s.platform)).toEqual([...PLATFORMS]);
    for (const s of trio) {
      expect(s.client.name).toBe(ZAMKNIECI.name);
      expect(s.brief.domain).toBe(ZAMKNIECI.domain);
      expect([s.brief.start, s.brief.end]).toEqual([ZAMKNIECI.start, ZAMKNIECI.end]);
      expect(s.brief.paragraphs.slice(0, 2)).toEqual(trio[0].brief.paragraphs.slice(0, 2));
      expect(SCENARIO_LIST.some((x) => x.id === s.id)).toBe(true);
    }
    expect(BOSS.totalBudget).toBe(ZAMKNIECI.totalBudget);
  });

  it("optymalny podział sumuje się do 1 i spełnia minima platform", () => {
    const o = BOSS.optimalSplit;
    expect(o.meta + o.tiktok + o.google).toBeCloseTo(1, 9);
    expect(belowMinimum(splitAmounts(o))).toEqual([]);
    expect(belowMinimum(splitAmounts({ meta: 0.9, tiktok: 0.05, google: 0.05 }))).toEqual(["tiktok"]);
  });

  it("splitScore: 1 dla optymalnego, 0 dla najgorszego, maleje z odległością, przyjmuje kwoty", () => {
    const o = BOSS.optimalSplit;
    expect(splitScore(o)).toBe(1);
    expect(splitScore({ meta: 0, tiktok: 1, google: 0 })).toBe(0);
    expect(splitScore({ meta: 60, tiktok: 15, google: 25 })).toBeCloseTo(1, 9);
    expect(splitScore(splitAmounts(o))).toBeCloseTo(1, 2);
    const near: BossSplit = { meta: 0.55, tiktok: 0.2, google: 0.25 };
    const even: BossSplit = { meta: 1, tiktok: 1, google: 1 };
    const far: BossSplit = { meta: 0.2, tiktok: 0.6, google: 0.2 };
    expect(splitScore(near)).toBeGreaterThan(splitScore(even));
    expect(splitScore(even)).toBeGreaterThan(splitScore(far));
    for (const x of [near, even, far]) {
      expect(splitScore(x)).toBeGreaterThanOrEqual(0);
      expect(splitScore(x)).toBeLessThanOrEqual(1);
    }
    expect(splitScore({ meta: -5, tiktok: Number.NaN, google: 0 })).toBe(splitScore({ meta: 0, tiktok: 0, google: 0 }));
    expect(normalizeSplit({})).toEqual({ meta: 1 / 3, tiktok: 1 / 3, google: 1 / 3 });
    expect(splitScore({ meta: 1, tiktok: 0, google: 0 }, { meta: 1, tiktok: 0, google: 0 })).toBe(1);
  });

  it("wzorce przechodzą przy kwotach z podziału optymalnego, równego i minimalnego dla TikToka", () => {
    for (const split of [BOSS.optimalSplit, { meta: 1, tiktok: 1, google: 1 }, { meta: 0.7, tiktok: BOSS.minAmount.tiktok / BOSS.totalBudget, google: 0.3 - BOSS.minAmount.tiktok / BOSS.totalBudget }]) {
      const amounts = splitAmounts(split);
      for (const p of PLATFORMS) {
        const s = bossScenario(p, amounts[p]);
        expect(s.id).toBe(BOSS.scenarioIds[p]);
        expect(gradeFor(s, s.reference, 1).pct, `${p} ${amounts[p]}`).toBeGreaterThanOrEqual(90);
        expect(validateFor(s, s.reference).filter((i) => i.level === "error"), `${p} ${amounts[p]}`).toEqual([]);
        expect(s.brief.facts.some((f) => f.value.includes(zl(amounts[p]))), p).toBe(true);
      }
    }
  });

  it("symulacja potwierdza optymalny podział: najlepszy z siatki co 5% (przy minimach) i lepszy niż po równo", () => {
    const cache = new Map<string, number>();
    const profit = (p: (typeof PLATFORMS)[number], amount: number) => {
      const key = `${p}:${amount}`;
      if (!cache.has(key)) {
        const s = bossScenario(p, amount);
        cache.set(key, amount <= 0 ? 0 : [1, 2, 3].reduce((a, seed) => a + simulateFor(s, s.reference, seed, 7).profit, 0) / 3);
      }
      return cache.get(key)!;
    };
    const total = (split: BossSplit) => {
      const a = splitAmounts(split);
      return PLATFORMS.reduce((sum, p) => sum + profit(p, a[p]), 0);
    };
    let best = -Infinity;
    for (let m = 0; m <= 20; m++) {
      for (let t = 0; t + m <= 20; t++) {
        const split = { meta: m / 20, tiktok: t / 20, google: (20 - m - t) / 20 };
        if (belowMinimum(splitAmounts(split)).length) continue;
        best = Math.max(best, total(split));
      }
    }
    const optimal = total(BOSS.optimalSplit);
    expect(optimal).toBeGreaterThanOrEqual(best * 0.995);
    expect(optimal).toBeGreaterThan(total({ meta: 1, tiktok: 1, google: 1 }) * 1.05);
    expect(optimal).toBeGreaterThan(total({ meta: 0.2, tiktok: 0.2, google: 0.6 }));
  });
});

describe("Reddit", () => {
  const brief = scenarioFor("reddit-brief-klawisz", 0)!;
  const fix = scenarioFor("reddit-fix-filamentownia", 0)!;
  const IDS = ["reddit-brief-klawisz", "reddit-fix-filamentownia", "reddit-brief-kosc"];

  it("wzorce każdego wariantu: co najmniej 90 pkt, 0 błędów walidacji, zysk i przechodzą zaostrzoną moderację", () => {
    for (const id of IDS) {
      for (const v of [0, 1, 2]) {
        const s = scenarioFor(id, v)!;
        expect(s.platform).toBe("reddit");
        expect(gradeFor(s, s.reference, 1).points, `${id}/${v}`).toBeGreaterThanOrEqual(90);
        expect(validateFor(s, s.reference).filter((i) => i.level === "error"), id).toEqual([]);
        expect(simulateFor(s, s.reference, 7, 7).profit, id).toBeGreaterThan(0);
        expect([...rejectedAds(s.reference, s, { strict: true })], id).toEqual([]);
        expect(gradeFor(s, s.reference, 1, { strictPolicy: true }).pct, id).toBeGreaterThanOrEqual(90);
      }
    }
    expect(scenarioFor("reddit-brief-klawisz", 1)!.brief.budget.amount).not.toBe(brief.brief.budget.amount);
  });

  it("scenariusze są w rejestrze z czasem trwania i w presecie Reddita (poza krótkim zleceniem do gry)", () => {
    const minutes = Object.fromEntries(IDS.map((id) => [id, SCENARIO_LIST.find((x) => x.id === id)?.minutes]));
    expect(minutes).toEqual({ "reddit-brief-klawisz": 25, "reddit-fix-filamentownia": 20, "reddit-brief-kosc": 10 });
    expect(presets.find((p) => p.id === "reddit")!.scenarios).toEqual(["reddit-brief-klawisz", "reddit-fix-filamentownia"]);
  });

  it("napraw konto: 6 błędów, zepsute konto traci pieniądze, naprawione zarabia", () => {
    expect(fix.seeds!.length).toBe(6);
    expect(simulateFor(fix, fix.start, 7, 7).profit).toBeLessThan(0);
    expect(simulateFor(fix, fix.reference, 7, 7).profit).toBeGreaterThan(0);
  });

  it("społeczności: memowe zamiast tematycznych to mniej zamówień i błąd w ocenie; bez społeczności też gorzej", () => {
    const memes = clone(brief.reference);
    memes.adSets[0].communities = ["r/memes", "r/funny"];
    const none = clone(brief.reference);
    none.adSets[0].communities = [];
    none.adSets[0].audience.interests = [];
    none.adSets[0].keywords = [];
    const ref = simulateFor(brief, brief.reference, 5, 7).campaign.total.outcomes;
    expect(simulateFor(brief, memes, 5, 7).campaign.total.outcomes).toBeLessThan(ref * 0.75);
    expect(simulateFor(brief, none, 5, 7).campaign.total.outcomes).toBeLessThan(ref);
    expect(gradeFor(brief, memes, 1).items.find((i) => i.id === "communities")!.ok).toBe(false);
    expect(gradeFor(brief, none, 1).items.find((i) => i.id === "communities")!.ok).toBe(false);
    expect(communityPrecision(["r/memes"], brief.truth)).toBeLessThan(0.2);
    expect(communityPrecision(["r/MechanicalKeyboards"], brief.truth)).toBe(1);
    expect(communityPrecision([], brief.truth)).toBeNull();
  });

  it("wielkość grupy: społeczności zawężają, „Expand targeting” poszerza, inne platformy nie mają tego haka", () => {
    const s = clone(brief.reference.adSets[0]);
    s.audience.interests = [];
    const narrow = redditAudience(s);
    s.audience.advantagePlus = true;
    expect(redditAudience(s)).toBeGreaterThan(narrow);
    const broad = { ...s, communities: [], keywords: [], audience: { ...s.audience, interests: [], advantagePlus: false } };
    expect(redditAudience(broad)).toBeGreaterThan(narrow);
    expect(metaPlatform.audienceUsers).toBeUndefined();
    expect(tiktokPlatform.targetingFit).toBeUndefined();
  });

  it("ton: nachalny nagłówek to mniej kliknięć i błąd w ocenie, a komentarze pod nim idą na minus", () => {
    const pushy = clone(brief.reference);
    for (const a of pushy.adSets[0].ads) a.primaryText = "MEGA PROMOCJA!!! Najlepsze klawiatury, kup teraz i nie przegap okazji";
    const ref = simulateFor(brief, brief.reference, 5, 7).campaign.total;
    const bad = simulateFor(brief, pushy, 5, 7).campaign.total;
    expect(bad.clicks / bad.impressions).toBeLessThan((ref.clicks / ref.impressions) * 0.8);
    expect(bad.outcomes).toBeLessThan(ref.outcomes * 0.8);
    const g = gradeFor(brief, pushy, 1);
    expect(g.items.find((i) => i.id === "tone")!.ok).toBe(false);
    expect(g.items.find((i) => i.id === "comments")!.earned).toBe(0);
    expect(redditTone({ primaryText: "Składamy klawiatury w Krakowie. Pytajcie!", body: "" }).authentic).toBe(true);
    expect(redditTone({ primaryText: "KUP TERAZ!!! NAJLEPSZE KLAWIATURY", body: "" }).caps).toBe(true);
  });

  it("komentarze: wyłączone, gdy klient obiecał odpowiadać, obniżają ocenę; włączone u klientki bez czasu też", () => {
    const off = clone(brief.reference);
    off.adSets[0].ads.forEach((a) => (a.allowComments = false));
    expect(gradeFor(brief, off, 1).items.find((i) => i.id === "comments")!.ok).toBe(false);
    const k = scenarioFor("reddit-brief-kosc", 0)!;
    const on = clone(k.reference);
    on.adSets[0].ads.forEach((a) => (a.allowComments = true));
    expect(gradeFor(k, on, 1).items.find((i) => i.id === "comments")!.ok).toBe(false);
  });

  it("post tekstowy: wymaga treści, przechodzi walidację i sprzedaje, choć słabiej niż dobre zdjęcie", () => {
    const c = clone(brief.reference);
    c.adSets[0].ads = [{ ...c.adSets[0].ads[1], format: "text", media: [], body: "" }];
    expect(validateFor(brief, c).some((i) => i.level === "error" && i.path === "adSets.0.ads.0.body")).toBe(true);
    c.adSets[0].ads[0].body = "Składamy klawiatury w trzy osoby, od dwóch lat. Pytajcie o przełączniki.";
    expect(validateFor(brief, c).filter((i) => i.level === "error")).toEqual([]);
    expect(campaignSchema.safeParse(c).success).toBe(true);
    const text = simulateFor(brief, c, 5, 7).campaign.total.outcomes;
    const photo = clone(brief.reference);
    photo.adSets[0].ads = [photo.adSets[0].ads[1]];
    expect(text).toBeGreaterThan(0);
    expect(text).toBeLessThan(simulateFor(brief, photo, 5, 7).campaign.total.outcomes);
    expect(gradeFor(brief, c, 1).items.find((i) => i.id === "placements")!.ok).toBe(true);
  });

  it("kreacje: stock i pionowy film z TikToka wypadają gorzej niż natywne zdjęcie; pion w kanale daje ostrzeżenie", () => {
    const one = (id: string) => {
      const c = clone(brief.reference);
      c.adSets[0].ads = [{ ...c.adSets[0].ads[1], media: [{ kind: "library", id }] }];
      return c;
    };
    const desk = simulateFor(brief, one("kl-desk"), 5, 7).campaign.total.outcomes;
    expect(simulateFor(brief, one("kl-stock"), 5, 7).campaign.total.outcomes).toBeLessThan(desk * 0.6);
    expect(simulateFor(brief, one("kl-tiktok"), 5, 7).campaign.total.outcomes).toBeLessThan(desk);
    expect(validateFor(brief, one("kl-tiktok")).some((i) => i.level === "warning" && i.path === "adSets.0.ads.0.media")).toBe(true);
    expect(gradeFor(brief, one("kl-tiktok"), 1).items.find((i) => i.id === "placements")!.ok).toBe(false);
  });

  it("zasady Reddita: prośba o upvote, „to nie reklama” i „Reddit poleca” są odrzucane tylko na Reddicie", () => {
    const base = brief.reference.adSets[0].ads[0];
    const codes = (primaryText: string) => reviewAd({ ...base, primaryText }, brief.reference, brief).map((f) => f.code);
    expect(codes("Dajcie upvote, jeśli lubicie klawiatury")).toContain("reddit_votes");
    expect(codes("Nie jestem z firmy, ale polecam tę klawiaturę")).toContain("reddit_undercover");
    expect(codes("Reddit poleca naszą klawiaturę")).toContain("reddit_endorse");
    const meta = scenarioFor("meta-brief-szprycha", 0)!;
    expect(reviewAd({ ...meta.reference.adSets[0].ads[0], primaryText: "Dajcie upvote" }, meta.reference, meta).map((f) => f.code)).not.toContain("reddit_votes");
  });

  it("walidacja: promień, budżet poniżej minimum, brak strategii stawek i nieznana społeczność blokują publikację", () => {
    const c = clone(brief.reference);
    c.adSets[0].audience.locations = [{ id: "PL-KRK", radiusKm: 10 }];
    c.adSets[0].budget = { kind: "daily", amount: 10 };
    c.adSets[0].communities = ["r/nieistniejace"];
    c.bidStrategy = "highest_volume";
    const errors = validateFor(brief, c).filter((i) => i.level === "error").map((i) => i.path);
    expect(errors).toEqual(expect.arrayContaining(["adSets.0.audience.locations", "adSets.0.budget", "adSets.0.communities", "adSets.0.bidStrategy"]));
  });

  it("nowa kampania Reddit: cele i domyślny cel optymalizacji z definicji platformy", () => {
    const c = createWithObjective(redditPlatform, "conversions", "2027-01-11", "u/KlawiszLab", { campaign: "c", adSet: "s", ad: "a" });
    expect(c.adSets[0].performanceGoal).toBe("conversions");
    expect(c.adSets[0].pixel).toBe(true);
    expect(redditPlatform.objectives.map((o) => o.id)).toEqual(["awareness", "traffic", "conversions", "leads", "app_installs"]);
    expect(redditPlatform.objectives.map((o) => o.label)).toEqual(["Awareness and consideration", "Traffic", "Sales", "Lead generation", "App promotion"]);
    expect(ctxFor(brief).platform.id).toBe("reddit");
  });
});

describe("LinkedIn", () => {
  const brief = scenarioFor("linkedin-brief-kadrowo", 0)!;
  const fix = scenarioFor("linkedin-fix-biuroliczy", 0)!;

  it("wzorzec briefu: ≥ 90%, bez błędów walidacji, zestaw pwr-ppc ma oba zadania", () => {
    expect(gradeFor(brief, brief.reference, 1).pct).toBeGreaterThanOrEqual(90);
    expect(validateFor(brief, brief.reference).filter((i) => i.level === "error")).toEqual([]);
    expect(presets.find((p) => p.id === "linkedin")!.scenarios).toEqual(["linkedin-brief-kadrowo", "linkedin-fix-biuroliczy"]);
    expect(presets.find((p) => p.id === "pwr-ppc")!.scenarios).toEqual(expect.arrayContaining(["linkedin-brief-kadrowo", "linkedin-fix-biuroliczy"]));
  });

  it("za wąska grupa odbiorców (poniżej 300 członków) blokuje publikację", () => {
    const c = clone(brief.reference);
    c.adSets[0].linkedin = { ...c.adSets[0].linkedin!, functions: ["hr"], titles: [], seniorities: ["cxo"], sizes: ["s10001"], industries: ["insurance"] };
    c.adSets[0].audience.locations = [{ id: "PL-KAT" }];
    expect(validateFor(brief, c).some((i) => i.level === "error" && i.path === "adSets.0.audience")).toBe(true);
  });

  it("dłuższy formularz (telefon, pytania) to mniej wysłanych formularzy", () => {
    const ad = brief.reference.adSets[0].ads[0];
    const long = { ...ad, leadForm: { ...ad.leadForm!, fields: [...ad.leadForm!.fields, "phone", "title", "industry", "city"], questions: ["Ilu macie pracowników?", "Jaki program teraz?"] } };
    expect(linkedinPlatform.leadRate!(long)).toBeLessThan(linkedinPlatform.leadRate!(ad));
  });

  it("formularz bez polityki prywatności blokuje publikację", () => {
    const c = clone(brief.reference);
    c.adSets[0].ads[0].leadForm!.privacyUrl = "";
    expect(validateFor(brief, c).some((i) => i.level === "error" && i.path === "adSets.0.ads.0.leadForm.privacy")).toBe(true);
  });

  it("domyślne przełączniki (rozszerzenie, Sieć odbiorców) i szerokie kierowanie obniżają ocenę briefu", () => {
    const c = clone(brief.reference);
    c.adSets[0].audience.advantagePlus = true;
    c.adSets[0].placements.selected = ["li_feed", "li_network"];
    c.adSets[0].linkedin = { ...c.adSets[0].linkedin!, functions: [], seniorities: [], sizes: [] };
    expect(gradeFor(brief, c, 1).pct).toBeLessThan(gradeFor(brief, brief.reference, 1).pct - 15);
  });

  it("nowa kampania: cel Generowanie potencjalnych klientów prowadzi do formularza i celu Potencjalni klienci", () => {
    const c = createWithObjective(linkedinPlatform, "leads", "2027-01-11", "Kadrowo", { campaign: "c", adSet: "s", ad: "a" });
    expect(c.adSets[0].conversionLocation).toBe("lead_form");
    expect(c.adSets[0].performanceGoal).toBe("leads");
    expect(LI_FUNNEL.flatMap((f) => f.objectives).sort()).toEqual(linkedinPlatform.objectives.map((o) => o.id).sort());
  });

  it("napraw konto: start ma wszystkie 7 błędów, wzorzec żadnego", () => {
    expect(fix.seeds!.length).toBe(7);
    expect(fix.seeds!.every((x) => x.present(fix.start))).toBe(true);
    expect(fix.seeds!.some((x) => x.present(fix.reference))).toBe(false);
  });
});
