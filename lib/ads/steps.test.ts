import { describe, expect, it } from "vitest";
import { gradeFor, stepsOf } from "./engine";
import { all } from "./scenarios/registry";
import { progressFor, stepsFor } from "./steps";

const covers = (checks: string[], id: string) => checks.some((c) => (c === "seed:*" ? id.startsWith("seed:") : c === id));

describe("krok po kroku w symulatorze kampanii", () => {
  const scenarios = all().filter((s) => s.kind !== "rounds");

  it("każda pozycja oceny wzorca i szkicu startowego należy do jakiegoś kroku", () => {
    const missing: string[] = [];
    for (const s of scenarios) {
      const steps = stepsOf(s);
      const checks = steps.flatMap((x) => x.checks);
      for (const c of [s.reference, s.start]) {
        for (const item of gradeFor(s, c, 1).items) if (item.id !== "live" && !covers(checks, item.id)) missing.push(`${s.id}: ${item.id}`);
      }
    }
    expect([...new Set(missing)]).toEqual([]);
  });

  it("surowe kroki platformy pokrywają wszystkie pozycje oceny (przycięte są tylko w stepsOf)", () => {
    for (const s of scenarios) expect(stepsFor(s).length).toBeGreaterThanOrEqual(stepsOf(s).length);
  });

  it("kroki nie wskazują pozycji, których ocena w ogóle nie zna", () => {
    const dead: string[] = [];
    for (const s of scenarios) {
      const seen = new Set(gradeFor(s, s.reference, 1).items.map((i) => i.id));
      for (const step of stepsOf(s)) for (const c of step.checks) if (c !== "seed:*" && !seen.has(c)) dead.push(`${s.id}: ${step.id}/${c}`);
    }
    expect([...new Set(dead)]).toEqual([]);
  });

  it("wzorcowe rozwiązanie zalicza każdy sprawdzany krok, pusty szkic żadnego", () => {
    for (const s of scenarios.filter((x) => x.kind === "brief")) {
      const steps = stepsOf(s);
      const ref = progressFor(steps, gradeFor(s, s.reference, 1)).filter((p) => p.state !== null);
      expect(ref.filter((p) => p.state !== "done").map((p) => `${s.id}: ${p.id} ${p.state}`)).toEqual([]);
      const start = progressFor(steps, gradeFor(s, s.start, 1)).filter((p) => p.state !== null);
      expect(start.every((p) => p.state === "todo"), s.id).toBe(true);
    }
  });

  it("napraw konto: postęp liczy poprawione błędy, nie zdradza których", () => {
    for (const s of scenarios.filter((x) => x.kind === "fix")) {
      const steps = stepsOf(s);
      const start = progressFor(steps, gradeFor(s, s.start, 1)).find((p) => p.id === "seeds")!;
      expect(start).toEqual({ id: "seeds", state: "todo", count: { done: 0, total: s.seeds!.length } });
      const ref = progressFor(steps, gradeFor(s, s.reference, 1)).find((p) => p.id === "seeds")!;
      expect(ref.count).toEqual({ done: s.seeds!.length, total: s.seeds!.length });
    }
  });

  it("rundy mają kroki bez sprawdzania", () => {
    for (const s of all().filter((x) => x.kind === "rounds")) expect(stepsFor(s).every((x) => x.checks.length === 0)).toBe(true);
  });
});
