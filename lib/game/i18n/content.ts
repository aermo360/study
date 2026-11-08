/**
 * Nakładki tłumaczeń na treść gry: zadania (tylko serwer), światy, przypominajki i mapy (przeglądarka).
 *
 * Zasada: przekład zmienia wyłącznie tekst, nigdy klucza odpowiedzi. Odpowiedzi są sprawdzane po indeksach
 * (quiz, swipe, pary, kolejność, linie, audyt), więc listy w przekładzie muszą mieć tę samą długość i kolejność.
 * Wyjątki tekstowe (luki, rebus) dostają przekład DOPISANY do polskich odpowiedzi, a nie zamiast nich:
 * gracz, który zmieni język w trakcie zadania, nadal ma dobrą odpowiedź.
 * Kod stron w zadaniach z kodem zostaje po polsku (reguły sprawdzają jego treść); tłumaczymy polecenie,
 * podpowiedzi i komunikaty reguł.
 *
 * Nakładka niepasująca do zadania (inna długość listy, zgubione `data-hs`, inne luki) jest ignorowana
 * w tym miejscu, a test lib/game/i18n/content.test.ts ją zgłasza.
 */
import type { Primer } from "../primers";
import type { Entity, Quest, Region } from "../adventure/types";
import type { PackMeta } from "../packs/types";
import type { Snippet, Task, World } from "../types";

export type TaskTr = {
  prompt?: string;
  explain?: string;
  roasts?: string[];
  /** quiz, color */
  options?: string[];
  /** quiz, color, numeric: indeks/wartość → tekst; duel, rebus: jeden tekst. */
  whyWrong?: Record<string, string> | string;
  /** swipe (ta sama kolejność i liczba) */
  statements?: { text: string; why: string }[];
  /** match */
  pairs?: { left: string; right: string }[];
  /** order, spot */
  lines?: string[];
  /** spot: indeks linii → wyjaśnienie */
  bugs?: Record<string, string>;
  /** cloze: kod z tymi samymi lukami `[[0]]`… */
  code?: string;
  /** cloze: `accept` i `options` są dopisywane do polskich, `why` zastępuje */
  gaps?: { why?: string; options?: string[]; accept?: string[] }[];
  /** numeric */
  unit?: string;
  fallbackWhy?: string;
  /** duel */
  html?: string;
  a?: string;
  b?: string;
  /** rebus: dodatkowe akceptowane odpowiedzi */
  accept?: string[];
  /** hotspot: makieta z tymi samymi `data-hs` */
  page?: Snippet;
  spots?: Record<string, string>;
  decoys?: Record<string, string>;
  /** code, selector */
  hints?: [string, string];
  /** code: id reguły → komunikat po niezaliczeniu */
  rules?: Record<string, string>;
  preview?: Snippet;
  live?: { goodLabel?: string; badLabel?: string };
};

export type TasksTr = Record<string, TaskTr>;

/** `achievement` skrzyni to klucz osiągnięcia (nie tekst), więc go nie tłumaczymy. */
export type EntityTr = { name?: string; role?: string; lines?: string[]; taunt?: string; defeat?: string; title?: string; text?: string };
export type QuestTr = { title?: string; intro?: string[]; outro?: string[]; reward?: { title?: string } };
export type RegionTr = { name?: string; tips?: string[]; entities?: Record<string, EntityTr>; quests?: Record<string, QuestTr> };
export type PrimerTr = { facts?: string[]; example?: { code?: string } };

export type PackMetaTr = {
  name?: string;
  logo?: [string, string];
  subtitle?: string;
  worlds?: Record<number, { name?: string; tagline?: string }>;
  primers?: Record<number, PrimerTr>;
  regions?: Record<number, RegionTr>;
  teamNames?: string[];
  startMessage?: string;
  bossMessage?: string;
  typeLabels?: Partial<Record<string, string>>;
};

