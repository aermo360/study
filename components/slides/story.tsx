import { Children, cloneElement, isValidElement, type CSSProperties, type ReactElement, type ReactNode } from "react";

/**
 * Komponenty „opowieści” i animacji do slajdów (app/slides-story.css).
 * Animacje startują, gdy slajd staje się widoczny (display: none → flex restartuje CSS animation),
 * kolory wyłącznie z tokenów --uni-*. Wszystkie propsy to napisy, bo MDX blokuje wyrażenia JS.
 */

const vars = (v: Record<string, string | number>) => v as CSSProperties;

// ---- Oś czasu ---------------------------------------------------------------

export function Timeline({ children }: { children: ReactNode }) {
  let i = 0;
  return (
    <div className="tl">
      {Children.map(children, (child) =>
        isValidElement(child) ? cloneElement(child as ReactElement<{ i?: number }>, { i: i++ }) : child,
      )}
    </div>
  );
}

/** `note` = krótkie wyjaśnienie pojęcia, `who` = autor. */
export function TimelineItem({ year, title, note, who, i = 0 }: { year: string; title: string; note?: string; who?: string; i?: number }) {
  return (
    <div className="tl__item" style={vars({ "--i": i })}>
      <span className="tl__year">{year}</span>
      <span className="tl__dot" aria-hidden />
      <span className="tl__title">{title}</span>
      {note && <span className="tl__note">{note}</span>}
      {who && <span className="tl__who">{who}</span>}
    </div>
  );
}

// ---- Słowniczek na slajdzie ------------------------------------------------------

/** Wyjaśnienia trudnych pojęć w kontekście slajdu — ramka na dole treści. */
export function Explain({ children }: { children: ReactNode }) {
  return (
    <div className="xp" role="note" aria-label="Słowniczek">
      {children}
    </div>
  );
}

export function Term({ word, children }: { word: string; children: ReactNode }) {
  return (
    <div className="xp__item">
      <span className="xp__word">{word}</span>
      <span className="xp__text">{children}</span>
    </div>
  );
}

// ---- Kody QR ----------------------------------------------------------------

export function QrRow({ children }: { children: ReactNode }) {
  return <div className="qr-row">{children}</div>;
}

export function Qr({ src, label, caption }: { src: string; label: string; caption?: string }) {
  return (
    <figure className="qr">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={`Kod QR: ${label}`} />
      <figcaption>
        <b>{label}</b>
        {caption && <span>{caption}</span>}
      </figcaption>
    </figure>
  );
}

// ---- Tokenizacja ------------------------------------------------------------

/** Deterministyczny „numer tokenu” do wizualizacji (nie jest prawdziwym ID z tokenizera). */
function fakeTokenId(token: string): number {
  let h = 7;
  for (const ch of token) h = (h * 31 + ch.charCodeAt(0)) % 99991;
  return 1000 + (h % 48000);
}

/** `text` = tokeny rozdzielone „|”, np. "Kup|uję| nowe| buty". Spacja na początku tokenu jest pokazana jako ␣. */
export function Tokens({ text }: { text: string }) {
  const tokens = text.split("|");
  return (
    <div className="tk" aria-label={`Tokeny: ${tokens.join(" · ")}`}>
      {tokens.map((t, i) => (
        <span key={i} className="tk__chip" style={vars({ "--i": i })}>
          <span className="tk__text">
            {t.startsWith(" ") && <span className="tk__space">␣</span>}
            {t.trim()}
          </span>
          <span className="tk__id">{fakeTokenId(t)}</span>
        </span>
      ))}
    </div>
  );
}

// ---- Mapa słów (embeddingi w 2D) --------------------------------------------

/**
 * `points` = "słowo:x,y:grupa;…" (x, y w % obszaru), `groups` = "a:Zwierzęta;b:Transport;…".
 * Słowa z jednej grupy pojawiają się razem, grupa po grupie.
 */
