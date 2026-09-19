import { Children, isValidElement, type CSSProperties, type ReactNode } from "react";

/**
 * Komponenty do prezentacji „warsztatowych” (app/slides-practice.css): karty narzędzi, anatomia promptu,
 * karta ćwiczenia, schemat węzłów. Kolory tylko z tokenów --uni-*, propsy wyłącznie jako napisy (MDX blockJS).
 */

const vars = (v: Record<string, string | number>) => v as CSSProperties;

// ---- Karty narzędzi -----------------------------------------------------------

/** Siatka kart (2–3 kolumny zależnie od liczby kart); karty pojawiają się po kolei. */
export function Tools({ children }: { children: ReactNode }) {
  const items = Children.toArray(children).filter(isValidElement);
  return (
    <div className="tc-grid" style={vars({ "--cols": items.length % 3 === 0 ? 3 : 2 })}>
      {items.map((child, k) => (
        <div key={k} className="tc-cell" style={vars({ "--k": k })}>
          {child}
        </div>
      ))}
    </div>
  );
}

/** `by` = firma, `tag` = krótki wyróżnik (np. „darmowy”), `url` = adres bez https:// (pokazywany i klikalny). */
export function Tool({ name, by, tag, url, children }: { name: string; by?: string; tag?: string; url?: string; children?: ReactNode }) {
  return (
    <article className="tc">
      <header className="tc__head">
        <span className="tc__name">{name}</span>
        {tag && <span className="tc__tag">{tag}</span>}
      </header>
      {by && <span className="tc__by">{by}</span>}
      {children && <div className="tc__body">{children}</div>}
      {url && (
        <a className="tc__url" href={`https://${url}`} target="_blank" rel="noreferrer">
          {url}
        </a>
      )}
    </article>
  );
}

// ---- Anatomia promptu -----------------------------------------------------------

/**
 * `parts` = "fragment promptu:etykieta;…" — prompt składa się na oczach sali, każdy fragment
 * z podpisem, czym jest (temat, styl, światło…). Dwukropek w samym fragmencie: zamień na „ – ”.
 */
export function PromptParts({ parts, lang }: { parts: string; lang?: string }) {
  const list = parts
    .split(";")
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      const i = p.lastIndexOf(":");
      return { text: p.slice(0, i).trim(), label: p.slice(i + 1).trim() };
    });
  return (
    <div className="pp" aria-label={`Prompt: ${list.map((p) => p.text).join(", ")}`}>
      {lang && <span className="pp__lang">{lang}</span>}
      <p className="pp__prompt">
        {list.map((p, i) => (
          <span key={i} className={`pp__part pp--c${i % 4}`} style={vars({ "--i": i })}>
            <span className="pp__text">
              {p.text}
              {i < list.length - 1 ? "," : ""}
            </span>
            <span className="pp__label">{p.label}</span>
          </span>
        ))}
      </p>
    </div>
  );
}

// ---- Ćwiczenie ---------------------------------------------------------------------

/** Karta zadania dla sali: tytuł, czas, kroki (lista w treści), opcjonalnie efekt końcowy (`result`). */
export function Exercise({ title, time, result, children }: { title: string; time?: string; result?: string; children: ReactNode }) {
  return (
    <div className="ex">
      <div className="ex__side">
        <span className="ex__kicker">Ćwiczenie</span>
        <span className="ex__title">{title}</span>
        {time && <span className="ex__time">{time}</span>}
      </div>
      <div className="ex__steps">
        {children}
        {result && (
          <p className="ex__result">
            <b>Efekt:</b> {result}
          </p>
        )}
      </div>
    </div>
  );
}

// ---- Schemat węzłów (np. ComfyUI) --------------------------------------------------

/** `nodes` = "Nazwa węzła:co robi|…" — łańcuch bloczków połączonych strzałkami, zapalanych po kolei. */
export function NodeFlow({ nodes }: { nodes: string }) {
  const list = nodes.split("|").map((n) => {
    const [name, note] = n.split(":");
    return { name: name.trim(), note: note?.trim() };
  });
  return (
    <ol className="nf" aria-label={`Przepływ: ${list.map((n) => n.name).join(" → ")}`}>
      {list.map((n, i) => (
        <li key={i} className="nf__node" style={vars({ "--i": i })}>
          <span className="nf__name">{n.name}</span>
          {n.note && <span className="nf__note">{n.note}</span>}
        </li>
      ))}
    </ol>
  );
}

// ---- Schemat okna IDE --------------------------------------------------------------

const CODE_LINES = [
  [18, 30, 22],
  [8, 40],
  [8, 16, 34],
  [16, 28],
  [16, 20, 18],
  [8, 12],
  [0, 10],
  [18, 26, 20],
];

/** Schematyczne okno IDE: pliki, edytor, terminal i panel agenta AI — części zapalają się po kolei z podpisami. */
export function IdeMock({ file = "page.tsx", task, reply }: { file?: string; task?: string; reply?: string }) {
  return (
    <div className="ide" role="img" aria-label="Okno IDE: 1 pliki projektu, 2 edytor kodu, 3 terminal, 4 agent AI">
      <div className="ide__bar" aria-hidden>
        <span />
        <span />
        <span />
      </div>
      <div className="ide__files ide__zone" style={vars({ "--z": 0 })}>
        <span className="ide__label">1 · Pliki projektu</span>
        <ul>
          <li>app/</li>
          <li className="ide__file--on">{file}</li>
          <li>layout.tsx</li>
          <li>package.json</li>
        </ul>
      </div>
      <div className="ide__editor ide__zone" style={vars({ "--z": 1 })}>
        <span className="ide__label">2 · Edytor kodu</span>
        <div className="ide__code" aria-hidden>
          {CODE_LINES.map((line, i) => (
            <div key={i} className="ide__line">
              <span className="ide__ln">{i + 1}</span>
              {line.map((w, j) => (
                <span key={j} className={`ide__tok ide__tok--${j % 3}`} style={vars({ width: `${w}%`, opacity: w ? 1 : 0 })} />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="ide__terminal ide__zone" style={vars({ "--z": 2 })}>
        <span className="ide__label">3 · Terminal</span>
        <code>$ npm run dev</code>
        <code className="ide__ok">✓ Gotowe na http://localhost:3000</code>
      </div>
      <div className="ide__agent ide__zone" style={vars({ "--z": 3 })}>
        <span className="ide__label">4 · Agent AI</span>
        {task && <p className="ide__msg ide__msg--me">{task}</p>}
        {reply && <p className="ide__msg">{reply}</p>}
      </div>
    </div>
  );
}

export const practiceComponents = { Tools, Tool, PromptParts, Exercise, NodeFlow, IdeMock };
