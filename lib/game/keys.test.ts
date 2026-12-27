/** Klucze zadań: poprawna odpowiedź nie stoi zawsze w tym samym miejscu, a kod oceniany jest po znaczeniu (audyt 12.2026, N1–N4). */
import { describe, expect, it } from "vitest";
import { checkJsonLd, readJsonLd } from "./checks";
import { publicTask } from "./public";
import { SEO_TASKS } from "./seo/tasks";
import { ALL_TASKS } from "./tasks";
import type { CodeTask, Task } from "./types";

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

