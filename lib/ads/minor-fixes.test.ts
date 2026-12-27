/** Drobne poprawki z audytu 12.2026 (C9): UTM, wyłączone grupy, godziny emisji, społeczności, formularz, promień lokalu. */
import { describe, expect, it } from "vitest";
import { gradeFor, validateFor } from "./engine";
import { scenarioFor } from "./scenarios/registry";
import { foreignSource, hasFullUtm } from "./utm";

const get = (id: string, v = 0) => scenarioFor(id, v)!;
const item = (id: string, c: unknown, key: string) => gradeFor(get(id), c as never, 1).items.find((i) => i.id === key)!;
const copy = (id: string) => structuredClone(get(id).reference);

describe("UTM", () => {
  it("liczy się także w adresie, a puste wartości nie", () => {
    expect(hasFullUtm("https://x.pl/a?utm_source=tiktok&utm_medium=paid&utm_campaign=z", "")).toBe(true);
    expect(hasFullUtm("https://x.pl", "utm_source=&utm_medium=&utm_campaign=")).toBe(false);
    expect(hasFullUtm("https://x.pl?utm_source=a", "utm_medium=b&utm_campaign={{campaign.name}}")).toBe(true);
  });
  it("źródło z innej platformy daje połowę punktów", () => {
    expect(foreignSource("", "utm_source=facebook", "tiktok")).toBe("facebook");
    expect(foreignSource("", "utm_source=instagram", "meta")).toBeNull();
    expect(foreignSource("", "utm_source=newsletter", "meta")).toBeNull();
    const c = copy("tiktok-brief-kropka");
    for (const s of c.adSets) for (const a of s.ads) a.urlParams = "utm_source=facebook&utm_medium=paid&utm_campaign=x";
    expect(item("tiktok-brief-kropka", c, "utm").earned).toBe(2.5);
  });
});

describe("wyłączone grupy", () => {
  it("nie blokują publikacji, włączone blokują", () => {
    const c = copy("tiktok-fix-sznurowka");
    const old = structuredClone(c.adSets[0]);
    Object.assign(old, { id: "old", on: false, budget: null });
    old.ads[0].primaryText = "";
    c.adSets.push(old);
    expect(validateFor(get("tiktok-fix-sznurowka"), c).filter((i) => i.level === "error")).toEqual([]);
    old.on = true;
    expect(validateFor(get("tiktok-fix-sznurowka"), c).some((i) => i.level === "error")).toBe(true);
  });
});

describe("oceny częściowe", () => {
  const hours = (from: number, to: number) => Array.from({ length: 7 }, (_, d) => Array.from({ length: to - from }, (_, i) => d * 24 + from + i)).flat();
  it("popołudnie i wieczór to dobre godziny, dwie godziny w nocy nie", () => {
    const c = copy("tiktok-brief-kropka");
    c.adSets.forEach((s) => (s.dayparting = hours(18, 24)));
    expect(item("tiktok-brief-kropka", c, "daypart").earned).toBeGreaterThanOrEqual(4.9);
    c.adSets.forEach((s) => (s.dayparting = hours(2, 4)));
    expect(item("tiktok-brief-kropka", c, "daypart").earned).toBeLessThan(1);
  });
  it("AGD: częściowe wykluczenia dają część punktów", () => {
    const s = get("google-fix-agd");
    const of = (negatives: string[]) => {
      const c = structuredClone(s.start);
      c.google!.negatives = negatives;
      return item("google-fix-agd", c, "seed:broad");
    };
    expect(of([]).earned).toBe(0);
    const part = of(["praca", "darmo"]);
    expect(part.ok).toBe(false);
    expect(part.earned).toBeGreaterThan(1);
    expect(part.earned).toBeLessThan(part.max);
  });
  it("Reddit: jedna trafna społeczność to nie komplet", () => {
    const c = copy("reddit-brief-klawisz");
    c.adSets.forEach((s) => Object.assign(s, { communities: ["r/MechanicalKeyboards"], audience: { ...s.audience, interests: [] } }));
    const i = item("reddit-brief-klawisz", c, "communities");
    expect(i.earned).toBeCloseTo(13.5);
    expect(i.fix).toMatch(/2–3/);
  });
  it("LinkedIn: formularz bez imienia i e-maila traci punkty", () => {
    const c = copy("linkedin-brief-kadrowo");
    for (const s of c.adSets) for (const a of s.ads) a.leadForm!.fields = ["company", "company_size"];
    expect(item("linkedin-brief-kadrowo", c, "leadform").earned).toBeLessThanOrEqual(4);
  });
  it("kawiarnia: mały promień wokół lokalu nie jest karany za wielkość grupy", () => {
    const c = copy("meta-brief-kawiarnia");
    c.adSets.forEach((s) => s.audience.locations.forEach((l) => (l.radiusKm = 2)));
    expect(item("meta-brief-kawiarnia", c, "breadth").ok).toBe(true);
  });
});