const sameLen = <T,>(tr: T[] | undefined, base: unknown[]): tr is T[] => Array.isArray(tr) && tr.length === base.length;
const union = (a: string[], b: string[] | undefined) => (b ? [...new Set([...a, ...b])] : a);
const placeholders = (code: string) => (code.match(/\[\[\d+\]\]/g) ?? []).sort().join(",");
export const hotspotIds = (html: string) => [...html.matchAll(/data-hs="([^"]+)"/g)].map((m) => m[1]).sort().join(",");

/** Mapa z kluczami numerycznymi/tekstowymi: przekład tylko dla kluczy, które istnieją w oryginale. */
function mergeRecord<K extends string | number>(base: Record<K, string>, tr: Record<string, string> | string | undefined): Record<K, string> {
  if (!tr || typeof tr === "string") return base;
  const out = { ...base };
  for (const k of Object.keys(base) as K[]) if (typeof tr[String(k)] === "string") out[k] = tr[String(k)];
  return out;
}

/** Zadanie w języku gracza. Bez nakładki (albo dla polskiego) zwraca oryginał. */
export function localizeTask(task: Task, tr: TaskTr | undefined): Task {
  if (!tr) return task;
  const base = {
    ...task,
    prompt: tr.prompt ?? task.prompt,
    explain: tr.explain ?? task.explain,
    roasts: tr.roasts?.length ? tr.roasts : task.roasts,
    preview: tr.preview && task.preview ? tr.preview : task.preview,
    live: task.live && tr.live ? { ...task.live, goodLabel: tr.live.goodLabel ?? task.live.goodLabel, badLabel: tr.live.badLabel ?? task.live.badLabel } : task.live,
  };
  switch (task.type) {
    case "quiz":
    case "color":
      return { ...base, type: task.type, options: sameLen(tr.options, task.options) ? tr.options : task.options, whyWrong: mergeRecord(task.whyWrong, tr.whyWrong) } as Task;
    case "swipe":
      return {
        ...base,
        type: "swipe",
        statements: sameLen(tr.statements, task.statements) ? task.statements.map((s, i) => ({ ...s, text: tr.statements![i].text || s.text, why: tr.statements![i].why || s.why })) : task.statements,
      } as Task;
    case "match":
      return { ...base, type: "match", pairs: sameLen(tr.pairs, task.pairs) ? task.pairs.map((p, i) => ({ left: tr.pairs![i].left || p.left, right: tr.pairs![i].right || p.right })) : task.pairs } as Task;
    case "order":
      return { ...base, type: "order", lines: sameLen(tr.lines, task.lines) ? tr.lines : task.lines } as Task;
    case "spot":
      return { ...base, type: "spot", lines: sameLen(tr.lines, task.lines) ? tr.lines : task.lines, bugs: mergeRecord(task.bugs, tr.bugs) } as Task;
    case "cloze": {
      const code = tr.code && placeholders(tr.code) === placeholders(task.code) ? tr.code : task.code;
      const gaps = task.gaps.map((g, i) => {
        const t = tr.gaps?.[i];
        if (!t) return g;
        const options = g.options ? (sameLen(t.options, g.options) ? t.options : g.options) : undefined;
        return { ...g, why: t.why ?? g.why, options, accept: union(union(g.accept, t.accept), options && options !== g.options ? options.filter((_, j) => g.accept.includes(g.options![j])) : undefined) };
      });
      return { ...base, type: "cloze", code, gaps } as Task;
    }
    case "numeric":
      return { ...base, type: "numeric", unit: tr.unit ?? task.unit, fallbackWhy: tr.fallbackWhy ?? task.fallbackWhy, whyWrong: mergeRecord(task.whyWrong, tr.whyWrong) } as Task;
    case "duel":
      return { ...base, type: "duel", html: tr.html ?? task.html, a: tr.a ?? task.a, b: tr.b ?? task.b, whyWrong: typeof tr.whyWrong === "string" ? tr.whyWrong : task.whyWrong } as Task;
    case "rebus":
      return { ...base, type: "rebus", accept: union(task.accept, tr.accept), whyWrong: typeof tr.whyWrong === "string" ? tr.whyWrong : task.whyWrong } as Task;
    case "hotspot": {
      const page = tr.page && hotspotIds(tr.page.html) === hotspotIds(task.page.html) ? tr.page : task.page;
      return { ...base, type: "hotspot", page, spots: mergeRecord(task.spots, tr.spots), decoys: mergeRecord(task.decoys, tr.decoys) } as Task;
    }
    case "code":
      return {
        ...base,
        type: "code",
        hints: tr.hints ?? task.hints,
        rules: task.rules.map((r) => (tr.rules?.[r.id] ? { ...r, fail: tr.rules[r.id] } : r)),
      } as Task;
    case "selector":
      return { ...base, type: "selector", hints: tr.hints ?? task.hints } as Task;
  }
}

