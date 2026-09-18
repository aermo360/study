import { describe, expect, it } from "vitest";
import { addWarsawDays, greeting, relativeDayLabel, utcToWarsawLocal, warsawLocalToUtc, warsawMonth } from "./time";

describe("warsaw time", () => {
  it("converts summer (CEST, +2) and winter (CET, +1) local times", () => {
    expect(warsawLocalToUtc("2026-07-01T08:00").toISOString()).toBe("2026-07-01T06:00:00.000Z");
    expect(warsawLocalToUtc("2026-12-01T08:00").toISOString()).toBe("2026-12-01T07:00:00.000Z");
  });
  it("round-trips", () => {
    expect(utcToWarsawLocal(warsawLocalToUtc("2026-10-25T08:15"))).toBe("2026-10-25T08:15");
  });
  it("keeps wall-clock hour across DST end", () => {
    const sat = warsawLocalToUtc("2026-10-24T08:00");
    expect(utcToWarsawLocal(addWarsawDays(sat, 7))).toBe("2026-10-31T08:00");
    expect(addWarsawDays(sat, 7).toISOString()).toBe("2026-10-31T07:00:00.000Z");
  });
  it("assigns month by Warsaw calendar, not UTC", () => {
    expect(warsawMonth(new Date("2026-09-30T22:30:00Z"))).toBe("2026-10");
  });
});

describe("relativeDayLabel", () => {
  const now = new Date("2026-09-18T21:30:00Z"); // 23:30 w Warszawie, piątek
  it("uses Warsaw calendar days", () => {
    expect(relativeDayLabel(new Date("2026-09-18T22:30:00Z"), now)).toBe("jutro"); // 00:30 sobota
    expect(relativeDayLabel(new Date("2026-09-18T06:00:00Z"), now)).toBe("dziś");
    expect(relativeDayLabel(new Date("2026-09-17T06:00:00Z"), now)).toBe("wczoraj");
    expect(relativeDayLabel(new Date("2026-09-21T06:00:00Z"), now)).toBe("poniedziałek");
    expect(relativeDayLabel(new Date("2026-10-01T06:00:00Z"), now)).toBe("1 paź");
  });
  it("greets by Warsaw time", () => {
    expect(greeting(new Date("2026-09-18T06:00:00Z"))).toBe("Dzień dobry");
    expect(greeting(new Date("2026-09-18T19:00:00Z"))).toBe("Dobry wieczór");
  });
});
