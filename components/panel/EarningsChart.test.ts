import { describe, expect, it } from "vitest";
import { axisLabel, niceMax } from "./EarningsChart";

describe("axisLabel", () => {
  it("formats grosze as złoty with thousands shorthand", () => {
    expect(axisLabel(75_000)).toBe("750");
    expect(axisLabel(150_000)).toBe("1,5 tys.");
    expect(axisLabel(300_000)).toBe("3 tys.");
    expect(axisLabel(0)).toBe("0");
  });
});

describe("niceMax", () => {
  it("covers the value with four round steps", () => {
    for (const v of [296_000, 1_234, 99_999, 172_000, 560_000]) {
      const max = niceMax(v);
      expect(max).toBeGreaterThanOrEqual(v);
      const step = max / 4;
      expect(Number.isInteger(Math.log10(step / [1, 2, 2.5, 5].find((m) => Number.isInteger(Math.log10(step / m)))!))).toBe(true);
    }
    expect(niceMax(296_000)).toBe(400_000); // 2960 zł → oś do 4000 zł co 1000
    expect(niceMax(0)).toBe(100_000);
  });
});
