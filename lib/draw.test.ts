import { describe, expect, it } from "vitest";
import { drawGroups, groupSizes, groupsAsText, parseList, shuffle } from "./draw";

/** Deterministyczny generator (mulberry32) do testów. */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe("parseList", () => {
  it("takes one entry per line, trims and skips blanks", () => {
    expect(parseList("  Anna Nowak \n\nJan Kowalski\r\n  \nOla")).toEqual(["Anna Nowak", "Jan Kowalski", "Ola"]);
  });
  it("strips list numbering and spreadsheet tabs", () => {
    expect(parseList("1. Anna\n2) Jan\n3 - Ola\nKowalski\tPiotr\t12345")).toEqual(["Anna", "Jan", "Ola", "Kowalski Piotr 12345"]);
  });
  it("keeps numbers that are the data itself (album numbers)", () => {
    expect(parseList("123456\n654321")).toEqual(["123456", "654321"]);
  });
  it("splits a single pasted line by commas or semicolons", () => {
    expect(parseList("Anna, Jan; Ola ,")).toEqual(["Anna", "Jan", "Ola"]);
  });
  it("does not split on commas when there are several lines", () => {
    expect(parseList("Nowak, Anna\nKowalski, Jan")).toEqual(["Nowak, Anna", "Kowalski, Jan"]);
  });
});

describe("groupSizes", () => {
  it("splits into a given number of groups, sizes differ by at most one", () => {
    expect(groupSizes(10, { kind: "groups", count: 3 })).toEqual([4, 3, 3]);
    expect(groupSizes(9, { kind: "groups", count: 3 })).toEqual([3, 3, 3]);
  });
  it("never makes more groups than people", () => {
    expect(groupSizes(2, { kind: "groups", count: 5 })).toEqual([1, 1]);
  });
  it("by group size spreads the remainder over the groups", () => {
    expect(groupSizes(10, { kind: "size", size: 3, remainder: "spread" })).toEqual([4, 3, 3]);
    expect(groupSizes(2, { kind: "size", size: 3, remainder: "spread" })).toEqual([2]);
  });
  it("by group size can put the remainder into a smaller extra group", () => {
    expect(groupSizes(10, { kind: "size", size: 3, remainder: "extra" })).toEqual([3, 3, 3, 1]);
    expect(groupSizes(9, { kind: "size", size: 3, remainder: "extra" })).toEqual([3, 3, 3]);
  });
  it("handles empty lists and nonsense numbers", () => {
    expect(groupSizes(0, { kind: "groups", count: 3 })).toEqual([]);
    expect(groupSizes(4, { kind: "groups", count: 0 })).toEqual([4]);
    expect(groupSizes(4, { kind: "size", size: 0, remainder: "extra" })).toEqual([1, 1, 1, 1]);
  });
});

describe("drawGroups", () => {
  const people = Array.from({ length: 23 }, (_, i) => `Osoba ${i + 1}`);

  it("assigns every person exactly once", () => {
    const groups = drawGroups(people, { kind: "size", size: 4, remainder: "spread" }, seeded(7));
    expect(groups.map((g) => g.length)).toEqual([5, 5, 5, 4, 4]);
    expect(groups.flat().sort()).toEqual([...people].sort());
  });
  it("is reproducible with the same random source and differs with another", () => {
    const a = drawGroups(people, { kind: "groups", count: 4 }, seeded(1));
    expect(drawGroups(people, { kind: "groups", count: 4 }, seeded(1))).toEqual(a);
    expect(drawGroups(people, { kind: "groups", count: 4 }, seeded(2))).not.toEqual(a);
  });
  it("does not modify the input list", () => {
    const copy = [...people];
    shuffle(people, seeded(3));
    expect(people).toEqual(copy);
  });
  it("puts each person in each position roughly equally often", () => {
    const rng = seeded(42);
    const firstCounts = new Map<string, number>();
    for (let i = 0; i < 6000; i++) {
      const [first] = shuffle(["a", "b", "c"], rng);
      firstCounts.set(first, (firstCounts.get(first) ?? 0) + 1);
    }
    for (const n of firstCounts.values()) expect(n).toBeGreaterThan(1800);
  });
});

describe("groupsAsText", () => {
  it("formats groups for pasting", () => {
    expect(groupsAsText([["Anna", "Jan"], ["Ola"]])).toBe("Grupa 1 (2)\n- Anna\n- Jan\n\nGrupa 2 (1)\n- Ola");
  });
});
