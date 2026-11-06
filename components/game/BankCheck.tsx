"use client";

import { useState } from "react";
import { checkSelector, runRules, widthsFor, type CheckResult } from "@/lib/game/checks";
import type { Rule, Snippet } from "@/lib/game/types";
import { GameFrame } from "./GameFrame";

export type CheckItem =
  | { kind: "code"; id: string; prompt: string; rules: Rule[]; starter: Snippet; solution: Snippet; widths: number[] }
  | { kind: "selector"; id: string; prompt: string; html: string; css?: string; targets: number[]; solution: string; forbid: string[] };

type Verdict = { ok: boolean; detail: string };

/** Jedna wersja kodu (start albo rozwiązanie) w ramkach wszystkich szerokości reguł. */
function Run({ snippet, rules, widths, onResult }: { snippet: Snippet; rules: Rule[]; widths: number[]; onResult: (r: CheckResult[]) => void }) {
  const [docs] = useState(() => new Map<number, Document>());
  const all = widthsFor(rules, widths);
  return (
    <div className="flex gap-2">
      {all.map((w) => (
        <div key={w} style={{ width: 160 }}>
          <GameFrame
            snippet={snippet}
            width={w}
            height={300}
            title={`${w}px`}
            onDoc={(doc) => {
              docs.set(w, doc);
              if (all.every((x) => docs.has(x))) setTimeout(() => onResult(runRules(rules, docs, { html: snippet.html, css: snippet.css ?? "" })), 50);
            }}
          />
        </div>
      ))}
    </div>
  );
}

function CodeRow({ item }: { item: Extract<CheckItem, { kind: "code" }> }) {
  const [start, setStart] = useState<CheckResult[] | null>(null);
  const [sol, setSol] = useState<CheckResult[] | null>(null);
  const verdict: Verdict | null =
    start && sol
      ? {
          ok: start.some((r) => !r.ok) && sol.every((r) => r.ok),
          detail: [
            start.every((r) => r.ok) ? "START PRZECHODZI WSZYSTKO" : `start: ${start.filter((r) => !r.ok).length} reguł nie przechodzi`,
            sol.every((r) => r.ok) ? "rozwiązanie OK" : `ROZWIĄZANIE NIE PRZECHODZI: ${sol.filter((r) => !r.ok).map((r) => `${r.id} (${r.message})`).join("; ")}`,
          ].join(" · "),
        }
      : null;
  return <Row id={item.id} prompt={item.prompt} verdict={verdict}>
    <Run snippet={item.starter} rules={item.rules} widths={item.widths} onResult={setStart} />
    <Run snippet={item.solution} rules={item.rules} widths={item.widths} onResult={setSol} />
  </Row>;
}

function SelectorRow({ item }: { item: Extract<CheckItem, { kind: "selector" }> }) {
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  return (
    <Row id={item.id} prompt={item.prompt} verdict={verdict}>
      <div style={{ width: 200 }}>
        <GameFrame
          snippet={{ html: item.html, css: item.css }}
          width={640}
          height={300}
          title="selektor"
          onDoc={(doc) => {
            const r = checkSelector(doc, item.solution, item.targets, item.forbid);
            const loose = checkSelector(doc, "*", item.targets, []);
            setVerdict({ ok: r.ok && !loose.ok, detail: `${item.solution} → ${r.message}` });
          }}
        />
      </div>
    </Row>
  );
}

function Row({ id, prompt, verdict, children }: { id: string; prompt: string; verdict: Verdict | null; children: React.ReactNode }) {
  return (
    <li className="flex flex-col gap-2 border-b border-line py-3" data-check-id={id} data-check={verdict ? (verdict.ok ? "ok" : "fail") : "pending"}>
      <div className="flex flex-wrap items-baseline gap-3">
        <strong className="num">{id}</strong>
        <span className={verdict ? (verdict.ok ? "text-moss" : "font-semibold text-accent") : "text-muted"}>{verdict ? (verdict.ok ? "✅ " : "❌ ") + verdict.detail : "sprawdzam…"}</span>
      </div>
      <p className="text-xs text-muted">{prompt.replace(/[`*]/g, "").slice(0, 140)}</p>
      <div className="flex flex-wrap gap-4">{children}</div>
    </li>
  );
}

export function BankCheck({ items }: { items: CheckItem[] }) {
  return (
    <ul>
      {items.map((it) => (it.kind === "code" ? <CodeRow key={it.id} item={it} /> : <SelectorRow key={it.id} item={it} />))}
    </ul>
  );
}
