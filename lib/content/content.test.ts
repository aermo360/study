import { describe, expect, it } from "vitest";
import { density, parse, pixelWidth, sentences, stats, syllables, truncate } from "./analyze";
import { auditArticle, auditPage } from "./audit";
import { gradeDoc } from "./grade";
import type { ContentDoc } from "./model";
import { allContent, contentScenario } from "./registry";

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const failing = (id: string, d: ContentDoc) =>
  gradeDoc(contentScenario(id)!, d)
    .items.filter((i) => !i.ok)
    .map((i) => i.id)
    .sort();

describe("analizator", () => {
  it("Markdown: nagłówki, listy, obrazy, linki, pogrubienia", () => {
    const b = parse("# T\n\nAkapit z **ważne** i [link](/cennik).\n\n- a\n- b\n\n1. x\n2. y\n\n![opis](/a.jpg)");
    expect(b.map((x) => x.kind)).toEqual(["h1", "p", "ul", "ol", "img"]);
    const st = stats("# T\n\nAkapit z **ważne** i [link](/cennik).\n\n- a\n- b");
    expect(st.bold).toBe(1);
    expect(st.links[0].href).toBe("/cennik");
  });
  it("zdania, sylaby, gęstość, szerokość", () => {
    expect(sentences("To jest np. test. Drugie zdanie! Ul. Długa 5 to adres.").length).toBe(3);
    expect(syllables("rowerowy")).toBe(4);
    expect(syllables("ciemno")).toBe(2);
    expect(density("Serwis rowerowy Wrocław i serwis rowerowy wrocław.", "serwis rowerowy wrocław").count).toBe(2);
    expect(pixelWidth("Strona główna")).toBeLessThan(200);
    expect(truncate("a ".repeat(400), 580).cut).toBe(true);
  });
});

describe("zadania: wzorzec 100%, start nisko", () => {
  for (const s of allContent()) {
    it(s.id, () => {
      const g = gradeDoc(s, s.reference);
      expect(g.items.filter((i) => !i.ok).map((i) => `${i.id}: ${i.earned}/${i.max}`)).toEqual([]);
      expect(gradeDoc(s, s.start).pct).toBeLessThan(40);
    });
    it(`${s.id}: kroki pokrywają sprawdzenia i mają miejsce do wskazania`, () => {
      const ids = new Set(s.checks.map((c) => c.id));
      const used = s.steps.flatMap((st) => st.checks);
      expect(used.filter((x) => !ids.has(x))).toEqual([]);
      expect([...ids].filter((x) => !used.includes(x))).toEqual([]);
      for (const st of s.steps) expect(st.where, st.title).toBeTruthy();
    });
  }
});

describe("podstrona: każdy błąd startu wykrywany osobno", () => {
  const ref = () => clone(contentScenario("seo-page")!.reference);
  const cases: [string, (d: ContentDoc) => void][] = [
    ["title", (d) => void (d.page!.title = "Strona główna")],
    ["meta", (d) => void (d.page!.meta = "")],
    ["slug", (d) => void (d.page!.slug = "/strona-glowna-serwis-oferta-1")],
    ["h1", (d) => void (d.page!.body = "# Witamy\n\n" + d.page!.body)],
    ["list", (d) => void (d.page!.body = d.page!.body.replace(/^- /gm, "").replace(/^\d\. /gm, ""))],
    ["alt", (d) => void (d.page!.body = d.page!.body.replace(/!\[[^\]]*\]/g, "![]"))],
    ["schema", (d) => void (d.page!.schema.enabled = false)],
  ];
  for (const [id, apply] of cases) {
    it(id, () => {
      const d = ref();
      apply(d);
      expect(failing("seo-page", d)).toContain(id);
    });
  }
  it("start ma błędy we wszystkich głównych punktach", () => {
    const f = failing("seo-page", contentScenario("seo-page")!.start);
    for (const id of ["title", "meta", "slug", "h1", "headings", "paragraphs", "list", "links", "alt", "schema", "stuffing"]) expect(f).toContain(id);
  });
  it("audyt jest ten sam na żywo i w ocenie", () => {
    const s = contentScenario("seo-page")!;
    expect(auditPage(s.reference.page!).every((i) => i.score === 1)).toBe(true);
    expect(auditArticle(contentScenario("seo-article")!.reference.article!).every((i) => i.score === 1)).toBe(true);
  });
});
