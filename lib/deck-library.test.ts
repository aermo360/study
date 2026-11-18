import { describe, expect, it } from "vitest";
import type { DeckListItem } from "./decks";
import { canSeeDeck, compareDecks, decksLabel, filterDecks, groupByFolder, normalize, slidesLabel } from "./deck-library";

const deck = (slug: string, title: string, folder?: string, description?: string): DeckListItem => ({
  slug,
  title,
  folder,
  description,
  slideCount: 10,
  notesCount: 10,
});
const decks = [
  deck("html-cw-1", "HTML i CSS · Ćw. 1 · Pierwsza strona", "Podstawy HTML i CSS", "szkielet, nagłówki"),
  deck("html-w-1", "HTML i CSS · W1 · Jak działa WWW", "Podstawy HTML i CSS", "DNS, HTTP"),
  deck("prezentacja-1", "Prezentacja 1", undefined, "marketing dawniej i dziś"),
];

describe("filterDecks", () => {
  it("returns everything for an empty query", () => {
    expect(filterDecks(decks, "  ")).toHaveLength(3);
  });
  it("ignores case and Polish diacritics", () => {
    expect(normalize("Ćw. Żółć ŁÓDŹ")).toBe("cw. zolc lodz");
    expect(filterDecks(decks, "cw").map((d) => d.slug)).toEqual(["html-cw-1"]);
    expect(filterDecks(decks, "NAGLOWKI").map((d) => d.slug)).toEqual(["html-cw-1"]);
  });
  it("requires every word and searches title, description, folder and slug", () => {
    expect(filterDecks(decks, "html dns").map((d) => d.slug)).toEqual(["html-w-1"]);
    expect(filterDecks(decks, "podstawy").map((d) => d.slug)).toEqual(["html-cw-1", "html-w-1"]);
    expect(filterDecks(decks, "prezentacja-1").map((d) => d.slug)).toEqual(["prezentacja-1"]);
    expect(filterDecks(decks, "html marketing")).toEqual([]);
  });
});

describe("groupByFolder", () => {
  it("puts folders first, alphabetically, and loose decks last", () => {
    const groups = groupByFolder([deck("z", "Z"), deck("b", "B", "Beta"), deck("a", "A", "Alfa"), deck("b2", "B2", "Beta")]);
    expect(groups.map((g) => [g.folder, g.decks.map((d) => d.slug)])).toEqual([
      ["Alfa", ["a"]],
      ["Beta", ["b", "b2"]],
      [null, ["z"]],
    ]);
  });
  it("has no empty loose group", () => {
    expect(groupByFolder([deck("a", "A", "Alfa")])).toHaveLength(1);
  });
});

describe("slidesLabel", () => {
  it("uses Polish plural forms", () => {
    expect([1, 2, 5, 12, 22, 24, 25, 34, 112].map(slidesLabel)).toEqual([
      "1 slajd",
      "2 slajdy",
      "5 slajdów",
      "12 slajdów",
      "22 slajdy",
      "24 slajdy",
      "25 slajdów",
      "34 slajdy",
      "112 slajdów",
    ]);
  });
  it("counts decks too", () => {
    expect([1, 3, 12, 15].map(decksLabel)).toEqual(["1 prezentacja", "3 prezentacje", "12 prezentacji", "15 prezentacji"]);
  });
});

describe("compareDecks", () => {
  it("puts decks with an order first, in semester order, then the rest by title", () => {
    const list = [
      { title: "Prezentacja 10" },
      { title: "HTML i CSS · W1 · Pierwszy CSS", order: 3 },
      { title: "Prezentacja 2" },
      { title: "HTML i CSS · Ćw. 2", order: 2 },
      { title: "HTML i CSS · Ćw. 1", order: 1 },
    ];
    expect([...list].sort(compareDecks).map((d) => d.title)).toEqual([
      "HTML i CSS · Ćw. 1",
      "HTML i CSS · Ćw. 2",
      "HTML i CSS · W1 · Pierwszy CSS",
      "Prezentacja 2",
      "Prezentacja 10",
    ]);
  });
});

describe("canSeeDeck", () => {
  const owner = { email: "wlasciciel@example.com", role: "owner" as const };
  const member = { email: "Kolega@Example.com", role: "member" as const };
  it("gives decks without an owner only to the app owner", () => {
    expect(canSeeDeck({}, owner)).toBe(true);
    expect(canSeeDeck({}, member)).toBe(false);
  });
  it("gives an owned deck only to that account (e-mail case-insensitive)", () => {
    expect(canSeeDeck({ owner: "kolega@example.com" }, member)).toBe(true);
    expect(canSeeDeck({ owner: "kolega@example.com" }, owner)).toBe(false);
    expect(canSeeDeck({ owner: "inny@example.com" }, member)).toBe(false);
  });
});
