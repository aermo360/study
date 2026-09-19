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

export function TimelineItem({ year, title, note, i = 0 }: { year: string; title: string; note?: string; i?: number }) {
  return (
    <div className="tl__item" style={vars({ "--i": i })}>
      <span className="tl__year">{year}</span>
      <span className="tl__dot" aria-hidden />
      <span className="tl__title">{title}</span>
      {note && <span className="tl__note">{note}</span>}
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
  const W = 1680;
  const GAP = 12;
  const H = 150;
  const cell = (W - GAP * (words.length - 1)) / words.length;
  const x = (i: number) => i * (cell + GAP) + cell / 2;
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
      <div className="at__words" style={vars({ "--n": words.length })}>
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

export const storyComponents = { Timeline, TimelineItem, QrRow, Qr, Tokens, WordMap, ReadingModes, Attention, NextToken };
