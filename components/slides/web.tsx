import fs from "node:fs/promises";
import path from "node:path";
import type { CSSProperties, ReactNode } from "react";
import { DEMO_ID_RE, buildSrcDoc, stripStyles } from "@/lib/srcdoc";
import { BoxModel } from "./BoxModel";
import { DemoFrame } from "./DemoFrame";
import { FlexLab } from "./FlexLab";
import { Quiz } from "./Quiz";
import { ScanDemo } from "./ScanDemo";
import { ClusterMap, DayMap, GscMock, PageAnatomy, PageRankGraph, SerpMock } from "./seo";

/**
 * Komponenty do zajęć o stronach WWW (app/slides-web.css): kod obok wyniku, okno przeglądarki,
 * anatomia kodu, pliki do pobrania. Kolory tylko z tokenów --uni-*, propsy wyłącznie jako napisy (MDX blockJS).
 */

const vars = (v: Record<string, string | number>) => v as CSSProperties;
const zoomOf = (zoom: string | undefined, fallback: number) => Math.min(3, Math.max(0.2, Number(zoom) || fallback));

function WindowBar({ children }: { children: ReactNode }) {
  return (
    <div className="cd__bar">
      <span className="cd__dots" aria-hidden>
        <i />
        <i />
        <i />
      </span>
      {children}
    </div>
  );
}

// ---- Kod obok wyniku ------------------------------------------------------------

/**
 * Bloki ```html i ```css w treści: po lewej kolorowany kod, po prawej to, co pokaże przeglądarka.
 * `html` i `css` wstrzykuje lib/rehype-uni.ts, `deck` strona prezentacji. `id` (małe litery, cyfry, myślniki)
 * dodaje link do piaskownicy z tym kodem. `stack` = kod nad wynikiem, `zoom` = powiększenie podglądu,
 * `small` = mniejszy kod (mieści około 14 linii), `interactive` = podgląd reaguje na mysz (:hover, formularze),
 * `compact` = sam przycisk do piaskownicy
 * (kod za długi na slajd, np. plik do naprawienia).
 */
export function CodeDemo({
  html = "",
  css = "",
  deck,
  id,
  title = "Wynik w przeglądarce",
  zoom,
  stack,
  small,
  interactive,
  compact,
  children,
}: {
  html?: string;
  css?: string;
  deck?: string;
  id?: string;
  title?: string;
  zoom?: string;
  stack?: boolean;
  small?: boolean;
  interactive?: boolean;
  compact?: boolean;
  children?: ReactNode;
}) {
  const sandbox = deck && id && DEMO_ID_RE.test(id) ? `/piaskownica/${deck}/${id}` : null;
  if (compact) {
    return sandbox ? (
      <a className="dl dl--open" href={sandbox} target="_blank" rel="noopener">
        <span className="dl__label">{title}</span>
        <span className="dl__note">otwórz w piaskownicy</span>
      </a>
    ) : null;
  }
  const cls = ["cd", stack && "cd--stack", small && "cd--small", interactive && "cd--interactive"].filter(Boolean).join(" ");
  return (
    <div className={cls} style={vars({ "--cd-zoom-stage": zoomOf(zoom, 1.75) })}>
      <div className="cd__code">{children}</div>
      <div className="cd__result">
        <WindowBar>
          <span className="cd__label">{title}</span>
          {sandbox && (
            <a className="cd__open" href={sandbox} target="_blank" rel="noopener">
              Otwórz w piaskownicy
            </a>
          )}
        </WindowBar>
        <div className="cd__viewport">
          <DemoFrame srcDoc={buildSrcDoc({ html, css })} title={title} interactive={interactive} />
        </div>
      </div>
    </div>
  );
}

// ---- Okno przeglądarki z prawdziwą stroną -----------------------------------------

const MATERIAL_PAGE = /^\/materialy\/[\w/-]+\.html$/;
const MATERIAL_SHEET = /^\/materialy\/[\w/-]+\.css$/;

/**
 * Strona z `public/materialy/…` w ramce z paskiem adresu. `url` = adres pokazany w pasku,
 * `nocss` = ta sama strona bez arkuszy stylów, `css` = ta sama strona z innym arkuszem (ścieżka do pliku .css),
 * `nomedia` = arkusz z `css` bez reguł @media (strona, która „nie wie” o telefonach),
 * `phone` = wąska ramka telefonu (375 px szerokości strony),
 * `zoom` = skala (np. 0.7 mieści szeroką stronę), `height` = wysokość w px, gdy okno stoi w kolumnie.
 */
