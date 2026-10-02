"use client";

import type { CSSProperties } from "react";
import { tokenize } from "@/lib/highlight";
import { useSyncedState } from "./useSyncedState";

const CONTROLS = {
  direction: { property: "flex-direction", values: ["row", "column"] },
  justify: { property: "justify-content", values: ["flex-start", "center", "space-between", "flex-end"] },
  align: { property: "align-items", values: ["stretch", "flex-start", "center", "flex-end"] },
  gap: { property: "gap", values: ["0", "16px", "40px"] },
} as const;

type Key = keyof typeof CONTROLS;
type State = Record<Key, string>;

const KEYS = Object.keys(CONTROLS) as Key[];
const DEFAULTS: State = { direction: "row", justify: "flex-start", align: "stretch", gap: "16px" };

/**
 * Flexbox na przełącznikach: przyciski ustawiają właściwości kontenera, obok widać trzy elementy i kod CSS.
 * `only` = lista przełączników do pokazania ("direction,justify,align,gap"), żeby wprowadzać je po kolei.
 */
export function FlexLab({ only }: { only?: string }) {
  const wanted = (only ?? "").split(",").map((k) => k.trim());
  const shown = KEYS.filter((k) => !only || wanted.includes(k));
  const [state, setState] = useSyncedState<State>(`flexlab:${shown.join(",")}`, DEFAULTS);

  const css = [".rzad {", "  display: flex;", ...shown.map((k) => `  ${CONTROLS[k].property}: ${state[k]};`), "}"].join("\n");
  const box: CSSProperties = {
    flexDirection: state.direction as CSSProperties["flexDirection"],
    justifyContent: state.justify,
    alignItems: state.align,
    gap: state.gap === "0" ? 0 : `${Number.parseInt(state.gap, 10) * 2}px`,
  };

  return (
    <div className="fl">
      <div className="fl__figure">
        <div className="fl__box" style={box} aria-hidden>
          <span className="fl__item fl__item--a">1</span>
          <span className="fl__item fl__item--b">2</span>
          <span className="fl__item fl__item--c">3</span>
        </div>
        <p className="fl__axis">Oś główna: {state.direction === "row" ? "w prawo →" : "w dół ↓"}</p>
      </div>

      <div className="fl__side">
        {shown.map((key) => (
          <div key={key} className="fl__ctl" role="group" aria-label={CONTROLS[key].property}>
            <span className="fl__name">{CONTROLS[key].property}</span>
            <div className="fl__values">
              {CONTROLS[key].values.map((value) => (
                <button key={value} type="button" aria-pressed={state[key] === value} onClick={() => setState({ ...state, [key]: value })}>
                  {value}
                </button>
              ))}
            </div>
          </div>
        ))}

        <pre className="uni-code fl__code">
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
      </div>
    </div>
  );
}
