import { describe, expect, it } from "vitest";
import { mainTasks } from "../progress";
import { availablePacks } from "../packs";
import { tasksOf } from "../packs/tasks";
import { findPath, key, parseMap, reachable, reveal, revealedShare, walkable } from "./grid";
import { HTML_REGIONS } from "./index";
import { monsterVisible, questProgress } from "./quests";
import type { Region } from "./types";

const tiny = parseMap(["#####", "#..~#", "#.#.#", "#...#", "#####"]);

describe("siatka", () => {
  it("parsuje mapę i pilnuje równych wierszy i znanych znaków", () => {
    expect(tiny.w).toBe(5);
    expect(walkable(tiny, { x: 1, y: 1 })).toBe(true);
    expect(walkable(tiny, { x: 3, y: 1 })).toBe(false);
    expect(() => parseMap(["..", "."])).toThrow();
    expect(() => parseMap(["?"])).toThrow();
  });

  it("znajduje najkrótszą drogę omijając przeszkody", () => {
    expect(findPath(tiny, { x: 1, y: 1 }, { x: 3, y: 3 }, new Set())).toEqual([
      { x: 1, y: 2 },
      { x: 1, y: 3 },
      { x: 2, y: 3 },
      { x: 3, y: 3 },
    ]);
    expect(findPath(tiny, { x: 1, y: 1 }, { x: 1, y: 1 }, new Set())).toEqual([]);
    expect(findPath(tiny, { x: 1, y: 1 }, { x: 3, y: 1 }, new Set())).toEqual([{ x: 2, y: 1 }]); // woda: staje obok
  });

  it("podchodzi do zajętego pola (NPC) i zwraca null, gdy nie da się dojść", () => {
    expect(findPath(tiny, { x: 1, y: 1 }, { x: 1, y: 3 }, new Set([key({ x: 1, y: 3 })]))).toEqual([{ x: 1, y: 2 }]);
    expect(findPath(tiny, { x: 1, y: 1 }, { x: 3, y: 3 }, new Set([key({ x: 1, y: 2 }), key({ x: 2, y: 1 })]))).toBeNull();
  });

  it("odsłania mgłę w promieniu i liczy odsetek odkrycia", () => {
    const fog = reveal(new Set(), tiny, { x: 1, y: 1 }, 1);
    expect(fog.has("1,1") && fog.has("2,1") && fog.has("1,2")).toBe(true);
    expect(fog.has("3,3")).toBe(false);
    expect(reveal(fog, tiny, { x: 1, y: 1 }, 1)).toBe(fog);
    expect(revealedShare(tiny, reveal(new Set(), tiny, { x: 2, y: 2 }, 3))).toBe(1);
  });
});

function check(region: Region) {
  const g = parseMap(region.map);
  const blockers = new Set(region.entities.map(key));
  const fromSpawn = reachable(g, region.spawn, blockers);
  const near = (p: { x: number; y: number }) =>
    [
      { x: p.x + 1, y: p.y },
      { x: p.x - 1, y: p.y },
      { x: p.x, y: p.y + 1 },
      { x: p.x, y: p.y - 1 },
    ].some((n) => fromSpawn.has(key(n)));
  return { g, blockers, fromSpawn, near };
}

const allRegions = availablePacks().flatMap((pack) => Object.values(pack.regions).map((region) => ({ pack, region })));

describe.each(allRegions)("$pack.id · region $region.id: $region.name", ({ pack, region }) => {
  const ALL_TASKS = tasksOf(pack.id);
  it("ma poprawną mapę, start i encje na polach, do których da się dojść", () => {
    const { g, blockers, near } = check(region);
    expect(walkable(g, region.spawn)).toBe(true);
    expect(blockers.has(key(region.spawn))).toBe(false);
    expect(blockers.size, "dwie encje na jednym polu").toBe(region.entities.length);
    for (const e of region.entities) {
      expect(walkable(g, e), `${e.id} stoi na ${g.tiles[e.y]?.[e.x]}`).toBe(true);
      expect(near(e), `${e.id} jest nieosiągalny`).toBe(true);
    }
    for (const p of region.rematchSpawns) {
      expect(walkable(g, p) && !blockers.has(key(p)), `rewanż ${key(p)}`).toBe(true);
    }
  });

  it("ma jednego potwora na każde zadanie główne świata i każde zadanie w dokładnie jednym queście", () => {
    const main = mainTasks(ALL_TASKS, region.id).map((t) => t.id).sort();
    const monsters = region.entities.flatMap((e) => (e.kind === "monster" ? [e.taskId] : [])).sort();
    expect(monsters).toEqual(main);
    expect(region.quests.flatMap((q) => q.taskIds).sort()).toEqual(main);
    const npcIds = new Set(region.entities.filter((e) => e.kind === "npc").map((e) => e.id));
    for (const q of region.quests) expect(npcIds.has(q.giver), q.id).toBe(true);
  });

  it("ma bramę, strażnika, tabliczki i ukrytą skrzynię za przejściem", () => {
    expect(region.entities.some((e) => e.kind === "gate")).toBe(true);
    expect(region.entities.some((e) => e.kind === "npc" && e.id === "straznik")).toBe(true);
    expect(region.entities.filter((e) => e.kind === "sign").length).toBeGreaterThanOrEqual(3);
    expect(region.entities.some((e) => e.kind === "chest")).toBe(true);
    expect(region.map.join("")).toContain(":");
  });
});

describe.each(availablePacks())("wszystkie regiony gry $name", (pack) => {
  const regions = Object.values(pack.regions);
  it("mają unikalne id questów i unikalne czapki (skrzynie i nagrody)", () => {
    const quests = regions.flatMap((r) => r.quests.map((q) => q.id));
    expect(new Set(quests).size).toBe(quests.length);
    const hats = regions.flatMap((r) => [...r.quests.map((q) => q.reward.hat), ...r.entities.flatMap((e) => (e.kind === "chest" ? [e.hat] : []))]);
    expect(new Set(hats).size, hats.join(" ")).toBe(hats.length);
  });
  it("nie używają prawdziwych nazwisk (postacie to parodie)", () => {
    const text = JSON.stringify(regions).toLowerCase();
    for (const real of ["fagata", "skolim", "książulo", "ksiazulo", "sentino"]) expect(text).not.toContain(real);
  });
});

describe("questy", () => {
  const region = HTML_REGIONS[1]!;
  const quest = region.quests[0];
  it("liczy postęp z odpowiedzi i pokazuje potwory dopiero po przyjęciu questa", () => {
    const empty = {};
    expect(questProgress(quest, empty, new Set()).started).toBe(false);
    expect(monsterVisible(region, quest.taskIds[0], empty, new Set())).toBe(false);
    expect(monsterVisible(region, quest.taskIds[0], empty, new Set([quest.id]))).toBe(true);
    const some = { [quest.taskIds[0]]: "failed" as const, [quest.taskIds[1]]: "open" as const };
    const p = questProgress(quest, some, new Set());
    expect(p).toMatchObject({ started: true, done: 1, complete: false });
    expect(monsterVisible(region, quest.taskIds[0], some, new Set())).toBe(false);
    expect(monsterVisible(region, quest.taskIds[1], some, new Set())).toBe(true);
  });
});
