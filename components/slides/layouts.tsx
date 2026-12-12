import { Children, isValidElement, cloneElement, type ReactElement, type ReactNode } from "react";
import { storyComponents } from "./story";
import { practiceComponents } from "./practice";
import { webComponents } from "./web";
import { ppcComponents } from "./ppc";
import { abtestComponents } from "./abtest";
import { UniLogos } from "./UniLogos";

/**
 * Layouty slajdów używane w MDX. Markup i klasy 1:1 z projektu Claude Design (app/uni-slides.css).
 * Kolory tylko z tokenów --uni-*, więc każdy slajd działa w skórce WSB, DSW i PWr.
 *
 * Layouty „pełnoekranowe” (TitleSlide, Section, Quote, Ask, FullImage) muszą być pierwszym
 * elementem slajdu — silnik rozpoznaje je i nadaje sekcji właściwą klasę (lib/slide-layout.ts).
 */

const pad2 = (n: number | string) => String(n).padStart(2, "0");

/** 1 · Slajd tytułowy (bez stopki). `meta` = kolejne pozycje pod tytułem, rozdzielone „|”. */
export function TitleSlide({
  title,
  subtitle,
  badge,
  meta = "",
}: {
  title: string;
  subtitle?: string;
  badge?: string;
  meta?: string;
}) {
  const items = [subtitle, ...meta.split("|")].map((m) => m?.trim()).filter(Boolean) as string[];
  return (
    <>
      <div className="uni-title__top">
        <UniLogos large />
        {badge && <span className="uni-badge">{badge}</span>}
      </div>
      <div className="uni-title__rule" />
      <h1>{title}</h1>
      {items.length > 0 && (
        <div className="uni-title__meta">
          {items.map((m) => (
            <span key={m}>{m}</span>
          ))}
        </div>
      )}
    </>
  );
}

/** 2 · Przerywnik sekcji. */
export function Section({ number, title, note }: { number?: string | number; title: string; note?: string }) {
  return (
    <>
      {number !== undefined && <span className="uni-section__num">{pad2(number)}</span>}
      <h2>{title}</h2>
      {note && <p className="uni-section__note">{note}</p>}
    </>
  );
}

/**
 * Okładka tematu w środku bloku: lżejsza niż Section i nie dzieli paska postępu.
 * `items` = tematy bloku rozdzielone „|”, `current` = numer bieżącego (od 1, jako tekst).
 */
