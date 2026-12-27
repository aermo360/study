/**
 * Rubryka Google Ads (kampania w sieci wyszukiwania). Jak w grade.ts: liczona wyłącznie z konfiguracji,
 * a pula zapytań scenariusza służy tylko do sprawdzenia, na co kampania MOGŁABY się wyświetlić.
 */
import type { Check, GradeCtx } from "./grade";
import { none, orList, quote } from "./grade-text";
import { overlapUsers, usersIn } from "./geo";
import { tx, type Lang } from "./i18n";
import type { Ad, AdSet, Campaign } from "./model";
import { allPinned, duplicates, keywordInHeadlines } from "./platforms/google";
import { isJunk, keywordInfo, landingLevel, termMatches, trackedShare } from "./search";
import type { SearchMarket } from "./scenario-types";

const share = (n: number, d: number) => (d === 0 ? 1 : n / d);
const liveSets = (c: Campaign) => c.adSets.filter((s) => s.on);
const liveAds = (c: Campaign) => liveSets(c).flatMap((s) => s.ads.filter((a) => a.on && a.rsa).map((ad) => ({ set: s, ad })));
const marketOf = (ctx: GradeCtx) => (ctx.scenario.search ? { brief: ctx.scenario.brief, search: ctx.scenario.search } : null);

const list = (xs: string[], lang: Lang | undefined) => xs.map((x) => quote(lang, x)).join(", ");

