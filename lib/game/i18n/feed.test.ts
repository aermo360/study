import { describe, expect, it } from "vitest";
import { packMeta } from "../packs";
import { translateFeed } from "./feed";

const pl = packMeta("seo");

describe("translateFeed", () => {
  it("po polsku bez zmian", () => {
    expect(translateFeed("😎 Ola dołącza do drużyny 🦊 Pozycja Zero", "pl", pl, pl)).toBe("😎 Ola dołącza do drużyny 🦊 Pozycja Zero");
  });
  it("nierozpoznany wpis zostaje", () => {
    expect(translateFeed("cokolwiek innego", "uk", pl, pl)).toBe("cokolwiek innego");
  });
  it("koniec świata bierze nazwę z przetłumaczonej paczki", () => {
    const loc = { ...pl, worlds: pl.worlds.map((w) => ({ ...w, name: `[${w.id}]` })) };
    const out = translateFeed(`🤖 😎 Ola kończy świat „${pl.worlds[0].name}”`, "uk", pl, loc);
    expect(out).toContain("[1]");
    expect(out).toContain("😎 Ola");
  });
  it("boss: szablon paczki", () => {
    const loc = { ...pl, bossMessage: "BOSS {who} OK" };
    expect(translateFeed(pl.bossMessage.replace("{who}", "😎 Ola"), "ru", pl, loc)).toBe("BOSS 😎 Ola OK");
  });
});
