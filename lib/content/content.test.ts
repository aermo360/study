import { describe, expect, it } from "vitest";
import { density, parse, pixelWidth, sentences, stats, syllables, truncate } from "./analyze";
import { auditArticle, auditPage } from "./audit";
import { gradeDoc } from "./grade";
import { answerKey, itemFields, type ContentDoc } from "./model";
import { publicContentScenario } from "./scenarios";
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

describe("zadania na kartach", () => {
  const cards = allContent().filter((s) => s.kind === "decide");
  it("każda karta ma odpowiedź we wzorcu (też w połączonym zadaniu z bloku 4)", () => {
    expect(cards.map((s) => s.id)).toContain("c-lokalnie");
    for (const s of cards) {
      const keys = Object.keys(s.reference.decide!.answers);
      const fields = s.decide!.flatMap((sec) => sec.items.flatMap((i) => itemFields(sec, i).map((f) => answerKey(i.id, f.id))));
      expect(keys.sort(), s.id).toEqual(fields.sort());
      // każda odpowiedź wzorca jest jedną z opcji karty
      for (const sec of s.decide!) for (const i of sec.items) for (const f of itemFields(sec, i)) expect(f.options.map((o) => o.value), `${s.id}/${i.id}`).toContain(s.reference.decide!.answers[answerKey(i.id, f.id)]);
    }
  });
  it("publiczna wersja nie zdradza klucza", () => {
    for (const s of cards) {
      const p = publicContentScenario(s);
      expect(p).not.toHaveProperty("reference");
      expect(p).not.toHaveProperty("checks");
      expect(p).not.toHaveProperty("accepted");
      const pub = JSON.stringify(p);
      expect(pub).not.toContain('"hints"');
      expect(pub).not.toContain('"key"');
    }
  });
  it("błędna karta obniża wynik i podpowiedź ją wskazuje", () => {
    const s = contentScenario("c-zmot")!;
    const d = clone(s.reference);
    d.decide!.answers[answerKey("m6", "moment")] = "zmot";
    const g = gradeDoc(s, d);
    expect(g.pct).toBe(90);
    expect(g.items[0].fix).toContain("Przyjeżdża do Szprychy");
  });
  it("kalendarz przyjmuje 1 i 2 miesiące przed szczytem, a nie szczyt", () => {
    const s = contentScenario("c-kalendarz")!;
    const at = (m: string) => {
      const d = clone(s.reference);
      d.decide!.answers[answerKey("k1", "month")] = m;
      return gradeDoc(s, d).pct;
    };
    expect(at("9")).toBe(100);
    expect(at("10")).toBe(100);
    expect(at("11")).toBeLessThan(100);
    const k6 = clone(s.reference);
    k6.decide!.answers[answerKey("k6", "month")] = "12";
    expect(gradeDoc(s, k6).pct).toBe(100);
  });
});

describe("wyniki w Google dla podstron", () => {
  const s = () => contentScenario("seo-snippets")!;
  const cases: [string, (d: ContentDoc) => void][] = [
    ["kw", (d) => void (d.snippets!.items.cennik.title = "Cennik serwisu – przegląd roweru cena | Szprycha")],
    ["brand", (d) => void (d.snippets!.items.gravel.title = "Rower gravel – 40 modeli od 3500 zł")],
    ["fit", (d) => void (d.snippets!.items.zima.title = "Jak przygotować rower na zimę? 7 kroków od mechaników, którzy wiedzą wszystko | Szprycha")],
    ["facts", (d) => void (d.snippets!.items.ebike.meta = "Naprawiamy rowery elektryczne szybko i solidnie, z pełnym zaangażowaniem naszego zespołu. Zadzwoń albo napisz do nas.")],
    ["cta", (d) => void (d.snippets!.items.cennik.meta = "Przegląd od 99 zł, wymiana łańcucha 49 zł, naprawa w 48 h. Wycena przed naprawą, bez niespodzianek i ukrytych kosztów.")],
    ["unique", (d) => void (d.snippets!.items.kontakt.meta = d.snippets!.items.home.meta)],
  ];
  for (const [id, apply] of cases) {
    it(id, () => {
      const d = clone(s().reference);
      apply(d);
      expect(failing("seo-snippets", d)).toEqual([id]);
    });
  }
});

