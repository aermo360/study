import { describe, expect, it } from "vitest";
import { canUseGames, ownsGame } from "./access";

const owner = { id: 1, role: "owner" as const, canGames: false };
const mateusz = { id: 2, role: "member" as const, canGames: true };
const other = { id: 3, role: "member" as const, canGames: false };

describe("dostęp do gier i symulatora", () => {
  it("właściciel ma zawsze, konto member tylko po włączeniu", () => {
    expect(canUseGames(owner)).toBe(true);
    expect(canUseGames(mateusz)).toBe(true);
    expect(canUseGames(other)).toBe(false);
  });

  it("każdy prowadzący widzi tylko swoje gry", () => {
    expect(ownsGame(owner, { ownerId: 1 })).toBe(true);
    expect(ownsGame(owner, { ownerId: 2 })).toBe(false);
    expect(ownsGame(mateusz, { ownerId: 2 })).toBe(true);
    expect(ownsGame(mateusz, { ownerId: 1 })).toBe(false);
  });

  it("bez dostępu do gier nawet własna gra jest zamknięta", () => {
    expect(ownsGame(other, { ownerId: 3 })).toBe(false);
    expect(ownsGame(null, { ownerId: 1 })).toBe(false);
    expect(ownsGame(owner, null)).toBe(false);
  });
});
