import type { CSSProperties, ReactNode } from "react";

/**
 * Makiety do dnia PPC (app/slides-ppc.css): reklama w wyszukiwarce z zasobami, mieszanie RSA,
 * reklama w telefonie (Meta, TikTok), test A/B i warstwa danych. Treść domyślnie o Szprysze,
 * propsy jako napisy (MDX), listy rozdzielone `|`. Kolory tylko z tokenów --uni-*.
 */

const vars = (v: Record<string, string | number>) => v as CSSProperties;
const list = (s: string | undefined) =>
  (s ?? "")
    .split("|")
    .map((x) => x.trim())
    .filter(Boolean);

/** Numerek-znacznik przy elemencie makiety; ten sam numer w legendzie. */
function Pin({ n }: { n: number }) {
  return (
    <i className="ppc-pin" aria-hidden>
      {n}
    </i>
  );
}

// ==== Lejek wskaźników ==================================================================

/**
 * Lejek od wyświetlenia do zysku. `stages` = "2000 wyświetleń|100 kliknięć|…",
 * `notes` = wskaźniki przy każdym poziomie (ta sama liczba pozycji, rozdzielone „|”).
 * Ostatni poziom jest wyróżniony.
 */
export function PpcFunnel({ stages, notes }: { stages: string; notes?: string }) {
  const s = list(stages);
  const n = list(notes);
  return (
    <ol className="pfun" aria-label={s.map((x, i) => (n[i] ? `${x} (${n[i]})` : x)).join(" → ")}>
      {s.map((x, i) => (
        <li key={i} className={`pfun__row${i === s.length - 1 ? " pfun__row--last" : ""}`} style={vars({ "--w": 1 - (i * 0.55) / Math.max(1, s.length - 1), "--i": i })}>
          <span className="pfun__bar">{x}</span>
          {n[i] && <span className="pfun__note">{n[i]}</span>}
        </li>
      ))}
    </ol>
  );
}

// ==== Reklama w wyszukiwarce ==========================================================

const AD = {
  domain: "szprycha.pl",
  path: "szprycha.pl/serwis/przeglad",
  headlines: ["Serwis rowerowy Wrocław Krzyki", "Przegląd roweru od 99 zł", "Naprawa w 48 h"],
  desc: "Wycena przed naprawą, odbiór roweru z domu. Serwis e-bike’ów Bosch i Shimano. Od 2012 r. na Krzykach.",
  sitelinks: ["Cennik serwisu", "Rezerwacja online", "Serwis e-bike’ów", "Rowery gravel"],
  callouts: ["Wycena przed naprawą", "Odbiór z domu", "Opinie 4,6 ★"],
  place: "ul. Powstańców Śląskich 95, Wrocław · otwarte do 18:00",
  phone: "71 123 45 67",
};

const LEGEND = [
  "Nagłówki: do 3 po 30 znaków, wybrane z 15",
  "Ścieżka wyświetlana",
  "Opisy: do 2 po 90 znaków, wybrane z 4",
  "Linki do podstron (sitelinki)",
  "Objaśnienia: krótkie zalety",
  "Lokalizacja z Profilu Firmy",
  "Połączenie: numer telefonu",
  "Obrazek",
];

