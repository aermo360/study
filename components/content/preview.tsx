"use client";

import { useRef } from "react";
import { META_PX, TITLE_PX, parse, pixelWidth, truncate, type Block, type Inline } from "@/lib/content/analyze";
import type { AuditItem } from "@/lib/content/audit";

/* ------------------------------------------------------------------ wynik w Google */

/** Podgląd wyniku w Google (desktop albo telefon), z ucinaniem „…” jak w wyszukiwarce. */
export function SerpSnippet({ title, meta, url, mobile }: { title: string; meta: string; url: string; mobile?: boolean }) {
  const t = truncate(title || "(brak tytułu)", mobile ? 520 : TITLE_PX);
  const m = truncate(meta || "Google pokaże tu przypadkowy fragment strony, bo opis jest pusty: „Serwis rowerowy Wrocław Szprycha to serwis rowerowy Wrocław, w którym nasz serwis…”", mobile ? 700 : META_PX, 14);
  return (
    <div className={`ct-serp${mobile ? " ct-serp--mobile" : ""}`}>
      <div className="ct-serp__site">
        <span className="ct-serp__fav">S</span>
        <span>
          <strong>Szprycha</strong>
          <small>szprycha.pl{url.startsWith("/") ? ` › ${url.slice(1).replace(/\//g, " › ")}` : ""}</small>
        </span>
      </div>
      <div className="ct-serp__title">{t.text}</div>
      <div className={`ct-serp__desc${meta ? "" : " ct-serp__desc--auto"}`}>{m.text}</div>
      <div className="ct-serp__meter">
        <span className={pixelWidth(title) > TITLE_PX ? "ct-bad" : "ct-good"}>
          Tytuł: {pixelWidth(title)} / {TITLE_PX} px
        </span>
        <span className={!meta || pixelWidth(meta, 14) > META_PX ? "ct-bad" : "ct-good"}>
          Opis: {meta.length} znaków · {pixelWidth(meta, 14)} / {META_PX} px
        </span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ strona w telefonie */

function Inl({ i }: { i: Inline }) {
  // Tekst z pogrubieniami i linkami (z Markdownu), bez HTML-a od ucznia.
  const parts: React.ReactNode[] = [];
  let rest = i.text;
  const marks = [...i.bold.map((b) => ({ t: b, kind: "b" as const })), ...i.links.map((l) => ({ t: l.text, kind: "a" as const, href: l.href }))];
  let k = 0;
  while (rest) {
    let best: { at: number; m: (typeof marks)[number] } | null = null;
    for (const m of marks) {
      const at = m.t ? rest.indexOf(m.t) : -1;
      if (at >= 0 && (!best || at < best.at)) best = { at, m };
    }
    if (!best) {
      parts.push(<span key={k++} className="ct-plain">{rest}</span>);
      break;
    }
    if (best.at > 0) parts.push(<span key={k++} className="ct-plain">{rest.slice(0, best.at)}</span>);
    parts.push(best.m.kind === "b" ? <strong key={k++}>{best.m.t}</strong> : <a key={k++} className="ct-link" title={"href" in best.m ? best.m.href : ""}>{best.m.t}</a>);
    rest = rest.slice(best.at + best.m.t.length);
  }
  return <>{parts}</>;
}

function BlockView({ b }: { b: Block }) {
  switch (b.kind) {
    case "h1":
      return <h1>{b.text}</h1>;
    case "h2":
      return <h2>{b.text}</h2>;
    case "h3":
      return <h3>{b.text}</h3>;
    case "p":
      return (
        <p>
          <Inl i={b.inline} />
        </p>
      );
    case "ul":
    case "ol": {
      const L = b.kind;
      return (
        <L>
          {b.items.map((i, k) => (
            <li key={k}>
              <Inl i={i} />
            </li>
          ))}
        </L>
      );
    }
    case "img":
      return (
        <figure className={`ct-img${b.alt ? "" : " ct-img--noalt"}`}>
          <span aria-hidden>🖼</span>
          <figcaption>{b.alt ? `alt: ${b.alt}` : "Brak opisu (alt): czytnik ekranu i Google nie wiedzą, co tu jest"}</figcaption>
        </figure>
      );
  }
}

/**
 * Strona w telefonie z treści w Markdown. `scan`: „Test 5 sekund” (zwykły tekst rozmyty, zostaje to, co łapie oko).
 * `heat`: nakładka wzorca F (gdzie patrzy czytelnik).
 */
export function PhonePage({ md, title, scan, heat, label }: { md: string; title?: string; scan?: boolean; heat?: boolean; label?: string }) {
  const blocks = parse(md);
  return (
    <div className="ct-phone-wrap">
      {label && <div className="ct-phone__label">{label}</div>}
      <div className={`ct-phone${scan ? " ct-phone--scan" : ""}`}>
        <div className="ct-phone__bar">
          <span>szprycha.pl</span>
        </div>
        <div className="ct-phone__nav">
          <strong>Szprycha</strong>
          <span>Serwis · Sklep · Blog · Kontakt</span>
        </div>
        <div className="ct-phone__page">
          {title && <div className="ct-phone__tab">{title}</div>}
          {blocks.length === 0 ? <p className="ct-muted">Pusta strona.</p> : blocks.map((b, i) => <BlockView key={i} b={b} />)}
        </div>
        {heat && <div className="ct-heat" aria-hidden />}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ edytor */

type Tool = { label: string; title: string; apply: (sel: string) => { text: string; line?: boolean } };

const TOOLS: Tool[] = [
  { label: "H1", title: "Tytuł strony (jeden na stronę)", apply: (s) => ({ text: `# ${s || "Tytuł strony"}`, line: true }) },
  { label: "H2", title: "Śródtytuł sekcji", apply: (s) => ({ text: `## ${s || "Śródtytuł"}`, line: true }) },
  { label: "H3", title: "Podtytuł w sekcji", apply: (s) => ({ text: `### ${s || "Podtytuł"}`, line: true }) },
  { label: "• Lista", title: "Lista punktowana", apply: (s) => ({ text: (s || "Punkt pierwszy\nPunkt drugi\nPunkt trzeci").split("\n").map((l) => `- ${l}`).join("\n"), line: true }) },
  { label: "1. Kroki", title: "Lista numerowana", apply: (s) => ({ text: (s || "Pierwszy krok\nDrugi krok\nTrzeci krok").split("\n").map((l, i) => `${i + 1}. ${l}`).join("\n"), line: true }) },
  { label: "B", title: "Pogrubienie (tylko to, co ważne)", apply: (s) => ({ text: `**${s || "ważne"}**` }) },
  { label: "🔗 Link", title: "Link (wewnętrzny zaczyna się od /)", apply: (s) => ({ text: `[${s || "tekst linku"}](/kontakt)` }) },
  { label: "🖼 Obraz", title: "Obraz z opisem alt", apply: (s) => ({ text: `![${s || "co widać na obrazie"}](/zdjecie.jpg)`, line: true }) },
  { label: "¶ Akapit", title: "Nowy akapit (pusta linia)", apply: (s) => ({ text: `\n\n${s}` }) },
];

/** Edytor Markdown z paskiem: wstawia nagłówki, listy, pogrubienia, linki i obrazy w miejscu kursora. */
export function MarkdownEditor({ value, onChange, rows = 18, max }: { value: string; onChange: (v: string) => void; rows?: number; max: number }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const apply = (t: Tool) => {
    const el = ref.current;
    const a = el?.selectionStart ?? value.length;
    const b = el?.selectionEnd ?? value.length;
    const sel = value.slice(a, b);
    const r = t.apply(sel);
    const before = value.slice(0, a);
    const after = value.slice(b);
    let ins = r.text;
    if (r.line) {
      if (before && !before.endsWith("\n\n")) ins = (before.endsWith("\n") ? "\n" : "\n\n") + ins;
      if (after && !after.startsWith("\n\n")) ins += after.startsWith("\n") ? "\n" : "\n\n";
    }
    const next = before + ins + after;
    onChange(next);
    requestAnimationFrame(() => {
      el?.focus();
      const pos = (before + ins).length;
      el?.setSelectionRange(pos, pos);
    });
  };
  return (
    <div className="ct-editor" data-coach="editor">
      <div className="ct-editor__tools" role="toolbar" aria-label="Formatowanie">
        {TOOLS.map((t) => (
          <button key={t.label} type="button" title={t.title} onMouseDown={(e) => e.preventDefault()} onClick={() => apply(t)}>
            {t.label}
          </button>
        ))}
      </div>
      <textarea ref={ref} className="ct-editor__area" rows={rows} value={value} onChange={(e) => onChange(e.target.value)} spellCheck aria-label="Treść strony (Markdown)" />
      {value.length > max && (
        <p className="ct-bad" role="alert">
          Za długi tekst: {value.length} z {max} znaków. Skróć go, inaczej praca się nie zapisze.
        </p>
      )}
      <div className="ct-editor__help">
        <code># Tytuł</code> <code>## Śródtytuł</code> <code>- lista</code> <code>1. krok</code> <code>**pogrubienie**</code> <code>[link](/cennik)</code> <code>![opis](/obraz.jpg)</code> · pusta linia = nowy akapit
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ audyt */

export function ScoreRing({ pct, size = 64 }: { pct: number; size?: number }) {
  const r = size / 2 - 6;
  const c = 2 * Math.PI * r;
  const cls = pct >= 80 ? "ct-ring--good" : pct >= 50 ? "ct-ring--mid" : "ct-ring--bad";
  return (
    <svg className={`ct-ring ${cls}`} width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Wynik audytu ${pct}%`}>
      <circle cx={size / 2} cy={size / 2} r={r} className="ct-ring__bg" />
      <circle cx={size / 2} cy={size / 2} r={r} className="ct-ring__fg" strokeDasharray={`${(c * pct) / 100} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x="50%" y="54%" textAnchor="middle" dominantBaseline="middle">
        {pct}
      </text>
    </svg>
  );
}

/** Audyt na żywo: wynik, pozycje z ✓ / ◐ / ✗, wyjaśnienie i „Pokaż gdzie”. */
export function AuditPanel({ items, score, onShow }: { items: AuditItem[]; score: number; onShow: (i: AuditItem) => void }) {
  return (
    <div className="ct-audit" data-coach="audit">
      <div className="ct-audit__head">
        <ScoreRing pct={score} />
        <div>
          <strong>Audyt na żywo</strong>
          <p className="ct-muted">Liczy się przy każdej zmianie. Ocena po oddaniu sprawdza te same punkty.</p>
        </div>
      </div>
      <ul className="ct-audit__list">
        {items.map((i) => {
          const state = i.score >= 0.999 ? "ok" : i.score > 0 ? "part" : "no";
          return (
            <li key={i.id} className={`ct-audit__item ct-audit__item--${state}`}>
              <span className="ct-audit__mark">{state === "ok" ? "✓" : state === "part" ? "◐" : "✗"}</span>
              <div>
                <strong>{i.label}</strong>
                {i.detail && <span className="ct-muted"> · {i.detail}</span>}
                {state !== "ok" && (
                  <>
                    <p>{i.fix}</p>
                    <button type="button" className="gtm-btn gtm-btn--text gtm-btn--small" onClick={() => onShow(i)}>
                      👉 Pokaż gdzie
                    </button>
                  </>
                )}
              </div>
              <span className="ct-muted">
                {Math.round(i.points * i.score)}/{i.points}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
