import { Fragment, type ReactNode } from "react";
import { tokenizeCss, tokenizeHtml } from "@/lib/highlight";

/** Prosty markdown z treści zadań: `kod` i **pogrubienie**. Nic więcej. */
export function Rich({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  const re = /`([^`]+)`|\*\*([^*]+)\*\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    parts.push(m[1] !== undefined ? <code key={m.index} className="gra-inline">{m[1]}</code> : <strong key={m.index}>{m[2]}</strong>);
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts.map((p, i) => <Fragment key={i}>{p}</Fragment>)}</>;
}

/** Kod z kolorowaniem (tokenizatory slajdów, lib/highlight.ts). */
export function CodeBlock({ code, lang = "html", className = "" }: { code: string; lang?: "html" | "css"; className?: string }) {
  const tokens = lang === "css" ? tokenizeCss(code) : tokenizeHtml(code);
  return (
    <pre className={`gra-code ${className}`}>
      <code>
        {tokens.map((t, i) => (t.cls ? <span key={i} className={`t-${t.cls}`}>{t.text}</span> : <Fragment key={i}>{t.text}</Fragment>))}
      </code>
    </pre>
  );
}

/** Jedna linia kodu z kolorowaniem (do list linii: spot, order). */
export function CodeLine({ code, lang = "html" }: { code: string; lang?: "html" | "css" }) {
  const tokens = lang === "css" ? tokenizeCss(code) : tokenizeHtml(code);
  return (
    <code className="gra-line-code">
      {tokens.map((t, i) => (t.cls ? <span key={i} className={`t-${t.cls}`}>{t.text}</span> : <Fragment key={i}>{t.text}</Fragment>))}
    </code>
  );
}
