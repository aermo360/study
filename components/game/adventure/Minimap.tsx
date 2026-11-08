"use client";

import { useEffect, useRef } from "react";
import type { Grid } from "@/lib/game/adventure/grid";
import type { Pos } from "@/lib/game/adventure/types";
import { useT } from "../lang-context";

/** Kolory kafelków z motywu regionu (zmienne CSS na `.adv-view`), żeby minimapa wyglądała jak mapa. */
const VARS: Record<string, [string, number]> = {
  grass: ["--grass", 0],
  flowers: ["--grass", 0.08],
  path: ["--path", 0],
  water: ["--water", 0],
  rock: ["--rockbg", 0],
  tree: ["--grass", -0.38],
  secret: ["--grass", -0.38],
  house: ["--roof", 0],
  bridge: ["--floor", -0.1],
  sand: ["--sand", 0],
  floor: ["--floor", 0],
  fence: ["--path-edge", 0],
};

/** Rozjaśnia (k > 0) albo przyciemnia (k < 0) kolor #rrggbb. */
function shade(hex: string, k: number): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m || !k) return hex.trim() || "#999";
  const n = parseInt(m[1], 16);
  const ch = (v: number) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k));
  return `rgb(${ch(n >> 16)} ${ch((n >> 8) & 255)} ${ch(n & 255)})`;
}

/** Minimapa z mgłą: ja (biała kropka), drużyna (żółte), potwory (czerwone), questy (fioletowe), rewanże (czerwone, także we mgle). */
export function Minimap({ grid, fog, me, mates, dots, alerts = [] }: { grid: Grid; fog: Set<string>; me: Pos; mates: Pos[]; dots: { p: Pos; color: string }[]; alerts?: Pos[] }) {
  const t = useT();
  const ref = useRef<HTMLCanvasElement>(null);
  const S = 5;
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    const view = ref.current?.closest(".adv-stage")?.querySelector(".adv-view");
    const cs = view ? getComputedStyle(view) : null;
    const colors: Record<string, string> = {};
    for (const [t, [v, k]] of Object.entries(VARS)) colors[t] = shade(cs?.getPropertyValue(v) || "#999999", k);
    c.fillStyle = `rgb(${cs?.getPropertyValue("--fog").trim() || "16 20 34"})`;
    c.fillRect(0, 0, grid.w * S, grid.h * S);
    for (let y = 0; y < grid.h; y++)
      for (let x = 0; x < grid.w; x++) {
        if (!fog.has(`${x},${y}`)) continue;
        c.fillStyle = colors[grid.tiles[y][x]] ?? "#999";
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
  return <canvas ref={ref} className="adv-minimap" width={grid.w * S} height={grid.h * S} aria-label={t("Minimapa")} />;
}
