/**
 * Wersja zadania wysyłana do przeglądarki przed odpowiedzią: bez klucza, wyjaśnień i rozwiązań.
 * Kolejność elementów do ułożenia jest tasowana deterministycznie (odświeżenie strony daje to samo).
 */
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
    // Opcje tasowane: w treści poprawna bywa pierwsza, a gracz nie może zgadywać z pozycji. `id` = indeks w treści.
    case "quiz":
      return { ...base, type: "quiz", options: shuffled(task.options.map((text, id) => ({ id, text })), task.id) };
    case "color":
      return { ...base, type: "color", mode: task.mode, color: task.color, options: shuffled(task.options.map((text, id) => ({ id, text })), task.id) };
    case "duel":
      return { ...base, type: "duel", html: task.html, a: task.a, b: task.b };
    case "swipe":
      return { ...base, type: "swipe", seconds: task.seconds, statements: task.statements.map((s) => s.text) };
    case "match":
      return {
        ...base,
        type: "match",
        left: task.pairs.map((p) => p.left),
        right: shuffled(
          task.pairs.map((p, id) => ({ id, text: p.right })),
          task.id,
        ),
      };
    case "order":
      return { ...base, type: "order", lines: shuffled(task.lines.map((text, id) => ({ id, text })), task.id) };
    case "cloze":
      return { ...base, type: "cloze", code: task.code, gaps: task.gaps.map((g, i) => ({ options: g.options && byHash(g.options, `${task.id}:${i}`) })) };
    case "spot":
      return { ...base, type: "spot", lines: task.lines };
    case "numeric":
      return { ...base, type: "numeric", unit: task.unit };
    case "rebus":
      return { ...base, type: "rebus", emoji: task.emoji };
    case "hotspot":
      return { ...base, type: "hotspot", page: task.page, candidates: [...Object.keys(task.spots), ...Object.keys(task.decoys)].sort() };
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
