"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { checkSelector, runRules, widthsFor, type CheckResult } from "@/lib/game/checks";
import type { Snippet } from "@/lib/game/types";
import type { ViewProps } from "./ClosedViews";
import { GameFrame } from "./GameFrame";
import { CodeBlock, Rich } from "./Rich";

/** Tab = dwie spacje, Enter zachowuje wcięcie (jak w piaskownicy, components/playground/Playground.tsx). */
function onCodeKey(e: KeyboardEvent<HTMLTextAreaElement>, set: (v: string) => void) {
  if (e.shiftKey || e.metaKey || e.ctrlKey || e.altKey || (e.key !== "Tab" && e.key !== "Enter")) return;
  const el = e.currentTarget;
  const { selectionStart: start, selectionEnd: end, value } = el;
  const insert = e.key === "Tab" ? "  " : `\n${/^[ \t]*/.exec(value.slice(value.lastIndexOf("\n", start - 1) + 1, start))![0]}`;
  e.preventDefault();
  if (!document.execCommand("insertText", false, insert)) {
    set(value.slice(0, start) + insert + value.slice(end));
    requestAnimationFrame(() => el.setSelectionRange(start + insert.length, start + insert.length));
  }
}

function Editor({ label, value, onChange, disabled, rows = 10 }: { label: string; value: string; onChange: (v: string) => void; disabled?: boolean; rows?: number }) {
  return (
    <label className="gra-editor">
      <span className="gra-editor__label">{label}</span>
      <textarea
        className="gra-editor__area"
        value={value}
        rows={rows}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => onCodeKey(e, onChange)}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        wrap="off"
        disabled={disabled}
        aria-label={`Kod: ${label}`}
      />
    </label>
  );
}

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

const keyOf = (s: Snippet) => `${s.html}\u0000${s.css ?? ""}`;

// ---- Napraw / Odwzoruj / Ustaw pudełka / Telefon ---------------------------------------------

