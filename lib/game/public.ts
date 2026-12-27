/**
 * Wersja zadania wysyłana do przeglądarki przed odpowiedzią: bez klucza, wyjaśnień i rozwiązań.
 * Kolejność elementów do ułożenia jest tasowana deterministycznie (odświeżenie strony daje to samo).
 */
import type { AnswerPayload } from "./judge";
import type { Rule, Snippet, Task, WorldId } from "./types";

type PublicBase = {
  id: string;
  world: WorldId;
  difficulty: 1 | 2 | 3;
  prompt: string;
  concepts: string[];
  preview?: Snippet;
  isCode: boolean;
};

export type PublicTask = PublicBase &
  (
    | { type: "quiz"; options: { id: number; text: string }[] }
    | { type: "color"; mode: "swatch-to-code" | "code-to-swatch"; color: string; options: { id: number; text: string }[] }
    | { type: "duel"; html: string; a: string; b: string }
    | { type: "swipe"; seconds: number; statements: string[] }
    | { type: "match"; left: string[]; right: { id: number; text: string }[] }
    | { type: "order"; lines: { id: number; text: string }[] }
    | { type: "cloze"; code: string; gaps: { options?: string[] }[] }
    | { type: "spot"; lines: string[] }
    | { type: "numeric"; unit: string }
    | { type: "rebus"; emoji: string }
    | { type: "hotspot"; page: Snippet; candidates: string[] }
    | {
        type: "code";
        variant: "fix" | "mimic" | "flex" | "responsive";
        edit: "html" | "css" | "both";
        starter: Snippet;
        rules: Rule[];
        widths: number[];
        /** Cel do odwzorowania. Uwaga: to render rozwiązania, więc dociekliwy student znajdzie CSS w sieci; na zajęciach to akceptujemy. */
        target?: Snippet;
      }
    | { type: "selector"; html: string; css?: string; targets: number[]; forbid: string[] }
  );

