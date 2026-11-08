import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getDeck } from "@/lib/decks";
import { mainTasks } from "./progress";
import { extractTargets } from "./public";
import { availablePacks } from "./packs";
import { tasksOf } from "./packs/tasks";
import { mechanic, type Task } from "./types";

/** Tekst bez formatowania, do porównań z pulą testu. */
const plain = (s: string) => s.replace(/[`*„”"]/g, "").replace(/\s+/g, " ").trim().toLowerCase();

describe.each(availablePacks())("bank zadań: $name", (pack) => {
  const ALL_TASKS = tasksOf(pack.id);
  const bossWorld = pack.bossWorld;
  const complete = pack.worlds.every((w) => mainTasks(ALL_TASKS, w.id).length > 0);
  const worldsWithContent = pack.worlds.filter((w) => mainTasks(ALL_TASKS, w.id).length > 0);

  it("ma unikalne id i poprawne klucze", () => {
    const ids = ALL_TASKS.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const t of ALL_TASKS) {
      expect(t.id, t.id).toMatch(/^[a-z0-9-]+$/);
      expect(t.concepts.length, t.id).toBeGreaterThan(0);
      expect(t.explain.length, t.id).toBeGreaterThan(20);
      expect(t.minutes, t.id).toBeGreaterThan(0);
      if (t.type === "quiz" || t.type === "color") {
        expect(t.answer, t.id).toBeLessThan(t.options.length);
        for (let i = 0; i < t.options.length; i++) if (i !== t.answer) expect(t.whyWrong[i], `${t.id} opcja ${i}`).toBeTruthy();
      }
      if (t.type === "spot") for (const k of Object.keys(t.bugs)) expect(Number(k), t.id).toBeLessThan(t.lines.length);
      if (t.type === "cloze") {
        const used = [...t.code.matchAll(/\[\[(\d+)\]\]/g)].map((m) => Number(m[1]));
        expect(used, t.id).toEqual(t.gaps.map((_, i) => i));
        t.gaps.forEach((g) => g.options && expect(g.options, t.id).toContain(g.accept[0]));
      }
      if (t.type === "swipe") expect(t.statements.length, t.id).toBeGreaterThanOrEqual(6);
      if (t.type === "match") expect(new Set(t.pairs.map((p) => p.right)).size, t.id).toBe(t.pairs.length);
      if (t.type === "order") expect(new Set(t.lines).size, t.id).toBe(t.lines.length);
      if (t.type === "code") {
        expect(t.rules.length, t.id).toBeGreaterThan(0);
        expect(new Set(t.rules.map((r) => r.id)).size, t.id).toBe(t.rules.length);
        for (const r of t.rules) expect(r.fail, `${t.id}/${r.id}`).toBeTruthy();
      }
      if (t.type === "code" || t.type === "selector") expect(t.hints.every((h) => h.length > 5), t.id).toBe(true);
      if (t.type === "selector") {
        expect(extractTargets(t.html).targets.length, t.id).toBeGreaterThan(0);
        expect(t.html, t.id).not.toMatch(/<table/i);
      }
      if (t.type === "hotspot") {
        for (const id of [...Object.keys(t.spots), ...Object.keys(t.decoys)]) expect(t.page.html, `${t.id}/${id}`).toContain(`data-hs="${id}"`);
      }
    }
  });

  it("linkuje do istniejących slajdów", async () => {
    const counts = new Map<string, number>();
    for (const t of ALL_TASKS) {
      if (!counts.has(t.slide.deck)) counts.set(t.slide.deck, (await getDeck(t.slide.deck))?.slides.length ?? 0);
      expect(t.slide.index, t.id).toBeGreaterThanOrEqual(1);
      expect(t.slide.index, t.id).toBeLessThanOrEqual(counts.get(t.slide.deck)!);
    }
  });

  it("pilnuje różnorodności w każdym świecie", () => {
    for (const w of worldsWithContent) {
      if (w.id === bossWorld) continue;
      const main = mainTasks(ALL_TASKS, w.id);
      for (let i = 1; i < main.length; i++) expect(main[i].type, `${main[i].id} po ${main[i - 1].id}`).not.toBe(main[i - 1].type);
      expect(new Set(main.map(mechanic)).size, `świat ${w.id}`).toBeGreaterThanOrEqual(pack.rules.minMechanics);
      // Zadanie z kodem co najwyżej co `codeEvery` zadań.
      let gap = 0;
      for (const t of main) {
        gap = t.type === "code" || t.type === "selector" ? 0 : gap + 1;
        expect(gap, `świat ${w.id}, ${t.id}`).toBeLessThanOrEqual(pack.rules.codeEvery);
      }
    }
  });

  it("ma rewanż dla każdego pojęcia z zadań głównych", () => {
    const rematchConcepts = new Set(ALL_TASKS.filter((t) => t.rematch).flatMap((t) => t.concepts));
    const main = ALL_TASKS.filter((t) => !t.rematch && t.world !== bossWorld);
    for (const c of new Set(main.flatMap((t) => t.concepts))) expect(rematchConcepts.has(c), `pojęcie ${c}`).toBe(true);
  });

  it.skipIf(!complete)(`trwa co najmniej tyle, ile wymaga gra (${pack.rules.minMinutes} min)`, () => {
    const minutes = ALL_TASKS.filter((t) => !t.rematch).reduce((s, t) => s + t.minutes, 0);
    expect(minutes).toBeGreaterThanOrEqual(pack.rules.minMinutes);
  });

  it("nie powtarza pytań z puli testu zaliczeniowego", () => {
    if (!pack.rules.testPool) return;
    const file = path.join(process.cwd(), pack.rules.testPool);
    if (!fs.existsSync(file)) return;
    const questions = [...fs.readFileSync(file, "utf8").matchAll(/^\d+\.\s+(.+)$/gm)].map((m) => plain(m[1]));
    const prompts = ALL_TASKS.map((t: Task) => plain(t.prompt));
    for (const q of questions) expect(prompts, q).not.toContain(q);
  });
});

describe.each(availablePacks())("paczka: $name", (pack) => {
  const tasks = tasksOf(pack.id);
  it("ma świat, przypominajkę i region dla każdego świata z zadaniami oraz dokładnie jednego bossa w świecie bossa", () => {
    const ids = [...new Set(tasks.map((t) => t.world))];
    for (const id of ids) {
      expect(pack.worlds.some((w) => w.id === id), `świat ${id}`).toBe(true);
      expect(pack.primers[id], `przypominajka ${id}`).toBeTruthy();
      expect(pack.regions[id], `region ${id}`).toBeTruthy();
    }
    const bosses = tasks.filter((t) => t.boss);
    expect(bosses).toHaveLength(1);
    expect(bosses[0].world).toBe(pack.bossWorld);
  });
});
