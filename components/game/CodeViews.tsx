"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { checkSelector, runRules, widthsFor, type CheckResult } from "@/lib/game/checks";
import type { Snippet } from "@/lib/game/types";
import type { ViewProps } from "./ClosedViews";
import { indentOnKey } from "@/components/playground/codeKeys";
import { GameFrame } from "./GameFrame";
import { useLang, useT } from "./lang-context";
import { CodeBlock, Rich } from "./Rich";

function Editor({ label, value, onChange, disabled, rows = 10 }: { label: string; value: string; onChange: (v: string) => void; disabled?: boolean; rows?: number }) {
  const escaped = useRef(false);
  const t = useT();
  return (
    <label className="gra-editor">
      <span className="gra-editor__label">{label}</span>
      <textarea
        className="gra-editor__area"
        value={value}
        rows={rows}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          // Esc, potem Tab: wyjście z pola klawiaturą (jak w piaskownicy).
          if (e.key === "Escape") escaped.current = true;
          else if (e.key === "Tab" && escaped.current) escaped.current = false;
          else {
            escaped.current = false;
            indentOnKey(e, onChange);
          }
        }}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        wrap="off"
        disabled={disabled}
        aria-label={t("Kod: {label}", { label })}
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
  const t = useT();
  const { lang } = useLang();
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
    const r = runRules(task.rules, docs.current, { html: code.html, css: code.css ?? "" }, lang);
    setResults(r);
    onSubmit({
      kind: "code",
      passed: r.filter((x) => x.ok).map((x) => x.id),
      code: JSON.stringify(code).slice(0, 10_000),
    });
  };

  const failed = results?.filter((r) => !r.ok) ?? [];
  const label = { fix: t("Napraw stronę"), mimic: t("Odwzoruj cel"), flex: t("Ustaw pudełka"), responsive: t("Strona na telefonie") }[task.variant];

  return (
    <div className="gra-codetask">
      <div className="gra-codetask__editors">
        {(task.edit === "html" || task.edit === "both") && (
          <Editor label="index.html" value={code.html} onChange={(html) => setCode((c) => ({ ...c, html }))} disabled={finished} rows={task.edit === "both" ? 9 : 14} />
        )}
        {task.edit === "css" && task.starter.html && (
          <details className="gra-fixed">
            <summary>{t("index.html (tylko do odczytu)")}</summary>
            <CodeBlock code={task.starter.html} />
          </details>
        )}
        {(task.edit === "css" || task.edit === "both") && (
          <Editor label="style.css" value={code.css ?? ""} onChange={(css) => setCode((c) => ({ ...c, css }))} disabled={finished} rows={task.edit === "both" ? 9 : 14} />
        )}
        <div className="gra-row">
          <button type="button" className="gra-btn gra-btn--primary" onClick={check} disabled={busy || !ready || finished}>
            {busy ? t("Sprawdzam…") : ready ? t("Sprawdź ✔") : t("Odświeżam podgląd…")}
          </button>
          <span className="gra-muted gra-small">{label}</span>
        </div>
        {results && !finished && (
          <div className="gra-checks" aria-live="polite">
            <p>
              <strong>{t("{done} z {total}", { done: results.length - failed.length, total: results.length })}</strong> {t("reguł zaliczonych.")}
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
            <figcaption>{t("🎯 Cel")}</figcaption>
            <GameFrame snippet={task.target} width={widths[widths.length - 1]} height={260} title={t("Cel")} />
          </figure>
        )}
        {widths.map((w) => (
          <figure key={w}>
            <figcaption>{widths.length > 1 ? `${t("Twój podgląd")} · ${w} px${w < 500 ? " 📱" : " 💻"}` : t("Twój podgląd")}</figcaption>
            <GameFrame
              snippet={shown}
              width={w}
              height={task.target ? 260 : 340}
              title={t("Podgląd {w} px", { w })}
              onDoc={(doc) => {
                docs.current.set(w, doc);
                setLoaded((l) => ({ ...l, [w]: keyOf(shown) }));
              }}
            />
          </figure>
        ))}
        {solution && (
          <figure>
            <figcaption>{t("Wzorzec")}</figcaption>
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
  const t = useT();
  const { lang } = useLang();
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
    const res = live.trim() ? checkSelector(doc, live, task.targets, task.forbid, lang) : null;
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
  }, [doc, live, task.targets, task.forbid, lang]);

  const shoot = () => {
    if (!doc) return;
    const res = checkSelector(doc, selector, task.targets, task.forbid, lang);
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
          <input className="gra-input gra-input--mono" value={selector} onChange={(e) => setSelector(e.target.value)} placeholder={t("np. .menu a")} disabled={finished} autoFocus aria-label={t("Selektor")} />
          <span className="gra-code-brace">{"{ … }"}</span>
          <button type="submit" className="gra-btn gra-btn--primary" disabled={busy || !selector.trim() || !doc || finished}>
            {busy ? "…" : t("Strzel 🎯")}
          </button>
        </form>
        {message && !finished && (
          <p className="gra-hint">
            <Rich text={message} />
          </p>
        )}
        {solution && (
          <p>
            {t("Przykładowe rozwiązanie:")} <code className="gra-inline">{solution}</code>
          </p>
        )}
        <p className="gra-small gra-muted">
          <span className="gra-legend gra-legend--target" /> {t("cele")} · <span className="gra-legend gra-legend--hit" /> {t("trafione przez Twój selektor")}
        </p>
      </div>
      <div className="gra-codetask__previews">
        <div ref={wrap} className="gra-sniper">
          <GameFrame snippet={{ html: task.html, css: task.css }} width={WIDTH} height={360} title={t("Strzelnica")} onDoc={setDoc} />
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
