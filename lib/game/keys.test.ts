/** Klucze zadań: poprawna odpowiedź nie stoi zawsze w tym samym miejscu, a kod oceniany jest po znaczeniu (audyt 12.2026, N1–N4). */
import { describe, expect, it } from "vitest";
import { checkJsonLd, readJsonLd, runRules } from "./checks";
import { buildFeedback } from "./feedback";
import { localizeTask } from "./i18n/content";
import { judge, type AnswerPayload } from "./judge";
import { fromPublic, publicTask } from "./public";
import { SEO_TASKS } from "./seo/tasks";
import { SEO_TASKS_RU } from "./seo/i18n/ru/tasks";
import { SEO_TASKS_UK } from "./seo/i18n/uk/tasks";
import { ALL_TASKS } from "./tasks";
import type { CodeTask, Rule, Task } from "./types";

const all: Task[] = [...ALL_TASKS, ...SEO_TASKS];

describe("luki z listą", () => {
  it("poprawna opcja bywa na każdej pozycji", () => {
    let first = 0;
    let total = 0;
    for (const t of all) {
      if (t.type !== "cloze") continue;
      const p = publicTask(t);
      if (p.type !== "cloze") continue;
      t.gaps.forEach((g, i) => {
        const o = p.gaps[i].options;
        if (!o || !g.options) return;
        expect([...o].sort()).toEqual([...g.options].sort());
        total++;
        if (g.accept.includes(o[0])) first++;
      });
    }
    expect(total).toBeGreaterThan(50);
    expect(first / total).toBeGreaterThan(0.1);
    expect(first / total).toBeLessThan(0.5);
  });
});

describe("finał SEO: JSON-LD", () => {
  const boss = all.find((t) => t.type === "code" && t.rules.some((r) => r.kind === "jsonld")) as CodeTask;
  const rules = boss.rules.filter((r) => r.kind === "jsonld");
  const failed = (html: string) => rules.filter((r) => !checkJsonLd(html, r)).map((r) => r.id);
  const page = (json: string) => `<head><script type="application/ld+json">${json}</script></head>`;
  const product = { "@context": "https://schema.org", "@type": "Product", name: "Mini 20", offers: { "@type": "Offer", price: "1299", priceCurrency: "PLN" } };

  it("wzorzec przechodzi, start nie", () => {
    expect(failed(boss.solution.html)).toEqual([]);
    expect(failed(boss.starter.html)).not.toEqual([]);
  });

  it("brak przecinka to błąd, którego Google nie odczyta", () => {
    const broken = boss.solution.html.replace('"price": "1299",', '"price": "1299"');
    expect(readJsonLd(broken)).toBeNull();
    expect(failed(broken)).toContain("d-json");
  });

  it("inne poprawne zapisy: @graph, tablica ofert, cena liczbą, dodatkowe pola przed @type", () => {
    expect(failed(page(JSON.stringify({ "@context": "https://schema.org", "@graph": [product] })))).toEqual([]);
    expect(failed(page(JSON.stringify([{ ...product, offers: [{ seller: { "@type": "Organization" }, ...product.offers, price: 1299 }] }])))).toEqual([]);
    expect(failed(page(JSON.stringify({ ...product, offers: { ...product.offers, price: "12990" } })))).toEqual(["d-price"]);
  });
});

describe("box-sizing", () => {
  it("przyjmuje też popularny zapis z pseudoelementami", () => {
    const t = all.find((x) => x.type === "code" && x.rules.some((r) => r.id === "star" && r.kind === "source")) as CodeTask;
    const rule = t.rules.find((r) => r.id === "star")!;
    const ok = (css: string) => rule.kind === "source" && new RegExp(rule.pattern, "i").test(css);
    expect(ok("* { box-sizing: border-box; }")).toBe(true);
    expect(ok("*, *::before, *::after {\n  box-sizing: border-box;\n}")).toBe(true);
    expect(ok(".pudelko { box-sizing: border-box; }")).toBe(false);
  });
});