/** Polskie odpowiedzi w lukach: przekład opcji wybieranej z listy musi wskazywać na te same pozycje. */
export function clozeAcceptIndexes(task: Task): number[][] {
  if (task.type !== "cloze") return [];
  return task.gaps.map((g) => (g.options ?? []).flatMap((o, j) => (g.accept.includes(o) ? [j] : [])));
}

function localizeEntity(e: Entity, t: EntityTr | undefined): Entity {
  if (!t) return e;
  switch (e.kind) {
    case "npc":
      return { ...e, name: t.name ?? e.name, role: t.role ?? e.role, lines: t.lines?.length ? t.lines : e.lines };
    case "monster":
      return { ...e, name: t.name ?? e.name, taunt: t.taunt ?? e.taunt, defeat: t.defeat ?? e.defeat };
    case "sign":
      return { ...e, title: t.title ?? e.title, text: t.text ?? e.text };
    case "chest":
      return { ...e, text: t.text ?? e.text };
    case "gate":
      return { ...e, name: t.name ?? e.name };
  }
}

function localizeQuest(q: Quest, t: QuestTr | undefined): Quest {
  if (!t) return q;
  return {
    ...q,
    title: t.title ?? q.title,
    intro: t.intro?.length ? t.intro : q.intro,
    outro: t.outro?.length ? t.outro : q.outro,
    reward: { ...q.reward, title: t.reward?.title ?? q.reward.title },
  };
}

export function localizeRegion(r: Region, t: RegionTr | undefined): Region {
  if (!t) return r;
  return {
    ...r,
    name: t.name ?? r.name,
    tips: t.tips?.length ? t.tips : r.tips,
    entities: r.entities.map((e) => localizeEntity(e, t.entities?.[e.id])),
    quests: r.quests.map((q) => localizeQuest(q, t.quests?.[q.id])),
  };
}

function localizePrimer(p: Primer, t: PrimerTr | undefined): Primer {
  if (!t) return p;
  return { facts: t.facts?.length ? t.facts : p.facts, example: { ...p.example, code: t.example?.code ?? p.example.code } };
}

/** Paczka (światy, mapy, przypominajki, teksty feedu) w języku gracza. */
export function localizeMeta(meta: PackMeta, t: PackMetaTr | undefined): PackMeta {
  if (!t) return meta;
  const worlds: World[] = meta.worlds.map((w) => ({ ...w, name: t.worlds?.[w.id]?.name ?? w.name, tagline: t.worlds?.[w.id]?.tagline ?? w.tagline }));
  const primers = Object.fromEntries(Object.entries(meta.primers).map(([k, p]) => [k, localizePrimer(p, t.primers?.[Number(k)])]));
  const regions = Object.fromEntries(Object.entries(meta.regions).map(([k, r]) => [k, localizeRegion(r, t.regions?.[Number(k)])]));
  return {
    ...meta,
    name: t.name ?? meta.name,
    logo: t.logo ?? meta.logo,
    subtitle: t.subtitle ?? meta.subtitle,
    worlds,
    primers,
    regions,
    teamNames: t.teamNames?.length ? t.teamNames : meta.teamNames,
    startMessage: t.startMessage ?? meta.startMessage,
    bossMessage: t.bossMessage ?? meta.bossMessage,
    typeLabels: { ...meta.typeLabels, ...t.typeLabels },
  };
}
