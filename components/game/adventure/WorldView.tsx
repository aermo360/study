"use client";

import { useEffect, useRef, useState } from "react";
import type { Grid } from "@/lib/game/adventure/grid";
import type { Dir, Pos } from "@/lib/game/adventure/types";

export type Sprite = {
  id: string;
  x: number;
  y: number;
  emoji: string;
  label?: string;
  /** Znaczek nad głową: ❗ quest do wzięcia, ❓ do oddania, 🆘 prośba o pomoc, czapka. */
  badge?: string;
  kind: "npc" | "monster" | "sign" | "chest" | "gate" | "mate" | "rematch";
  dim?: boolean;
};

type Props = {
  grid: Grid;
  fog: Set<string>;
  player: Pos;
  dir: Dir;
  playerEmoji: string;
  hat?: string;
  sprites: Sprite[];
  onTileClick: (p: Pos) => void;
};

const TILE_EMOJI: Partial<Record<string, string>> = { tree: "🌳", secret: "🌳", flowers: "🌼", house: "🏠" };

/** Widok mapy: kamera za ludzikiem, renderowane tylko kafelki w oknie. Kafelki to klasy CSS (app/gra/gra.css). */
export function WorldView({ grid, fog, player, dir, playerEmoji, hat, sprites, onTileClick }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 800, h: 520 });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const T = size.w < 600 ? 36 : 46;
  const worldW = grid.w * T;
  const worldH = grid.h * T;
  const cam = (center: number, view: number, world: number) => (world <= view ? (world - view) / 2 : Math.min(Math.max(center - view / 2, 0), world - view));
  const camX = cam(player.x * T + T / 2, size.w, worldW);
  const camY = cam(player.y * T + T / 2, size.h, worldH);
  const x0 = Math.max(0, Math.floor(camX / T) - 1);
  const y0 = Math.max(0, Math.floor(camY / T) - 1);
  const x1 = Math.min(grid.w - 1, Math.ceil((camX + size.w) / T) + 1);
  const y1 = Math.min(grid.h - 1, Math.ceil((camY + size.h) / T) + 1);

  const tiles = [];
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const t = grid.tiles[y][x];
      const seen = fog.has(`${x},${y}`);
      const emoji = TILE_EMOJI[t];
      tiles.push(
        <div
          key={`${x},${y}`}
          className={`adv-t adv-t--${t} ${seen ? "" : "adv-fog"} ${(x + y) % 2 ? "adv-odd" : ""}`}
          style={{ left: x * T, top: y * T, width: T, height: T }}
          onClick={() => onTileClick({ x, y })}
        >
          {seen && emoji && t !== "house" && <span className="adv-t__emoji">{emoji}</span>}
          {seen && t === "house" && (x === 0 || grid.tiles[y][x - 1] !== "house") && (y === 0 || grid.tiles[y - 1][x] !== "house") && (
            <span className="adv-t__emoji adv-t__emoji--house">🏠</span>
          )}
        </div>,
      );
    }
  }

  return (
    <div ref={box} className="adv-view" style={{ ["--T" as string]: `${T}px` }}>
      <div className="adv-layer" style={{ width: worldW, height: worldH, transform: `translate(${-camX}px, ${-camY}px)` }}>
        {tiles}
        {sprites.map((s) => (
          <div
            key={s.id}
            className={`adv-sprite adv-sprite--${s.kind} ${s.dim ? "is-dim" : ""}`}
            style={{ transform: `translate(${s.x * T}px, ${s.y * T}px)`, width: T, height: T }}
            onClick={() => onTileClick({ x: s.x, y: s.y })}
          >
            {s.badge && <span className="adv-sprite__badge">{s.badge}</span>}
            <span className="adv-sprite__emoji">{s.emoji}</span>
            {s.label && <span className="adv-sprite__label">{s.label}</span>}
          </div>
        ))}
        <div className={`adv-sprite adv-sprite--player adv-dir-${dir}`} style={{ transform: `translate(${player.x * T}px, ${player.y * T}px)`, width: T, height: T }}>
          {hat && <span className="adv-sprite__hat">{hat}</span>}
          <span className="adv-sprite__emoji">{playerEmoji}</span>
        </div>
      </div>
    </div>
  );
}
