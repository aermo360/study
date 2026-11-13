import { describe, expect, it } from "vitest";
import { getDeck } from "../decks";
import { hasHidden } from "./creatives/hidden";
import { CREATIVES, creativeOf } from "./creatives/library";
import { changeObjective, createWithObjective } from "./draft";
import { ctxFor, gradeFor, policyFor, roundsFor, simulateFor, validateFor } from "./engine";
import { estimateAudience } from "./estimate";
import { fatigue, learningState, seasonality } from "./factors";
import { ageShare, overlapUsers, usersIn } from "./geo";
import { commonErrors, gradeCampaign, gradeFix, publishFactor, SLIDES } from "./grade";
import type { Campaign } from "./model";
import { metaPlatform } from "./platforms/meta";
import { reviewAd } from "./policy";
import { hashSeed, mulberry32, noise } from "./rng";
import { campaignSchema } from "./schema";
import { publicScenario } from "./scenario-types";
import { all, scenarioFor } from "./scenarios/registry";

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
    const refs = [...Object.values(SLIDES), ...scenarios.flatMap((s) => (s.seeds ?? []).flatMap((x) => (x.slide ? [x.slide] : [])))];
    for (const r of refs) {
      const deck = await getDeck(r.deck);
      expect(deck, r.deck).not.toBeNull();
      expect(r.slide).toBeLessThanOrEqual(deck!.slides.length);
    }
  });
});

describe("napraw konto", () => {
  const s = scenarioFor("meta-fix-kwiaciarnia", 0)!;

  it("każdy błąd jest w zepsutym koncie i nie ma go we wzorcu", () => {
    for (const seed of s.seeds!) {
      expect(seed.present(s.start), seed.id).toBe(true);
      expect(seed.present(s.reference), seed.id).toBe(false);
    }
  });

  it("zepsute konto dostaje mało punktów, naprawione dużo", () => {
    expect(gradeFix(s.start, ctxFor(s)).pct).toBeLessThanOrEqual(40);
    expect(gradeFix(s.reference, ctxFor(s)).pct).toBeGreaterThanOrEqual(90);
  });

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
    c.adSets[0].ads[0].primaryText = "x".repeat(3000);
    expect(campaignSchema.safeParse(c).success).toBe(false);
    expect(creativeOf("sz-ugc-reel")?.aspect).toBe("9:16");
  });
});