export function WordMap({ points, groups }: { points: string; groups: string }) {
  const groupList = groups.split(";").map((g) => {
    const [key, label] = g.split(":");
    return { key: key.trim(), label: label?.trim() ?? key };
  });
  const order = new Map(groupList.map((g, i) => [g.key, i]));
  const items = points
    .split(";")
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      const [word, pos, group] = p.split(":");
      const [x, y] = pos.split(",").map(Number);
      return { word, x, y, group: group?.trim() ?? "a" };
    });
  return (
    <div className="wm">
      <div className="wm__area" role="img" aria-label="Mapa znaczeń słów: podobne słowa leżą blisko siebie">
        {items.map((it) => (
          <span
            key={it.word}
            className={`wm__pt wm--${it.group}`}
            style={vars({ left: `${it.x}%`, top: `${it.y}%`, "--g": order.get(it.group) ?? 0 })}
          >
            <span className="wm__dot" aria-hidden />
            {it.word}
          </span>
        ))}
      </div>
      <div className="wm__legend">
        {groupList.map((g) => (
          <span key={g.key} className={`wm__key wm--${g.key}`}>
            <span className="wm__dot" aria-hidden />
            {g.label}
          </span>
        ))}
      </div>
    </div>
  );
}

// ---- Czytanie sekwencyjne a transformer --------------------------------------

export function ReadingModes({ sentence }: { sentence: string }) {
  const words = sentence.split(" ");
  const row = (mode: "seq" | "all", label: string) => (
    <div className={`rm rm--${mode}`}>
      <span className="rm__label">{label}</span>
      <div className="rm__words">
        {words.map((w, i) => (
          <span key={i} className="rm__word" style={vars({ "--i": i, "--n": words.length })}>
            {w}
          </span>
        ))}
      </div>
    </div>
  );
  return (
    <div className="rm-wrap">
      {row("seq", "Dawniej (sieci RNN): słowo po słowie")}
      {row("all", "Transformer: całe zdanie naraz")}
    </div>
  );
}

// ---- Uwaga (self-attention) ------------------------------------------------

/**
 * `sentence` = słowa rozdzielone „|”, `focus` = indeks słowa, na które patrzymy,
 * `weights` = "indeks:waga,…" (0–1) — jak mocno słowo „zwraca uwagę” na pozostałe.
 */
export function Attention({ sentence, focus, weights, label }: { sentence: string; focus: string; weights: string; label?: string }) {
  const words = sentence.split("|");
  const f = Number(focus);
  const w = new Map(
    weights.split(",").map((p) => {
      const [i, v] = p.split(":");
      return [Number(i), Number(v)] as const;
    }),
  );
  // Współrzędne w pikselach sceny: treść slajdu ma 1680 px (1920 − 2 × 120), odstęp między słowami 12 px.
  // Kolumny proporcjonalne do długości słów, żeby długie słowa mieściły się też na telefonie.
  const W = 1680;
  const GAP = 12;
  const H = 150;
  const units = words.map((w) => Math.max(w.length, 3) + 2);
  const total = units.reduce((a, b) => a + b, 0);
  const cells = units.map((u) => ((W - GAP * (words.length - 1)) * u) / total);
  const x = (i: number) => cells.slice(0, i).reduce((a, c) => a + c + GAP, 0) + cells[i] / 2;
  return (
    <div className="at">
      {label && <span className="at__label">{label}</span>}
      <svg className="at__arcs" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden>
        {[...w.entries()]
          .filter(([i]) => i !== f)
          .map(([i, v], k) => {
            const top = H - (30 + 110 * v);
            return (
              <path
                key={i}
                d={`M ${x(f)} ${H} C ${x(f)} ${top}, ${x(i)} ${top}, ${x(i)} ${H}`}
                pathLength={1}
                style={vars({ "--w": v, "--k": k })}
              />
            );
          })}
      </svg>
      <div className="at__words" style={vars({ "--cols": units.map((u) => `${u}fr`).join(" ") })}>
        {words.map((word, i) => (
          <span
            key={i}
            className={`at__word${i === f ? " at__word--focus" : ""}`}
            style={vars({ "--w": i === f ? 1 : (w.get(i) ?? 0) })}
          >
            {word}
          </span>
        ))}
      </div>
    </div>
  );
}

// ---- Przewidywanie kolejnego słowa ------------------------------------------