/** Temat grupy reklam: najczęstszy temat jej słów kluczowych. */
function groupTheme(set: AdSet, c: Campaign, m: { brief: GradeCtx["scenario"]["brief"]; search: SearchMarket }): string | null {
  const counts = new Map<string, number>();
  for (const k of keywordInfo({ ...c, adSets: [set] }, m)) if (k.theme) counts.set(k.theme, (counts.get(k.theme) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

/** Ile różnych unikalnych nagłówków ma reklama. */
function uniqueHeadlines(ad: Ad): number {
  const heads = ad.rsa!.headlines.filter((h) => h.text.trim());
  return heads.length - duplicates(ad.rsa!.headlines).length + (duplicates(ad.rsa!.headlines).length ? 1 : 0);
}

/** Oczekiwany koszt kliknięcia przy wybranej strategii (do porównania z budżetem). */
export function expectedCpc(c: Campaign, typicalCpc: number): number {
  const g = c.google;
  if (!g) return typicalCpc;
  const bids = c.adSets.filter((s) => s.on && s.bidAmount).map((s) => s.bidAmount!);
  if (g.maxCpc) return g.maxCpc;
  if ((g.focus === "clicks" || g.focus === "impression_share") && bids.length) return Math.max(...bids);
  return typicalCpc;
}

export const GOOGLE_CHECKS: Check[] = [
  {
    id: "objective",
    label: "Cel kampanii pasuje do celu biznesowego",
    max: 8,
    run: (c, { scenario, platform, lang }) => {
      const ok = !!c.objective && scenario.truth.objectives.includes(c.objective);
      const obj = platform.objectives.find((o) => o.id === c.objective);
      const chosen = obj ? tx(lang, obj.label) : none(lang);
      const wanted = orList(
        lang,
        scenario.truth.objectives.map((id) => {
          const o = platform.objectives.find((x) => x.id === id);
          return o ? tx(lang, o.label) : id;
        }),
      );
      // „Sprzedaż” przy usłudze z telefonami i formularzami to pół błędu (kafel wspomina o telefonach).
      const near = !ok && c.objective === "sales" && scenario.truth.objectives.includes("leads");
      if (near)
        return {
          score: 0.5,
          why: tx(lang, "Przy usłudze, w której klient dzwoni albo wysyła formularz, właściwy cel to „Potencjalni klienci”: to zapytania, a nie sprzedaż w sklepie."),
          fix: tx(lang, "Wybierz cel: {wanted}.", { wanted }),
        };
      return ok
        ? { score: 1, why: tx(lang, "„{chosen}”: kreator od razu proponuje strategię i ustawienia pod to, na czym zarabia klient.", { chosen }) }
        : {
            score: 0,
            why: tx(lang, "Cel „{chosen}” nie mówi Google, czego chce klient. Kreator podsuwa wtedy inne strategie i ustawienia.", { chosen }),
            fix: tx(lang, "Wybierz cel: {wanted}.", { wanted }),
          };
    },
  },
  {
    id: "conversions",
    label: "Stawki pod konwersje i właściwe cele konwersji",
    max: 15,
    run: (c, ctx) => {
      const m = marketOf(ctx);
      const g = c.google;
      if (!m || !g) return null;
      const lang = ctx.lang;
      const smart = g.focus === "conversions" || g.focus === "conversion_value";
      const tracked = trackedShare(c, m.search);
      const vanity = g.conversionGoals.includes("page_view");
      const wanted = Object.keys(m.search.conversionSplit).map((id) => {
        const e = ctx.platform.events.find((x) => x.id === id);
        return e ? tx(lang, e.label) : id;
      });
      const score = (smart ? 0.4 : 0) + 0.4 * Math.min(1, tracked / 0.95) + (vanity ? 0 : 0.2);
      if (score >= 0.95) return { score: 1, why: tx(lang, "Google licytuje pod telefony i formularze, czyli pod to, na czym zarabia klient, i widzi każdą taką konwersję.") };
      const why = [
        smart ? "" : tx(lang, "„Kliknięcia” albo „udział w wyświetleniach” każą Google szukać tanich kliknięć, a nie klientów."),
        tracked < 0.95 ? tx(lang, "Cele konwersji nie obejmują wszystkich sposobów kontaktu ({list}): część klientów jest dla systemu niewidoczna.", { list: list(wanted, lang) }) : "",
        vanity ? tx(lang, "„Wyświetlenie strony” to nie wynik biznesowy: zawyża liczbę konwersji i myli strategię.") : "",
      ]
        .filter(Boolean)
        .join(" ");
      return { score, why, fix: tx(lang, "Ustaw „Na czym chcesz się skupić: Konwersje” i cele konwersji: {list}.", { list: list(wanted, lang) }) };
    },
  },
  {
    id: "matching",
    label: "Typy dopasowania i wykluczające słowa kluczowe",
    max: 15,
    run: (c, ctx) => {
      const m = marketOf(ctx);
      if (!m) return null;
      const lang = ctx.lang;
      const t = termMatches(c, m);
      const junkVol = m.search.queries.filter(isJunk).reduce((a, q) => a + q.volume, 0) || 1;
      const goodVol = m.search.queries.filter((q) => !isJunk(q)).reduce((a, q) => a + q.volume, 0) || 1;
      const junkHit = t.filter((x) => x.keyword && isJunk(x.query));
      const exposure = junkHit.reduce((a, x) => a + x.query.volume, 0) / junkVol;
      const covered = t.filter((x) => x.keyword && !isJunk(x.query)).reduce((a, x) => a + x.query.volume, 0) / goodVol;
      const score = 0.6 * (1 - exposure) + 0.4 * Math.min(1, covered / 0.7);
      const pct = Math.round(covered * 100);
      if (score >= 0.95) return { score: 1, why: tx(lang, "Reklama łapie ok. {pct}% wartościowych wyszukiwań i nie wyświetla się na zapytania o pracę, darmowe porady ani „zrób to sam”.", { pct }) };
      const examples = junkHit.sort((a, b) => b.query.volume - a.query.volume).slice(0, 3).map((x) => x.query.text);
      return {
        score,
        why: [
          examples.length ? tx(lang, "Kampania może się wyświetlić m.in. na {list}: to ludzie, którzy nie zostaną klientami, a każde kliknięcie kosztuje.", { list: list(examples, lang) }) : "",
          covered < 0.7 ? tx(lang, "Słowa kluczowe obejmują tylko ok. {pct}% wartościowych wyszukiwań.", { pct }) : "",
        ]
          .filter(Boolean)
          .join(" "),
        fix: tx(lang, "Używaj dopasowania do wyrażenia i ścisłego dla głównych fraz, a do kampanii dodaj wykluczenia, np. praca, darmo, darmowa, jak samemu, kurs (wykluczenia nie obejmują odmian)."),
      };
    },
  },
  {
    id: "structure",
    label: "Grupy reklam według usług (tematyczne)",
    max: 10,
    run: (c, ctx) => {
      const m = marketOf(ctx);
      if (!m) return null;
      const lang = ctx.lang;
      const sets = liveSets(c).filter((s) => (s.keywords ?? []).length > 0);
      if (sets.length === 0) return { score: 0, why: tx(lang, "Brak grup reklam ze słowami kluczowymi."), fix: tx(lang, "Utwórz grupy reklam, po jednej na usługę.") };
      const themesOf = (s: AdSet) => new Set(keywordInfo({ ...c, adSets: [s] }, m).map((k) => k.theme).filter(Boolean));
      const single = sets.filter((s) => themesOf(s).size <= 1).length;
      const all = new Set(sets.flatMap((s) => [...themesOf(s)]));
      const need = Math.min(Math.max(all.size, m.search.themes.length), 2);
      const separate = sets.length >= need;
      const score = 0.6 * share(single, sets.length) + (separate ? 0.4 : 0);
      const mixed = single < sets.length;
      return score >= 0.95
        ? { score: 1, why: tx(lang, "Każda grupa reklam to jedna usługa: nagłówki mogą powtarzać słowa kluczowe, a link prowadzi na właściwą podstronę.") }
        : {
            score,
            why: mixed
              ? tx(lang, "Różne usługi w jednej grupie reklam to jedna reklama dla wszystkich: nagłówki nie pasują do części zapytań, spada trafność i Wynik jakości.")
              : tx(lang, "Kampania ma reklamę tylko dla jednej usługi, a klient oferuje więcej: na pozostałe usługi nikt nie zobaczy dopasowanej reklamy."),
            fix: tx(lang, "Podziel słowa kluczowe na grupy reklam według usług (każda z własną reklamą i podstroną)."),
          };
    },
  },
  {
    id: "rsa_keyword",
    label: "Słowa kluczowe w nagłówkach",
    max: 8,
    run: (c, { lang }) => {
      const sets = liveSets(c).filter((s) => s.ads.some((a) => a.on && a.rsa));
      if (sets.length === 0) return null;
      const per = sets.map((s) => Math.max(0, ...s.ads.filter((a) => a.on && a.rsa).map((a) => Math.min(1, keywordInHeadlines(a.rsa!, s.keywords ?? []) / 0.5))));
      const score = per.reduce((a, b) => a + b, 0) / per.length;
      return score >= 0.95
        ? { score: 1, why: tx(lang, "Nagłówki powtarzają to, czego ktoś szuka: wyższa trafność reklamy i Wynik jakości, a Google pogrubia pasujące słowa.") }
        : {
            score,
            why: tx(lang, "Nagłówki nie zawierają słów kluczowych grupy. Google ocenia trafność reklamy „poniżej średniej”, więc płacisz więcej za gorszą pozycję."),
            fix: tx(lang, "W 2–3 nagłówkach użyj głównych słów kluczowych grupy w całości (słowo kluczowe + miasto + korzyść)."),
          };
    },
  },
  {
    id: "rsa_unique",
    label: "Różne nagłówki, bez powtórzeń",
    max: 4,
    run: (c, { lang }) => {
      const ads = liveAds(c);
      if (ads.length === 0) return null;
      const per = ads.map(({ ad }) => (duplicates(ad.rsa!.headlines).length > 0 ? 0 : 0.5 + 0.5 * Math.min(1, (uniqueHeadlines(ad) - 3) / 5)));
      const score = per.reduce((a, b) => a + b, 0) / per.length;
      return score >= 0.95
        ? { score: 1, why: tx(lang, "Co najmniej 8 różnych nagłówków: Google ma z czego składać kombinacje i uczy się, które działają.") }
        : {
            score,
            why: ads.some(({ ad }) => duplicates(ad.rsa!.headlines).length > 0)
              ? tx(lang, "Powtórzony nagłówek albo za mało nagłówków: Google ma mniej kombinacji do testowania, a siła reklamy spada.")
              : tx(lang, "Za mało różnych nagłówków: pełne punkty od 8 w każdej reklamie. Google ma mniej kombinacji do testowania, a siła reklamy spada."),
            fix: tx(lang, "Usuń powtórzenia i dodaj nagłówki o różnych korzyściach (cena, czas dojazdu, gwarancja, opinie)."),
          };
    },
  },
  {
    id: "rsa_pins",
    label: "Przypinanie z umiarem",
    max: 4,
    run: (c, { lang }) => {
      const ads = liveAds(c);
      if (ads.length === 0) return null;
      const per = ads.map(({ ad }): number => {
        const heads = ad.rsa!.headlines.filter((h) => h.text.trim());
        const pinned = heads.filter((h) => h.pin !== null).length;
        return allPinned(ad.rsa!) ? 0 : pinned / Math.max(1, heads.length) <= 0.34 ? 1 : 0.5;
      });
      const score = per.reduce((a, b) => a + b, 0) / per.length;
      return score >= 0.95
        ? { score: 1, why: tx(lang, "Przypięte jest najwyżej to, co musi być na stałe (np. nazwa firmy), reszta jest do testowania.") }
        : {
            score,
            why: tx(lang, "Wszystkie (albo prawie wszystkie) nagłówki są przypięte: reklama zawsze wygląda tak samo, a Google nie może jej dopasować do zapytania."),
            fix: tx(lang, "Odepnij nagłówki. Przypnij najwyżej jeden lub dwa, jeśli coś musi być zawsze na pozycji 1."),
          };
    },
  },
  {
    id: "assets",
    label: "Zasoby: linki do podstron, objaśnienia, połączenie",
    max: 8,
    run: (c, ctx) => {
      const g = c.google;
      const m = marketOf(ctx);
      if (!g || !m) return null;
      const lang = ctx.lang;
      const calls = (m.search.conversionSplit.phone_call ?? 0) > 0;
      const score = (g.sitelinks.length >= 4 ? 0.4 : g.sitelinks.length >= 2 ? 0.25 : 0) + (g.callouts.length >= 2 ? 0.25 : 0) + (!calls || g.phone ? 0.25 : 0) + (g.snippet ? 0.1 : 0);
      const missing =
        [
          g.sitelinks.length < 4 ? tx(lang, "linków do podstron (zalecane 4)") : "",
          g.callouts.length < 2 ? tx(lang, "objaśnień") : "",
          calls && !g.phone ? tx(lang, "połączenia (telefon to główny kontakt klienta)") : "",
        ]
          .filter(Boolean)
          .join(", ") || tx(lang, "rozszerzenia informacji");
      const sc = Math.min(1, score / 0.9);
      return sc >= 0.95
        ? { score: 1, why: tx(lang, "Reklama z zasobami zajmuje więcej miejsca, ma wyższy ranking i daje przycisk „Zadzwoń”.") }
        : {
            score: sc,
            why: tx(lang, "Brakuje zasobów: {list}. Zasoby podnoszą ranking reklamy i CTR bez dopłaty.", { list: missing }),
            fix: tx(lang, "Dodaj co najmniej 4 linki do podstron, 2–4 objaśnienia i numer telefonu."),
          };
    },
  },
  {
    id: "location",
    label: "Lokalizacja: obecność w obszarze działania",
    max: 10,
    run: (c, { scenario, lang }) => {
      const g = c.google;
      if (!g) return null;
      const truth = scenario.truth.geo;
      const total = g.locations.reduce((a, l) => a + usersIn(l), 0);
      const inside = g.locations.reduce((a, l) => a + Math.max(0, ...truth.map((t) => overlapUsers(l, t))), 0);
      const area = truth.reduce((a, t) => a + usersIn(t), 0);
      const precision = total ? inside / total : 0;
      const coverage = area ? Math.min(1, inside / area) : 0;
      const geo = (precision >= 0.85 ? 0.5 : precision * 0.5) + (coverage >= 0.6 ? 0.5 : coverage * 0.5);
      const presence = g.locationMode === "presence" ? 1 : 0;
      const score = 0.5 * presence + 0.5 * geo;
      if (score >= 0.95) return { score: 1, why: tx(lang, "Reklama wyświetla się ludziom, którzy są w obszarze, gdzie firma pracuje.") };
      return {
        score,
        why: [
          presence
            ? ""
            : tx(lang, "„Obecność lub zainteresowanie” pokazuje reklamę także osobom z innych miast, które tylko interesują się tą lokalizacją. Lokalna usługa płaci za kliknięcia ludzi, do których nie dojedzie."),
          geo < 0.95 ? tx(lang, "Wybrany obszar nie pokrywa się z obszarem działania z briefu.") : "",
        ]
          .filter(Boolean)
          .join(" "),
        fix: tx(lang, "W „Opcjach lokalizacji” wybierz „Obecność”, a lokalizację ustaw na miasto klienta (ewentualnie z promieniem)."),
      };
    },
  },
  {
    id: "networks",
    label: "Sieci: tylko wyszukiwarka",
    max: 6,
    run: (c, { lang }) => {
      const g = c.google;
      if (!g) return null;
      return g.display
        ? {
            score: 0,
            why: tx(lang, "Włączona sieć reklamowa w kampanii w wyszukiwarce: część budżetu idzie na banery na stronach partnerów, gdzie nikt nie szuka tej usługi."),
            fix: tx(lang, "W ustawieniach kampanii odznacz „Sieć reklamowa Google”."),
          }
        : { score: 1, why: g.searchPartners ? tx(lang, "Budżet idzie na wyszukiwania (partnerzy wyszukiwania to dodatkowy, tańszy ruch).") : tx(lang, "Budżet idzie tylko na wyszukiwania w Google.") };
    },
  },
  {
    id: "budget",
    label: "Budżet dzienny a stawka",
    max: 8,
    run: (c, { scenario, lang }) => {
      const m = scenario.search;
      if (!m) return null;
      const daily = c.budget?.amount ?? 0;
      const want = scenario.brief.budget.amount;
      const match = Math.abs(daily - want) <= want * 0.1;
      const cpc = expectedCpc(c, m.typicalCpc);
      const enough = daily >= cpc * 10;
      const score = (match ? 0.5 : 0) + (enough ? 0.5 : 0);
      const price = cpc.toFixed(2).replace(".", ",");
      return score >= 0.95
        ? { score: 1, why: tx(lang, "Budżet {daily} zł dziennie, zgodnie z briefem, wystarcza na kilkanaście kliknięć przy stawce ok. {cpc} zł.", { daily, cpc: price }) }
        : {
            score,
            why: [
              match ? "" : tx(lang, "Budżet to {daily} zł dziennie, a klient przeznaczył {want} zł.", { daily, want }),
              enough ? "" : tx(lang, "Przy kliknięciu za ok. {cpc} zł budżet starcza na kilka kliknięć: reklama znika po kilku godzinach, a Google nie zbierze danych.", { cpc: price }),
            ]
              .filter(Boolean)
              .join(" "),
            fix: tx(lang, "Ustaw budżet z briefu. Zasada: budżet dzienny co najmniej 10 × koszt kliknięcia."),
          };
    },
  },
  {
    id: "url",
    label: "Strona docelowa i śledzenie (automatyczne tagowanie lub UTM)",
    max: 6,
    run: (c, ctx) => {
      const m = marketOf(ctx);
      const g = c.google;
      if (!m || !g) return null;
      const lang = ctx.lang;
      const ads = liveAds(c);
      if (ads.length === 0) return null;
      const lp = ads.map(({ set, ad }): number => {
        const l = landingLevel(ad.url, groupTheme(set, c, m), m);
        return l === "above" ? 1 : l === "average" ? 0.6 : 0;
      });
      const lpScore = lp.reduce((a, b) => a + b, 0) / lp.length;
      const tracking = g.autoTagging || ["utm_source", "utm_medium", "utm_campaign"].every((k) => g.urlSuffix.includes(`${k}=`));
      const score = 0.5 * lpScore + (tracking ? 0.5 : 0);
      return score >= 0.95
        ? { score: 1, why: tx(lang, "Każda reklama prowadzi na podstronę usługi, a kliknięcia są oznaczone (automatyczne tagowanie / UTM).") }
        : {
            score,
            why: [
              lpScore < 0.95
                ? tx(lang, "Część reklam prowadzi na stronę, która nie odpowiada na zapytanie (strona główna, kariera, blog albo zła domena). Spada jakość strony docelowej i konwersja.")
                : "",
              tracking ? "" : tx(lang, "Automatyczne tagowanie jest wyłączone i nie ma parametrów UTM: Google Analytics nie przypisze wizyt do kampanii."),
            ]
              .filter(Boolean)
              .join(" "),
            fix: tx(lang, "Końcowy URL = podstrona usługi z grupy reklam. Włącz automatyczne tagowanie albo dodaj sufiks z utm_source, utm_medium i utm_campaign."),
          };
    },
  },
];
