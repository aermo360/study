"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { useSyncedState } from "./useSyncedState";

/**
 * Komponenty do zajęć o SEO i treściach (app/slides-seo.css): mapa dnia, makieta strony wyników,
 * klaster tematyczny i PageRank. Kolory tylko z tokenów --uni-*, propsy jako napisy (MDX blockJS),
 * listy rozdzielone `|`. Stan interakcji idzie przez useSyncedState, więc okno prelegenta i rzutnik
 * pokazują to samo. W druku i bez kliknięcia każdy komponent pokazuje stan wyjściowy.
 */

const list = (s: string | undefined, sep: string | RegExp = "|") =>
  (s ?? "")
    .split(sep)
    .map((x) => x.trim())
    .filter(Boolean);

/** Przełącznik z MDX: goły atrybut (`labels`) daje true, ale przyjmujemy też "1" / "true" / "tak". */
export const flag = (v: boolean | string | undefined) => v === true || (typeof v === "string" && /^(1|true|tak|yes|)$/i.test(v.trim()));

/** „1 wizyta”, „3 wizyty”, „5 wizyt”. */
export const visitsLabel = (v: number) =>
  v === 1 ? "1 wizyta" : v % 10 >= 2 && v % 10 <= 4 && (v % 100 < 10 || v % 100 >= 20) ? `${v} wizyty` : `${v} wizyt`;

const pct = (v: number) => `${(v * 100).toFixed(1).replace(".", ",")}%`;

// ==== 1. Mapa dnia ==================================================================

export const DAY_BLOCKS = [
  { title: "Treści, które przyciągają", kind: "Symulator", task: "Ćwiczenie 1 · Brief i artykuł, 1b · Pomelli" },
  { title: "Gdzie szukają klienci: Google", kind: "Symulator", task: "Ćwiczenie 2 · Frazy i intencje" },
  { title: "Strona, którą się czyta", kind: "Symulator", task: "Ćwiczenie 3 · Podstrona" },
  { title: "Zaufanie, lokalnie i pomiar", kind: "Symulator", task: "Ćwiczenie 4 · Lokalnie i pomiar" },
  { title: "Treści poza SEO i z AI", kind: "Flow i Flow Music", task: "Ćwiczenie 5 · Rolka Szprychy" },
] as const;

/** Dzień PPC (pem-ppc, niedziela): cztery bloki, ćwiczenia w symulatorze reklam i w menedżerze tagów. */
export const PPC_DAY_BLOCKS = [
  { title: "Jak działa reklama PPC", kind: "Bez gry", task: "Pytania A–D na slajdach" },
  { title: "Google Ads", kind: "Symulator kampanii", task: "Ćwiczenie 2 · Szybki Kran" },
  { title: "Meta", kind: "Symulator kampanii", task: "Ćwiczenie 3 · Szprycha na Black Friday" },
  { title: "TikTok, Reddit i LinkedIn", kind: "Symulator kampanii", task: "Ćwiczenie 4 · Kropka na TikToku" },
  { title: "Konwersje i Menedżer tagów", kind: "Menedżer tagów", task: "Ćwiczenie 5 · Tag Google, konwersja, piksel" },
] as const;

const DAYS: Record<string, readonly { title: string; kind: string; task: string }[]> = { seo: DAY_BLOCKS, ppc: PPC_DAY_BLOCKS };

export type DayState = "plain" | "done" | "current" | "next";

/** Numer bieżącego bloku (1–5) z propsa; 0 = przegląd dnia bez wyróżnienia. */
export function parseCurrent(v: number | string | undefined, count: number = DAY_BLOCKS.length): number {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= count ? n : 0;
}

/** Stan bloku `i` (od 1) przy bieżącym bloku `current` (0 = przegląd). */
export function dayState(current: number, i: number): DayState {
  if (!current) return "plain";
  return i < current ? "done" : i === current ? "current" : "next";
}

const STATE_LABEL: Record<DayState, string> = { plain: "", done: "Za nami", current: "Teraz", next: "Przed nami" };