function seedOf(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Tasowanie Fishera–Yatesa z ziarnem; nigdy nie zwraca kolejności wyjściowej (dla n ≥ 2). */
export function shuffled<T>(items: T[], seed: string): T[] {
  const out = [...items];
  let s = seedOf(seed) || 1;
  const rand = () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  if (out.length >= 2 && out.every((x, i) => x === items[i])) out.push(out.shift()!);
  return out;
}

/**
 * Selektor-snajper: cele są oznaczone w HTML atrybutem `data-t`. Zwraca HTML bez znaczników
 * i numery celów w kolejności dokumentu (indeks w `body.querySelectorAll("*")`).
 * Działa na prostym HTML pisanym w treści zadania (bez tabel, w których parser dokłada <tbody>).
 */
export function extractTargets(html: string): { html: string; targets: number[] } {
  const targets: number[] = [];
  let index = -1;
  const out = html.replace(/<([a-z][a-z0-9-]*)(\s[^<>]*)?>/gi, (_m, tag: string, attrs = "") => {
    index++;
    if (/\sdata-t(?=[\s=>]|$)/.test(attrs)) {
      targets.push(index);
      attrs = attrs.replace(/\sdata-t(="[^"]*")?/, "");
    }
    return `<${tag}${attrs}>`;
  });
  return { html: out, targets };
}

/** Kolejność z ziarna bez zakazu kolejności wyjściowej: przy dwóch opcjach poprawna nie może być „zawsze druga”. */
function byHash(items: string[], seed: string): string[] {
  return items.map((x) => ({ x, h: seedOf(`${seed}:${x}`) })).sort((a, b) => a.h - b.h || (a.x < b.x ? -1 : 1)).map((o) => o.x);
}

/**
 * Numery elementów wysyłane do przeglądarki: 100 + miejsce na ekranie. Numer z treści zdradzałby klucz
 * (poprawna opcja ma tam zwykle 0, a w parach i kolejności numer to właściwe miejsce).
 */
const FIRST_ID = 100;

/** Numery z treści w kolejności wyświetlania; null, gdy zadanie nie ma numerowanych elementów. */
function shownOrder(task: Task): number[] | null {
  const n = task.type === "quiz" || task.type === "color" ? task.options.length : task.type === "match" ? task.pairs.length : task.type === "order" ? task.lines.length : 0;
  return n ? shuffled(Array.from({ length: n }, (_, i) => i), task.id) : null;
}

const withIds = (task: Task, texts: string[]) => shownOrder(task)!.map((index, place) => ({ id: FIRST_ID + place, text: texts[index] }));

/** Nazwy elementów makiety z treści (np. „link-ok”) w kolejności dokumentu; w przeglądarce to h1, h2… */
const hotspotNames = (task: Extract<Task, { type: "hotspot" }>) => [...task.page.html.matchAll(/data-hs="([^"]+)"/g)].map((m) => m[1]);

/** Numer z treści → numer w przeglądarce (do pokazania poprawnej odpowiedzi). */
export function publicId(task: Task, index: number): number {
  return FIRST_ID + (shownOrder(task)?.indexOf(index) ?? 0);
}

export function publicSpot(task: Extract<Task, { type: "hotspot" }>, name: string): string {
  return `h${hotspotNames(task).indexOf(name) + 1}`;
}

/** Odpowiedź z przeglądarki → numery i nazwy z treści. Null: numery spoza tego zadania, np. ze strony otwartej przed aktualizacją. */
export function fromPublic(task: Task, p: AnswerPayload): AnswerPayload | null {
  if (p.kind === "picks" && task.type === "hotspot") {
    const names = hotspotNames(task);
    const picks = p.picks.map((id) => names[/^h\d+$/.test(id) ? Number(id.slice(1)) - 1 : -1]);
    return picks.includes(undefined as never) ? null : { ...p, picks };
  }
  const shown = shownOrder(task);
  if (!shown || (p.kind !== "choice" && p.kind !== "order")) return p;
  const ids = (p.kind === "choice" ? [p.choice] : p.order).map((id) => shown[id - FIRST_ID]);
  if (ids.includes(undefined as never)) return null;
  return p.kind === "choice" ? { ...p, choice: ids[0] } : { ...p, order: ids };
}

export function publicTask(task: Task): PublicTask {
  const base: PublicBase = {
    id: task.id,
    world: task.world,
    difficulty: task.difficulty,
    prompt: task.prompt,
    concepts: task.concepts,
    preview: task.preview,
    isCode: task.type === "code" || task.type === "selector",
  };
  switch (task.type) {
    // Opcje tasowane: w treści poprawna bywa pierwsza, a gracz nie może zgadywać z pozycji ani z numeru.
    case "quiz":
      return { ...base, type: "quiz", options: withIds(task, task.options) };
    case "color":
      return { ...base, type: "color", mode: task.mode, color: task.color, options: withIds(task, task.options) };
    case "duel":
      return { ...base, type: "duel", html: task.html, a: task.a, b: task.b };
    case "swipe":
      return { ...base, type: "swipe", seconds: task.seconds, statements: task.statements.map((s) => s.text) };
    case "match":
      return {
        ...base,
        type: "match",
        left: task.pairs.map((p) => p.left),
        right: withIds(task, task.pairs.map((p) => p.right)),
      };
    case "order":
      return { ...base, type: "order", lines: withIds(task, task.lines) };
    case "cloze":
      return { ...base, type: "cloze", code: task.code, gaps: task.gaps.map((g, i) => ({ options: g.options && byHash(g.options, `${task.id}:${i}`) })) };
    case "spot":
      return { ...base, type: "spot", lines: task.lines };
    case "numeric":
      return { ...base, type: "numeric", unit: task.unit };
    case "rebus":
      return { ...base, type: "rebus", emoji: task.emoji };
    case "hotspot":
      return {
        ...base,
        type: "hotspot",
        page: { ...task.page, html: task.page.html.replace(/data-hs="([^"]+)"/g, (_m, name: string) => `data-hs="${publicSpot(task, name)}"`) },
        candidates: hotspotNames(task).map((name) => publicSpot(task, name)),
      };
    case "code":
      return {
        ...base,
        type: "code",
        variant: task.variant,
        edit: task.edit,
        starter: task.starter,
        rules: task.rules,
        widths: task.widths ?? [640],
        target: task.showTarget ? task.solution : undefined,
      };
    case "selector": {
      const { html, targets } = extractTargets(task.html);
      return { ...base, type: "selector", html, css: task.css, targets, forbid: task.forbid ?? [] };
    }
  }
}
