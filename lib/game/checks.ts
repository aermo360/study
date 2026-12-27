/**
 * Sprawdzanie zadań z kodem w przeglądarce: reguły (lib/game/types.ts → Rule) liczone na dokumencie
 * z ramki podglądu (components/game/GameFrame.tsx, `sandbox="allow-same-origin"` bez skryptów).
 * Ta sama funkcja działa na stronie kontrolnej banku zadań (/panel/gra/sprawdz).
 */
import type { Lang } from "./i18n";
import { tr } from "./i18n/ui";
import type { Rule } from "./types";

export const DEFAULT_WIDTH = 640;

export type CheckResult = { id: string; ok: boolean; message?: string };

export function fill(template: string, actual: string): string {
  return template.replaceAll("{actual}", actual);
}

/** Wartość stylu do porównań: bez nadmiarowych spacji, małe litery. */
export function normCss(value: string): string {
  return value.trim().replace(/\s+/g, " ").replace(/\s*,\s*/g, ", ").toLowerCase();
}

/** Szerokości ramek potrzebne regułom (zawsze co najmniej domyślna). */
export function widthsFor(rules: Rule[], extra: number[] = []): number[] {
  return [...new Set([...extra, ...rules.map((r) => r.width ?? DEFAULT_WIDTH)])].sort((a, b) => a - b);
}

/** Tekst tak, jak go widać: złamanie linii i wcięcie w kodzie to jedna spacja. */
export function clean(text: string | null | undefined): string {
  return (text ?? "").replace(/\s+/g, " ").trim();
}