export function CodeView({ task, busy, feedback, onSubmit }: ViewProps<"code">) {
  const [code, setCode] = useState<Snippet>({ html: task.starter.html, css: task.starter.css ?? "" });
  const shown = useDebounced(code, 300);
  const docs = useRef(new Map<number, Document>());
  const [loaded, setLoaded] = useState<Record<number, string>>({});
  const [results, setResults] = useState<CheckResult[] | null>(null);
  const widths = useMemo(() => widthsFor(task.rules, task.widths), [task.rules, task.widths]);
  const finished = !!feedback?.finished;
  const solution = feedback?.reveal?.type === "solution" ? feedback.reveal.snippet : null;
  // Porównanie treści, nie obiektów: ten sam kod nie przeładowuje ramki, a nadal jest „wczytany”.
  const ready = widths.every((w) => loaded[w] === keyOf(shown)) && keyOf(shown) === keyOf(code);

  const check = () => {
    const r = runRules(task.rules, docs.current, { html: code.html, css: code.css ?? "" });
    setResults(r);
    onSubmit({
      kind: "code",
      passed: r.filter((x) => x.ok).map((x) => x.id),
      code: JSON.stringify(code).slice(0, 10_000),
    });
  };

  const failed = results?.filter((r) => !r.ok) ?? [];
  const label = { fix: "Napraw stronę", mimic: "Odwzoruj cel", flex: "Ustaw pudełka", responsive: "Strona na telefonie" }[task.variant];

  return (
    <div className="gra-codetask">
      <div className="gra-codetask__editors">
        {(task.edit === "html" || task.edit === "both") && (
          <Editor label="index.html" value={code.html} onChange={(html) => setCode((c) => ({ ...c, html }))} disabled={finished} rows={task.edit === "both" ? 9 : 14} />
        )}
        {task.edit === "css" && task.starter.html && (
          <details className="gra-fixed">
            <summary>index.html (tylko do odczytu)</summary>
            <CodeBlock code={task.starter.html} />
          </details>
        )}
        {(task.edit === "css" || task.edit === "both") && (
          <Editor label="style.css" value={code.css ?? ""} onChange={(css) => setCode((c) => ({ ...c, css }))} disabled={finished} rows={task.edit === "both" ? 9 : 14} />
        )}
        <div className="gra-row">
          <button type="button" className="gra-btn gra-btn--primary" onClick={check} disabled={busy || !ready || finished}>
            {busy ? "Sprawdzam…" : ready ? "Sprawdź ✔" : "Odświeżam podgląd…"}
          </button>
          <span className="gra-muted gra-small">{label}</span>
        </div>
        {results && !finished && (
          <div className="gra-checks" aria-live="polite">
            <p>
              <strong>
                {results.length - failed.length} z {results.length}
              </strong>{" "}
              reguł zaliczonych.
            </p>
            <ul>
              {failed.map((f) => (
                <li key={f.id}>
                  ❌ <Rich text={f.message ?? ""} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div className="gra-codetask__previews">
        {task.target && (
          <figure>
            <figcaption>🎯 Cel</figcaption>
            <GameFrame snippet={task.target} width={widths[widths.length - 1]} height={260} title="Cel" />
          </figure>
        )}
        {widths.map((w) => (
          <figure key={w}>
            <figcaption>{widths.length > 1 ? `Twój podgląd · ${w} px${w < 500 ? " 📱" : " 💻"}` : "Twój podgląd"}</figcaption>
            <GameFrame
              snippet={shown}
              width={w}
              height={task.target ? 260 : 340}
              title={`Podgląd ${w} px`}
              onDoc={(doc) => {
                docs.current.set(w, doc);
                setLoaded((l) => ({ ...l, [w]: keyOf(shown) }));
              }}
            />
          </figure>
        ))}
        {solution && (
          <figure>
            <figcaption>Wzorzec</figcaption>
            <SolutionDiff mine={code} solution={solution} />
          </figure>
        )}
      </div>
    </div>
  );
}

/** Twój kod vs wzorzec: linie wzorca, których brakuje u Ciebie, są podświetlone. */
function SolutionDiff({ mine, solution }: { mine: Snippet; solution: Snippet }) {
  const blocks: { name: string; lang: "html" | "css"; mine: string; sol: string }[] = [];
  if (solution.html.trim() !== mine.html.trim()) blocks.push({ name: "index.html", lang: "html", mine: mine.html, sol: solution.html });
  if ((solution.css ?? "").trim() !== (mine.css ?? "").trim()) blocks.push({ name: "style.css", lang: "css", mine: mine.css ?? "", sol: solution.css ?? "" });
  return (
    <div className="gra-stack">
      {blocks.map((b) => {
        const have = new Set(b.mine.split("\n").map((l) => l.trim()));
        return (
          <div key={b.name}>
            <p className="gra-small gra-muted">{b.name}</p>
            <pre className="gra-code">
              {b.sol.split("\n").map((line, i) => (
                <span key={i} className={have.has(line.trim()) ? "" : "gra-diff-add"}>
                  {line}
                  {"\n"}
                </span>
              ))}
            </pre>
          </div>
        );
      })}
    </div>
  );
}

// ---- Snajper selektorów ----------------------------------------------------------------

type Box = { x: number; y: number; w: number; h: number; kind: "target" | "hit" | "both" };

export function SelectorView({ task, busy, feedback, onSubmit }: ViewProps<"selector">) {
  const [selector, setSelector] = useState("");
  const live = useDebounced(selector, 200);
  const [doc, setDoc] = useState<Document | null>(null);
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [message, setMessage] = useState("");
  const wrap = useRef<HTMLDivElement>(null);
  const finished = !!feedback?.finished;
  const solution = feedback?.reveal?.type === "selector" ? feedback.reveal.selector : null;
  const WIDTH = 640;

  useEffect(() => {
    if (!doc) return;
    const res = live.trim() ? checkSelector(doc, live, task.targets, task.forbid) : null;
    const all = Array.from(doc.body.querySelectorAll("*"));
    const scale = (wrap.current?.clientWidth ?? WIDTH) / WIDTH;
    const ids = new Set([...task.targets, ...(res?.hit ?? [])]);
    setBoxes(
      [...ids].map((i) => {
        const r = all[i].getBoundingClientRect();
        const isT = task.targets.includes(i);
        const isH = res?.hit.includes(i) ?? false;
        return { x: r.left * Math.min(1, scale), y: r.top * Math.min(1, scale), w: r.width * Math.min(1, scale), h: r.height * Math.min(1, scale), kind: isT && isH ? "both" : isT ? "target" : "hit" };
      }),
    );
    setMessage(res?.message ?? "");
  }, [doc, live, task.targets, task.forbid]);

  const shoot = () => {
    if (!doc) return;
    const res = checkSelector(doc, selector, task.targets, task.forbid);
    setMessage(res.message);
    onSubmit({ kind: "code", passed: res.ok ? ["match"] : [], code: selector.slice(0, 500) });
  };

  return (
    <div className="gra-codetask">
      <div className="gra-codetask__editors">
        <CodeBlock code={task.html} />
        <form
          className="gra-row"
          onSubmit={(e) => {
            e.preventDefault();
            shoot();
          }}
        >
          <input className="gra-input gra-input--mono" value={selector} onChange={(e) => setSelector(e.target.value)} placeholder="np. .menu a" disabled={finished} autoFocus aria-label="Selektor" />
          <span className="gra-code-brace">{"{ … }"}</span>
          <button type="submit" className="gra-btn gra-btn--primary" disabled={busy || !selector.trim() || !doc || finished}>
            {busy ? "…" : "Strzel 🎯"}
          </button>
        </form>
        {message && !finished && (
          <p className="gra-hint">
            <Rich text={message} />
          </p>
        )}
        {solution && (
          <p>
            Przykładowe rozwiązanie: <code className="gra-inline">{solution}</code>
          </p>
        )}
        <p className="gra-small gra-muted">
          <span className="gra-legend gra-legend--target" /> cele · <span className="gra-legend gra-legend--hit" /> trafione przez Twój selektor
        </p>
      </div>
      <div className="gra-codetask__previews">
        <div ref={wrap} className="gra-sniper">
          <GameFrame snippet={{ html: task.html, css: task.css }} width={WIDTH} height={360} title="Strzelnica" onDoc={setDoc} />
          <div className="gra-sniper__overlay" aria-hidden>
            {boxes.map((b, i) => (
              <span key={i} className={`gra-sniper__box gra-sniper__box--${b.kind}`} style={{ left: b.x, top: b.y, width: b.w, height: b.h }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