/** `options` = "słowo:procent;…" — pierwsze najbardziej prawdopodobne; zostaje dopisane do zdania. */
export function NextToken({ prompt, options }: { prompt: string; options: string }) {
  const list = options.split(";").map((o) => {
    const [word, p] = o.split(":");
    return { word: word.trim(), p: Number(p) };
  });
  const max = Math.max(...list.map((o) => o.p));
  const top = list.reduce((a, b) => (b.p > a.p ? b : a));
  return (
    <div className="nt">
      <p className="nt__prompt">
        {prompt} <span className="nt__guess">{top.word}</span>
        <span className="nt__caret" aria-hidden />
      </p>
      <div className="nt__bars">
        {list.map((o, i) => (
          <div key={o.word} className={`nt__row${o === top ? " nt__row--top" : ""}`} style={vars({ "--i": i, "--p": o.p / max })}>
            <span className="nt__word">{o.word}</span>
            <span className="nt__track">
              <span className="nt__bar" />
            </span>
            <span className="nt__pct">{o.p}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---- Kontekst słowa („poznasz słowo po towarzystwie”) -------------------------

/**
 * `near` / `far` = słowa rozdzielone „|”. Bliskie pojawiają się wokół słowa, dalekie — przygaszone na obrzeżach.
 */
export function ContextCloud({ word, near, far }: { word: string; near: string; far: string }) {
  const place = (list: string[], rx: number, ry: number, offset: number) =>
    list.map((w, i) => {
      const a = offset + (i / list.length) * Math.PI * 2;
      return { w, x: 50 + rx * Math.cos(a), y: 50 + ry * Math.sin(a), i };
    });
  const nearList = place(near.split("|"), 21, 30, -Math.PI / 2);
  const farList = place(far.split("|"), 43, 42, -Math.PI / 2 + 0.35);
  return (
    <div className="cc">
      <div className="cc__area">
        <span className="cc__word">{word}</span>
        {nearList.map((p) => (
          <span key={`n-${p.w}`} className="cc__near" style={vars({ left: `${p.x}%`, top: `${p.y}%`, "--i": p.i })}>
            {p.w}
          </span>
        ))}
        {farList.map((p) => (
          <span key={`f-${p.w}`} className="cc__far" style={vars({ left: `${p.x}%`, top: `${p.y}%`, "--i": p.i })}>
            {p.w}
          </span>
        ))}
      </div>
      <div className="cc__legend">
        <span className="cc__key cc__key--near">często obok „{word}”</span>
        <span className="cc__key cc__key--far">prawie nigdy obok</span>
      </div>
    </div>
  );
}

// ---- Embedding: słowo jako lista liczb ----------------------------------------

const parseNums = (v: string) => v.split(",").map((n) => Number(n.trim()));
const plNum = (n: number) => n.toFixed(2).replace(".", ",").replace("-", "−");

/** Słupki wartości wektora (dodatnie w górę, ujemne w dół) + początek listy liczb. */
export function EmbeddingBars({ word, values, more }: { word: string; values: string; more?: string }) {
  const nums = parseNums(values);
  return (
    <div className="eb">
      <div className="eb__head">
        <span className="eb__word">{word}</span>
        <span className="eb__eq">=</span>
        <span className="eb__list">
          [{nums.slice(0, 6).map(plNum).join("; ")}; …]
        </span>
      </div>
      <div className="eb__bars" role="img" aria-label={`Wektor słowa ${word}`}>
        {nums.map((n, i) => (
          <span key={i} className="eb__cell">
            <span className={`eb__bar ${n < 0 ? "eb__bar--neg" : ""}`} style={vars({ "--v": Math.abs(n), "--i": i })} />
          </span>
        ))}
      </div>
      {more && <span className="eb__more">{more}</span>}
    </div>
  );
}

/**
 * Wykres słupkowy wzrostu w czasie. `points` = "etykieta:wartość:podpis|…" (podpis opcjonalny, np. źródło albo wydarzenie),
 * `unit` dopisywane do wartości (np. „mln”). Wysokość słupka proporcjonalna do największej wartości.
 */
export function GrowthChart({ points, unit, label }: { points: string; unit?: string; label?: string }) {
  const list = points.split("|").map((p) => {
    const [when, value, note] = p.split(":");
    return { when: when.trim(), value: Number(value), note: note?.trim() };
  });
  const max = Math.max(...list.map((p) => p.value));
  const fmt = (n: number) => (n >= 1000 ? (n / 1000).toLocaleString("pl-PL", { maximumFractionDigits: 1 }) + " mld" : `${n}${unit ? ` ${unit}` : ""}`);
  return (
    <figure className="gc" role="img" aria-label={label ?? list.map((p) => `${p.when}: ${fmt(p.value)}`).join(", ")}>
      <div className="gc__plot">
        {list.map((p, i) => (
          <div key={i} className="gc__col" style={vars({ "--h": p.value / max, "--i": i })}>
            <span className="gc__val">{fmt(p.value)}</span>
            <span className={`gc__bar${i === list.length - 1 ? " gc__bar--last" : ""}`} />
          </div>
        ))}
      </div>
      <div className="gc__axis">
        {list.map((p, i) => (
          <div key={i} className="gc__tick">
            <strong>{p.when}</strong>
            {p.note && <span>{p.note}</span>}
          </div>
        ))}
      </div>
    </figure>
  );
}

function cosine(a: number[], b: number[]) {
  let dot = 0;
  let na = 0;
  let nb = 0;
  a.forEach((x, i) => {
    dot += x * b[i];
    na += x * x;
    nb += b[i] * b[i];
  });
  return dot / Math.sqrt(na * nb);
}

/** `rows` = "słowo:1,2,3;słowo2:…" — porównanie wektorów; podobieństwo (cosinus) do pierwszego słowa. */
export function EmbeddingCompare({ rows }: { rows: string }) {
  const list = rows.split(";").map((r) => {
    const [word, values] = r.split(":");
    return { word: word.trim(), nums: parseNums(values) };
  });
  const base = list[0];
  return (
    <div className="ec">
      {list.map((r, k) => (
        <div key={r.word} className="ec__row" style={vars({ "--k": k })}>
          <span className="ec__word">{r.word}</span>
          <span className="eb__bars eb__bars--small">
            {r.nums.map((n, i) => (
              <span key={i} className="eb__cell">
                <span className={`eb__bar ${n < 0 ? "eb__bar--neg" : ""}`} style={vars({ "--v": Math.abs(n), "--i": i + k * 4 })} />
              </span>
            ))}
          </span>
          <span className="ec__sim">
            {k === 0 ? "wzorzec" : `podobieństwo: ${plNum(cosine(base.nums, r.nums))}`}
          </span>
        </div>
      ))}
    </div>
  );
}

// ---- Budowanie zdania: greedy vs beam search -----------------------------------

/**
 * Trzy ścieżki od `prompt`: `greedy` (zawsze najbardziej prawdopodobne kolejne słowo),
 * `beam` (najlepsze całe zdanie) i `other`. Format ścieżki: "słowo:prawdopodobieństwo|…".
 * Łączna ocena ścieżki = iloczyn prawdopodobieństw (wyliczany).
 */
export function SentenceTree({ prompt, greedy, beam, other }: { prompt: string; greedy: string; beam: string; other: string }) {
  const parse = (p: string) =>
    p.split("|").map((n) => {
      const [w, pr] = n.split(":");
      return { w: w.trim(), p: Number(pr) };
    });
  const rows = [
    { key: "greedy", nodes: parse(greedy), label: "Greedy: zawsze najlepsze kolejne słowo" },
    { key: "other", nodes: parse(other), label: "" },
    { key: "beam", nodes: parse(beam), label: "Beam search: najlepsze całe zdanie" },
  ];
  // Układ w pikselach sceny (treść slajdu: 1680 px).
  const W = 1680;
  const H = 400;
  const PROMPT_W = 250;
  const cols = Math.max(...rows.map((r) => r.nodes.length));
  const colW = (W - PROMPT_W - 60 - 300) / cols;
  const colX = (c: number) => PROMPT_W + 60 + c * colW;
  const rowY = (r: number) => 60 + r * 140;
  const score = (nodes: { p: number }[]) => nodes.reduce((a, n) => a * n.p, 1);
  return (
    <div
      className="st"
      style={vars({ height: `${H}px` })}
      role="img"
      aria-label={`Budowanie zdania od „${prompt}”. ${rows
        .filter((r) => r.label)
        .map((r) => `${r.label}: ${prompt} ${r.nodes.map((n) => n.w).join(" ")} (łącznie ${score(r.nodes).toFixed(3)})`)
        .join(". ")}`}
    >
      <svg className="st__edges" viewBox={`0 0 ${W} ${H}`} aria-hidden>
        {rows.map((r, ri) => (
          <g key={r.key} className={`st__path st__path--${r.key}`}>
            <path d={`M ${PROMPT_W} ${rowY(1)} C ${PROMPT_W + 40} ${rowY(1)}, ${colX(0) - 40} ${rowY(ri)}, ${colX(0)} ${rowY(ri)}`} />
            {r.nodes.slice(1).map((_, c) => (
              <path key={c} d={`M ${colX(c)} ${rowY(ri)} L ${colX(c + 1)} ${rowY(ri)}`} />
            ))}
          </g>
        ))}
      </svg>
      <span className="st__prompt" style={vars({ top: `${rowY(1)}px` })}>
        {prompt}
      </span>
      {rows.map((r, ri) =>
        r.nodes.map((n, c) => (
          <span
            key={`${r.key}-${c}`}
            className={`st__node st__node--${r.key}`}
            style={vars({ left: `${colX(c)}px`, top: `${rowY(ri)}px`, "--c": c })}
          >
            {n.w}
            <small>{plNum(n.p)}</small>
          </span>
        )),
      )}
      {rows.map((r, ri) => (
        <span key={`s-${r.key}`} className={`st__score st__score--${r.key}`} style={vars({ top: `${rowY(ri)}px` })}>
          {r.label && <b>{r.label}</b>}
          łącznie: {score(r.nodes).toFixed(3).replace(".", ",")}
        </span>
      ))}
      {/* Telefon w pionie: te same trzy ścieżki jedna pod drugą, z tą samą animacją (drzewo w pikselach sceny się nie mieści). */}
      <ol className="st__list" aria-hidden>
        {rows.map((r) => (
          <li key={r.key} className={`st__list-item st__list-item--${r.key}`}>
            <b>{r.label || "Inna ścieżka"}</b>
            <span className="st__chips">
              <span className="st__chip st__chip--prompt">{prompt}</span>
              {r.nodes.map((n, c) => (
                <span key={c} className={`st__chip st__node--${r.key}`} style={vars({ "--c": c })}>
                  {n.w}
                  <small>{plNum(n.p)}</small>
                </span>
              ))}
            </span>
            <small className={`st__total st__score--${r.key}`}>łącznie: {score(r.nodes).toFixed(3).replace(".", ",")}</small>
          </li>
        ))}
      </ol>
    </div>
  );
}

// ---- Skrzywienia (bias) ---------------------------------------------------------

/**
 * Jedno zdanie bez rodzaju i to, jak model je uzupełnia / tłumaczy.
 * `options` = "tekst:m|f:procent;…" — m / f koloruje słupek formą męską / żeńską.
 */
export function BiasBars({ title, prompt, options }: { title: string; prompt: string; options: string }) {
  const list = options.split(";").map((o) => {
    const [text, g, p] = o.split(":");
    return { text: text.trim(), g: g.trim() === "f" ? "f" : "m", p: Number(p) };
  });
  const max = Math.max(...list.map((o) => o.p));
  return (
    <div className="bb" role="img" aria-label={`${title}: ${prompt} → ${list.map((o) => `${o.text} ${o.p}%`).join(", ")}`}>
      <span className="bb__prompt">{prompt}</span>
      {list.map((o, i) => (
        <div key={o.text} className={`bb__row bb--${o.g}`} style={vars({ "--i": i, "--p": o.p / max })}>
          <span className="bb__text">{o.text}</span>
          <span className="bb__track">
            <span className="bb__bar" />
          </span>
          <span className="bb__pct">{o.p}%</span>
        </div>
      ))}
    </div>
  );
}

export function BiasGrid({ children }: { children: ReactNode }) {
  let i = 0;
  return (
    <div className="bg">
      <div className="bg__legend" aria-hidden>
        <span className="bb--m">forma męska</span>
        <span className="bb--f">forma żeńska</span>
      </div>
      <div className="bg__grid">
        {Children.map(children, (child) =>
          isValidElement(child) ? <div className="bg__cell" style={vars({ "--k": i++ })}>{child}</div> : child,
        )}
      </div>
    </div>
  );
}

// ---- Halucynacja: pytanie, pewna siebie odpowiedź, werdykt ------------------------

export function Hallucination({ question, verdict, children }: { question: string; verdict: string; children: ReactNode }) {
  return (
    <div className="hl">
      <p className="hl__q">
        <span className="hl__who">Pytanie</span>
        {question}
      </p>
      <div className="hl__a">
        <span className="hl__who">Odpowiedź AI</span>
        {children}
        <span className="hl__stamp">{verdict}</span>
      </div>
    </div>
  );
}

export const storyComponents = {
  BiasBars,
  BiasGrid,
  Hallucination,
  Timeline,
  TimelineItem,
  Explain,
  Term,
  QrRow,
  Qr,
  Tokens,
  WordMap,
  ReadingModes,
  Attention,
  NextToken,
  ContextCloud,
  EmbeddingBars,
  EmbeddingCompare,
  GrowthChart,
  SentenceTree,
};