export function Topic({ kicker, title, note, items, current }: { kicker?: string; title: string; note?: string; items?: string; current?: string }) {
  const list = items ? items.split("|").map((x) => x.trim()) : [];
  const at = Number(current ?? 0);
  return (
    <>
      {kicker && <span className="uni-slide__kicker">{kicker}</span>}
      <span className="uni-topic__bar" aria-hidden />
      <h2>{title}</h2>
      {note && <p className="uni-topic__note">{note}</p>}
      {list.length > 0 && (
        <ol className="uni-topic__map">
          {list.map((t, i) => (
            <li key={i} className={i + 1 === at ? "is-current" : i + 1 < at ? "is-done" : undefined}>
              <span>{i + 1}</span>
              {t}
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

/** Nagłówek slajdu treści: opcjonalny „kicker” nad tytułem. Zwykłe `## Tytuł` też działa. */
export function Head({ kicker, children }: { kicker?: string; children: ReactNode }) {
  return (
    <div className="uni-slide__head">
      {kicker && <span className="uni-slide__kicker">{kicker}</span>}
      <h2>{children}</h2>
    </div>
  );
}

/** 4 · Dwie kolumny (`wide` = proporcje 1,25 : 1, `media` = wąski tekst + duży obraz po prawej). */
export function TwoCol({ wide, media, children }: { wide?: boolean; media?: boolean; children: ReactNode }) {
  return <div className={`uni-cols${wide ? " uni-cols--wide" : ""}${media ? " uni-cols--media" : ""}`}>{children}</div>;
}

/** Kolumna z opcjonalną etykietą; `alt` = etykieta w kolorze akcentu, `panel` = karta na tle. */
export function Col({ label, alt, panel, children }: { label?: string; alt?: boolean; panel?: boolean; children: ReactNode }) {
  const cls = ["uni-col", alt && "uni-col--alt", panel && "uni-panel"].filter(Boolean).join(" ");
  return (
    <div className={cls}>
      {label && <span className="uni-col__label">{label}</span>}
      {children}
    </div>
  );
}

/** Podpis pod blokiem kodu lub tabelą. */
export function Caption({ children }: { children: ReactNode }) {
  return <div className="uni-code__caption">{children}</div>;
}

/** 7 · Cytat. */
export function Quote({ author, role, children }: { author?: string; role?: string; children: ReactNode }) {
  return (
    <figure>
      <div className="uni-quote__mark">„</div>
      <blockquote>{children}</blockquote>
      {(author || role) && (
        <figcaption>
          {author && <b>{author}</b>}
          {role}
        </figcaption>
      )}
    </figure>
  );
}

/** 8 · Obraz na cały slajd. `fit` dla zrzutów ekranu (bez przycinania). Bez `src` — miejsce na obraz. */
export function FullImage({ src, alt, caption, fit }: { src?: string; alt: string; caption?: string; fit?: boolean }) {
  return (
    <div className={`uni-image${fit ? " uni-image--fit" : ""}`}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} />
      ) : (
        <div className="uni-image__slot">{alt}</div>
      )}
      {caption && <p className="uni-image__caption">{caption}</p>}
    </div>
  );
}

/** 9 · Agenda / podsumowanie: numeracja nadawana automatycznie. */
export function Agenda({ children }: { children: ReactNode }) {
  let n = 0;
  return (
    <div className="uni-agenda">
      {Children.map(children, (child) =>
        isValidElement(child) ? cloneElement(child as ReactElement<{ n?: number }>, { n: ++n }) : child,
      )}
    </div>
  );
}

export function AgendaItem({ title, note, n = 1 }: { title: string; note?: string; n?: number }) {
  return (
    <div className="uni-agenda__item">
      <span className="uni-agenda__num">{pad2(n)}</span>
      <span className="uni-agenda__text">
        {title}
        {note && <span className="uni-agenda__note">{note}</span>}
      </span>
    </div>
  );
}

/** 10 · Duża liczba z opisem i źródłem. */
export function Stat({ value, unit, source, children }: { value: string; unit?: string; source?: string; children?: ReactNode }) {
  return (
    <div className="uni-stat">
      <div className="uni-stat__value">
        {value}
        {unit && <span className="uni-stat__unit">{unit}</span>}
      </div>
      <div>
        {children && <div className="uni-stat__desc">{children}</div>}
        {source && <div className="uni-stat__source">{source}</div>}
      </div>
    </div>
  );
}

/** Pytanie do sali (pełnoekranowe). */
export function Ask({ kicker = "Pytanie do sali", title, lead }: { kicker?: string; title: string; lead?: string }) {
  return (
    <>
      <span className="uni-slide__kicker">{kicker}</span>
      <h2>{title}</h2>
      {lead && <p className="uni-slide__lead">{lead}</p>}
    </>
  );
}

/** Konsultacje i kontakt: dwie kolumny (ContactColumn) z parami etykieta → wartość (ContactItem). */
export function Contact({ children }: { children: ReactNode }) {
  return <div className="uni-contact">{children}</div>;
}

export function ContactColumn({ children }: { children: ReactNode }) {
  return <div>{children}</div>;
}

export function ContactItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <div className="uni-contact__label">{label}</div>
      <div className="uni-contact__value">{children}</div>
    </>
  );
}

/** Karta na tle --uni-surface. */
export function Panel({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <div className="uni-panel">
      {label && <span className="uni-col__label">{label}</span>}
      {children}
    </div>
  );
}

/** Wyróżnienie w tekście. */
export function Mark({ children }: { children: ReactNode }) {
  return <mark className="uni-mark">{children}</mark>;
}

export function Badge({ children }: { children: ReactNode }) {
  return <span className="uni-badge">{children}</span>;
}

/** Notatki prelegenta: ukryte na slajdzie, widoczne w trybie prelegenta (P). */
export function Notes({ children }: { children: ReactNode }) {
  return <aside className="slide-notes">{children}</aside>;
}

export const slideComponents = {
  ...storyComponents,
  ...practiceComponents,
  ...webComponents,
  ...ppcComponents,
  ...abtestComponents,
  TitleSlide,
  Section,
  Topic,
  Head,
  TwoCol,
  Col,
  Caption,
  Quote,
  FullImage,
  Agenda,
  AgendaItem,
  Stat,
  Ask,
  Contact,
  ContactColumn,
  ContactItem,
  Panel,
  Mark,
  Badge,
  Notes,
};