/** Kod bez komentarzy: reguła wpisana w komentarzu nie działa, więc się nie liczy. */
export function withoutComments(lang: "html" | "css", code: string): string {
  return lang === "html" ? code.replace(/<!--[\s\S]*?-->/g, "") : code.replace(/\/\*[\s\S]*?\*\//g, "");
}

function all(doc: Document, sel: string): Element[] {
  return Array.from(doc.querySelectorAll(sel));
}

function styleOf(doc: Document, el: Element, prop: string): string {
  const win = doc.defaultView;
  return win ? win.getComputedStyle(el).getPropertyValue(prop) : "";
}

type Json = Record<string, unknown>;

/** Bloki JSON-LD ze źródła; null, gdy któregoś nie da się odczytać (Google pomija taki blok w całości). */
export function readJsonLd(html: string): Json[] | null {
  const out: Json[] = [];
  const add = (x: unknown) => {
    if (Array.isArray(x)) x.forEach(add);
    else if (x && typeof x === "object") {
      out.push(x as Json);
      add((x as Json)["@graph"]);
    }
  };
  const live = html.replace(/<!--[\s\S]*?-->/g, "");
  for (const m of live.matchAll(/<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      add(JSON.parse(m[1]));
    } catch {
      return null;
    }
  }
  return out;
}

const isType = (o: Json, type: string) => [o["@type"]].flat().some((t) => typeof t === "string" && t.replace(/^https?:\/\/schema\.org\//, "") === type);

export function checkJsonLd(html: string, rule: { type?: string; path?: string; pattern?: string }): boolean {
  const blocks = readJsonLd(html);
  if (!blocks) return false;
  if (!rule.type) return blocks.length > 0;
  const found = blocks.filter((b) => isType(b, rule.type!));
  if (!rule.path) return found.length > 0;
  const values = rule.path.split(".").reduce<unknown[]>((xs, key) => xs.flatMap((x) => (x && typeof x === "object" ? [(x as Json)[key]].flat() : [])), found);
  return values.some((v) => (typeof v === "string" || typeof v === "number") && new RegExp(rule.pattern ?? ".").test(String(v)));
}

function evaluate(rule: Rule, doc: Document, source: { html: string; css: string }, lang: Lang): { ok: boolean; actual: string } {
  switch (rule.kind) {
    case "exists": {
      const n = all(doc, rule.sel).length;
      return { ok: n > 0, actual: String(n) };
    }
    case "absent": {
      const n = all(doc, rule.sel).length;
      return { ok: n === 0, actual: String(n) };
    }
    case "count": {
      const els = all(doc, rule.sel);
      // `filled`: puste elementy nie spełniają minimum, ale do maksimum się liczą.
      const n = rule.filled ? els.filter((el) => clean(el.textContent)).length : els.length;
      if (n < (rule.min ?? 0)) return { ok: false, actual: String(n) };
      return { ok: els.length <= (rule.max ?? Infinity), actual: String(els.length) };
    }
    case "attr": {
      const els = all(doc, rule.sel);
      if (!els.length) return { ok: false, actual: tr(lang, "brak elementu") };
      const re = rule.pattern ? new RegExp(rule.pattern, "i") : null;
      for (const el of els) {
        const raw = el.getAttribute(rule.attr);
        const v = raw === null ? null : clean(raw);
        if (v === null) return { ok: false, actual: tr(lang, "brak atrybutu") };
        if (re ? !re.test(v) : v === "") return { ok: false, actual: v === "" ? tr(lang, "pusty") : `"${v}"` };
      }
      return { ok: true, actual: "" };
    }
    case "text": {
      const el = doc.querySelector(rule.sel);
      const t = clean(el?.textContent);
      return { ok: !!el && new RegExp(rule.pattern, "i").test(t), actual: el ? `"${t.slice(0, 40)}"` : tr(lang, "brak elementu") };
    }
    case "style": {
      const els = all(doc, rule.sel);
      if (!els.length) return { ok: false, actual: tr(lang, "brak elementu") };
      for (const el of els) {
        const raw = styleOf(doc, el, rule.prop);
        const v = normCss(raw);
        let ok = true;
        if (rule.equals !== undefined) ok &&= v === normCss(rule.equals);
        if (rule.oneOf) ok &&= rule.oneOf.map(normCss).includes(v);
        if (rule.not !== undefined) ok &&= v !== normCss(rule.not);
        if (rule.approx !== undefined) ok &&= Math.abs(parseFloat(v) - rule.approx) <= (rule.tolerance ?? 1);
        if (!ok) return { ok: false, actual: raw.trim() || tr(lang, "brak") };
      }
      return { ok: true, actual: "" };
    }
    case "layout": {
      const a = doc.querySelector(rule.a)?.getBoundingClientRect();
      const b = doc.querySelector(rule.b)?.getBoundingClientRect();
      const box = doc.querySelector(rule.a)?.parentElement?.getBoundingClientRect();
      if (!a || !b) return { ok: false, actual: tr(lang, "brak elementu") };
      const ok = {
        leftOf: a.right <= b.left + 1,
        above: a.bottom <= b.top + 1,
        sameTop: Math.abs(a.top - b.top) <= 2,
        sameLeft: Math.abs(a.left - b.left) <= 2,
        sameWidth: Math.abs(a.width - b.width) <= 2,
        // Dwa elementy rozsunięte do brzegów wspólnego rodzica (z zapasem na jego padding), niezależnie od sposobu.
        edges: !!box && a.left - box.left <= 48 && box.right - b.right <= 48,
      }[rule.relation];
      return { ok, actual: `${Math.round(a.left)},${Math.round(a.top)} / ${Math.round(b.left)},${Math.round(b.top)}` };
    }
    case "source": {
      const hit = new RegExp(rule.pattern, rule.flags ?? "i").test(withoutComments(rule.in, source[rule.in]));
      return { ok: rule.negate ? !hit : hit, actual: "" };
    }
    case "jsonld":
      return { ok: checkJsonLd(source.html, rule), actual: "" };
  }
}

/**
 * Wynik każdej reguły. `docs`: dokument ramki dla każdej szerokości z `widthsFor`.
 * `lang`: język komunikatów (teksty `fail` reguł przychodzą już przetłumaczone z serwera).
 */
export function runRules(rules: Rule[], docs: Map<number, Document>, source: { html: string; css: string }, lang: Lang = "pl"): CheckResult[] {
  return rules.map((rule) => {
    const doc = docs.get(rule.width ?? DEFAULT_WIDTH) ?? docs.values().next().value;
    if (!doc) return { id: rule.id, ok: false, message: tr(lang, "Podgląd jeszcze się wczytuje.") };
    try {
      const { ok, actual } = evaluate(rule, doc, source, lang);
      return ok ? { id: rule.id, ok } : { id: rule.id, ok, message: fill(rule.fail, actual) };
    } catch {
      return { id: rule.id, ok: false, message: tr(lang, "Coś tu się nie parsuje. Sprawdź nawiasy i średniki.") };
    }
  });
}

/** Indeksy elementów w kolejności dokumentu (jak w lib/game/public.ts → extractTargets). */
function indexesOf(doc: Document, hit: Element[]): number[] {
  const everything = Array.from(doc.body.querySelectorAll("*"));
  return hit.map((el) => everything.indexOf(el)).filter((i) => i >= 0);
}

export type SelectorResult = { ok: boolean; hit: number[]; message: string };

export function checkSelector(doc: Document, selector: string, targets: number[], forbid: string[], lang: Lang = "pl"): SelectorResult {
  const sel = selector.trim();
  if (!sel) return { ok: false, hit: [], message: tr(lang, "Wpisz selektor, np. `.cena` albo `nav a`.") };
  const banned = forbid.find((f) => sel.includes(f));
  if (banned) return { ok: false, hit: [], message: tr(lang, "Tym razem bez `{banned}`. Spróbuj inaczej.", { banned }) };
  let hit: number[];
  try {
    hit = indexesOf(doc, Array.from(doc.body.querySelectorAll(sel)));
  } catch {
    return { ok: false, hit: [], message: tr(lang, "Przeglądarka nie rozumie tego selektora. Literówka?") };
  }
  const good = hit.filter((i) => targets.includes(i)).length;
  const extra = hit.length - good;
  if (good === targets.length && extra === 0) return { ok: true, hit, message: tr(lang, "Trafione co do piksela.") };
  const vars = { good, total: targets.length, extra };
  const message = extra ? tr(lang, "Trafiasz {good} z {total} celów i {extra} niewinnych elementów.", vars) : tr(lang, "Trafiasz {good} z {total} celów.", vars);
  return { ok: false, hit, message };
}
