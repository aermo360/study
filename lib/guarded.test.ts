import { describe, expect, it } from "vitest";
import { autoScenario } from "./auto/scenarios/registry";
import { progressOf as autoProgress } from "./auto/grade";
import { parseDoc as parseAuto } from "./auto/schema";
import { allContent } from "./content/registry";
import { gradeDoc as gradeContent } from "./content/grade";
import { inline } from "./content/analyze";
import { GradingTimeout, guarded, tryGuarded } from "./guarded";
import { progressOf as gtmProgress } from "./gtm/grade";
import { clone, cond, trig, v } from "./gtm/scenarios/build";
import { gtmScenario } from "./gtm/scenarios/registry";
import { parseDoc as parseGtm } from "./gtm/schema";

const ms = (run: () => unknown) => {
  const t = performance.now();
  run();
  return performance.now() - t;
};

describe("ocena nie może zatrzymać serwera", () => {
  it("przerywa wyrażenie regularne, które liczy się wykładniczo", () => {
    const s = gtmScenario("gtm-google-tag-szprycha")!;
    const d = clone(s.reference);
    d.container.variables.push(v.constant("vz", "zz", `${"a".repeat(60)}!`));
    d.container.triggers.push(trig.pages("tz", "tz", [cond("zz", "regex", "((a+))+$")]));
    expect(parseGtm(d)).not.toBeNull();
    let res: ReturnType<typeof tryGuarded> | undefined;
    expect(ms(() => (res = tryGuarded("t-regex", () => gtmProgress(s, d))))).toBeLessThan(3000);
    expect(res?.ok).toBe(false);
  });

  it("po przekroczeniu limitu wstrzymuje tę osobę na minutę, a innych nie", () => {
    const loop = () => {
      for (;;);
    };
    expect(() => guarded("t-a", loop, 50)).toThrow(GradingTimeout);
    expect(() => guarded("t-a", () => 1)).toThrow(GradingTimeout);
    expect(guarded("t-b", () => 1)).toBe(1);
    expect(guarded("t-a", () => 2, 50, Date.now() + 61_000)).toBe(2);
  });

  it("przepuszcza wynik i zwykłe wyjątki", () => {
    expect(tryGuarded("t-c", () => ({ a: 1 }))).toEqual({ ok: true, value: { a: 1 } });
    expect(() => tryGuarded("t-c", () => JSON.parse("{"))).toThrow(SyntaxError);
  });

  it("zmienne rozdmuchujące tekst nie zjadają pamięci (Menedżer tagów)", () => {
    const s = gtmScenario("gtm-google-tag-szprycha")!;
    const d = clone(s.reference);
    d.container.variables.push(v.constant("v0", "x", "a".repeat(1000)));
    const big = "{{x}}".repeat(100);
    for (let i = 1; i < 60; i++)
      d.container.variables.push({ ...v.constant(`v${i}`, `x${i}`, ""), type: "lookup", input: "", rows: [{ in: "", out: big }] });
    expect(parseGtm(d)).not.toBeNull();
    const before = process.memoryUsage().heapUsed;
    expect(tryGuarded("t-mem", () => gtmProgress(s, d)).ok).toBe(true);
    expect((process.memoryUsage().heapUsed - before) / 1e6).toBeLessThan(400);
  });

  it("podwójne połączenia nie mnożą się wykładniczo (Automatyzacje)", () => {
    const s = autoScenario("auto-tickets")!;
    const d = structuredClone(s.start);
    for (let i = 2; i <= 26; i++) {
      d.scenario.modules.push({ id: i, type: "flow.router", params: {}, onError: "none" });
      d.scenario.links.push({ from: i - 1, to: i });
      if (i > 2) d.scenario.links.push({ from: i - 1, to: i });
    }
    expect(parseAuto(d)).not.toBeNull();
    expect(ms(() => autoProgress(s, d))).toBeLessThan(1000);
  });

  it("długi ciąg nawiasów liczy się liniowo (SEO i treści)", () => {
    const s = allContent().find((x) => x.id === "seo-article")!;
    for (const bad of ["[".repeat(30_000), "[a](".repeat(7_500), "![".repeat(15_000)]) {
      const d = structuredClone(s.reference);
      d.article!.body = bad;
      expect(ms(() => gradeContent(s, d))).toBeLessThan(1000);
    }
    expect(inline("Zobacz [cennik](/cennik) i **ważne**.")).toEqual({
      text: "Zobacz cennik i ważne.",
      bold: ["ważne"],
      links: [{ text: "cennik", href: "/cennik" }],
    });
  });

  it("zwykła ocena wzorca mieści się w limicie z dużym zapasem", () => {
    for (const s of allContent()) expect(ms(() => gradeContent(s, s.reference))).toBeLessThan(500);
  });
});
