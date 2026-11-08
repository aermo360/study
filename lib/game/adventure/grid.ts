/**
 * Siatka mapy: parsowanie ASCII, kolizje, krok, najkrótsza droga (BFS) i mgła. Czyste funkcje.
 */
import { LEGEND, WALKABLE, type Dir, type Pos, type Tile, type TileChar } from "./types";

export type Grid = { w: number; h: number; tiles: Tile[][] };

export const key = (p: Pos) => `${p.x},${p.y}`;

export function parseMap(rows: string[]): Grid {
  const w = rows[0]?.length ?? 0;
  const tiles = rows.map((row, y) => {
    if (row.length !== w) throw new Error(`Wiersz ${y} ma ${row.length} znaków zamiast ${w}`);
    return [...row].map((ch, x) => {
      const t = LEGEND[ch as TileChar];
      if (!t) throw new Error(`Nieznany znak „${ch}” w (${x}, ${y})`);
      return t;
    });
  });
  return { w, h: rows.length, tiles };
}

export const inBounds = (g: Grid, p: Pos) => p.x >= 0 && p.y >= 0 && p.x < g.w && p.y < g.h;
export const tileAt = (g: Grid, p: Pos): Tile | null => (inBounds(g, p) ? g.tiles[p.y][p.x] : null);
export const walkable = (g: Grid, p: Pos) => {
  const t = tileAt(g, p);
  return t !== null && WALKABLE.has(t);
};

export const DELTA: Record<Dir, Pos> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };

export const step = (p: Pos, d: Dir): Pos => ({ x: p.x + DELTA[d].x, y: p.y + DELTA[d].y });

export function dirTo(from: Pos, to: Pos): Dir {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? "right" : "left";
  return dy >= 0 ? "down" : "up";
}

/**
 * Najkrótsza droga (4 kierunki) z `from` do `to`, z pominięciem pól zajętych (`blocked`).
 * Gdy cel jest zajęty (NPC, potwór), droga kończy się na sąsiednim polu: stamtąd gracz wchodzi w interakcję.
 * Zwraca kolejne pola bez pola startowego; [] gdy już stoimy u celu; null gdy nie da się dojść.
 */
export function findPath(g: Grid, from: Pos, to: Pos, blocked: Set<string>): Pos[] | null {
  const targetBlocked = blocked.has(key(to)) || !walkable(g, to);
  const goal = (p: Pos) => (targetBlocked ? Math.abs(p.x - to.x) + Math.abs(p.y - to.y) === 1 : p.x === to.x && p.y === to.y);
  if (goal(from)) return [];
  const prev = new Map<string, Pos | null>([[key(from), null]]);
  const queue: Pos[] = [from];
  while (queue.length) {
    const cur = queue.shift()!;
    for (const d of ["up", "down", "left", "right"] as Dir[]) {
      const n = step(cur, d);
      const k = key(n);
      if (prev.has(k) || !walkable(g, n) || blocked.has(k)) continue;
      prev.set(k, cur);
      if (goal(n)) {
        const path: Pos[] = [n];
        let back = cur;
        while (prev.get(key(back))) {
          path.unshift(back);
          back = prev.get(key(back))!;
        }
        return path;
      }
      queue.push(n);
    }
  }
  return null;
}

/** Wszystkie pola osiągalne ze startu (do testów map). */
export function reachable(g: Grid, start: Pos, blocked: Set<string>): Set<string> {
  const seen = new Set<string>([key(start)]);
  const queue = [start];
  while (queue.length) {
    const cur = queue.shift()!;
    for (const d of ["up", "down", "left", "right"] as Dir[]) {
      const n = step(cur, d);
      const k = key(n);
      if (seen.has(k) || !walkable(g, n) || blocked.has(k)) continue;
      seen.add(k);
      queue.push(n);
    }
  }
  return seen;
}

/** Odsłania mgłę w promieniu `r` (koło) wokół pozycji. Zwraca nowy zbiór, gdy coś się zmieniło. */
export function reveal(fog: Set<string>, g: Grid, p: Pos, r = 5): Set<string> {
  let next: Set<string> | null = null;
  for (let y = p.y - r; y <= p.y + r; y++) {
    for (let x = p.x - r; x <= p.x + r; x++) {
      if ((x - p.x) ** 2 + (y - p.y) ** 2 > r * r + r) continue;
      if (!inBounds(g, { x, y })) continue;
      const k = `${x},${y}`;
      if (fog.has(k)) continue;
      next ??= new Set(fog);
      next.add(k);
    }
  }
  return next ?? fog;
}

/** Odsetek odsłoniętych pól, na które da się wejść (osiągnięcie „Touch grass”). */
export function revealedShare(g: Grid, fog: Set<string>): number {
  let walk = 0;
  let seen = 0;
  for (let y = 0; y < g.h; y++)
    for (let x = 0; x < g.w; x++)
      if (WALKABLE.has(g.tiles[y][x])) {
        walk++;
        if (fog.has(`${x},${y}`)) seen++;
      }
  return walk ? seen / walk : 0;
}