function SearchAd({ full, pins }: { full: boolean; pins: boolean }) {
  return (
    <div className="gad">
      <div className="gad__site">
        <span className="gad__fav" aria-hidden>
          S
        </span>
        <span>
          <b>Sponsorowane</b>
          <small>
            {AD.path}
            {pins && <Pin n={2} />}
          </small>
        </span>
      </div>
      <div className="gad__body">
        <div className="gad__text">
          <div className="gad__title">
            {AD.headlines.join(" | ")}
            {pins && <Pin n={1} />}
          </div>
          <p className="gad__desc">
            {AD.desc}
            {pins && <Pin n={3} />}
          </p>
          {full && (
            <p className="gad__callouts">
              {AD.callouts.join(" · ")}
              {pins && <Pin n={5} />}
            </p>
          )}
        </div>
        {full && (
          <div className="gad__img" aria-label="Obrazek reklamy: rower w serwisie">
            <span aria-hidden>🚲</span>
            {pins && <Pin n={8} />}
          </div>
        )}
      </div>
      {full && (
        <>
          <div className="gad__links">
            {AD.sitelinks.map((s) => (
              <span key={s}>{s}</span>
            ))}
            {pins && <Pin n={4} />}
          </div>
          <div className="gad__extra">
            <span>
              📍 {AD.place}
              {pins && <Pin n={6} />}
            </span>
            <span>
              📞 {AD.phone}
              {pins && <Pin n={7} />}
            </span>
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Reklama tekstowa Szprychy w wynikach wyszukiwania.
 * `variant`: "full" (z zasobami i legendą, domyślnie) | "compare" (bez zasobów obok z zasobami) | "plain".
 */
export function GoogleAdMock({ variant, query }: { variant?: string; query?: string }) {
  const v = variant === "compare" || variant === "plain" ? variant : "full";
  const q = query ?? "serwis rowerowy wrocław";
  if (v === "compare")
    return (
      <div className="gad-wrap gad-wrap--compare">
        {[false, true].map((full) => (
          <figure key={String(full)} className="gad-col">
            <figcaption>{full ? "Z zasobami" : "Bez zasobów"}</figcaption>
            <div className="gad-paper">
              <div className="gad-q">🔍 {q}</div>
              <SearchAd full={full} pins={false} />
              <div className="gad-next" aria-hidden>
                <span />
                <span />
              </div>
            </div>
          </figure>
        ))}
      </div>
    );
  return (
    <div className="gad-wrap">
      <div className="gad-paper">
        <div className="gad-q">🔍 {q}</div>
        <SearchAd full={v === "full"} pins={v === "full"} />
      </div>
      {v === "full" && (
        <ol className="ppc-legend">
          {LEGEND.map((l, i) => (
            <li key={i}>
              <Pin n={i + 1} />
              {l}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/**
 * Elastyczna reklama w wyszukiwarce (RSA): po lewej pula nagłówków i opisów, po prawej kombinacje,
 * które składa Google. `pinned` = numer nagłówka przypiętego na pozycji 1 (od 1), opcjonalnie.
 */
export function RsaMix({ headlines, descriptions, combos, pinned }: { headlines: string; descriptions: string; combos: string; pinned?: string }) {
  const hs = list(headlines);
  const ds = list(descriptions);
  const pin = Number(pinned ?? 0);
  // combos: "1,3,5:1|2,4:2" → numery nagłówków, dwukropek, numer opisu.
  const cs = list(combos).map((c) => {
    const [h, d] = c.split(":");
    return { h: h.split(",").map((n) => hs[Number(n) - 1]).filter(Boolean), d: ds[Number(d) - 1] ?? "" };
  });
  return (
    <div className="rsa">
      <div className="rsa__pool">
        <span className="rsa__label">Ty wpisujesz: {hs.length} nagłówków, {ds.length} opisy</span>
        <ol className="rsa__list">
          {hs.map((h, i) => (
            <li key={i} data-pin={i + 1 === pin ? "" : undefined}>
              <span>{i + 1}</span>
              {h}
              {i + 1 === pin && <em>📌 poz. 1</em>}
            </li>
          ))}
        </ol>
        <ol className="rsa__list rsa__list--d">
          {ds.map((d, i) => (
            <li key={i}>
              <span>O{i + 1}</span>
              {d}
            </li>
          ))}
        </ol>
      </div>
      <div className="rsa__arrow" aria-hidden>
        →
      </div>
      <div className="rsa__out">
        <span className="rsa__label">Google składa i sprawdza, co działa</span>
        {cs.map((c, i) => (
          <div key={i} className="rsa__ad" style={vars({ "--i": i })}>
            <small>
              <b>Sponsorowane</b> · szprycha.pl
            </small>
            <div className="rsa__title">{c.h.join(" | ")}</div>
            <p>{c.d}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ==== Reklama w telefonie: Meta, TikTok i LinkedIn========================================

/**
 * Reklama w telefonie z ponumerowanymi elementami i legendą.
 * `platform`: "meta" (post w Instagramie/Facebooku, domyślnie) | "tiktok" (pionowe wideo) | "linkedin" (post firmy z formularzem).
 */
export function PhoneAd({
  platform,
  text,
  headline,
  cta,
  overlay,
  legend,
}: {
  platform?: string;
  text?: string;
  headline?: string;
  cta?: string;
  overlay?: string;
  legend?: string;
}) {
  const tiktok = platform === "tiktok";
  const linkedin = platform === "linkedin";
  const legendItems = legend
    ? list(legend)
    : tiktok
      ? ["Wideo 9:16, dźwięk włączony, hak w 2 sekundy", "Konto i podpis: do 100 znaków", "Przycisk wezwania do działania", "„Sponsorowane”: oznaczenie reklamy"]
      : linkedin
        ? ["Tekst wstępu: widać ok. 150 znaków, reszta pod „…więcej”", "Obraz 1,91:1 albo 1:1, bez memów i stocków", "Nagłówek: zalecane do 70 znaków", "Przycisk otwiera formularz z danymi z profilu"]
        : ["Tekst główny: widać ok. 125 znaków", "Kreacja: 4:5 w kanale, 9:16 w relacjach", "Nagłówek: ok. 40 znaków", "Przycisk wezwania do działania"];
  if (linkedin) {
    return (
      <div className="phad">
        <div className="phad__phone phad__phone--li">
          <div className="phad__head">
            <span className="phad__avatar" aria-hidden>
              S
            </span>
            <span>
              <b>Szprycha · Rowery dla firm</b>
              <small>1 284 obserwujących</small>
              <small>Promowane</small>
            </span>
          </div>
          <p className="phad__text">
            {text ?? "Rowery pracowników po zimie? Przegląd 30 rowerów w jeden dzień, na Waszym parkingu."}
            <span className="phad__more"> …więcej</span>
            <Pin n={1} />
          </p>
          <div className="phad__creative">
            <span aria-hidden>🚲</span>
            <span className="phad__overlay">{overlay ?? "Dzień serwisowy: 30 rowerów"}</span>
            <Pin n={2} />
          </div>
          <div className="phad__bar">
            <span>
              <b>{headline ?? "Serwis rowerów w Twojej firmie"}</b>
              <small>Formularz w LinkedIn</small>
              <Pin n={3} />
            </span>
            <span className="phad__cta">
              {cta ?? "Zobacz wycenę"}
              <Pin n={4} />
            </span>
          </div>
        </div>
        <ol className="ppc-legend">
          {legendItems.map((l, i) => (
            <li key={i}>
              <Pin n={i + 1} />
              {l}
            </li>
          ))}
        </ol>
      </div>
    );
  }
  return (
    <div className="phad">
      <div className={`phad__phone${tiktok ? " phad__phone--tt" : ""}`}>
        {tiktok ? (
          <div className="phad__video">
            <span className="phad__emoji" aria-hidden>
              🚲
            </span>
            <span className="phad__overlay">
              {overlay ?? "Ile kosztuje przegląd po zimie? Sprawdzamy 🔧"}
              <Pin n={1} />
            </span>
            <div className="phad__tt-side" aria-hidden>
              <span>♥</span>
              <span>💬</span>
              <span>↗</span>
            </div>
            <div className="phad__tt-bottom">
              <b>@szprycha.wroclaw</b>
              <span>
                {text ?? "Przegląd od 99 zł, naprawa w 48 h. Krzyki, Wrocław."}
                <Pin n={2} />
              </span>
              <small>
                Sponsorowane
                <Pin n={4} />
              </small>
              <span className="phad__cta">
                {cta ?? "Zarezerwuj"}
                <Pin n={3} />
              </span>
            </div>
          </div>
        ) : (
          <>
            <div className="phad__head">
              <span className="phad__avatar" aria-hidden>
                S
              </span>
              <span>
                <b>szprycha.wroclaw</b>
                <small>Sponsorowane</small>
              </span>
            </div>
            <p className="phad__text">
              {text ?? "Rower po zimie skrzypi? Przegląd od 99 zł, naprawa w 48 h i wycena przed naprawą. 🔧"}
              <Pin n={1} />
            </p>
            <div className="phad__creative">
              <span aria-hidden>🚲</span>
              <span className="phad__overlay">{overlay ?? "Przegląd od 99 zł"}</span>
              <Pin n={2} />
            </div>
            <div className="phad__bar">
              <span>
                <small>szprycha.pl</small>
                <b>{headline ?? "Przegląd roweru po zimie"}</b>
                <Pin n={3} />
              </span>
              <span className="phad__cta">
                {cta ?? "Zarezerwuj"}
                <Pin n={4} />
              </span>
            </div>
          </>
        )}
      </div>
      <ol className="ppc-legend">
        {legendItems.map((l, i) => (
          <li key={i}>
            <Pin n={i + 1} />
            {l}
          </li>
        ))}
      </ol>
    </div>
  );
}

// ==== Test A/B ======================================================================

/** Rozkład normalny: dystrybuanta (przybliżenie Abramowitza i Steguna 7.1.26). */
function normCdf(z: number): number {
  const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(z * z) / 2);
  return z >= 0 ? (1 + y) / 2 : (1 - y) / 2;
}

/**
 * Test dwóch proporcji (dwustronny): współczynniki konwersji A i B, względna zmiana B wobec A,
 * pewność = 1 − p. Do slajdów, nie do decyzji biznesowych.
 */
export function abResult(visitsA: number, convA: number, visitsB: number, convB: number) {
  const ra = convA / visitsA;
  const rb = convB / visitsB;
  const p = (convA + convB) / (visitsA + visitsB);
  const se = Math.sqrt(p * (1 - p) * (1 / visitsA + 1 / visitsB));
  const z = se ? (rb - ra) / se : 0;
  const pValue = 2 * (1 - normCdf(Math.abs(z)));
  return { ra, rb, lift: ra ? rb / ra - 1 : 0, z, confidence: 1 - pValue, significant: pValue < 0.05 };
}

const pc = (v: number, d = 1) => `${(v * 100).toFixed(d).replace(".", ",")}%`;
const num = (v: number) => v.toLocaleString("pl-PL");

/**
 * Test A/B: dwie wersje (makieta strony lub reklamy), podział ruchu i wynik.
 * `a`/`b` = nagłówek wersji, `noteA`/`noteB` = drugi wiersz, `visitsA` itd. = liczby.
 * `what` = co testujemy (podpis nad makietami).
 */
export function AbTest({
  a,
  b,
  noteA,
  noteB,
  visitsA,
  convA,
  visitsB,
  convB,
  what,
}: {
  a: string;
  b: string;
  noteA?: string;
  noteB?: string;
  visitsA: string;
  convA: string;
  visitsB: string;
  convB: string;
  what?: string;
}) {
  const va = Number(visitsA);
  const ca = Number(convA);
  const vb = Number(visitsB);
  const cb = Number(convB);
  const r = abResult(va, ca, vb, cb);
  const max = Math.max(r.ra, r.rb) || 1;
  const winner = r.significant ? (r.rb > r.ra ? "B" : "A") : null;
  const versions = [
    { k: "A", head: a, note: noteA, v: va, c: ca, rate: r.ra },
    { k: "B", head: b, note: noteB, v: vb, c: cb, rate: r.rb },
  ];
  return (
    <div className="ab">
      {what && <p className="ab__what">{what}</p>}
      <div className="ab__split" aria-label="Podział ruchu 50 na 50">
        <span>Ruch z reklamy</span>
        <i aria-hidden>→ 50% A</i>
        <i aria-hidden>→ 50% B</i>
      </div>
      <div className="ab__cols">
        {versions.map((x) => (
          <figure key={x.k} className="ab__card" data-win={winner === x.k ? "" : undefined}>
            <div className="ab__page">
              <span className="ab__tag">{x.k}</span>
              <div className="ab__nav" aria-hidden>
                <i />
                <i />
                <i />
              </div>
              <b className="ab__h">{x.head}</b>
              {x.note && <small>{x.note}</small>}
              <span className="ab__btn">Zarezerwuj przegląd</span>
            </div>
            <figcaption className="ab__res">
              <span>
                {num(x.v)} wejść · {num(x.c)} rezerwacji
              </span>
              <span className="ab__bar">
                <i style={vars({ "--w": x.rate / max })} />
              </span>
              <b>{pc(x.rate)}</b>
            </figcaption>
          </figure>
        ))}
      </div>
      <p className="ab__verdict" data-ok={r.significant ? "" : undefined}>
        {r.significant
          ? `Wersja ${winner}: ${r.lift >= 0 ? "+" : ""}${pc(r.lift, 0)} rezerwacji. Pewność ${pc(r.confidence, 0)}: różnica raczej nie jest przypadkiem.`
          : `Różnica ${r.lift >= 0 ? "+" : ""}${pc(r.lift, 0)}, ale pewność tylko ${pc(r.confidence, 0)}: za mało danych, test trwa dalej.`}
      </p>
    </div>
  );
}

// ==== Warstwa danych ================================================================

type DlRow = { key: string; value: string; gtm: string; c: number };

const DL_ROWS: DlRow[] = [
  { key: "transaction_id", value: "\"SZ-10482\"", gtm: "Numer zamówienia: deduplikacja", c: 0 },
  { key: "value", value: "249", gtm: "Wartość konwersji", c: 1 },
  { key: "currency", value: "\"PLN\"", gtm: "Waluta", c: 2 },
];

function Code({ children }: { children: ReactNode }) {
  return <span className="pdl__code">{children}</span>;
}

/**
 * Warstwa danych na przykładzie zakupu w Szprysze: strona podziękowania → `dataLayer.push`
 * → zmienne w Menedżerze tagów → tagi trzech platform. Kolory łączą klucz z jego zmienną.
 */
export function DataLayerDemo({ step }: { step?: string }) {
  const s = Number(step ?? 3);
  return (
    <div className="pdl" data-step={s}>
      <figure className="pdl__page">
        <figcaption>1. Strona po zakupie</figcaption>
        <div className="pdl__paper">
          <span className="pdl__ok" aria-hidden>
            ✓
          </span>
          <b>Dziękujemy za zamówienie!</b>
          <span>Numer: SZ-10482</span>
          <span>Kask Lekki MIPS · 249 zł</span>
        </div>
        <p>Sklep wie, co kupiono. Przeglądarka jeszcze nie.</p>
      </figure>
      <figure className="pdl__push">
        <figcaption>2. Sklep wpisuje dane do warstwy danych</figcaption>
        <pre className="pdl__pre">
          <Code>{"dataLayer.push({"}</Code>
          {"\n  "}
          <Code>
            event: <span className="pdl__ev">&quot;purchase&quot;</span>,
          </Code>
          {"\n  "}
          <Code>{"ecommerce: {"}</Code>
          {DL_ROWS.map((r) => (
            <span key={r.key}>
              {"\n    "}
              <span className={`pdl__k pdl--c${r.c}`}>
                {r.key}: {r.value}
              </span>
              ,
            </span>
          ))}
          {"\n    "}
          <Code>{"items: [{ item_name: \"Kask Lekki MIPS\" }]"}</Code>
          {"\n  }\n})"}
        </pre>
        <p>
          <code>event</code> uruchamia reguły, reszta to dane dla tagów.
        </p>
      </figure>
      <figure className="pdl__gtm">
        <figcaption>3. Menedżer tagów czyta zmienne</figcaption>
        <ul className="pdl__vars">
          {DL_ROWS.map((r) => (
            <li key={r.key} className={`pdl--c${r.c}`}>
              <code>ecommerce.{r.key}</code>
              <span>{r.gtm}</span>
            </li>
          ))}
        </ul>
        <div className="pdl__tags">
          <span>Reguła: zdarzenie niestandardowe „purchase”</span>
          <b>→ Google Ads: konwersja „Zakup”</b>
          <b>→ Meta: Purchase</b>
          <b>→ GA4: purchase</b>
        </div>
      </figure>
    </div>
  );
}

export const ppcComponents = { PpcFunnel, GoogleAdMock, RsaMix, PhoneAd, AbTest, DataLayerDemo };
