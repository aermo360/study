"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
  /** Motyw kolorystyczny regionu (app/gra/gra.css, `[data-theme]`). */
  theme?: string;
  onTileClick: (p: Pos) => void;
};

/** Kafelki, które łączą się z sąsiadami tego samego rodzaju (brzeg rysowany tam, gdzie sąsiad jest inny). */
const EDGED = new Set(["water", "path", "sand", "floor", "rock"]);
/** Kafelki z rysunkiem (drzewo, kamień) na wierzchu tła. */
const PROP: Partial<Record<string, string>> = { tree: "tree", secret: "tree", rock: "rock" };

type Building = { x: number; y: number; w: number; h: number };

/** Prostokąty z kafelków `house`: jeden rysunek budynku na cały blok. */
function buildingsOf(grid: Grid): Building[] {
  const used = new Set<string>();
  const out: Building[] = [];
  for (let y = 0; y < grid.h; y++)
    for (let x = 0; x < grid.w; x++) {
      if (grid.tiles[y][x] !== "house" || used.has(`${x},${y}`)) continue;
      let w = 0;
      while (x + w < grid.w && grid.tiles[y][x + w] === "house" && !used.has(`${x + w},${y}`)) w++;
      let h = 1;
      while (y + h < grid.h && Array.from({ length: w }, (_, i) => grid.tiles[y + h][x + i] === "house").every(Boolean)) h++;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) used.add(`${x + i},${y + j}`);
      out.push({ x, y, w, h });
    }
  return out;
}

/** Budynek: dach, ściana, drzwi i okna. Kolory z motywu (zmienne CSS `--roof`, `--wall` …). */
function BuildingArt({ w, h }: { w: number; h: number }) {
  const W = w * 10;
  const H = h * 10;
  const roofH = Math.max(6, H * 0.46);
  const wins = Math.max(1, Math.floor((W - 6) / 9));
  const door = { w: 5, h: Math.min(8, (H - roofH) * 0.7) };
  return (
    <svg viewBox={`0 0 ${W} ${H + 3}`} preserveAspectRatio="none" aria-hidden="true">
      <ellipse cx={W / 2} cy={H + 0.5} rx={W / 2} ry={2.2} fill="rgb(0 0 0 / 0.2)" />
      <rect x={1.5} y={roofH - 1} width={W - 3} height={H - roofH + 1} rx={1} fill="var(--wall)" />
      <rect x={1.5} y={H - 2.2} width={W - 3} height={2.2} fill="var(--wall-dark)" />
      {Array.from({ length: wins }, (_, i) => {
        const cx = ((i + 1) * W) / (wins + 1);
        if (Math.abs(cx - W / 2) < 5 && wins > 1) return null;
        return <rect key={i} x={cx - 2.2} y={roofH + 1.6} width={4.4} height={3.6} rx={0.6} fill="var(--win)" stroke="var(--wall-dark)" strokeWidth={0.6} />;
      })}
      <rect x={W / 2 - door.w / 2} y={H - door.h} width={door.w} height={door.h} rx={1.6} fill="var(--door)" />
      <circle cx={W / 2 + 1.2} cy={H - door.h / 2} r={0.45} fill="var(--win)" />
      <path d={`M0 ${roofH} L${W * 0.12} 0.8 H${W * 0.88} L${W} ${roofH} Z`} fill="var(--roof)" />
      <path d={`M0 ${roofH} L${W * 0.12} 0.8 H${W * 0.5} L${W * 0.42} ${roofH} Z`} fill="var(--roof-light)" opacity={0.55} />
      <rect x={0} y={roofH - 1.4} width={W} height={1.6} fill="var(--roof-dark)" />
    </svg>
  );
}

const BADGE_CLASS: Record<string, string> = { "❗": "quest", "❓": "turnin", "🆘": "help" };

/** Widok mapy: kamera za ludzikiem, renderowane tylko kafelki w oknie. Kafelki to klasy CSS (app/gra/gra.css). */
export function WorldView({ grid, fog, player, dir, playerEmoji, hat, sprites, theme = "meadow", onTileClick }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 800, h: 520 });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const buildings = useMemo(() => buildingsOf(grid), [grid]);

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
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= grid.w || y >= grid.h ? null : grid.tiles[y][x]);

  const tiles = [];
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const t = grid.tiles[y][x];
      const seen = fog.has(`${x},${y}`);
      let edges = "";
      if (EDGED.has(t)) {
        if (at(x, y - 1) !== t) edges += " e-n";
        if (at(x, y + 1) !== t) edges += " e-s";
        if (at(x - 1, y) !== t) edges += " e-w";
        if (at(x + 1, y) !== t) edges += " e-e";
      }
      const prop = PROP[t];
      tiles.push(
        <div
          key={`${x},${y}`}
          className={`adv-t adv-t--${t}${edges} ${seen ? "" : "adv-fog"} ${(x + y) % 2 ? "adv-odd" : ""}`}
          style={{ left: x * T, top: y * T, width: T, height: T }}
          onClick={() => onTileClick({ x, y })}
        >
          {prop && <span className={`adv-prop adv-prop--${prop} ${(x * 7 + y * 3) % 5 === 0 ? "adv-prop--alt" : ""}`} />}
        </div>,
      );
    }
  }

  return (
    <div ref={box} className="adv-view" data-theme={theme} style={{ ["--T" as string]: `${T}px` }}>
      <div className="adv-layer" style={{ width: worldW, height: worldH, transform: `translate(${-camX}px, ${-camY}px)` }}>
        {tiles}
        {buildings
          .filter((b) => b.x <= x1 && b.x + b.w >= x0 && b.y <= y1 && b.y + b.h >= y0)
          .map((b) => {
            const seen = Array.from({ length: b.w * b.h }, (_, i) => `${b.x + (i % b.w)},${b.y + Math.floor(i / b.w)}`).some((k) => fog.has(k));
            return (
              <div
                key={`b${b.x},${b.y}`}
                className={`adv-building ${seen ? "" : "adv-fog"}`}
                style={{ left: b.x * T, top: b.y * T, width: b.w * T, height: b.h * T }}
                onClick={() => onTileClick({ x: b.x, y: b.y + b.h - 1 })}
              >
                <BuildingArt w={b.w} h={b.h} />
              </div>
            );
          })}
        {sprites.map((s) => (
          <div
            key={s.id}
            className={`adv-sprite adv-sprite--${s.kind} ${s.dim ? "is-dim" : ""}`}
            style={{ transform: `translate(${s.x * T}px, ${s.y * T}px)`, width: T, height: T }}
            onClick={() => onTileClick({ x: s.x, y: s.y })}
          >
            {s.badge && <span className={`adv-sprite__badge ${BADGE_CLASS[s.badge] ? `adv-sprite__badge--${BADGE_CLASS[s.badge]}` : ""}`}>{BADGE_CLASS[s.badge] ? (s.badge === "🆘" ? "SOS" : s.badge === "❗" ? "!" : "?") : s.badge}</span>}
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