describe("numery elementów w przeglądarce", () => {
  /** Gracz widzi teksty i numery, klucz zna z treści: wybiera po tekście, tak jak w widoku zadania. */
  const answerByText = (t: Task): AnswerPayload | null => {
    const p = publicTask(t);
    if ((t.type === "quiz" || t.type === "color") && (p.type === "quiz" || p.type === "color")) return { kind: "choice", choice: p.options.find((o) => o.text === t.options[t.answer])!.id };
    if (t.type === "match" && p.type === "match") return { kind: "order", order: t.pairs.map((x) => p.right.find((r) => r.text === x.right)!.id) };
    if (t.type === "order" && p.type === "order") return { kind: "order", order: t.lines.map((x) => p.lines.find((r) => r.text === x)!.id) };
    if (t.type === "hotspot" && p.type === "hotspot") {
      const order = [...t.page.html.matchAll(/data-hs="([^"]+)"/g)].map((m) => m[1]);
      const shown = [...p.page.html.matchAll(/data-hs="([^"]+)"/g)].map((m) => m[1]);
      return { kind: "picks", picks: Object.keys(t.spots).map((s) => shown[order.indexOf(s)]) };
    }
    return null;
  };
  const languages: [string, Task[]][] = [
    ["pl", all],
    ["uk", SEO_TASKS.map((t) => localizeTask(t, SEO_TASKS_UK[t.id]))],
    ["ru", SEO_TASKS.map((t) => localizeTask(t, SEO_TASKS_RU[t.id]))],
  ];

  it.each(languages)("poprawna odpowiedź przechodzi w każdym zadaniu (%s)", (_lang, tasks) => {
    let n = 0;
    for (const t of tasks) {
      const sent = answerByText(t);
      if (!sent) continue;
      n++;
      const p = fromPublic(t, sent);
      expect(p && judge(t, p).correct, t.id).toBe(true);
    }
    expect(n).toBeGreaterThan(50);
  });

  it("żaden stały numer nie jest kluczem, a kolejność numerów nie zdradza rozwiązania", () => {
    const hits = new Map<number, number>();
    let quizzes = 0;
    for (const t of all) {
      const sent = answerByText(t);
      if (sent?.kind === "choice") {
        quizzes++;
        hits.set(sent.choice, (hits.get(sent.choice) ?? 0) + 1);
      }
      if (sent?.kind === "order") expect(sent.order, t.id).not.toEqual([...sent.order].sort((a, b) => a - b));
    }
    expect(Math.max(...hits.values()) / quizzes).toBeLessThan(0.5);
  });

  it("numery z poprzedniej wersji (0, 1, 2…) i nazwy z treści są odrzucane bez oceny", () => {
    for (const t of all) {
      if (t.type === "quiz" || t.type === "color") expect(fromPublic(t, { kind: "choice", choice: t.answer }), t.id).toBeNull();
      if (t.type === "match") expect(fromPublic(t, { kind: "order", order: t.pairs.map((_, i) => i) }), t.id).toBeNull();
      if (t.type === "order") expect(fromPublic(t, { kind: "order", order: t.lines.map((_, i) => i) }), t.id).toBeNull();
      if (t.type === "hotspot") {
        expect(fromPublic(t, { kind: "picks", picks: Object.keys(t.spots) }), t.id).toBeNull();
        const names = [...Object.keys(t.spots), ...Object.keys(t.decoys)];
        const p = publicTask(t);
        for (const name of names) expect(p.type === "hotspot" && p.page.html.includes(`data-hs="${name}"`), t.id).toBe(false);
      }
    }
  });

  it("informacja zwrotna wskazuje poprawną opcję numerem, który zna przeglądarka", () => {
    const ctx = { finished: true, attempts: 1, points: 0, streak: 0, card: null, rematchScheduled: false, solutionShown: false };
    for (const t of all) {
      const p = publicTask(t);
      const r = buildFeedback(t, { correct: false }, ctx).reveal;
      if ((t.type === "quiz" || t.type === "color") && (p.type === "quiz" || p.type === "color") && r?.type === "choice") expect(p.options.find((o) => o.id === r.answerId)?.text, t.id).toBe(r.options[r.answer]);
      if (p.type === "hotspot" && r?.type === "spots") expect(r.spots.map((s) => s.id).sort(), t.id).toEqual([...p.candidates].sort());
    }
  });
});

