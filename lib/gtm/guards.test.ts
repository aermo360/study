/** Błędne rozwiązania, które kiedyś dostawały 100% albo punkty za nic (audyt 12.2026, F1–F5). */
import { describe, expect, it } from "vitest";
import { gradeDoc, progressOf } from "./grade";
import type { GtmDoc } from "./model";
import { gtmScenario } from "./scenarios/registry";

const edited = (id: string, edit: (d: GtmDoc) => void) => {
  const s = gtmScenario(id)!;
  const d = structuredClone(s.reference);
  edit(d);
  return { s, d, g: gradeDoc(s, d) };
};
const item = (g: ReturnType<typeof gradeDoc>, id: string) => g.items.find((i) => i.id === id)!;

describe("Menedżer tagów: złe rozwiązania tracą punkty", () => {
  it.each(["gtm-meta-szprycha", "gtm-meta-fix-szprycha", "gtm-three-szprycha"])("%s: zgoda analityczna zamiast reklamowej", (id) => {
    const { g } = edited(id, (d) => d.container.tags.forEach((t) => t.consent?.types.includes("ad_storage") && (t.consent.types = ["analytics_storage"])));
    expect(g.pct).toBeLessThan(95);
    expect(item(g, id === "gtm-three-szprycha" ? "tt-consent" : "meta-consent").ok).toBe(false);
  });

  it("trzy platformy: usunięty wymóg zgody albo PageView Mety kosztuje", () => {
    const meta = (d: GtmDoc) => d.container.tags.filter((t) => /pixel/i.test(t.type) && !/tiktok/i.test(t.type));
    expect(item(edited("gtm-three-szprycha", (d) => meta(d).forEach((t) => void (t.consent.types = []))).g, "meta-still").ok).toBe(false);
    expect(item(edited("gtm-three-szprycha", (d) => { const pv = meta(d).find((t) => t.name.includes("PageView"))!; pv.paused = true; }).g, "meta-still").ok).toBe(false);
  });

  it("sklep Lumi: cudzy identyfikator GA4", () => {
    const { g } = edited("gtm-ga4-shop-lumi", (d) => d.container.variables.forEach((v) => v.type === "constant" && v.value?.startsWith("G-") && (v.value = "G-OBCEKONTO1")));
    expect(item(g, "ga-id").ok).toBe(false);
    expect(g.pct).toBeLessThanOrEqual(92);
  });

  it("formularz kontaktowy: usunięty tag nie dostaje punktów za brak błędów", () => {
    const { g } = edited("gtm-contact-lumi", (d) => (d.container.tags = d.container.tags.filter((t) => t.name !== "GA4 - generate_lead")));
    expect(item(g, "contact-invalid").earned + item(g, "contact-other").earned).toBe(0);
    expect(g.pct).toBeLessThanOrEqual(10);
  });

  it("„Sprawdź postęp”: zmienna zalicza krok, zanim powstanie jakikolwiek tag", () => {
    for (const id of ["gtm-ga4-lumi", "gtm-meta-szprycha", "gtm-three-szprycha"]) {
      const s = gtmScenario(id)!;
      const at = s.steps.findIndex((x) => x.constant);
      const d = structuredClone(s.start);
      expect(progressOf(s, d)[at].done, id).toBe(false);
      d.container.variables.push({ id: "nowa", name: "ID", type: "constant", value: s.steps[at].constant } as GtmDoc["container"]["variables"][number]);
      expect(progressOf(s, d)[at].done, id).toBe(true);
    }
  });
});
