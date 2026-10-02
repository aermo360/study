"use client";

import type { CSSProperties } from "react";
import { tokenize } from "@/lib/highlight";
import { useSyncedState } from "./useSyncedState";

type Box = { margin: number; border: number; padding: number; borderBox: boolean };

/** Rysunek jest powiększony względem wartości w CSS, żeby warstwy było widać z końca sali. */
const SCALE = 2;
const WIDTH = 200;
const HEIGHT = 70;

const LAYERS = [
  { key: "margin", max: 40, note: "odstęp na zewnątrz" },
  { key: "border", max: 20, note: "ramka" },
  { key: "padding", max: 40, note: "odstęp w środku" },
] as const;

const px = (n: number) => `${n * SCALE}px`;
const num = (v: string | undefined, fallback: number, max: number) => Math.min(max, Math.max(0, Number.parseInt(v ?? "", 10) || fallback));

/**
 * Box model na suwakach: margin, border i padding zmieniają rysunek pudełka i kod CSS obok.
 * Przełącznik `box-sizing` pokazuje, ile miejsca pudełko naprawdę zajmuje. Wartości startowe jako napisy.
 */
export function BoxModel({ margin, border, padding, label = "Treść" }: { margin?: string; border?: string; padding?: string; label?: string }) {
  const [box, setBox] = useSyncedState<Box>(`boxmodel:${label}`, {
    margin: num(margin, 20, 40),
    border: num(border, 4, 20),
    padding: num(padding, 20, 40),
    borderBox: false,
  });

  const inner = box.borderBox ? Math.max(0, WIDTH - 2 * box.padding - 2 * box.border) : WIDTH;
  const outer = inner + 2 * box.padding + 2 * box.border;
  const css = [
    ".pudelko {",
    `  width: ${WIDTH}px;`,
    `  padding: ${box.padding}px;`,
    `  border: ${box.border}px solid;`,
    `  margin: ${box.margin}px;`,
    ...(box.borderBox ? ["  box-sizing: border-box;"] : []),
    "}",
  ].join("\n");

  return (
    <div className="bm">
      <div className="bm__figure" aria-hidden>
        <div className="bm__margin" style={{ padding: px(box.margin) }}>
          <div className="bm__border" style={{ borderWidth: px(box.border), padding: px(box.padding) }}>
            <div className="bm__content" style={{ width: px(inner), height: px(HEIGHT) }}>
              {label}
            </div>
          </div>
        </div>
      </div>

      <div className="bm__side">
        {LAYERS.map(({ key, max, note }) => (
          <label key={key} className="bm__ctl">
            <span className={`bm__swatch bm__swatch--${key}`} />
            <span className="bm__name">
              {key}
              <small>{note}</small>
            </span>
            <input
              type="range"
              min={0}
              max={max}
              step={2}
              value={box[key]}
              onChange={(e) => setBox({ ...box, [key]: Number(e.target.value) })}
              aria-label={`${key} w pikselach`}
            />
            <output>{box[key]}px</output>
          </label>
        ))}

        <div className="bm__sizing" role="group" aria-label="box-sizing">
          {[false, true].map((value) => (
            <button key={String(value)} type="button" aria-pressed={box.borderBox === value} onClick={() => setBox({ ...box, borderBox: value })}>
              {value ? "border-box" : "content-box"}
            </button>
          ))}
        </div>

        <pre className="uni-code bm__code">
          <code>
            {tokenize(css, "css").map((t, i) =>
              t.cls ? (
                <span key={i} className={t.cls}>
                  {t.text}
                </span>
              ) : (
                t.text
              ),
            )}
          </code>
        </pre>

        <p className="bm__sum" style={{ "--bm-w": outer } as CSSProperties}>
          {box.borderBox ? (
            <>
              Pudełko ma dokładnie <b>{outer}px</b> szerokości. Na treść zostaje {inner}px.
            </>
          ) : (
            <>
              Pudełko ma <b>{outer}px</b> szerokości: {WIDTH} + 2 × {box.padding} + 2 × {box.border}.
            </>
          )}
        </p>
      </div>
    </div>
  );
}
