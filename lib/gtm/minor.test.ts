/** Drobne poprawki po audycie 12.2026 (D1–D12): zmienne, selektory CSS, RegEx, luźne sprawdzenia, przekład nazw. */
import { describe, expect, it } from "vitest";
import { TAG_DEFS } from "./defs";
import { cssMatch, riskyRegex, validateContainer } from "./engine";
import { gradeDoc } from "./grade";
import { GTM_DICT } from "./i18n";
import type { GtmDoc } from "./model";
import { gtmScenario } from "./scenarios/registry";
import { cond, trig } from "./scenarios/build";
import { saveVariable, variableUsers } from "./variables";

const graded = (id: string, edit: (d: GtmDoc) => void) => {
  const s = gtmScenario(id)!;
  const d = structuredClone(s.reference);
  edit(d);
  return gradeDoc(s, d);
};
const item = (g: ReturnType<typeof gradeDoc>, id: string) => g.items.find((i) => i.id === id)!;

describe("zmiana nazwy zmiennej", () => {
  const s = gtmScenario("gtm-ga4-lumi")!;
  const rename = (from: string, to: string) => {
    const c = structuredClone(s.reference.container);
    return saveVariable(c, { ...c.variables.find((v) => v.name === from)!, name: to });
  };

  it("poprawia tabele, adresy URL i tagi: kontener dalej ma 100% i zero błędów", () => {
    for (const v of s.reference.container.variables) {
      const c = rename(v.name, "Nowa nazwa");
      expect(validateContainer(c).filter((i) => i.level === "error"), v.name).toEqual([]);
      expect(gradeDoc(s, { ...s.reference, container: c }).pct, v.name).toBe(100);
    }
  });

  it("poprawia źródło URL, wejście tabeli, wyniki i wartość domyślną, a podobnych nazw nie rusza", () => {
    const base = structuredClone(s.start.container);
    base.variables = [
      { id: "a", name: "A", type: "constant", value: "1" },
      { id: "b", name: "B", type: "url", urlSource: "{{ A }}" },
      { id: "c", name: "C", type: "lookup", input: "{{A}}", rows: [{ in: "x", out: "{{A}}-{{A2}}" }], lookupDefault: "{{A}}" },
    ];
    expect(variableUsers(base, "A")).toEqual(["B", "C"]);
    const [, b, c] = saveVariable(base, { ...base.variables[0], name: "Z" }).variables;
    expect(b.urlSource).toBe("{{Z}}");
    expect([c.input, c.rows, c.lookupDefault]).toEqual(["{{Z}}", [{ in: "x", out: "{{Z}}-{{A2}}" }], "{{Z}}"]);
  });
});

describe("selektory CSS i wyrażenia regularne", () => {
  const button = { tag: "button", id: "add", classes: "btn add-to-cart", href: "", target: "", text: "Dodaj" };
  const other = { ...button, id: "", classes: "btn wishlist" };

  it("„.przycisk *” nie łapie każdego kliknięcia", () => {
    const sel = "button.add-to-cart, .add-to-cart *";
    expect(cssMatch(sel, button)).toBe(true);
    expect(cssMatch(sel, other)).toBe(false);
    expect(cssMatch(".add-to-cart > *", other)).toBe(false);
    expect(cssMatch("*", other)).toBe(true);
  });

  it("selektor z przodkiem dostaje ostrzeżenie, zwykły nie", () => {
    const warnings = (value: string) => {
      const c = structuredClone(gtmScenario("gtm-meta-szprycha")!.reference.container);
      c.builtIns.push("Click Element");
      c.triggers.push(trig.clickAll("q", "q", [cond("Click Element", "css", value)]));
      return validateContainer(c).filter((i) => i.message.includes("nadrzędnych")).length;
    };
    expect(warnings(".menu a")).toBe(1);
    expect(warnings("a.btn, button.btn")).toBe(0);
  });

  it("poprawne „subdomeny” przechodzą, wykładnicze wzorce dalej nie", () => {
    for (const ok of ["([a-z]+\\.)*instagram\\.com", "^https?://([a-z0-9-]+\\.)*tiktok\\.com", "(\\w+\\/)+blog"]) expect(riskyRegex(ok), ok).toBe(false);
    for (const bad of ["(a+)+$", "(([a-z]+\\.)*)*x", "([a-z.]+\\.)*x", "(.+\\.)*x", "(\\w+)*x"]) expect(riskyRegex(bad), bad).toBe(true);
  });
});

describe("luźne sprawdzenia", () => {
  it("UTM: /sklepik to nie sklep, a podstrona sklepu tak", () => {
    const url = (u: string) => graded("gtm-utm-lumi", (d) => d.utm.forEach((l) => l.id !== "ig-bio" && (l.url = u)));
    const wrong = url("https://lumiswiece.pl/sklepik");
    expect([item(wrong, "utm-tt-campaign").ok, item(wrong, "utm-nl-content").ok]).toEqual([false, false]);
    expect(url("https://lumiswiece.pl/sklep/").pct).toBe(100);
    expect(url("https://lumiswiece.pl/sklep/swieca-las-po-deszczu").pct).toBe(100);
  });

  it("UTM: link w bio bez nazwy kampanii traci część punktów", () => {
    const i = item(graded("gtm-utm-lumi", (d) => (d.utm.find((l) => l.id === "ig-bio")!.campaign = "")), "utm-ig-url");
    expect([i.ok, i.earned]).toEqual([false, 2.5]);
  });

  it("Napraw GA4: usunięte parametry social_click kosztują", () => {
    const i = item(graded("gtm-ga4-fix-lumi", (d) => (d.container.tags.find((t) => t.id === "g2")!.params.eventParams = [])), "ga-social-click");
    expect([i.ok, i.earned]).toEqual([false, 7.5]);
  });

  it.each(["gtm-contact-lumi", "gtm-clarity-lumi"])("%s: usunięty działający tag Google kosztuje", (id) => {
    const g = graded(id, (d) => (d.container.tags = d.container.tags.filter((t) => t.type !== "googleTag")));
    expect(item(g, "ga-pageview").ok).toBe(false);
    expect(g.pct).toBeLessThan(100);
  });

  it.each(["gtm-three-szprycha", "gtm-ads-purchase-szprycha"])("%s: tag łączący tylko na stronie produktu to połowa punktów", (id) => {
    const g = graded(id, (d) => {
      d.container.triggers.push(trig.pages("tp", "Produkt", [cond("Page Path", "startsWith", "/produkt/")]));
      d.container.tags.find((t) => t.type === "conversionLinker")!.firing = ["tp"];
    });
    const i = item(g, "ads-linker");
    expect(i.earned).toBe(i.max / 2);
  });
});

describe("nazwy w UA i RU takie same w opisie i w interfejsie", () => {
  it.each(["uk", "ru"] as const)("%s", (lang) => {
    const d = GTM_DICT[lang];
    const label = d[TAG_DEFS.adsConversion.label];
    for (const [pl, text] of Object.entries(d)) {
      if (pl.includes("„Śledzenie konwersji Google Ads”")) expect(text).toContain(label);
      if (pl.includes("„Wszystkie formularze”")) expect(text).toContain(d["Wszystkie formularze"]);
    }
    const start = gtmScenario("gtm-contact-lumi", lang)!.start.container;
    expect(start.triggers.map((t) => t.name)).toContain(d["Wszystkie formularze"]);
  });
});
