"use client";

import { useEffect, useRef } from "react";
import type { Grid } from "@/lib/game/adventure/grid";
import type { Pos } from "@/lib/game/adventure/types";

const COLORS: Record<string, string> = {
  grass: "#7cc46a",
  flowers: "#8fd17a",
  path: "#d9b98a",
  water: "#4aa3df",
  rock: "#8b8f99",
  tree: "#2f7d3b",
  secret: "#2f7d3b",
  house: "#c0563f",
  bridge: "#a0703d",
  sand: "#ecd8a3",
  floor: "#b7834d",
  fence: "#9c7a54",
};

/** Minimapa z mgłą: ja (biała kropka), drużyna (żółte), potwory (czerwone), questy (fioletowe), rewanże (czerwone, także we mgle). */
export function Minimap({ grid, fog, me, mates, dots, alerts = [] }: { grid: Grid; fog: Set<string>; me: Pos; mates: Pos[]; dots: { p: Pos; color: string }[]; alerts?: Pos[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const S = 5;
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    c.fillStyle = "#1b1530";
    c.fillRect(0, 0, grid.w * S, grid.h * S);
    for (let y = 0; y < grid.h; y++)
      for (let x = 0; x < grid.w; x++) {
        if (!fog.has(`${x},${y}`)) continue;
        c.fillStyle = COLORS[grid.tiles[y][x]] ?? "#999";
        c.fillRect(x * S, y * S, S, S);
      }
    const dot = (p: Pos, color: string, r = 2.6) => {
      c.fillStyle = color;
      c.beginPath();
      c.arc(p.x * S + S / 2, p.y * S + S / 2, r, 0, Math.PI * 2);
      c.fill();
    };
    for (const d of dots) if (fog.has(`${d.p.x},${d.p.y}`)) dot(d.p, d.color);
    // Zemsta Buga widoczna także we mgle: gracz ma ją znaleźć.
    for (const a of alerts) dot(a, "#ff3d71", 3.6);
    for (const m of mates) dot(m, "#ffd23f", 3);
    dot(me, "#ffffff", 3.2);
  }, [grid, fog, me, mates, dots, alerts]);
  return <canvas ref={ref} className="adv-minimap" width={grid.w * S} height={grid.h * S} aria-label="Minimapa" />;
}
