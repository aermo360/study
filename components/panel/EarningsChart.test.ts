import { describe, expect, it } from "vitest";
import { axisLabel } from "./EarningsChart";

describe("axisLabel", () => {
  it("formats grosze as złoty with thousands shorthand", () => {
    expect(axisLabel(75_000)).toBe("750");
    expect(axisLabel(150_000)).toBe("1,5 tys.");
    expect(axisLabel(300_000)).toBe("3 tys.");
    expect(axisLabel(0)).toBe("0");
  });
});
