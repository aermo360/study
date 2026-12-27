/** Drobne punkty audytu 12.2026 (D10–D14): listy z czatu AI, wzorce adresu i wezwań, bełkot w polach, limity. */
import { describe, expect, it } from "vitest";
import { meaningful, parse, stats } from "./analyze";
import { auditArticle, auditPage } from "./audit";
import { gradeDoc } from "./grade";
import type { ContentDoc } from "./model";
import { URL_RE } from "./pomelli";
import { contentScenario } from "./registry";
import { docProblem, parseDoc } from "./schema";

const ref = (id: string) => structuredClone(contentScenario(id)!.reference) as ContentDoc;
const page = (id: string, edit: (p: NonNullable<ContentDoc["page"]>) => void) => {
  const p = ref("seo-page").page!;
  edit(p);
  return auditPage(p).find((i) => i.id === id)!.score;
};
const graded = (id: string, check: string, edit: (d: ContentDoc) => void) => {
  const d = ref(id);
  edit(d);
  return gradeDoc(contentScenario(id)!, d).items.find((i) => i.id === check)!;
};

describe("listy wklejone z czatu AI", () => {
  it("puste linie między punktami nie dzielą listy", () => expect(stats("1. a\n\n2. b\n\n3. c\n\n4. d").lists).toEqual([{ kind: "ol", count: 4 }]));
  it("wcięte podpunkty i opisy należą do punktu", () => {
    const md = "1. **Umyj**\n   Letnią wodą.\n2. Nasmaruj\n   - olejem [cennik](/cennik)\n   - ściereczką\n\n   Poczekaj.\n3. Napompuj";
    expect(stats(md).lists).toEqual([{ kind: "ol", count: 3 }]);
    expect(stats(md).links[0].href).toBe("/cennik");
    expect(stats(md).bold).toBe(1);
  });
  it("akapit, nagłówek i inny rodzaj listy nadal kończą listę", () => {
    expect(parse("- a\n- b\n\nTekst.\n\n- c").map((b) => b.kind)).toEqual(["ul", "p", "ul"]);
    expect(parse("1. a\n\n- b\n\n## c\n\n- d").map((b) => b.kind)).toEqual(["ol", "ul", "h2", "ul"]);
    expect(parse("- a\n\n  ## c").map((b) => b.kind)).toEqual(["ul", "h2"]);
  });
  it("artykuł z pustymi liniami albo podpunktami ma zaliczone kroki", () => {
    for (const to of ["$1\n", "$1\n   - szczegół"]) {
      const a = ref("seo-article").article!;
      a.body = a.body.replace(/^(\d\. .*)$/gm, to);
      expect(auditArticle(a).find((i) => i.id === "steps")!.score).toBe(1);
    }
  });
});

describe("podstrona: równie dobre zapisy", () => {
  it.each(["/serwis-rowerowy-wroclaw/", "serwis-rowerowy-wroclaw", "https://szprycha.pl/serwis-rowerowy-wroclaw", "/uslugi/serwis-rowerowy-wroclaw", "/serwis-rowerow-wroclaw"])("adres %s", (x) => expect(page("slug", (p) => (p.slug = x))).toBe(1));
  it.each(["", "/serwis", "/serwis-rowerowy-wrocław", "/Serwis-Rowerowy", "/strona-glowna-serwis-oferta-1", "/a/b/serwis-rowerowy", "https://inna.pl/serwis-rowerowy"])("zły adres „%s”", (x) => expect(page("slug", (p) => (p.slug = x))).toBe(0));
  it("„Serwis i naprawa rowerów” w title i H1", () => {
    expect(page("title", (p) => (p.title = "Serwis i naprawa rowerów Wrocław | Szprycha"))).toBe(1);
    expect(page("h1", (p) => (p.body = p.body.replace(/^# .*/, "# Serwis i naprawa rowerów we Wrocławiu")))).toBe(1);
    expect(page("h1", (p) => (p.body = p.body.replace(/^# .*/, "# Witamy w sklepie z rowerami")))).toBe(0.5);
  });
  const META = "Serwis rowerowy na Krzykach: przegląd od 99 zł, naprawa w 48 h, odbiór roweru z domu.";
  it.each(["Rezerwuj termin online.", "Zapraszamy!", "Dzwoń: 71 123 45 67."])("wezwanie: %s", (x) => expect(page("meta", (p) => (p.meta = `${META} ${x}`))).toBe(1));
  it("„dzwonek” to nie wezwanie", () => expect(page("meta", (p) => (p.meta = `${META} Nowy dzwonek gratis.`))).toBeLessThan(1));
  it.each(["https://szprycha.pl/kontakt", "kontakt", "/Kontakt"])("link %s", (x) => expect(page("links", (p) => (p.body = p.body.replaceAll("(/kontakt)", `(${x})`)))).toBe(1));
  it("link do kontaktu na cudzej stronie się nie liczy", () => expect(page("links", (p) => (p.body = p.body.replaceAll("(/kontakt)", "(https://inna.pl/kontakt)")))).toBe(0.5));
  it.each(["Powstańców Śląskich 95", "ulica Powstańców Śląskich 95", "ul.Powstańców Śląskich 95"])("ulica: %s", (x) => expect(page("schema", (p) => (p.schema.street = x))).toBe(1));
  it("inny numer domu to błąd", () => expect(page("schema", (p) => (p.schema.street = "ul. Powstańców Śląskich 59"))).toBeLessThan(1));
});

describe("bełkot zamiast zdania", () => {
  it("rozpoznawanie", () => {
    for (const x of ["asdf asdf asdf asdf asdf", "a b c d e f g h", "", "....."]) expect(meaningful(x), x).toBe(false);
    for (const x of ["Szukają ceny tuż przed decyzją", "Zły kolor, poprawiłem na zielony"]) expect(meaningful(x), x).toBe(true);
  });
  it("uzasadnienie priorytetu i powtórzona fraza", () => {
    expect(graded("seo-keywords", "priorities", (d) => d.keywords!.priorities.forEach((p) => (p.why = "asdf asdf asdf asdf asdf"))).earned).toBe(7.5);
    expect(graded("seo-keywords", "priorities", (d) => (d.keywords!.priorities = Array(3).fill(d.keywords!.priorities[0]))).earned).toBe(5);
  });
  it("Pomelli: polecenie i poprawka, adres z polskimi literami", () => {
    expect(graded("c-pomelli", "prompt", (d) => (d.upload!.prompt = "a b c d e f g h")).earned).toBe(0);
    expect(graded("c-pomelli", "fix", (d) => (d.upload!.fix = "asdf asdf asdf asdf asdf asdf asdf asdf")).earned).toBe(0);
    for (const u of ["śliwka.pl", "https://www.żółw-sklep.pl/oferta", "szprycha.pl"]) expect(URL_RE.test(u), u).toBe(true);
    for (const u of ["śliwka", "nie mam strony", "http://localhost"]) expect(URL_RE.test(u), u).toBe(false);
  });
});

it("za długie pole: komunikat mówi, które skrócić", () => {
  const d = ref("seo-article");
  expect(docProblem(d)).toBeNull();
  d.article!.brief.angle = "x".repeat(1001);
  expect(parseDoc(d)).toBeNull();
  expect(docProblem(d)).toBe("Pole „Kąt” jest za długie (najwyżej 1000 znaków). Skróć tekst.");
});
