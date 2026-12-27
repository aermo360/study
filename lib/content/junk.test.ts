/** Bezsensowna treść nie dostaje 100% (audyt 12.2026, H1). */
import { describe, expect, it } from "vitest";
import { auditArticle, auditPage, auditScore } from "./audit";
import type { ContentDoc } from "./model";
import { contentScenario } from "./registry";

const ref = (id: string) => structuredClone(contentScenario(id)!.reference) as ContentDoc;
const page = (edit: (p: NonNullable<ContentDoc["page"]>) => void) => {
  const p = ref("seo-page").page!;
  edit(p);
  return auditPage(p);
};
const score = (items: ReturnType<typeof auditPage>, id: string) => items.find((i) => i.id === id)!.score;

describe("audyt podstrony", () => {
  it("wzorzec 100%, a punkty sumują się do 100", () => {
    const items = page(() => {});
    expect(auditScore(items)).toBe(100);
    expect(items.reduce((a, i) => a + i.points, 0)).toBe(100);
  });

  it("inne miasto i zmyślona cena kosztują", () => {
    expect(score(page((p) => (p.title = "Serwis rowerowy Szprycha Kraków")), "facts")).toBeLessThan(0.5);
    expect(score(page((p) => (p.body = p.body.replaceAll("99 zł", "19 zł"))), "facts")).toBeLessThan(0.5);
    expect(score(page((p) => (p.schema.city = "Kraków")), "schema")).toBeLessThan(1);
  });

  it("odmieniana fraza w każdym zdaniu to nadal upychanie", () => {
    const body = "# Serwis rowerowy we Wrocławiu\n\n" + "Nasz serwis rowerowy jest najlepszym serwisem rowerowym. ".repeat(3) + "\n\nW serwisie rowerowym czeka serwis rowerowy z pasją.";
    expect(score(page((p) => (p.body = body)), "stuffing")).toBe(0);
  });

  it("szkielet bez treści", () => {
    const items = page((p) => (p.body = "# serwis rowerowy\n## a\n## b\n## c\nx.\n- a\n- b\n- c\n\n[a](/cennik) [b](/kontakt)\n\n![a b c](x)"));
    expect(score(items, "facts")).toBe(0);
    expect(auditScore(items)).toBeLessThanOrEqual(90);
  });
});

describe("audyt artykułu", () => {
  it("lista haseł i powtarzane zdanie zamiast tekstu", () => {
    const a = ref("seo-article").article!;
    expect(auditScore(auditArticle(a))).toBe(100);
    a.body = `# a\n\n## b\n\n## c\n\n## d\n\n## e\n\nautor w naszym serwisie 2026\n\n1. mycie\n2. smar\n3. sól\n4. piwnica\n5. opony\n6. lampki\n7. hamulce\n8. błotniki\n9. przegląd\n\n[x](/kontakt) [y](/cennik)\n\n${"Ala ma kota. Ala ma kota.\n\n".repeat(80)}`;
    const items = auditArticle(a);
    expect(score(items, "coverage")).toBeLessThan(0.3);
    expect(score(items, "length")).toBe(0);
    expect(auditScore(items)).toBeLessThanOrEqual(70);
  });
});