describe("audyt i szukanie błędów: pierwsza próba bez podpowiedzi", () => {
  const ctx = { finished: false, points: 0, streak: 0, card: null, rematchScheduled: false, solutionShown: false };
  it("złe kliknięcia są pokazane dopiero po drugiej próbie", () => {
    const spot = all.find((t) => t.type === "spot")!;
    const hot = all.find((t) => t.type === "hotspot")!;
    const line = spot.type === "spot" ? spot.lines.findIndex((_, i) => !(i in spot.bugs)) : 0;
    const decoy = hot.type === "hotspot" ? Object.keys(hot.decoys)[0] : "";
    for (const [t, pick] of [[spot, String(line)], [hot, decoy]] as const) {
      const v = judge(t, { kind: "picks", picks: [pick] });
      expect(buildFeedback(t, v, { ...ctx, attempts: 1 }), t.id).toMatchObject({ why: [] });
      expect(buildFeedback(t, v, { ...ctx, attempts: 1 }).wrong, t.id).toBeUndefined();
      const second = buildFeedback(t, v, { ...ctx, attempts: 2 });
      expect(second.why, t.id).toHaveLength(1);
      expect(second.wrong, t.id).toHaveLength(1);
      if (t.type === "hotspot") expect((publicTask(t) as { candidates: string[] }).candidates).toContain(second.wrong![0]);
    }
  });
});

describe("fakt czy fejk: klikanie w jedną stronę", () => {
  it("nie daje punktów w żadnym zadaniu, a uczciwy wynik liczy się jak dotąd", () => {
    for (const t of all) {
      if (t.type !== "swipe") continue;
      for (const side of [true, false]) {
        const v = judge(t, { kind: "swipe", answers: t.statements.map(() => side) });
        expect(v, t.id).toMatchObject({ correct: false, fraction: 0, oneSided: true });
      }
      const oneMiss = judge(t, { kind: "swipe", answers: t.statements.map((s, i) => (i === 0 ? !s.fact : s.fact)) });
      expect(oneMiss.fraction, t.id).toBeCloseTo((t.statements.length - 1) / t.statements.length);
      // Skończył się czas po dwóch odpowiedziach: to nie klikanie w ciemno.
      const slow = judge(t, { kind: "swipe", answers: t.statements.map((_, i) => (i < 2 ? true : null)) });
      expect(slow.oneSided, t.id).toBeUndefined();
    }
  });
});

