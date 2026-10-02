import { describe, expect, it } from "vitest";
import { deckOutline, noteParts, slideOutline } from "./deck-notes";

describe("slideOutline", () => {
  it("reads the title from Head and the notes as paragraphs", () => {
    const src = `<Head kicker="Linki">Atrybut: nazwa i wartość</Head>\n\n- punkt\n\n<Notes>\n\nPierwszy akapit\nw dwóch liniach.\n\nDrugi akapit.\n\n</Notes>`;
    expect(slideOutline(src, 5)).toEqual({
      number: 5,
      kind: "content",
      title: "Atrybut: nazwa i wartość",
      time: undefined,
      notes: ["Pierwszy akapit w dwóch liniach.", "Drugi akapit."],
    });
  });

  it("handles single-line notes and slides without notes", () => {
    expect(slideOutline("## Tytuł\n\n<Notes>Jedna linijka.</Notes>", 1).notes).toEqual(["Jedna linijka."]);
    expect(slideOutline("## Tytuł", 1).notes).toEqual([]);
  });

  it("recognises full-slide layouts and exercises", () => {
    expect(slideOutline('<TitleSlide title="Kurs" badge="Ćwiczenia 1" subtitle="Pierwszy HTML" />', 1)).toMatchObject({ kind: "title", title: "Pierwszy HTML" });
    expect(slideOutline('<Section number="02" title="Narzędzia" note="x" />', 2)).toMatchObject({ kind: "section", title: "Narzędzia" });
    expect(slideOutline('<Ask kicker="Wniosek" title="Zmiana jest tylko u Was" />', 3)).toMatchObject({ kind: "ask", title: "Zmiana jest tylko u Was" });
    expect(slideOutline('<Exercise title="O mnie" time="15 min" result="Strona">\n\n1. Krok\n\n</Exercise>', 4)).toMatchObject({
      kind: "exercise",
      title: "O mnie",
      time: "15 min",
    });
    expect(slideOutline('<Quote author="Tim Berners-Lee">This is for everyone.</Quote>', 5)).toMatchObject({ kind: "quote", title: "Cytat: Tim Berners-Lee" });
  });

  it("takes the first titled element and ignores titles inside notes", () => {
    const src = `<Head kicker="Projekt">Kamień milowy</Head>\n\n<Exercise title="Zadanie" time="5 min">\n\n1. x\n\n</Exercise>\n\n<Notes>\n\n## To nie jest tytuł\n\n</Notes>`;
    expect(slideOutline(src, 9)).toMatchObject({ kind: "content", title: "Kamień milowy" });
  });

  it("reads single-quoted attributes and falls back to the slide number", () => {
    expect(slideOutline(`<Ask title='Czy "tak"?' />`, 2).title).toBe('Czy "tak"?');
    expect(slideOutline("Sam tekst bez tytułu.", 7).title).toBe("Slajd 7");
  });
});

describe("deckOutline", () => {
  it("numbers slides from 1", () => {
    expect(deckOutline(["## A", "## B"]).map((s) => [s.number, s.title])).toEqual([
      [1, "A"],
      [2, "B"],
    ]);
  });
});

describe("noteParts", () => {
  it("splits a paragraph into labels, code and plain text", () => {
    expect(noteParts("**Pojęcia:** `<h1>` to nagłówek, a 2 * 2 to cztery.")).toEqual([
      { kind: "strong", text: "Pojęcia:" },
      { kind: "text", text: " " },
      { kind: "code", text: "<h1>" },
      { kind: "text", text: " to nagłówek, a 2 * 2 to cztery." },
    ]);
  });

  it("keeps asterisks inside code and unpaired markers as text", () => {
    expect(noteParts("Selektor `*` i gwiazdka ** bez pary.")).toEqual([
      { kind: "text", text: "Selektor " },
      { kind: "code", text: "*" },
      { kind: "text", text: " i gwiazdka ** bez pary." },
    ]);
    expect(noteParts("")).toEqual([]);
  });
});