/** `current` = numer bieżącego bloku; bez niego albo 0 = cały dzień bez wyróżnienia. `day`: „seo” (domyślnie) albo „ppc”. */
export function DayMap({ current, day }: { current?: number | string; day?: string }) {
  const blocks = DAYS[day ?? "seo"] ?? DAY_BLOCKS;
  const cur = parseCurrent(current, blocks.length);
  return (
    <ol className="dm" data-overview={cur ? undefined : ""} aria-label="Plan dnia" style={{ ["--dm-n" as string]: blocks.length }}>
      {blocks.map((b, idx) => {
        const i = idx + 1;
        const state = dayState(cur, i);
        const track = cur && i <= cur ? (i < cur ? "done" : "current") : "next";
        return (
          <li key={i} className="dm__item" data-state={state} data-track={track} aria-current={state === "current" ? "step" : undefined}>
            <span className="dm__track" aria-hidden>
              <i className="dm__dot">{state === "done" ? "✓" : ""}</i>
            </span>
            <div className="dm__card">
              <div className="dm__top">
                <span className="dm__num">
                  <small>Blok</small>
                  {i}
                </span>
                {STATE_LABEL[state] && <span className="dm__chip">{STATE_LABEL[state]}</span>}
              </div>
              <h3 className="dm__title">{b.title}</h3>
              <p className="dm__task">
                <small>{b.kind}</small>
                {b.task}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

// ==== 2. Makieta strony wyników =====================================================

export const SERP_ZONES = ["ads", "ai", "local", "organic", "paa", "video", "shopping", "rich"] as const;
export type SerpZone = (typeof SERP_ZONES)[number];
export const SERP_VARIANTS = ["full", "local", "howto", "shopping", "rich"] as const;
export type SerpVariant = (typeof SERP_VARIANTS)[number];
type Kind = "paid" | "ai" | "free";

const ZONE_INFO: Record<SerpZone, { label: string; kind: Kind }> = {
  ads: { label: "Reklamy", kind: "paid" },
  ai: { label: "Przegląd od AI", kind: "ai" },
  local: { label: "Mapa / wyniki lokalne", kind: "free" },
  organic: { label: "Wyniki organiczne (SEO)", kind: "free" },
  paa: { label: "Ludzie pytają też", kind: "free" },
  video: { label: "Wideo", kind: "free" },
  shopping: { label: "Zakupy", kind: "paid" },
  rich: { label: "Wyniki rozszerzone", kind: "free" },
};
const KIND_LABEL: Record<Kind, string> = { paid: "płatne", ai: "odpowiedź AI", free: "bezpłatne" };

/** Wariant z propsa; nieznany = `full`. */
export function parseVariant(v: string | undefined): SerpVariant {
  return (SERP_VARIANTS as readonly string[]).includes(v ?? "") ? (v as SerpVariant) : "full";
}

/** `highlight="ads, local"` → znane strefy bez powtórzeń, w kolejności z propsa. */
export function parseZones(s: string | undefined): SerpZone[] {
  const known = new Set<string>(SERP_ZONES);
  return [...new Set(list(s?.toLowerCase(), /[\s,|]+/))].filter((z): z is SerpZone => known.has(z));
}

// ---- Klocki strony wyników (treść na „kartce”, jak w przeglądarce) ----

function Fav({ name }: { name: string }) {
  return (
    <span className="serp__fav" aria-hidden>
      {name.charAt(0)}
    </span>
  );
}

function Stars({ rating, count }: { rating: string; count?: string }) {
  const full = Math.round(Number(rating.replace(",", ".")));
  return (
    <span className="serp__stars">
      <b>{rating}</b>
      <span className="serp__star" aria-hidden>
        {"★".repeat(full)}
        <span className="serp__star--off">{"★".repeat(Math.max(0, 5 - full))}</span>
      </span>
      {count && <span>({count})</span>}
    </span>
  );
}

function Result({
  site,
  url,
  title,
  desc,
  ad,
  children,
}: {
  site: string;
  url: string;
  title: string;
  desc?: string;
  ad?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="serp__res">
      <div className="serp__site">
        <Fav name={site} />
        {ad && <b className="serp__spons">Sponsorowane ·</b>}
        <b>{site}</b>
        <small>{url}</small>
      </div>
      <div className="serp__title">{title}</div>
      {desc && <p className="serp__desc">{desc}</p>}
      {children}
    </div>
  );
}

function AiBox({ children, sources }: { children: ReactNode; sources: string[] }) {
  return (
    <div className="serp__ai">
      <div className="serp__ai-head">
        <span className="serp__spark" aria-hidden>
          ✦
        </span>
        Przegląd od AI
      </div>
      <div className="serp__ai-text">{children}</div>
      <div className="serp__chips">
        {sources.map((s) => (
          <span key={s} className="serp__chip">
            <Fav name={s} />
            {s}
          </span>
        ))}
      </div>
    </div>
  );
}

function MapArt() {
  return (
    <svg className="serp__map" viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <rect className="serp__map-bg" width="200" height="150" />
      <path className="serp__map-park" d="M120 92c14-8 40-6 52 6s4 34-16 36-44-8-46-20 2-15 10-22z" />
      <path className="serp__map-river" d="M-5 34c30 8 52-6 80 2s44 22 70 14 40-14 60-10" />
      <path className="serp__map-road serp__map-road--main" d="M0 110 L200 70 M64 0 L92 150" />
      <path className="serp__map-road" d="M0 66 L200 120 M150 0 L132 150 M20 150 L44 0" />
      <g className="serp__pin" transform="translate(20 -4)">
        <path d="M38 96c0-7 5-11 10-11s10 4 10 11c0 7-10 16-10 16s-10-9-10-16z" />
        <circle cx="48" cy="96" r="3.5" />
      </g>
      <g className="serp__pin" transform="translate(-24 16)">
        <path d="M148 42c0-7 5-11 10-11s10 4 10 11c0 7-10 16-10 16s-10-9-10-16z" />
        <circle cx="158" cy="42" r="3.5" />
      </g>
      <g className="serp__pin serp__pin--main">
        <path d="M86 70c0-9 6-14 13-14s13 5 13 14c0 9-13 21-13 21s-13-12-13-21z" />
        <circle cx="99" cy="70" r="4.5" />
      </g>
    </svg>
  );
}

type Biz = { name: string; rating: string; count: string; type: string; addr: string; open: string; main?: boolean };

function LocalPack({ items }: { items: Biz[] }) {
  return (
    <div className="serp__local">
      <MapArt />
      <ul className="serp__biz">
        {items.map((b) => (
          <li key={b.name} data-main={b.main ? "" : undefined}>
            <b className="serp__biz-name">{b.name}</b>
            <span className="serp__line">
              <Stars rating={b.rating} count={b.count} /> · {b.type}
            </span>
            <span className="serp__line">
              {b.addr} · <span className={b.open.startsWith("Zamknięte") ? "serp__closed" : "serp__open"}>{b.open}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Questions({ items, title = "Ludzie pytają też" }: { items: string[]; title?: string }) {
  return (
    <div className="serp__paa">
      {title && <div className="serp__h">{title}</div>}
      <ul>
        {items.map((q) => (
          <li key={q}>
            <span>{q}</span>
            <i aria-hidden>⌄</i>
          </li>
        ))}
      </ul>
    </div>
  );
}

type Video = { title: string; src: string; time: string };

function Videos({ items }: { items: Video[] }) {
  return (
    <div>
      <div className="serp__h">Filmy</div>
      <div className="serp__row">
        {items.map((v) => (
          <div key={v.title} className="serp__video">
            <span className="serp__thumb" aria-hidden>
              <i className="serp__play" />
              <small>{v.time}</small>
            </span>
            <b>{v.title}</b>
            <small>{v.src}</small>
          </div>
        ))}
      </div>
    </div>
  );
}

function BikeArt() {
  return (
    <svg className="serp__bike" viewBox="0 0 120 70" aria-hidden>
      <circle cx="28" cy="46" r="19" />
      <circle cx="92" cy="46" r="19" />
      <path d="M28 46 L50 20 L82 20 L92 46 M50 20 L60 46 L82 20 M60 46 L28 46 M46 12 L56 12 M78 20 L76 11 L86 9" />
    </svg>
  );
}

type Product = { name: string; price: string; shop: string; rating?: string; count?: string };

function Products({ items, title = "Produkty" }: { items: Product[]; title?: string }) {
  return (
    <div>
      <div className="serp__h">
        <b className="serp__spons">Sponsorowane</b> · {title}
      </div>
      <div className="serp__row">
        {items.map((p) => (
          <div key={p.name} className="serp__prod">
            <span className="serp__prod-img">
              <BikeArt />
            </span>
            <b>{p.name}</b>
            <span className="serp__price">{p.price}</span>
            <small>{p.shop}</small>
            {p.rating && <Stars rating={p.rating} count={p.count} />}
          </div>
        ))}
      </div>
    </div>
  );
}

// ---- Treść wariantów ----

const SZPRYCHA_BIZ: Biz = {
  name: "Szprycha – serwis i sklep rowerowy",
  rating: "4,8",
  count: "213",
  type: "Serwis rowerowy",
  addr: "ul. Powstańców Śląskich 95",
  open: "Otwarte do 18:00",
  main: true,
};
const LOCAL_BIZ: Biz[] = [
  SZPRYCHA_BIZ,
  { name: "Rowerownia Południe", rating: "4,6", count: "98", type: "Serwis rowerowy", addr: "ul. Hallera 40", open: "Otwarte do 19:00" },
  { name: "Kręciołek Serwis", rating: "4,3", count: "57", type: "Sklep rowerowy", addr: "ul. Grabiszyńska 120", open: "Zamknięte · otwarcie 10:00" },
];

const ORG_SZPRYCHA = (
  <Result
    site="Szprycha"
    url="szprycha.pl › serwis-rowerowy-wroclaw"
    title="Serwis rowerowy Wrocław Krzyki – przegląd od 99 zł | Szprycha"
    desc="Przegląd, centrowanie kół i naprawa e-bike’ów. Większość napraw w 24 h. ul. Powstańców Śląskich 95."
  />
);
const ORG_ROWEROWNIA = (
  <Result
    site="Rowerownia Południe"
    url="rowerownia-poludnie.pl › cennik"
    title="Cennik serwisu rowerowego 2026 – Rowerownia Południe"
    desc="Ceny przeglądów i napraw. Odbiór roweru spod domu na terenie Krzyków."
  />
);

type Slot = { zone: SerpZone; label?: string; body: ReactNode };
type Layout = { query: string; cols: [Slot[], Slot[]] };

const VIDEOS: Video[] = [
  { title: "Przegląd roweru krok po kroku", src: "YouTube · Szprycha", time: "12:40" },
  { title: "Regulacja przerzutki w 5 minut", src: "YouTube · Rowerowy Poradnik", time: "5:12" },
  { title: "Centrowanie koła w domu", src: "YouTube · Kręciołek", time: "8:03" },
];

const LAYOUTS: Record<SerpVariant, Layout> = {
  full: {
    query: "serwis rowerowy wrocław",
    cols: [
      [
        {
          zone: "ads",
          body: (
            <Result
              ad
              site="BikeFix Mobilny"
              url="bikefix24.pl"
              title="Mobilny serwis rowerowy – przyjedziemy do Ciebie"
              desc="Naprawa pod domem w całym Wrocławiu. Przegląd od 129 zł."
            />
          ),
        },
        {
          zone: "ai",
          body: (
            <AiBox sources={["szprycha.pl", "rowerowy-poradnik.pl", "forum.wroclaw.pl"]}>
              Przegląd roweru we Wrocławiu kosztuje zwykle 90–150 zł. Dobrze oceniane serwisy na Krzykach to Szprycha i Rowerownia Południe.
            </AiBox>
          ),
        },
        { zone: "local", body: <LocalPack items={LOCAL_BIZ} /> },
      ],
      [
        {
          zone: "organic",
          body: (
            <>
              {ORG_SZPRYCHA}
              {ORG_ROWEROWNIA}
            </>
          ),
        },
        {
          zone: "paa",
          body: <Questions items={["Ile kosztuje przegląd roweru we Wrocławiu?", "Jak często robić przegląd roweru?", "Ile trwa serwis roweru?"]} />,
        },
        { zone: "video", body: <Videos items={VIDEOS} /> },
      ],
    ],
  },
  local: {
    query: "serwis rowerowy krzyki",
    cols: [
      [
        {
          zone: "ads",
          body: (
            <>
              <Result
                ad
                site="BikeFix Mobilny"
                url="bikefix24.pl"
                title="Mobilny serwis rowerowy – dojazd gratis"
                desc="Naprawimy rower pod Twoim domem. Przegląd od 129 zł."
              />
              <Result
                ad
                site="Velomarket"
                url="velomarket.pl/serwis"
                title="Serwis rowerowy Velomarket – termin w 48 h"
                desc="Umów przegląd online. 3 punkty we Wrocławiu."
              />
            </>
          ),
        },
        { zone: "local", body: <LocalPack items={LOCAL_BIZ} /> },
      ],
      [
        {
          zone: "organic",
          body: (
            <>
              {ORG_SZPRYCHA}
              {ORG_ROWEROWNIA}
              <Result
                site="Katalog Firm Wrocław"
                url="katalogfirm-wroclaw.pl › krzyki › rowery"
                title="Serwisy rowerowe Wrocław Krzyki – 24 firmy, opinie"
                desc="Porównaj serwisy rowerowe na Krzykach: adresy, godziny otwarcia i opinie klientów."
              />
            </>
          ),
        },
      ],
    ],
  },
  howto: {
    query: "jak wymienić dętkę",
    cols: [
      [
        {
          zone: "ai",
          body: (
            <AiBox sources={["szprycha.pl", "rowerowy-poradnik.pl"]}>
              <ol className="serp__steps">
                <li>Zdejmij koło i spuść resztę powietrza.</li>
                <li>Podważ oponę łyżkami i wyjmij starą dętkę.</li>
                <li>Włóż nową, lekko napompowaną dętkę.</li>
                <li>Załóż oponę i napompuj do ciśnienia z boku opony.</li>
              </ol>
            </AiBox>
          ),
        },
        {
          zone: "video",
          body: (
            <Videos
              items={[
                { title: "Wymiana dętki w 5 minut", src: "YouTube · Szprycha", time: "5:48" },
                { title: "Dętka bez łyżek? Da się", src: "YouTube · Rowerowy Poradnik", time: "3:20" },
                { title: "Łatanie dętki w trasie", src: "YouTube · Kręciołek", time: "7:15" },
              ]}
            />
          ),
        },
      ],
      [
        {
          zone: "paa",
          body: (
            <Questions
              items={[
                "Ile kosztuje wymiana dętki w serwisie?",
                "Czy da się wymienić dętkę bez łyżek?",
                "Jak znaleźć dziurę w dętce?",
                "Jaką dętkę kupić do mojego roweru?",
              ]}
            />
          ),
        },
        {
          zone: "organic",
          body: (
            <>
              <Result
                site="Szprycha"
                url="szprycha.pl › poradniki › wymiana-detki"
                title="Jak wymienić dętkę w rowerze: 6 kroków ze zdjęciami"
                desc="12 mar 2026 — Instrukcja dla początkujących: narzędzia, kolejne kroki i najczęstsze błędy."
              />
              <Result
                site="Rowerowy Poradnik"
                url="rowerowy-poradnik.pl › naprawy"
                title="Wymiana dętki – poradnik krok po kroku"
                desc="Jak zdjąć oponę, włożyć nową dętkę i nie przyciąć jej łyżką."
              />
            </>
          ),
        },
      ],
    ],
  },
  shopping: {
    query: "rower gravel",
    cols: [
      [
        {
          zone: "shopping",
          body: (
            <Products
              items={[
                { name: "Velo Szuter 2.0", price: "3 999 zł", shop: "Szprycha", rating: "4,7", count: "36" },
                { name: "Orbita Gravel 105", price: "6 499 zł", shop: "Velomarket", rating: "4,5", count: "112" },
                { name: "Trasa GR 3", price: "4 299 zł", shop: "SportDom", rating: "4,2", count: "18" },
              ]}
            />
          ),
        },
        {
          zone: "ads",
          body: (
            <Result
              ad
              site="Velomarket"
              url="velomarket.pl/gravel"
              title="Rowery gravel do −30% – dostawa gratis"
              desc="Ponad 120 modeli gravel. Raty 0%, odbiór w sklepie we Wrocławiu."
            />
          ),
        },
      ],
      [
        {
          zone: "organic",
          body: (
            <>
              <Result
                site="Rowerowy Poradnik"
                url="rowerowy-poradnik.pl › rankingi"
                title="Najlepsze rowery gravel 2026: ranking do 6000 zł"
                desc="Porównaliśmy 14 modeli: waga, napęd, opony i komfort na szutrze."
              />
              <Result
                site="Szprycha"
                url="szprycha.pl › poradniki › gravel-czy-przelaj"
                title="Rower gravel czy przełajowy? Jak wybrać | Szprycha"
                desc="Czym różnią się ramy, opony i przełożenia. Kiedy gravel ma sens w mieście."
              />
            </>
          ),
        },
        {
          zone: "paa",
          body: <Questions items={["Jaki rower gravel do 5000 zł?", "Czy gravel nadaje się do miasta?", "Jaki rozmiar ramy gravel wybrać?"]} />,
        },
      ],
    ],
  },
  rich: {
    query: "przegląd roweru wrocław",
    cols: [
      [
        {
          zone: "organic",
          label: "Wynik zwykły",
          body: (
            <Result
              site="Kręciołek Serwis"
              url="kreciolek.pl"
              title="Kręciołek – serwis rowerowy"
              desc="Zapraszamy do naszego serwisu. Naprawiamy rowery wszystkich marek."
            />
          ),
        },
        {
          zone: "rich",
          label: "Rozszerzony: ocena i cena",
          body: (
            <Result
              site="Szprycha"
              url="szprycha.pl › Serwis › Przegląd roweru"
              title="Przegląd roweru Wrocław – od 99 zł w 24 h | Szprycha"
              desc="Przegląd podstawowy i pełny, e-bike’i, rowery dziecięce. Krzyki, ul. Powstańców Śląskich 95."
            >
              <span className="serp__rich">
                <Stars rating="4,8" count="213 opinii" /> · Cena: 99–249 zł
              </span>
            </Result>
          ),
        },
      ],
      [
        {
          zone: "rich",
          label: "Rozszerzony: FAQ",
          body: (
            <Result
              site="Rowerownia Południe"
              url="rowerownia-poludnie.pl › przeglad"
              title="Przegląd roweru – co obejmuje i ile trwa"
              desc="Lista czynności w przeglądzie podstawowym i pełnym."
            >
              <Questions title="" items={["Ile trwa przegląd roweru?", "Czy trzeba się umawiać?", "Czy serwisujecie e-bike’i?"]} />
            </Result>
          ),
        },
        {
          zone: "rich",
          label: "Rozszerzony: produkt",
          body: (
            <Result site="Szprycha" url="szprycha.pl › Rowery › Gravel" title="Velo Szuter 2.0 – rower gravel | Szprycha">
              <span className="serp__rich">
                <Stars rating="4,7" count="36" /> · <b>3 999 zł</b> · <span className="serp__open">Dostępny</span>
              </span>
            </Result>
          ),
        },
      ],
    ],
  },
};

/** Strefy wariantu w kolejności czytania (najpierw lewa kolumna, potem prawa), bez powtórzeń. */
export function serpZones(variant: SerpVariant): SerpZone[] {
  return [...new Set(LAYOUTS[variant].cols.flat().map((s) => s.zone))];
}

/**
 * Uproszczona strona wyników (bez marki wyszukiwarki). `variant` = full | local | howto | shopping | rich
 * wybiera strefy i treść, `query` = tekst w polu wyszukiwania (domyślnie pasujący do wariantu),
 * `labels` = podpisy stref z boku (kolor: płatne / AI / bezpłatne; klik podpisu włącza wyróżnienie),
 * `highlight` = strefy wyróżnione na starcie, np. "ads,local".
 */
export function SerpMock({
  query,
  variant,
  labels: labelsProp,
  highlight,
}: {
  query?: string;
  variant?: string;
  labels?: boolean | string;
  highlight?: string;
}) {
  const labels = flag(labelsProp);
  const v = parseVariant(variant);
  const layout = LAYOUTS[v];
  const q = query?.trim() || layout.query;
  const [lit, setLit] = useSyncedState<SerpZone[]>(`serp:${v}:${q}`, parseZones(highlight));
  const toggle = (z: SerpZone) => setLit(lit.includes(z) ? lit.filter((x) => x !== z) : [...lit, z]);
  let n = 0;
  return (
    <div className={`serp serp--${v}`} data-labels={labels ? "" : undefined} data-lit={lit.length ? "" : undefined}>
      <div className="serp__paper">
        <div className="serp__bar">
          <span className="serp__search">
            <svg viewBox="0 0 24 24" aria-hidden>
              <circle cx="10" cy="10" r="6.5" />
              <path d="M15 15l6 6" />
            </svg>
            {q}
          </span>
          <span className="serp__tabs" aria-hidden>
            <b>Wszystko</b>
            <span>Grafika</span>
            <span>Wideo</span>
            <span>Mapy</span>
            <span>Zakupy</span>
          </span>
        </div>
        <div className="serp__cols">
          {layout.cols.map((col, ci) => (
            <div key={ci} className={`serp__col serp__col--${ci ? "b" : "a"}`}>
              {col.map((slot) => {
                const info = ZONE_INFO[slot.zone];
                const on = lit.includes(slot.zone);
                return (
                  <section key={n++} className="serp__zone" data-kind={info.kind} data-on={on ? "" : undefined} aria-label={slot.label ?? info.label}>
                    {labels && (
                      <button type="button" className="serp__tag" aria-pressed={on} onClick={() => toggle(slot.zone)}>
                        <b>{slot.label ?? info.label}</b>
                        <small>{KIND_LABEL[info.kind]}</small>
                      </button>
                    )}
                    {slot.body}
                  </section>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ==== 3. Klaster tematyczny =========================================================

type Pt = { x: number; y: number };
type Box = Pt & { w: number; h: number };

/** Punkt na brzegu prostokąta `b` (środek x,y) na odcinku od środka do punktu `to`. */
export function boxEdge(b: Box, to: Pt, pad = 0): Pt {
  const dx = to.x - b.x;
  const dy = to.y - b.y;
  if (!dx && !dy) return { x: b.x, y: b.y };
  const sx = dx ? (b.w / 2 + pad) / Math.abs(dx) : Infinity;
  const sy = dy ? (b.h / 2 + pad) / Math.abs(dy) : Infinity;
  const s = Math.min(sx, sy);
  return { x: b.x + dx * s, y: b.y + dy * s };
}

/**
 * Środki `n` kart wokół strony filarowej w środku pola `w`×`h`: dwa łuki (prawy z góry na dół, lewy z dołu
 * do góry), więc kolejne artykuły są sąsiadami na obwodzie. Środkowe karty łuku stoją dalej od filaru,
 * skrajne bliżej: linki do filaru mają podobną długość, a karty nie wychodzą poza pole.
 */
export function clusterLayout(n: number, w: number, h: number, card: { w: number; h: number }, pillarW = 0): Pt[] {
  const right = Math.ceil(n / 2);
  const near = Math.min(pillarW / 2 + 60 + card.w / 2, w / 2 - card.w / 2);
  const far = Math.max(near, w / 2 - card.w / 2 - 4);
  const bulge = Math.min(far - near, 200);
  const side = (count: number, i: number, dir: 1 | -1): Pt => {
    const t = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
    const y = h / 2 + t * Math.max(0, h / 2 - card.h / 2 - 2);
    return { x: w / 2 + dir * (near + bulge * (1 - t * t)), y };
  };
  return Array.from({ length: n }, (_, i) =>
    i < right ? side(right, i, 1) : side(n - right, n - right - 1 - (i - right), -1),
  );
}

/** Rozmiar elementu w pikselach sceny (offsetWidth nie widzi transform: scale prezentacji). */
function useSize<T extends HTMLElement>(fallback: { w: number; h: number }) {
  const ref = useRef<T>(null);
  const [size, setSize] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.offsetWidth, h: el.offsetHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

const svgId = (id: string) => id.replace(/[^\w-]/g, "");

/**
 * Klaster tematyczny: strona filarowa w środku, wokół niej 4–8 artykułów (`items` = "A|B|C"),
 * linki wewnętrzne w obie strony, cienkie linki między sąsiednimi artykułami (`nolinks` je ukrywa).
 * Klik w artykuł wyróżnia jego ścieżkę linków. `caption` = podpis pod schematem.
 */
export function ClusterMap({
  pillar = "Strona filarowa",
  pillarUrl,
  items,
  caption,
  nolinks: nolinksProp,
}: {
  pillar?: string;
  pillarUrl?: string;
  items?: string;
  caption?: string;
  nolinks?: boolean | string;
}) {
  const nolinks = flag(nolinksProp);
  const arts = list(items).slice(0, 8);
  const [ref, size] = useSize<HTMLDivElement>({ w: 1680, h: 560 });
  const [sel, setSel] = useSyncedState<number>(`cluster:${pillar}`, -1);
  const uid = svgId(useId());
  const card = { w: Math.min(340, size.w * 0.2), h: Math.min(116, (size.h - 30) / Math.max(1, Math.ceil(arts.length / 2))) };
  const pil: Box = { x: size.w / 2, y: size.h / 2, w: Math.min(420, size.w * 0.26), h: Math.min(190, size.h - 20) };
  const pts = clusterLayout(arts.length, size.w, size.h, card, pil.w);
  const boxes: Box[] = pts.map((p) => ({ ...p, ...card }));
  const n = arts.length;
  const near = (i: number, j: number) => sel === i || sel === j;

  const line = (a: Box, b: Box, pad: number) => {
    const p = boxEdge(a, b, pad);
    const q = boxEdge(b, a, pad);
    return { x1: p.x, y1: p.y, x2: q.x, y2: q.y };
  };

  return (
    <figure className="cm" data-sel={sel >= 0 ? "" : undefined}>
      <div className="cm__stage" ref={ref}>
        <svg className="cm__svg" width={size.w} height={size.h} aria-hidden>
          <defs>
            <marker id={`${uid}-a`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path className="cm__head" d="M0 0L10 5L0 10z" />
            </marker>
            <marker id={`${uid}-b`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path className="cm__head cm__head--on" d="M0 0L10 5L0 10z" />
            </marker>
          </defs>
          {!nolinks &&
            n > 2 &&
            boxes.map((b, i) => {
              const j = (i + 1) % n;
              return <line key={`n${i}`} className="cm__peer" data-on={near(i, j) ? "" : undefined} {...line(b, boxes[j], 6)} />;
            })}
          {boxes.map((b, i) => {
            const on = sel === i;
            return (
              <line
                key={i}
                className="cm__link"
                data-on={on ? "" : undefined}
                {...line(b, pil, 8)}
                markerStart={`url(#${uid}-${on ? "b" : "a"})`}
                markerEnd={`url(#${uid}-${on ? "b" : "a"})`}
              />
            );
          })}
        </svg>
        <div className="cm__pillar" style={{ left: pil.x - pil.w / 2, top: pil.y - pil.h / 2, width: pil.w, height: pil.h }}>
          <small>Strona filarowa</small>
          <b>{pillar}</b>
          {pillarUrl && <span className="cm__url">{pillarUrl}</span>}
        </div>
        {boxes.map((b, i) => (
          <button
            key={i}
            type="button"
            className="cm__art"
            aria-pressed={sel === i}
            data-dim={sel >= 0 && sel !== i && !(!nolinks && (sel === (i + 1) % n || i === (sel + 1) % n)) ? "" : undefined}
            style={{ left: b.x - b.w / 2, top: b.y - b.h / 2, width: b.w, height: b.h }}
            onClick={() => setSel(sel === i ? -1 : i)}
          >
            <small>Artykuł</small>
            <span>{arts[i]}</span>
          </button>
        ))}
      </div>
      <div className="cm__legend" aria-hidden>
        <span className="cm__key cm__key--pillar">strona filarowa</span>
        <span className="cm__key cm__key--art">artykuł w klastrze</span>
        <span className="cm__key cm__key--link">link wewnętrzny</span>
      </div>
      {caption && <figcaption className="cm__caption">{caption}</figcaption>}
    </figure>
  );
}

// ==== 4. PageRank ===================================================================

export type Link = readonly [from: number, to: number];

/**
 * PageRank metodą potęgową. Zwraca wektor po każdej iteracji (indeks 0 = start, wszyscy po równo).
 * Strona bez linków wychodzących oddaje swoją moc wszystkim po równo (jak teleport).
 */
export function pageRankSteps(n: number, links: readonly Link[], damping = 0.85, iterations = 30): number[][] {
  const out: number[][] = Array.from({ length: n }, () => []);
  for (const [a, b] of links) out[a].push(b);
  let r = Array<number>(n).fill(1 / n);
  const steps = [r];
  for (let it = 0; it < iterations; it++) {
    const next = Array<number>(n).fill((1 - damping) / n);
    let dangling = 0;
    for (let i = 0; i < n; i++) {
      if (!out[i].length) dangling += r[i];
      else for (const j of out[i]) next[j] += (damping * r[i]) / out[i].length;
    }
    for (let i = 0; i < n; i++) next[i] += (damping * dangling) / n;
    r = next;
    steps.push(r);
  }
  return steps;
}

/** Końcowy PageRank (suma ≈ 1). */
export function pageRank(n: number, links: readonly Link[], damping = 0.85, iterations = 30): number[] {
  const steps = pageRankSteps(n, links, damping, iterations);
  return steps[steps.length - 1];
}

/** Deterministyczny generator liczb losowych (mulberry32): ten sam `seed` = ta sama wędrówka w każdym oknie. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Losowy internauta: `hops` skoków po linkach, z prawdopodobieństwem 1 − damping (i ze strony bez linków)
 * teleport na losową stronę. `path[0]` to strona startowa, `teleport[k]` mówi, czy skok do `path[k]` był teleportem.
 */
export function surferWalk(n: number, links: readonly Link[], hops: number, seed: number, damping = 0.85) {
  const out: number[][] = Array.from({ length: n }, () => []);
  for (const [a, b] of links) out[a].push(b);
  const rand = rng(seed);
  const path = [Math.floor(rand() * n)];
  const teleport = [true];
  for (let k = 0; k < hops; k++) {
    const cur = path[path.length - 1];
    const jump = !out[cur].length || rand() >= damping;
    path.push(jump ? Math.floor(rand() * n) : out[cur][Math.floor(rand() * out[cur].length)]);
    teleport.push(jump);
  }
  return { path, teleport };
}

export const PR_NODES = [
  { label: "Uniwersytet", x: 1090, y: 165 },
  { label: "Portal rowerowy", x: 1090, y: 465 },
  { label: "Blog A", x: 170, y: 165 },
  { label: "Blog B", x: 170, y: 465 },
  { label: "Forum", x: 450, y: 315 },
  { label: "Szprycha", x: 1430, y: 315 },
  { label: "Katalog", x: 770, y: 315 },
] as const;
/** Indeksy: 0 Uniwersytet, 1 Portal, 2 Blog A, 3 Blog B, 4 Forum, 5 Szprycha, 6 Katalog. */
export const PR_LINKS: readonly Link[] = [
  [0, 1],
  [1, 5],
  [1, 0],
  [5, 0],
  [2, 6],
  [2, 3],
  [3, 6],
  [3, 4],
  [4, 6],
  [4, 2],
  [6, 0],
];
const SZ = 5;
const KAT = 6;
const N = PR_NODES.length;
const ITER = 30;
const HOPS = 3000;
const BASE_R = 46;

/** Czas animacji: pierwsze iteracje powoli (widać przelewanie mocy), reszta szybko. */
const RANK_SLOW = 8;
const RANK_SLOW_MS = 520;
const RANK_FAST_MS = 60;
const RANK_MS = RANK_SLOW * RANK_SLOW_MS + (ITER - RANK_SLOW) * RANK_FAST_MS;
export function rankAt(t: number): number {
  t = Math.max(0, t);
  if (t < RANK_SLOW * RANK_SLOW_MS) return t / RANK_SLOW_MS;
  return Math.min(ITER, RANK_SLOW + (t - RANK_SLOW * RANK_SLOW_MS) / RANK_FAST_MS);
}

/** Internauta: kilka skoków powoli (kropka jedzie po linku), potem coraz szybciej do HOPS. */
const SURF_SLOW = 7;
const SURF_SLOW_MS = 750;
const SURF_FAST_MS = 7000;
const SURF_MS = SURF_SLOW * SURF_SLOW_MS + SURF_FAST_MS;
export function hopsAt(t: number): number {
  t = Math.max(0, t);
  if (t < SURF_SLOW * SURF_SLOW_MS) return t / SURF_SLOW_MS;
  const f = Math.min(1, (t - SURF_SLOW * SURF_SLOW_MS) / SURF_FAST_MS);
  return Math.min(HOPS, SURF_SLOW + (HOPS - SURF_SLOW) * f * f);
}

/** Czas od startu animacji `key` (rAF); przy prefers-reduced-motion od razu koniec. */
function useElapsed(key: string, active: boolean, total: number): number {
  const [state, setState] = useState({ key: "", t: 0 });
  useEffect(() => {
    if (!active) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      // Znacznik rAF bywa wcześniejszy niż performance.now() z efektu: bez Math.max czas wychodził ujemny
      // i graf sięgał do iteracji -1 (błąd po kliknięciu „Policz PageRank”).
      const t = reduce ? total : Math.min(total, Math.max(0, now - start));
      setState({ key, t });
      if (t < total) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [key, active, total]);
  return active && state.key === key ? state.t : 0;
}

const radius = (share: number) => Math.min(92, Math.max(20, BASE_R * Math.sqrt(share * N)));
const ease = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);

/** Łuk krawędzi a→b: lekko wygięty (para a↔b rozchodzi się na dwie strony), skrócony o promienie węzłów. */
function edgePath(a: Pt, b: Pt, ra: number, rb: number) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const c = { x: (a.x + b.x) / 2 - (dy / len) * len * 0.09, y: (a.y + b.y) / 2 + (dx / len) * len * 0.09 };
  const from = (p: Pt, r: number) => {
    const ux = c.x - p.x;
    const uy = c.y - p.y;
    const l = Math.hypot(ux, uy) || 1;
    return { x: p.x + (ux / l) * r, y: p.y + (uy / l) * r };
  };
  const s = from(a, ra + 4);
  const e = from(b, rb + 6);
  return { d: `M${s.x.toFixed(1)} ${s.y.toFixed(1)} Q${c.x.toFixed(1)} ${c.y.toFixed(1)} ${e.x.toFixed(1)} ${e.y.toFixed(1)}`, c };
}

/** Punkt na krzywej Béziera drugiego stopnia. */
const quad = (a: Pt, c: Pt, b: Pt, t: number): Pt => ({
  x: (1 - t) ** 2 * a.x + 2 * (1 - t) * t * c.x + t * t * b.x,
  y: (1 - t) ** 2 * a.y + 2 * (1 - t) * t * c.y + t * t * b.y,
});

type PrMode = "idle" | "rank" | "surf";

/**
 * PageRank na żywo: 7 stron i linki między nimi. „Policz PageRank” liczy algorytm iteracyjnie
 * (tłumienie 0,85, 30 iteracji) i rośnie wielkość węzłów; „Losowy internauta” skacze po linkach
 * (15% szans na teleport), a udział wizyt zbiega do PageRanku. `title` = klucz stanu, gdy w decku są dwa grafy.
 */
export function PageRankGraph({ title }: { title?: string }) {
  const [state, setState] = useSyncedState<{ mode: PrMode; run: number }>(`pagerank:${title ?? ""}`, { mode: "idle", run: 0 });
  const uid = svgId(useId());
  const steps = useMemo(() => pageRankSteps(N, PR_LINKS, 0.85, ITER), []);
  const final = steps[ITER];
  const walk = useMemo(() => surferWalk(N, PR_LINKS, HOPS, 1000 + state.run), [state.run]);
  const total = state.mode === "rank" ? RANK_MS : state.mode === "surf" ? SURF_MS : 0;
  const t = useElapsed(`${state.mode}:${state.run}`, state.mode !== "idle", total);
  const done = state.mode !== "idle" && t >= total;

  // Udziały do narysowania: równe (start), iteracja PageRanku albo udział wizyt internauty.
  let shares = Array<number>(N).fill(1 / N);
  let status = "Każdy link przekazuje część mocy strony. Kliknij „Policz PageRank” albo „Losowy internauta”.";
  let hop = 0;
  let frac = 1;
  let visits: number[] | null = null;
  if (state.mode === "rank") {
    const k = rankAt(t);
    const i = Math.min(ITER, Math.floor(k));
    const f = i < ITER ? ease(k - i) : 0;
    shares = steps[i].map((v, j) => v + (steps[Math.min(ITER, i + 1)][j] - v) * f);
    status = done
      ? `Po ${ITER} iteracjach: Szprycha (1 link z mocnego portalu) ${pct(final[SZ])}, Katalog (3 linki ze słabych blogów) ${pct(final[KAT])}.`
      : `Iteracja ${Math.min(ITER, Math.ceil(k))} z ${ITER}: każda strona dzieli 85% swojej mocy po równo między linki, 15% dostają wszyscy.`;
  } else if (state.mode === "surf") {
    const h = hopsAt(t);
    hop = Math.min(HOPS, Math.floor(h));
    frac = hop >= HOPS ? 1 : h - hop < 0.65 ? ease((h - hop) / 0.65) : 1;
    visits = Array<number>(N).fill(0);
    // W powolnej części wizyta liczy się, gdy kropka dojedzie do strony.
    const seen = hop < SURF_SLOW && frac >= 1 ? hop + 1 : hop;
    for (let k = 0; k <= seen; k++) visits[walk.path[k]]++;
    const sum = seen + 1;
    // Na starcie po jednej wizycie „na zapas”, żeby pierwsze skoki nie pompowały jednego węzła do maksimum.
    shares = visits.map((v) => (done ? v / sum : (v + 1) / (sum + N)));
    const tps = walk.teleport.slice(1, hop + 1).filter(Boolean).length;
    status = done
      ? `Po ${HOPS} skokach udział wizyt prawie równa się PageRankowi (pod nazwą: wizyty i PageRank).`
      : `Skok ${hop} z ${HOPS} · teleportów: ${tps}${hop < SURF_SLOW && walk.teleport[hop + 1] && frac < 1 ? " · teraz teleport (15%)" : ""}`;
  }

  const rs = shares.map(radius);
  // Kropka internauty: w trakcie powolnych skoków jedzie po łuku do następnej strony.
  let dot: (Pt & { tele: boolean }) | null = null;
  let active = -1;
  if (state.mode === "surf" && !done) {
    const from = walk.path[hop];
    const to = walk.path[Math.min(HOPS, hop + 1)];
    const tele = walk.teleport[Math.min(HOPS, hop + 1)];
    if (hop < SURF_SLOW && from !== to && !tele) {
      const e = edgePath(PR_NODES[from], PR_NODES[to], 0, 0);
      dot = { ...quad(PR_NODES[from], e.c, PR_NODES[to], frac), tele: false };
      active = PR_LINKS.findIndex(([a, b]) => a === from && b === to);
    } else {
      dot = { ...PR_NODES[hop < SURF_SLOW && frac >= 1 ? to : from], tele: hop < SURF_SLOW && tele };
    }
  }

  const start = (mode: PrMode) => setState({ mode, run: state.run + 1 });
  const showScores = state.mode !== "idle";

  return (
    <div className="pr" data-mode={state.mode} aria-label={title ?? "PageRank"}>
      <div className="pr__controls" role="group" aria-label="Sterowanie">
        <button type="button" aria-pressed={state.mode === "rank"} onClick={() => start("rank")}>
          Policz PageRank
        </button>
        <button type="button" aria-pressed={state.mode === "surf"} onClick={() => start("surf")}>
          Losowy internauta
        </button>
        <button type="button" className="pr__reset" onClick={() => setState({ mode: "idle", run: state.run + 1 })}>
          Reset
        </button>
        <p className="pr__status" aria-live="polite">
          {status}
        </p>
      </div>
      <svg className="pr__svg" viewBox="0 0 1600 640" role="img" aria-label="Graf linków między siedmioma stronami">
        <defs>
          <marker id={`${uid}-a`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto">
            <path className="pr__head" d="M0 0L10 5L0 10z" />
          </marker>
          <marker id={`${uid}-b`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto">
            <path className="pr__head pr__head--on" d="M0 0L10 5L0 10z" />
          </marker>
        </defs>
        {PR_LINKS.map(([a, b], i) => (
          <path
            key={i}
            className="pr__edge"
            data-on={i === active ? "" : undefined}
            d={edgePath(PR_NODES[a], PR_NODES[b], rs[a], rs[b]).d}
            markerEnd={`url(#${uid}-${i === active ? "b" : "a"})`}
          />
        ))}
        {PR_NODES.map((p, i) => (
          <g key={p.label} className="pr__node" data-main={i === SZ ? "" : undefined}>
            <circle cx={p.x} cy={p.y} r={rs[i]} />
            <text className="pr__name" x={p.x} y={p.y < 200 ? p.y - rs[i] - (showScores ? 50 : 14) : p.y + rs[i] + 32}>
              {p.label}
            </text>
            {showScores && (
              <text className="pr__score" x={p.x} y={p.y < 200 ? p.y - rs[i] - 16 : p.y + rs[i] + 64}>
                {visits ? (done ? `wizyty ${pct(shares[i])} · PR ${pct(final[i])}` : visitsLabel(visits[i])) : pct(shares[i])}
              </text>
            )}
          </g>
        ))}
        {dot && <circle className="pr__dot" data-tele={dot.tele ? "" : undefined} cx={dot.x} cy={dot.y} r={16} />}
      </svg>
    </div>
  );
}

// ==== 5. Anatomia podstrony =========================================================

/** Osiem elementów podstrony Szprychy, numery jak na liście kontrolnej w bloku 3. */
export const ANATOMY_PARTS = [
  "Title",
  "Opis (meta description)",
  "Adres URL",
  "Nagłówki H1 i H2",
  "Pierwszy ekran i treść",
  "Link wewnętrzny",
  "Obraz z opisem alt",
  "Dane strukturalne",
] as const;

function Pin({ n, label }: { n: number; label?: boolean }) {
  return (
    <span className="pa__pin" data-n={n}>
      <b>{n}</b>
      {label && <em>{ANATOMY_PARTS[n - 1]}</em>}
    </span>
  );
}

/**
 * Jedna podstrona Szprychy z ponumerowanymi elementami: po lewej wynik w Google (1–3),
 * po prawej strona w przeglądarce (4–7) i kod, którego klient nie widzi (8).
 * Kliknięcie numeru w legendzie podświetla element (stan zsynchronizowany z oknem prelegenta).
 */
export function PageAnatomy() {
  const [on, setOn] = useSyncedState<number>("page-anatomy", 0);
  const lit = (n: number) => (on === n ? "" : undefined);
  return (
    <div className="pa" data-lit={on ? "" : undefined}>
      <div className="pa__col">
        <div className="pa__label">W wynikach Google</div>
        <div className="pa__serp">
          <div className="pa__el" data-on={lit(3)}>
            <Pin n={3} />
            <div className="serp__site">
              <Fav name="Szprycha" />
              <b>Szprycha</b>
              <small>szprycha.pl › serwis-rowerowy-wroclaw</small>
            </div>
          </div>
          <div className="pa__el" data-on={lit(1)}>
            <Pin n={1} />
            <div className="serp__title">Serwis rowerowy Wrocław: przegląd od 99 zł | Szprycha</div>
          </div>
          <div className="pa__el" data-on={lit(2)}>
            <Pin n={2} />
            <p className="serp__desc">Przegląd roweru od 99 zł, gotowy w 48 h. Krzyki, ul. Powstańców Śląskich 95. Umów wizytę online albo zadzwoń.</p>
          </div>
        </div>
        <div className="pa__label">W kodzie, niewidoczne dla klienta</div>
        <div className="pa__el pa__code" data-on={lit(8)}>
          <Pin n={8} />
          <code>
            {'{ "@type": "BicycleStore",'}
            <br />
            {'  "name": "Szprycha",'}
            <br />
            {'  "telephone": "+48 71 123 45 67" }'}
          </code>
        </div>
      </div>
      <div className="pa__col">
        <div className="pa__label">Na stronie</div>
        <div className="pa__browser">
          <div className="pa__bar">
            <i />
            <i />
            <i />
            <span>szprycha.pl/serwis-rowerowy-wroclaw</span>
          </div>
          <div className="pa__page">
            <div className="pa__el" data-on={lit(4)}>
              <Pin n={4} />
              <div className="pa__h1">Serwis rowerowy we Wrocławiu</div>
            </div>
            <div className="pa__el" data-on={lit(5)}>
              <Pin n={5} />
              <p>
                <strong>Przegląd od 99 zł, rower gotowy w 48 h.</strong> Naprawiamy rowery miejskie, górskie i elektryczne na Krzykach.
              </p>
            </div>
            <div className="pa__row">
              <div className="pa__el pa__img" data-on={lit(7)}>
                <Pin n={7} />
                <span className="pa__photo" aria-hidden>
                  🚲
                </span>
                <small>alt: mechanik centruje koło w warsztacie Szprychy</small>
              </div>
              <div className="pa__side">
                <div className="pa__h2">Cennik</div>
                <ul>
                  <li>Przegląd podstawowy: 99 zł</li>
                  <li>Przegląd pełny: 199 zł</li>
                  <li>Centrowanie koła: 40 zł</li>
                </ul>
                <div className="pa__el" data-on={lit(6)}>
                  <Pin n={6} />
                  <span className="pa__link">Zobacz pełny cennik →</span>
                </div>
              </div>
            </div>
            <span className="pa__cta">Umów wizytę</span>
          </div>
        </div>
      </div>
      <ol className="pa__legend" aria-label="Elementy podstrony">
        {ANATOMY_PARTS.map((p, i) => (
          <li key={p}>
            <button type="button" aria-pressed={on === i + 1} onClick={() => setOn(on === i + 1 ? 0 : i + 1)}>
              <b>{i + 1}</b> {p}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

// ==== 6. Search Console: raport Skuteczność ========================================

type GscMetric = "clicks" | "impr" | "ctr" | "pos";
export const GSC_DAYS = 90;

/** Dzienne dane przykładowe (deterministyczne): wiosną rośnie zainteresowanie serwisem. */
export function gscSeries(days = GSC_DAYS): { clicks: number; impr: number; pos: number }[] {
  const r = rng(2026);
  return Array.from({ length: days }, (_, d) => {
    const season = 1 + d / days; // ruch rośnie w stronę sezonu
    const weekend = d % 7 === 5 || d % 7 === 6 ? 0.7 : 1;
    const impr = Math.round(420 * season * weekend * (0.85 + r() * 0.3));
    const pos = 16 - (d / days) * 3.5 + (r() - 0.5) * 1.6;
    const ctr = 0.018 + (d / days) * 0.012 + (r() - 0.5) * 0.006;
    return { clicks: Math.max(1, Math.round(impr * ctr)), impr, pos };
  });
}

/** Sumy jak w kafelkach Search Console: kliknięcia, wyświetlenia, CTR i średnia pozycja ważona wyświetleniami. */
export function gscTotals(rows: { clicks: number; impr: number; pos: number }[]) {
  const clicks = rows.reduce((a, r) => a + r.clicks, 0);
  const impr = rows.reduce((a, r) => a + r.impr, 0);
  const pos = rows.reduce((a, r) => a + r.pos * r.impr, 0) / (impr || 1);
  return { clicks, impr, ctr: clicks / (impr || 1), pos };
}

const nf = (v: number) => v.toLocaleString("pl-PL");
const GSC_QUERIES: [string, number, number, number, string][] = [
  ["serwis rowerowy wrocław", 312, 6400, 4.1, "Pozycja 3–5, CTR 4,9%: sprawdź title i opis"],
  ["szprycha", 205, 372, 1.0, "Zapytanie o markę: klienci już nas znają"],
  ["przegląd roweru cena", 96, 2900, 6.8, "Klienci gotowi do zakupu: pilnuj cennika"],
  ["rozmiar ramy roweru", 41, 9800, 17.3, "Pozycja 11–20: rozbudować, linki wewnętrzne"],
  ["centrowanie koła wrocław", 28, 610, 3.2, "Mała fraza, dobry CTR"],
];

/**
 * Makieta raportu Skuteczność z Search Console na danych przykładowych Szprychy:
 * cztery kafelki (klik włącza i wyłącza linię jak w GSC), wykres 90 dni i tabela zapytań z wnioskiem.
 */
export function GscMock() {
  const [shown, setShown] = useSyncedState<GscMetric[]>("gsc-mock", ["clicks", "impr"]);
  const uid = svgId(useId());
  const rows = useMemo(() => gscSeries(), []);
  const t = gscTotals(rows);
  const tiles: { id: GscMetric; label: string; value: string }[] = [
    { id: "clicks", label: "Łączna liczba kliknięć", value: nf(t.clicks) },
    { id: "impr", label: "Łączna liczba wyświetleń", value: nf(t.impr) },
    { id: "ctr", label: "Średni CTR", value: `${(t.ctr * 100).toFixed(1).replace(".", ",")}%` },
    { id: "pos", label: "Średnia pozycja", value: t.pos.toFixed(1).replace(".", ",") },
  ];
  const W = 1000;
  const H = 200;
  const line = (vals: number[], invert = false) => {
    const max = Math.max(...vals);
    const min = Math.min(...vals);
    return vals
      .map((v, i) => {
        const y = invert ? ((v - min) / (max - min || 1)) * H : H - ((v - min) / (max - min || 1)) * H;
        return `${i ? "L" : "M"}${((i / (vals.length - 1)) * W).toFixed(1)} ${(y * 0.9 + H * 0.05).toFixed(1)}`;
      })
      .join(" ");
  };
  const series: Record<GscMetric, number[]> = {
    clicks: rows.map((r) => r.clicks),
    impr: rows.map((r) => r.impr),
    ctr: rows.map((r) => r.clicks / r.impr),
    pos: rows.map((r) => r.pos),
  };
  const toggle = (id: GscMetric) => setShown(shown.includes(id) ? shown.filter((x) => x !== id) : [...shown, id]);
  return (
    <div className="gsc">
      <div className="gsc__head">
        <b>Skuteczność w wynikach wyszukiwania</b>
        <span>szprycha.pl · ostatnie 3 miesiące · dane przykładowe</span>
      </div>
      <div className="gsc__tiles">
        {tiles.map((x) => (
          <button key={x.id} type="button" className="gsc__tile" data-m={x.id} aria-pressed={shown.includes(x.id)} onClick={() => toggle(x.id)}>
            <small>{x.label}</small>
            <b>{x.value}</b>
          </button>
        ))}
      </div>
      <svg className="gsc__chart" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-labelledby={`${uid}-t`}>
        <title id={`${uid}-t`}>Wykres dzienny z wybranych wskaźników</title>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} className="gsc__grid" x1="0" x2={W} y1={H * f} y2={H * f} />
        ))}
        {tiles
          .filter((x) => shown.includes(x.id))
          .map((x) => (
            <path key={x.id} className="gsc__line" data-m={x.id} d={line(series[x.id], x.id === "pos")} vectorEffect="non-scaling-stroke" />
          ))}
      </svg>
      <table className="gsc__table">
        <thead>
          <tr>
            <th>Najczęstsze zapytania</th>
            <th>Kliknięcia</th>
            <th>Wyświetlenia</th>
            <th>CTR</th>
            <th>Pozycja</th>
            <th>Co z tego wynika</th>
          </tr>
        </thead>
        <tbody>
          {GSC_QUERIES.map(([q, c, i, p, why]) => (
            <tr key={q}>
              <td>{q}</td>
              <td>{nf(c)}</td>
              <td>{nf(i)}</td>
              <td>{`${((c / i) * 100).toFixed(1).replace(".", ",")}%`}</td>
              <td>{p.toFixed(1).replace(".", ",")}</td>
              <td className="gsc__why">{why}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