describe("reguły kodu: inne poprawne zapisy i obejścia", () => {
  const ruleOf = (task: string, id: string) => (all.find((t) => t.id === task) as CodeTask).rules.find((r) => r.id === id)!;
  const source = (task: string, id: string, code: string) => {
    const rule = ruleOf(task, id);
    const doc = {} as Document;
    return runRules([rule], new Map([[rule.width ?? 640, doc]]), { html: code, css: code })[0].ok;
  };
  /** Dokument z samą listą elementów: tyle potrzebują reguły liczące teksty i atrybuty. */
  const page = (...els: { text?: string; attrs?: Record<string, string> }[]) => {
    const list = els.map((e) => ({ textContent: e.text ?? "", getAttribute: (k: string) => e.attrs?.[k] ?? null }));
    return { querySelectorAll: () => list, querySelector: () => list[0] ?? null } as unknown as Document;
  };
  const check = (rule: Rule, doc: Document) => runRules([rule], new Map([[rule.width ?? 640, doc]]), { html: "", css: "" })[0].ok;

  it("puste elementy nie spełniają minimum, ale liczą się do maksimum", () => {
    const full = [{ text: "mąka" }, { text: "mleko" }, { text: "jajka" }];
    for (const [task, id] of [["w1-code-przepis", "li"], ["w1-code-kawiarnia", "menu-list"], ["w2-code-tabela", "th"], ["boss-zupa-z-divow", "s-nav"]]) {
      expect(check(ruleOf(task, id), page(...full)), task).toBe(true);
      expect(check(ruleOf(task, id), page({}, { text: " \n " }, {})), task).toBe(false);
    }
    expect(check(ruleOf("w2-code-tabela", "th"), page(...full, {})), "pusty czwarty nagłówek").toBe(false);
    expect(check(ruleOf("w1-code-kawiarnia", "strong"), page({}))).toBe(false);
    expect(check(ruleOf("boss-zupa-z-divow", "s-footer"), page({}))).toBe(false);
  });

  it("hover: lista selektorów, zagnieżdżenie i hex tak; komentarz, pusta reguła i ten sam kolor nie", () => {
    const menu = (css: string) => source("w3-code-menu", "hover", css);
    expect(menu("nav a:hover, nav a:focus { color: rgb(17, 24, 39); }")).toBe(true);
    expect(menu("nav a { color: red; &:hover { background: white; color:#111827 } }")).toBe(true);
    expect(menu("/* nav a:hover { color: rgb(17, 24, 39); } */")).toBe(false);
    expect(menu("nav a:hover { }")).toBe(false);
    expect(menu("nav a:hover { color: rgb(124, 58, 237); }")).toBe(false);
    expect(menu("nav a:hover { background-color: rgb(17, 24, 39); }")).toBe(false);
    const button = (css: string) => source("w4-code-przycisk", "hover", css);
    expect(button(".przycisk:hover, .przycisk:focus { background-color: navy; }")).toBe(true);
    expect(button(".przycisk { &:hover { background: navy } }")).toBe(true);
    expect(button(".przycisk:hover { background: rgb(31, 111, 92); }")).toBe(false);
  });

  it("link bez cudzysłowu i z ./, próg 600px w różnych zapisach", () => {
    for (const href of ['"hobby.html"', "'./hobby.html'", "hobby.html"]) expect(source("w2-code-linki", "hobby", `<a href=${href}>moje hobby</a>`), href).toBe(true);
    expect(source("w2-code-linki", "hobby", '<a href="hobby.htm">moje hobby</a>')).toBe(false);
    for (const q of ["(max-width: 600px)", "(width <= 600px)", "(600px >= width)", "(max-width:599.98px)"]) expect(source("w5-code-telefon", "media", `@media ${q} { a { color: red } }`), q).toBe(true);
    expect(source("w5-code-telefon", "media", "@media (max-width: 800px) { a { color: red } }")).toBe(false);
  });

  it("złamana linia w title i opisie to spacja, a nazwa pliku nie jest opisem zdjęcia", () => {
    const { html } = (all.find((t) => t.id === "s3-code-head") as CodeTask).solution;
    const title = /<title>(.*)<\/title>/.exec(html)![1];
    const text = /name="description" content="([^"]*)"/.exec(html)![1];
    expect(check(ruleOf("s3-code-head", "title-len"), page({ text: title.replace(" – ", "\n    – ") }))).toBe(true);
    expect(check(ruleOf("s3-code-head", "desc-len"), page({ attrs: { content: text.replace(". ", ".\n      ") } }))).toBe(true);
    for (const [task, id] of [["w6-code-obraz", "alt"], ["boss-zupa-z-divow", "s-alt"], ["s6-boss-czarny-kapelusz", "o-alt"]]) {
      expect(check(ruleOf(task, id), page({ attrs: { alt: "Niebieski rower dziecięcy, widok z boku" } })), task).toBe(true);
      expect(check(ruleOf(task, id), page({ attrs: { alt: "rower-bluza-scena.jpg" } })), task).toBe(false);
    }
    expect(check(ruleOf("s6-boss-czarny-kapelusz", "o-alt"), page({ attrs: { alt: "rower" } }))).toBe(false);
  });

  it("noindex: także none, googlebot i wielkie litery; hreflang z regionem", () => {
    for (const [task, id] of [["s4-code-indeks", "noindex"], ["s6-boss-czarny-kapelusz", "i-noindex"]]) {
      const rule = ruleOf(task, id);
      const sel = rule.kind === "absent" ? rule.sel : "";
      for (const part of ['[name="robots" i]', '[name="googlebot" i]', '[content*="noindex" i]', '[content="none" i]']) expect(sel, task).toContain(part);
      expect(sel, "max-image-preview:none nie blokuje indeksowania").not.toContain('[content*="none"');
    }
    const pl = ruleOf("s4-code-hreflang", "pl");
    expect(pl.kind === "attr" && pl.sel).toContain('[hreflang="pl-pl" i]');
  });
});
