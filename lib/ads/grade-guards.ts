/**
 * Ustawienia, które psują kampanię mimo dobrej reszty: zła domena, tekst bez treści, emisja przez godzinę na dobę,
 * koszt docelowy nie do osiągnięcia, zły język. Pozycja pojawia się w ocenie tylko wtedy, gdy błąd występuje
 * (0 punktów z `max`), więc poprawna kampania ma dokładnie taką ocenę jak bez tych reguł.
 */
import { daypartFactor } from "./factors";
import type { GradeCtx } from "./grade";
import { expectedCpc } from "./grade-google";
import { tx } from "./i18n";
import { allAds, type Ad, type Campaign } from "./model";
import { goalOf } from "./platforms/types";
import { scheduleShare } from "./search";
import { landingWorks } from "./simulate";

export type Guard = { id: string; label: string; max: number; run: (c: Campaign, ctx: GradeCtx) => { why: string; fix: string } | null };

/** Część ruchu, poniżej której harmonogram odcina kampanię od klientów. */
const MIN_AIRTIME = 0.3;
/** Koszt docelowy niższy niż ta część kosztu z briefu: system prawie nie wygrywa aukcji. */
const MIN_COST_SHARE = 0.4;

/** Różne słowa (co najmniej 2 litery, z samogłoską): „asdf” i „xxx xxx” to nie tekst reklamy. */
export function meaningfulWords(text: string): number {
  const words = text.toLowerCase().match(/\p{L}{2,}/gu) ?? [];
  return new Set(words.filter((w) => /[aeiouyąęóаеиіоуыэюяєї]/u.test(w))).size;
}

const adText = (a: Ad) => (a.rsa ? [...a.rsa.headlines, ...a.rsa.descriptions].map((x) => x.text).join(" ") : `${a.primaryText} ${a.headline} ${a.body ?? ""}`);
const zl = (n: number) => String(Math.round(n * 100) / 100).replace(".", ",");

export const GUARDS: Guard[] = [
  {
    id: "guard:domain",
    label: "Reklama prowadzi na stronę klienta",
    max: 15,
    run: (c, { scenario, lang }) => {
      const wrong = allAds(c).filter(({ ad, adSet }) => ad.on && adSet.on && !landingWorks(ad, scenario.brief.domain));
      return wrong.length === 0
        ? null
        : {
            why: tx(lang, "Adres docelowy nie prowadzi na stronę klienta ({domain}): płacisz za kliknięcia, które trafiają w inne miejsce.", { domain: scenario.brief.domain }),
            fix: tx(lang, "Wpisz adres w domenie {domain}.", { domain: scenario.brief.domain }),
          };
    },
  },
  {
    id: "guard:text",
    label: "Reklama ma prawdziwy tekst",
    max: 10,
    run: (c, { lang }) => {
      const empty = allAds(c).filter(({ ad, adSet }) => ad.on && adSet.on && !ad.spark && meaningfulWords(adText(ad)) < 3);
      return empty.length === 0
        ? null
        : {
            why: tx(lang, "Tekst reklamy nic nie mówi o ofercie: odbiorca nie wie, co kupuje i dlaczego ma kliknąć."),
            fix: tx(lang, "Napisz, co sprzedaje klient, dla kogo i co odbiorca z tego ma."),
          };
    },
  },
  {
    id: "guard:airtime",
    label: "Godziny emisji nie odcinają klientów",
    max: 10,
    run: (c, { lang }) => {
      const sets = c.adSets.filter((s) => s.on);
      const share = c.google ? scheduleShare(c.google.schedule) : Math.min(1, ...sets.map((s) => daypartFactor(s.dayparting).volume));
      return share >= MIN_AIRTIME
        ? null
        : {
            why: tx(lang, "Harmonogram obejmuje tylko ok. {pct}% ruchu w tygodniu: przez resztę czasu klient nie zobaczy reklamy, a budżet nie zostanie wydany albo wyda się drożej.", { pct: Math.round(share * 100) }),
            fix: tx(lang, "Zostaw cały dzień albo wyłącz tylko te godziny, w których naprawdę nie ma klientów."),
          };
    },
  },
  {
    id: "guard:cost",
    label: "Koszt docelowy możliwy do osiągnięcia",
    max: 10,
    run: (c, { scenario, platform, lang }) => {
      const cpa = scenario.brief.cpa;
      if (!cpa) return null;
      let amount: number | null = null;
      if (c.google) amount = c.google.focus === "conversions" ? c.google.target : null;
      else if (c.bidStrategy === "cost_cap" && platform.id !== "reddit") {
        const caps = c.adSets.filter((s) => {
          const kind = goalOf(platform, c.objective, s.conversionLocation, s.performanceGoal)?.result;
          return s.on && s.bidAmount && (kind === "conversion" || kind === "value" || kind === "lead");
        });
        amount = caps.length ? Math.min(...caps.map((s) => s.bidAmount!)) : null;
      }
      return amount === null || amount >= cpa * MIN_COST_SHARE
        ? null
        : {
            why: tx(lang, "Docelowy koszt {amount} zł jest dużo niższy niż to, ile realnie kosztuje wynik (ok. {cpa} zł): system przegrywa aukcje i prawie nie wydaje budżetu.", { amount: zl(amount), cpa: zl(cpa) }),
            fix: tx(lang, "Usuń kwotę albo ustaw ją blisko kosztu z briefu, a obniżaj dopiero po zebraniu wyników."),
          };
    },
  },
  {
    id: "guard:cpc",
    label: "Stawka za kliknięcie na poziomie rynku",
    max: 10,
    run: (c, { scenario, lang }) => {
      const typical = scenario.search?.typicalCpc;
      if (!c.google || !typical) return null;
      const cpc = expectedCpc(c, typical);
      return cpc >= typical * MIN_COST_SHARE
        ? null
        : {
            why: tx(lang, "Maksymalna stawka {cpc} zł przy typowej ok. {typical} zł za kliknięcie: reklama prawie nie wchodzi do aukcji.", { cpc: zl(cpc), typical: zl(typical) }),
            fix: tx(lang, "Podnieś limit stawki w pobliże typowej ceny kliknięcia albo go usuń."),
          };
    },
  },
  {
    id: "guard:language",
    label: "Język odbiorców",
    max: 10,
    run: (c, { lang }) => {
      const misses = (xs: string[] | undefined) => !!xs?.length && !xs.includes("pl") && !xs.includes("all");
      return misses(c.google?.languages) || c.adSets.some((s) => s.on && misses(s.audience.languages))
        ? {
            why: tx(lang, "Wybrany język pomija osoby, które korzystają z polskiego interfejsu, czyli prawie wszystkich klientów."),
            fix: tx(lang, "Dodaj język polski."),
          }
        : null;
    },
  },
];