describe("reguły wyników w Google: naturalne polskie tytuły", () => {
  it("fraza z odmianą, interpunkcją i krótkim słowem przechodzi", async () => {
    const { keywordUpFront } = await import("./snippet-rules");
    expect(keywordUpFront("Rowery gravel – 40 modeli od 3500 zł | Szprycha", "rower gravel")).toBe(true);
    expect(keywordUpFront("Przegląd roweru – cena od 99 zł | Szprycha", "przegląd roweru cena")).toBe(true);
    expect(keywordUpFront("Naprawa rowerów elektrycznych Wrocław | Szprycha", "naprawa roweru elektrycznego wrocław")).toBe(true);
    expect(keywordUpFront("Sklep rowerowy we Wrocławiu | Szprycha", "sklep rowerowy wrocław")).toBe(true);
    expect(keywordUpFront("Serwis rowerowy na Krzykach | Szprycha", "serwis rowerowy krzyki")).toBe(true);
    expect(keywordUpFront("Jak przygotować rower do zimy | Szprycha", "jak przygotować rower na zimę")).toBe(true);
    expect(keywordUpFront("Szprycha: sklep rowerowy Wrocław", "sklep rowerowy wrocław")).toBe(true);
  });
  it("fraza daleko w tytule albo bez kluczowego słowa nie przechodzi", async () => {
    const { keywordUpFront } = await import("./snippet-rules");
    expect(keywordUpFront("Cennik serwisu – przegląd roweru cena | Szprycha", "przegląd roweru cena")).toBe(false);
    expect(keywordUpFront("Sklep", "sklep rowerowy wrocław")).toBe(false);
    expect(keywordUpFront("Serwis Szprycha", "serwis rowerowy krzyki")).toBe(false);
  });
  it("wezwanie do działania: rozkazujące formy tak, przymiotniki nie", async () => {
    const { SNIPPET_RULES, SNIPPET_PAGES } = await import("./snippet-rules");
    const cta = SNIPPET_RULES.find((r) => r.id === "cta")!;
    const t = (meta: string) => cta.test({ title: "x", meta }, SNIPPET_PAGES[0], []);
    expect(t("Rezerwuj termin online albo dzwoń.")).toBe(true);
    expect(t("Odwiedź nas na Krzykach.")).toBe(true);
    expect(t("Umów się na przegląd.")).toBe(true);
    expect(t("Sprawdzony serwis od 2012 roku.")).toBe(false);
  });
});

describe("zadania na kartach: podpowiedzi", () => {
  it("puste karty są tylko liczone, bez podpowiedzi", () => {
    const s = contentScenario("c-zmot")!;
    const g = gradeDoc(s, { decide: { answers: {} } });
    const fix = g.items[0].fix;
    expect(fix).toContain("Bez odpowiedzi: 10");
    expect(fix).not.toContain("„");
  });
});

describe("plan dnia PWr", () => {
  it("jedno ćwiczenie na blok, „Wyniki w Google” jako dodatek, cały dzień w zestawie domyślnym", async () => {
    const { CONTENT_PRESETS, CONTENT_SCENARIO_LIST } = await import("./registry");
    expect(CONTENT_SCENARIO_LIST.map((s) => [s.id, s.block, !!s.extra])).toEqual([
      ["seo-article", 1, false],
      ["c-pomelli", 1, false],
      ["seo-keywords", 2, false],
      ["seo-page", 3, false],
      ["seo-snippets", 3, true],
      ["c-lokalnie", 4, false],
    ]);
    expect(CONTENT_PRESETS[0].scenarios).toEqual(CONTENT_SCENARIO_LIST.map((s) => s.id));
  });
  it("połączone zadanie z bloku 4 ma trzy części i wzorzec daje 100%", () => {
    const s = contentScenario("c-lokalnie")!;
    expect(s.decide!.map((d) => d.id)).toEqual(["reviews", "nap", "gsc"]);
    expect(gradeDoc(s, s.reference).pct).toBe(100);
    expect(contentScenario("c-zmot")).toBeDefined();
  });
});

describe("zadanie z plikami (Pomelli)", () => {
  it("bez plików nie ma punktów za DNA i kreację, z plikami jest 100%", () => {
    const s = contentScenario("c-pomelli")!;
    const d = clone(s.reference);
    d.upload!.files = [];
    expect(failing("c-pomelli", d)).toEqual(["creative", "dna"]);
    expect(gradeDoc(s, s.reference).pct).toBe(100);
  });
  it("adres strony: domena z kropką", async () => {
    const { URL_RE } = await import("./pomelli");
    expect(URL_RE.test("szprycha.pl")).toBe(true);
    expect(URL_RE.test("https://www.sklep-rowerowy.com.pl/o-nas")).toBe(true);
    expect(URL_RE.test("szprycha")).toBe(false);
  });
  it("dokument przyjmuje tylko id plików w bezpiecznym formacie", async () => {
    const { parseDoc } = await import("./schema");
    const ok = { upload: { url: "", prompt: "", fix: "", files: [{ id: "6f1c2a8e-1b2c-4d5e-8f90-123456789abc", name: "a.jpg", kind: "dna" }] } };
    expect(parseDoc(ok)).not.toBeNull();
    expect(parseDoc({ upload: { ...ok.upload, files: [{ id: "../../etc", name: "a", kind: "dna" }] } })).toBeNull();
  });
  it("typ pliku po bajtach", async () => {
    const { imageMime, cleanName } = await import("./files");
    expect(imageMime(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(imageMime(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("image/png");
    expect(imageMime(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
    expect(cleanName("C:\\x\\<b>post.png")).toBe("bpost.png");
  });
});
