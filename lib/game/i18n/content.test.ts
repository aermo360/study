/**
 * Przekłady treści gier: kompletne (każde zadanie, świat, region, NPC, potwór, quest) i bezpieczne
 * (te same długości list, te same luki i `data-hs`, reguły kodu istnieją). Zasady: lib/game/i18n/content.ts.
 */
import { describe, expect, it } from "vitest";
import { availablePacks, packMeta } from "../packs";
import { META_TR } from "../packs/i18n";
import { TASKS_TR, tasksOf } from "../packs/tasks";
import type { Task } from "../types";
import { hotspotIds, type TaskTr } from "./content";

const len = (x: unknown[] | undefined) => x?.length ?? -1;

/** Problemy jednej nakładki względem zadania. Pusta lista = OK. */
function problems(task: Task, tr: TaskTr): string[] {
  const out: string[] = [];
  if (!tr.prompt) out.push("brak prompt");
  if (!tr.explain) out.push("brak explain");
  const lists: [string, unknown[] | undefined, unknown[]][] = [];
  switch (task.type) {
    case "quiz":
    case "color":
      lists.push(["options", tr.options, task.options]);
      break;
    case "swipe":
      lists.push(["statements", tr.statements, task.statements]);
      break;
    case "match":
      lists.push(["pairs", tr.pairs, task.pairs]);
      break;
    case "order":
      lists.push(["lines", tr.lines, task.lines]);
      break;
    case "spot":
      if (tr.lines) lists.push(["lines", tr.lines, task.lines]);
      break;
    case "cloze": {
      const ph = (c: string) => (c.match(/\[\[\d+\]\]/g) ?? []).sort().join();
      if (tr.code && ph(tr.code) !== ph(task.code)) out.push("cloze: inne luki w code");
      if (tr.gaps && tr.gaps.length !== task.gaps.length) out.push("cloze: inna liczba luk");
      task.gaps.forEach((g, i) => {
        const t = tr.gaps?.[i];
        if (g.options && t?.options && t.options.length !== g.options.length) out.push(`cloze: luka ${i} ma inną liczbę opcji`);
        if (!t?.why) out.push(`cloze: luka ${i} bez why`);
      });
      break;
    }
    case "hotspot":
      if (tr.page && hotspotIds(tr.page.html) !== hotspotIds(task.page.html)) out.push("hotspot: inne data-hs w makiecie");
      for (const k of Object.keys(task.spots)) if (!tr.spots?.[k]) out.push(`hotspot: brak spots.${k}`);
      for (const k of Object.keys(task.decoys)) if (!tr.decoys?.[k]) out.push(`hotspot: brak decoys.${k}`);
      break;
    case "code":
      for (const id of Object.keys(tr.rules ?? {})) if (!task.rules.some((r) => r.id === id)) out.push(`code: nie ma reguły ${id}`);
      for (const r of task.rules) if (!tr.rules?.[r.id]) out.push(`code: brak komunikatu reguły ${r.id}`);
      if (!tr.hints) out.push("code: brak hints");
      break;
  }
  for (const [name, a, b] of lists) if (len(a) !== b.length) out.push(`${name}: ${len(a)} zamiast ${b.length}`);
  if ((task.type === "quiz" || task.type === "color" || task.type === "numeric") && tr.whyWrong && typeof tr.whyWrong !== "string") {
    for (const k of Object.keys(task.whyWrong)) if (!tr.whyWrong[k]) out.push(`whyWrong.${k}`);
  }
  if ((task.type === "quiz" || task.type === "color") && !tr.whyWrong) out.push("brak whyWrong");
  return out;
}

for (const meta of availablePacks().filter((m) => m.languages.length > 1)) {
  describe(`przekład gry ${meta.id}`, () => {
    for (const lang of meta.languages.filter((l) => l !== "pl") as ("uk" | "ru")[]) {
      const trs = TASKS_TR[meta.id]?.[lang] ?? {};
      const tasks = tasksOf(meta.id);
      it(`${lang}: każde zadanie ma poprawną nakładkę`, () => {
        const bad = tasks.flatMap((t) => (trs[t.id] ? problems(t, trs[t.id]).map((p) => `${t.id}: ${p}`) : [`${t.id}: brak przekładu`]));
        expect(bad).toEqual([]);
      });
      it(`${lang}: nakładki tylko dla istniejących zadań`, () => {
        const ids = new Set(tasks.map((t) => t.id));
        expect(Object.keys(trs).filter((id) => !ids.has(id))).toEqual([]);
      });
      it(`${lang}: światy, przypominajki i mapy przetłumaczone`, async () => {
        const tr = await META_TR[meta.id]![lang]!();
        const base = packMeta(meta.id);
        const missing: string[] = [];
        for (const w of base.worlds) if (!tr.worlds?.[w.id]?.name || !tr.worlds?.[w.id]?.tagline) missing.push(`świat ${w.id}`);
        for (const k of Object.keys(base.primers)) if (len(tr.primers?.[Number(k)]?.facts) < 1) missing.push(`przypominajka ${k}`);
        for (const r of Object.values(base.regions)) {
          const rt = tr.regions?.[r.id];
          if (!rt?.name) missing.push(`region ${r.id}: nazwa`);
          if (len(rt?.tips) < 1) missing.push(`region ${r.id}: tips`);
          for (const e of r.entities) {
            const et = rt?.entities?.[e.id];
            const need =
              e.kind === "npc" ? [et?.name, et?.lines?.length] : e.kind === "monster" ? [et?.name, et?.taunt, et?.defeat] : e.kind === "sign" ? [et?.title, et?.text] : e.kind === "chest" ? [et?.text] : [et?.name];
            if (need.some((x) => !x)) missing.push(`region ${r.id}: ${e.kind} ${e.id}`);
          }
          for (const q of r.quests) {
            const qt = rt?.quests?.[q.id];
            if (!qt?.title || len(qt.intro) < 1 || len(qt.outro) < 1 || !qt.reward?.title) missing.push(`region ${r.id}: quest ${q.id}`);
          }
        }
        if (!tr.startMessage || (base.bossMessage && !tr.bossMessage?.includes("{who}"))) missing.push("teksty startu/bossa");
        expect(missing).toEqual([]);
      });
    }
  });
}