const MEDIA_BLOCK = /@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g;

export async function Browser({
  src,
  url,
  nocss,
  css,
  nomedia,
  phone,
  zoom,
  height,
  interactive,
}: {
  src: string;
  url?: string;
  nocss?: boolean;
  css?: string;
  nomedia?: boolean;
  phone?: boolean;
  zoom?: string;
  height?: string;
  interactive?: boolean;
}) {
  const page = MATERIAL_PAGE.test(src)
    ? await fs.readFile(path.join(process.cwd(), "public", src), "utf8").catch(() => null)
    : null;
  if (page === null) return <div className="uni-image__slot bw__missing">Brak strony: {src}</div>;
  const file = css && MATERIAL_SHEET.test(css) ? await fs.readFile(path.join(process.cwd(), "public", css), "utf8").catch(() => "") : "";
  const sheet = nomedia ? file.replace(MEDIA_BLOCK, "") : file;
  const srcDoc = buildSrcDoc({ html: nocss || css ? stripStyles(page) : page, css: sheet, base: src.slice(0, src.lastIndexOf("/") + 1) });
  const label = url ?? src;
  return (
    <div
      className={`bw${interactive ? " bw--interactive" : ""}${phone ? " bw--phone" : ""}`}
      style={vars({ "--cd-zoom-stage": zoomOf(zoom, phone ? 1.2 : 1), ...(Number(height) ? { height: `${Number(height)}px` } : {}) })}
    >
      <WindowBar>
        <span className="bw__url">{label}</span>
      </WindowBar>
      <div className="cd__viewport">
        <DemoFrame srcDoc={srcDoc} title={`Strona ${label}`} interactive={interactive} />
      </div>
    </div>
  );
}

/** Kilka elementów obok siebie w równych kolumnach (np. trzy okna przeglądarki). */
export function Row({ children }: { children: ReactNode }) {
  return <div className="web-row">{children}</div>;
}

// ---- Anatomia kodu ----------------------------------------------------------------

/**
 * `parts` = "fragment:etykieta|fragment:etykieta" — kod rozłożony na podpisane części (znacznik, reguła CSS, adres).
 * Etykieta to tekst po ostatnim dwukropku, więc sam fragment może je zawierać (`https://:protokół`).
 * Pusta etykieta (`;:`) = fragment bez podpisu. Cudzysłowy w kodzie: użyj `parts='…'`.
 */
export function Anatomy({ parts, lang }: { parts: string; lang?: string }) {
  const list = parts
    .split("|")
    .filter((p) => p.trim())
    .map((p) => {
      const i = p.lastIndexOf(":");
      return i === -1 ? { text: p, label: "" } : { text: p.slice(0, i), label: p.slice(i + 1).trim() };
    });
  let color = 0;
  return (
    <div className="pp pp--code" aria-label={`Kod: ${list.map((p) => p.text).join("")}`}>
      {lang && <span className="pp__lang">{lang}</span>}
      <p className="pp__prompt">
        {list.map((p, i) => (
          <span
            key={i}
            className={p.label ? `pp__part pp--c${color++ % 4}` : "pp__part pp__part--plain"}
            style={vars({ "--i": i })}
          >
            <span className="pp__text">{p.text}</span>
            <span className="pp__label">{p.label}</span>
          </span>
        ))}
      </p>
    </div>
  );
}

// ---- Pliki dla studentów -----------------------------------------------------------

/** Link do pliku z `public/materialy/…`. Domyślnie pobiera plik; `open` otwiera go w nowej karcie (np. ściąga). */
export function Download({ href, label, note, open }: { href: string; label: string; note?: string; open?: boolean }) {
  return (
    <a className={`dl${open ? " dl--open" : ""}`} href={href} {...(open ? { target: "_blank", rel: "noopener" } : { download: true })}>
      <span className="dl__label">{label}</span>
      {note && <span className="dl__note">{note}</span>}
    </a>
  );
}

export const webComponents = { CodeDemo, Browser, Row, Anatomy, Download, Quiz, BoxModel, FlexLab, ScanDemo, DayMap, SerpMock, ClusterMap, PageRankGraph, PageAnatomy, GscMock };
