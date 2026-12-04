import { describe, expect, it } from "vitest";
import {
  PR_LINKS,
  PR_NODES,
  SERP_VARIANTS,
  boxEdge,
  clusterLayout,
  dayState,
  hopsAt,
  rankAt,
  pageRank,
  pageRankSteps,
  parseCurrent,
  parseVariant,
  parseZones,
  serpZones,
  surferWalk,
  visitsLabel,
} from "./seo";

const idx = (label: string) => PR_NODES.findIndex((n) => n.label === label);

describe("pageRank", () => {
  it("sums to 1 and starts uniform", () => {
    const steps = pageRankSteps(PR_NODES.length, PR_LINKS);
    expect(steps).toHaveLength(31);
    expect(steps[0].every((v) => v === 1 / 7)).toBe(true);
    for (const s of steps) expect(s.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
  });

  it("ranks a page with one link from a strong page above a page with many links from weak pages", () => {
    const r = pageRank(PR_NODES.length, PR_LINKS);
    const incoming = (i: number) => PR_LINKS.filter(([, b]) => b === i).length;
    expect(incoming(idx("Katalog"))).toBeGreaterThan(incoming(idx("Szprycha")));
    expect(r[idx("Szprycha")]).toBeGreaterThan(r[idx("Katalog")]);
    expect(r[idx("Portal rowerowy")]).toBeGreaterThan(r[idx("Blog A")]);
  });

  it("matches the textbook two-page example and handles dangling pages", () => {
    // A → B, B → A: symetria, po 0,5.
    expect(pageRank(2, [[0, 1], [1, 0]])).toEqual([0.5, 0.5]);
    // B bez linków wychodzących oddaje moc wszystkim po równo, suma zostaje 1.
    const r = pageRank(2, [[0, 1]], 0.85, 100);
    expect(r[0] + r[1]).toBeCloseTo(1, 10);
    expect(r[1]).toBeGreaterThan(r[0]);
  });
});

describe("visitsLabel", () => {
  it("uses Polish plural forms", () => {
    expect([0, 1, 2, 4, 5, 12, 22, 25, 104].map(visitsLabel)).toEqual([
      "0 wizyt",
      "1 wizyta",
      "2 wizyty",
      "4 wizyty",
      "5 wizyt",
      "12 wizyt",
      "22 wizyty",
      "25 wizyt",
      "104 wizyty",
    ]);
  });
});

describe("surferWalk", () => {
  it("is deterministic for a seed and its visit share converges to PageRank", () => {
    const a = surferWalk(PR_NODES.length, PR_LINKS, 50, 7);
    expect(surferWalk(PR_NODES.length, PR_LINKS, 50, 7)).toEqual(a);
    expect(a.path).toHaveLength(51);

    const { path } = surferWalk(PR_NODES.length, PR_LINKS, 200_000, 42);
    const visits = Array<number>(PR_NODES.length).fill(0);
    for (const p of path) visits[p]++;
    const r = pageRank(PR_NODES.length, PR_LINKS, 0.85, 100);
    visits.forEach((v, i) => expect(Math.abs(v / path.length - r[i])).toBeLessThan(0.01));
  });

  it("only follows existing links unless teleporting", () => {
    const { path, teleport } = surferWalk(PR_NODES.length, PR_LINKS, 500, 3);
    for (let k = 1; k < path.length; k++) {
      if (!teleport[k]) expect(PR_LINKS.some(([a, b]) => a === path[k - 1] && b === path[k])).toBe(true);
    }
  });
});

describe("DayMap", () => {
  it("parses current from number or string", () => {
    expect(parseCurrent(2)).toBe(2);
    expect(parseCurrent("3")).toBe(3);
    expect(parseCurrent(undefined)).toBe(0);
    expect(parseCurrent("0")).toBe(0);
    expect(parseCurrent("7")).toBe(0);
    expect(parseCurrent("x")).toBe(0);
  });

  it("marks earlier blocks done and later ones next", () => {
    expect([1, 2, 3, 4].map((i) => dayState(2, i))).toEqual(["done", "current", "next", "next"]);
    expect([1, 2, 3, 4].map((i) => dayState(0, i))).toEqual(["plain", "plain", "plain", "plain"]);
  });
});

describe("SerpMock", () => {
  it("parses zones and variants", () => {
    expect(parseZones("ads, AI,local,ads,foo")).toEqual(["ads", "ai", "local"]);
    expect(parseZones(undefined)).toEqual([]);
    expect(parseVariant("howto")).toBe("howto");
    expect(parseVariant("nope")).toBe("full");
  });

  it("lays out zones per variant", () => {
    expect(serpZones("full")).toEqual(["ads", "ai", "local", "organic", "paa", "video"]);
    expect(serpZones("local")).toEqual(["ads", "local", "organic"]);
    expect(serpZones("howto")).toEqual(["ai", "video", "paa", "organic"]);
    expect(serpZones("shopping")).toEqual(["shopping", "ads", "organic", "paa"]);
    expect(serpZones("rich")).toContain("rich");
    for (const v of SERP_VARIANTS) expect(serpZones(v).length).toBeGreaterThan(0);
  });
});

describe("ClusterMap geometry", () => {
  it("keeps cards inside the stage", () => {
    for (let n = 4; n <= 8; n++) {
      for (const p of clusterLayout(n, 1680, 560, { w: 330, h: 112 })) {
        expect(p.x - 165).toBeGreaterThanOrEqual(0);
        expect(p.x + 165).toBeLessThanOrEqual(1680);
        expect(p.y - 56).toBeGreaterThanOrEqual(0);
        expect(p.y + 56).toBeLessThanOrEqual(560);
      }
    }
  });

  it("clips a line to the box edge", () => {
    expect(boxEdge({ x: 0, y: 0, w: 100, h: 50 }, { x: 200, y: 0 })).toEqual({ x: 50, y: 0 });
    expect(boxEdge({ x: 0, y: 0, w: 100, h: 50 }, { x: 0, y: -300 })).toEqual({ x: 0, y: -25 });
  });
});

describe("animation clock", () => {
  // rAF bywa wcześniej niż performance.now(): ujemny czas nie może dać iteracji -1.
  it("never returns a negative iteration or hop", () => {
    expect(rankAt(-5)).toBe(0);
    expect(hopsAt(-5)).toBe(0);
    expect(Math.floor(rankAt(-0.1))).toBe(0);
  });
});
