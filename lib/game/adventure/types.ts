/**
 * Tryb przygodowy: mapy regionów, encje (NPC, potwory, tabliczki, skrzynie, brama) i questy.
 * Region = świat gry (WorldId). Potwór = jedno zadanie główne. Postęp liczy serwer z odpowiedzi.
 * Postacie NPC to parodie z przerobionymi imionami, a nie prawdziwe osoby; teksty i rymy są własne.
 */
import type { WorldId } from "../types";

export type Pos = { x: number; y: number };
export type Dir = "up" | "down" | "left" | "right";

/** Legenda map ASCII. */
export const LEGEND = {
  ".": "grass",
  ",": "flowers",
  "=": "path",
  "~": "water",
  "#": "rock",
  T: "tree",
  H: "house",
  B: "bridge",
  ":": "secret", // wygląda jak drzewo, a da się przejść
  s: "sand",
  _: "floor",
  "|": "fence",
} as const;

export type TileChar = keyof typeof LEGEND;
export type Tile = (typeof LEGEND)[TileChar];

export const WALKABLE: ReadonlySet<Tile> = new Set(["grass", "flowers", "path", "bridge", "secret", "sand", "floor"]);

type Base = { id: string; x: number; y: number };

export type NpcEntity = Base & {
  kind: "npc";
  name: string;
  emoji: string;
  /** Kim jest (podpis w dialogu), np. „recenzent kodu”. */
  role?: string;
  /** Dialog, gdy NPC nie ma (już) questa dla gracza. */
  lines: string[];
  questId?: string;
};

export type MonsterEntity = Base & {
  kind: "monster";
  taskId: string;
  name: string;
  emoji: string;
  /** Zaczepka na początku starcia. */
  taunt: string;
  /** Tekst po pokonaniu. */
  defeat: string;
};

export type SignEntity = Base & { kind: "sign"; title: string; text: string };

export type ChestEntity = Base & {
  kind: "chest";
  /** Kosmetyk nad ludzikiem (emoji) i osiągnięcie. Bez punktów, żeby nie psuć rywalizacji. */
  hat: string;
  achievement: string;
  text: string;
};

export type GateEntity = Base & { kind: "gate"; to: WorldId; name: string };

export type Entity = NpcEntity | MonsterEntity | SignEntity | ChestEntity | GateEntity;

export type Quest = {
  id: string;
  giver: string;
  title: string;
  /** Dialog przy przyjęciu questa. */
  intro: string[];
  /** Zadania główne regionu (potwory), które trzeba pokonać. */
  taskIds: string[];
  /** Dialog po wykonaniu. */
  outro: string[];
  reward: { hat: string; title: string };
};

/** Motyw kolorystyczny mapy (app/gra/gra.css, `.adv-view[data-theme]`). */
export type RegionTheme = "meadow" | "forest" | "swamp" | "kitchen" | "mine" | "city" | "tower" | "mountain" | "port" | "library" | "castle";

export type Region = {
  id: WorldId;
  name: string;
  theme?: RegionTheme;
  map: string[];
  spawn: Pos;
  /** Tu pojawiają się rewanże („Zemsta Buga”). */
  rematchSpawns: Pos[];
  entities: Entity[];
  quests: Quest[];
  tips: string[];
};
