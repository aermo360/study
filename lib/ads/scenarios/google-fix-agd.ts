/** Napraw konto Google Ads: serwis AGD „AGD Medyk” w Krakowie. Poprzednia agencja zostawiła kampanię pełną błędów. */
import { expectedCpc } from "../grade-google";
import { keywordInfo, landingLevel, termMatches } from "../search";
import type { AdSet, Campaign } from "../model";
import { allPinned, duplicates, keywordInHeadlines } from "../platforms/google";
import { tx, type Lang } from "../i18n";
import type { Scenario, SearchMarket, SearchQuery } from "../scenario-types";
import { cityForms } from "./cities";
import { adGroup, rsaAd, searchCampaign, searchTruth } from "./google-build";

const DOMAIN = "agdmedyk.pl";
const TODAY = "2027-01-08";
const START = "2027-01-11";
const PHONE = "+48 12 400 30 20";
const url = (p: string) => `https://${DOMAIN}${p}`;
const SLIDE = (deck: string, slide: number) => ({ deck, slide });

const q = (text: string, volume: number, intent: SearchQuery["intent"], cpc: number, theme: string | null, local: boolean, related?: string[]): SearchQuery => ({
  text,
  // Liczby w puli to wyszukiwania na dzień ×0,55 (zaokrąglone przy pisaniu); tu skalujemy do rzeczywistego wolumenu.
  volume: Math.round(volume * 18) / 10,
  intent,
  cpc,
  theme,
  local,
  ...(related ? { related } : {}),
});

const market: SearchMarket = {
  queries: [
    q("naprawa pralek kraków", 25, "buy", 5.5, "pralki", true),
    q("serwis pralek kraków", 12, "buy", 5.5, "pralki", true),
    q("serwis agd kraków", 20, "buy", 5, "pralki", true),
    q("naprawa pralki samsung", 8, "buy", 4.5, "pralki", false),
    q("naprawa pralki cena", 6, "price", 4, "pralki", false),
    q("pralka nie wiruje", 10, "research", 2.5, "pralki", false, ["naprawa pralek"]),
    q("naprawa lodówek kraków", 12, "buy", 5, "lodowki", true),
    q("serwis lodówek", 6, "buy", 4.5, "lodowki", false),
    q("lodówka nie chłodzi", 9, "research", 2.5, "lodowki", false, ["naprawa lodówek"]),
    q("naprawa zmywarek kraków", 8, "buy", 5, "zmywarki", true),
    q("zmywarka nie grzeje wody", 6, "research", 2, "zmywarki", false, ["naprawa zmywarek"]),
    q("praca serwisant agd kraków", 12, "job", 2, null, true),
    q("serwisant agd praca", 10, "job", 1.8, null, false),
    q("naprawa pralki za darmo", 3, "free", 3, null, false),
    q("darmowa diagnoza lodówki", 3, "free", 2.5, null, false, ["naprawa lodówek"]),
    q("jak samemu naprawić pralkę", 22, "diy", 1.2, null, false, ["naprawa pralek"]),
    q("jak samemu odmrozić lodówkę", 15, "diy", 1, null, false, ["naprawa lodówek"]),
    q("pralka samsung cena", 25, "shop", 1.5, null, false),
    q("lodówka media expert", 12, "shop", 1, null, false),
    q("kurs naprawy agd", 5, "job", 1.5, null, false),
    q("serwis agd warszawa", 6, "elsewhere", 5, null, false),
  ],
  themes: [
    { id: "pralki", label: "Naprawa pralek", page: "/naprawa-pralek" },
    { id: "lodowki", label: "Naprawa lodówek", page: "/naprawa-lodowek" },
    { id: "zmywarki", label: "Naprawa zmywarek", page: "/naprawa-zmywarek" },
  ],
  badPages: ["/kariera", "/blog"],
  conversionSplit: { phone_call: 0.6, submit_lead_form: 0.4 },
  typicalCpc: 5,
};

/** Brief w języku gracza (liczby te same w każdym języku). */
const briefOf = (lang?: Lang): Scenario["brief"] => ({
  goal: "leads",
  paragraphs: [
    tx(lang, "Naprawiamy pralki, lodówki i zmywarki u klienta w domu, tylko w Krakowie. Każda usługa ma podstronę w agdmedyk.pl."),
    tx(lang, "Poprzednia agencja ustawiła nam kampanię w Google. Wydaje pieniądze, a telefon dzwoni rzadko, za to dostajemy CV i pytania, jak samemu naprawić pralkę."),
    tx(lang, "Budżet: 90 zł dziennie, start w poniedziałek 11 stycznia. Większość klientów dzwoni ({phone}), część wysyła formularz. Tag Google mierzy połączenia i formularze.", { phone: PHONE }),
    tx(lang, "Znajdźcie i poprawcie wszystko, co jest nie tak. Opublikujcie poprawioną kampanię."),
  ],
  facts: [
    { label: tx(lang, "Cel"), value: tx(lang, "Telefony i formularze") },
    { label: tx(lang, "Obszar"), value: tx(lang, "{city} (miasto)", { city: cityForms(lang, "PL-KRK", { nom: "Kraków", gen: "Krakowa", loc: "w Krakowie" }).nom }) },
    { label: tx(lang, "Budżet"), value: tx(lang, "{amount} dziennie", { amount: "90 zł" }) },
    { label: tx(lang, "Start"), value: tx(lang, "11 stycznia 2027") },
    { label: tx(lang, "Usługi"), value: tx(lang, "Pralki, lodówki, zmywarki") },
    { label: tx(lang, "Średnie zlecenie"), value: "290 zł" },
    { label: tx(lang, "Marża"), value: "55%" },
    { label: tx(lang, "Strona"), value: `https://${DOMAIN}` },
    { label: tx(lang, "Atuty"), value: tx(lang, "Dojazd w 24 h, gwarancja 6 miesięcy, wszystkie marki, płatność kartą") },
    { label: tx(lang, "Telefon"), value: PHONE },
  ],
  domain: DOMAIN,
  aov: 290,
  margin: 0.55,
  budget: { kind: "daily", amount: 90 },
  start: START,
  end: null,
  cpa: 40,
  outcome: tx(lang, "Zlecenia (telefony i formularze)"),
});

const brief = briefOf();

const broken: Campaign = searchCampaign({
  id: "c-gf",
  name: "Kampania 1",
  objective: "leads",
  budget: 25,
  google: {
    start: START,
    focus: "clicks",
    conversionGoals: [],
    searchPartners: true,
    display: true,
    locations: [{ id: "PL-KRK" }],
    locationMode: "interest",
    negatives: [],
  },
  adSets: [
    adGroup({
      id: "g-gf-1",
      name: "AGD",
      start: START,
      bid: 9,
      keywords: ["naprawa pralek", "naprawa lodówek", "naprawa zmywarek", "serwis agd"],
      ads: [
        rsaAd({
          id: "a-gf-1",
          url: url("/kariera"),
          headlines: [
            ["AGD Medyk Kraków", 1],
            ["Szybko i tanio", 2],
            ["Szybko i tanio", 2],
            ["Zadzwoń już dziś", 3],
            ["Profesjonalna obsługa", 3],
          ],
          descriptions: ["Najlepsza firma w Krakowie. Zadzwoń i umów wizytę.", "Profesjonalnie, szybko, tanio. Sprawdź naszą ofertę."],
        }),
      ],
    }),
  ],
});

const NEGATIVES = ['"praca"', "kurs", "darmo", "darmowa", '"jak samemu"', "[pralka samsung cena]", '"media expert"', "warszawa"];

const reference: Campaign = searchCampaign({
  id: "c-gf",
  name: "AGD Medyk | Search | Kraków",
  objective: "leads",
  budget: 90,
  google: {
    start: START,
    focus: "conversions",
    conversionGoals: ["phone_call", "submit_lead_form"],
    searchPartners: false,
    display: false,
    locations: [{ id: "PL-KRK" }],
    locationMode: "presence",
    negatives: NEGATIVES,
    sitelinks: [
      { text: "Naprawa pralek", line1: "Wszystkie marki", line2: "Dojazd w 24 h", url: url("/naprawa-pralek") },
      { text: "Naprawa lodówek", line1: "Także side by side", line2: "Diagnoza na miejscu", url: url("/naprawa-lodowek") },
      { text: "Naprawa zmywarek", line1: "Wymiana grzałek i pomp", line2: "Części oryginalne", url: url("/naprawa-zmywarek") },
      { text: "Cennik napraw", line1: "Ceny podane z góry", line2: "Dojazd w cenie naprawy", url: url("/") },
    ],
    callouts: ["Dojazd w 24 h", "Gwarancja 6 miesięcy", "Wszystkie marki", "Płatność kartą"],
    snippet: { header: "Usługi", values: ["Pralki", "Lodówki", "Zmywarki"] },
    phone: PHONE,
  },
  adSets: [
    adGroup({
      id: "g-gf-1",
      name: "Naprawa pralek",
      start: START,
      keywords: ['"naprawa pralek"', '"naprawa pralki"', '"serwis pralek"', '"serwis agd"', "[naprawa pralek kraków]", '"pralka nie wiruje"'],
      ads: [
        rsaAd({
          id: "a-gf-1",
          url: url("/naprawa-pralek"),
          path1: "pralki",
          headlines: [
            ["AGD Medyk Kraków", 1],
            "Naprawa pralek Kraków",
            "Serwis pralek u Ciebie w domu",
            "Serwis AGD Kraków",
            "Pralka nie wiruje? Dzwoń",
            "Dojazd w 24 h",
            "Gwarancja 6 miesięcy",
            "Wszystkie marki pralek",
            "Cena naprawy podana z góry",
          ],
          descriptions: ["Naprawa pralek w Krakowie u klienta. Dojazd w 24 h, gwarancja 6 miesięcy.", "Nie wiruje, nie pobiera wody, cieknie? Zadzwoń, zdiagnozujemy usterkę."],
        }),
      ],
    }),
    adGroup({
      id: "g-gf-2",
      name: "Naprawa lodówek",
      start: START,
      keywords: ['"naprawa lodówek"', '"naprawa lodówki"', '"serwis lodówek"', '"lodówka nie chłodzi"'],
      ads: [
        rsaAd({
          id: "a-gf-2",
          url: url("/naprawa-lodowek"),
          path1: "lodowki",
          headlines: ["Naprawa lodówek Kraków", "Serwis lodówek u Ciebie", "Lodówka nie chłodzi?", "Dojazd w 24 h", "Gwarancja 6 miesięcy", "Także lodówki side by side", "Diagnoza na miejscu", "AGD Medyk Kraków"],
          descriptions: ["Naprawa lodówek w Krakowie u klienta. Dojazd w 24 h, gwarancja 6 miesięcy.", "Lodówka nie chłodzi albo hałasuje? Zadzwoń, przyjedziemy z częściami."],
        }),
      ],
    }),
    adGroup({
      id: "g-gf-3",
      name: "Naprawa zmywarek",
      start: START,
      keywords: ['"naprawa zmywarek"', '"naprawa zmywarki"', '"zmywarka nie grzeje"'],
      ads: [
        rsaAd({
          id: "a-gf-3",
          url: url("/naprawa-zmywarek"),
          path1: "zmywarki",
          headlines: ["Naprawa zmywarek Kraków", "Zmywarka nie grzeje wody?", "Wymiana grzałki i pompy", "Dojazd w 24 h", "Gwarancja 6 miesięcy", "Części oryginalne", "AGD Medyk Kraków", "Cena podana z góry"],
          descriptions: ["Naprawa zmywarek w Krakowie u klienta. Dojazd w 24 h, gwarancja 6 miesięcy.", "Nie grzeje, nie odpompowuje, cieknie? Zadzwoń, naprawimy na miejscu."],
        }),
      ],
    }),
  ],
});

const m = { brief, search: market };
const sets = (c: Campaign) => c.adSets.filter((s) => s.on);
const ads = (c: Campaign) => sets(c).flatMap((s) => s.ads.filter((a) => a.on && a.rsa).map((ad) => ({ set: s, ad })));
const themeOfSet = (c: Campaign, s: AdSet) => keywordInfo({ ...c, adSets: [s] }, m).find((k) => k.theme)?.theme ?? null;

export function agdFix(lang?: Lang): Scenario {
  return {
    id: "google-fix-agd",
    platform: "google",
    kind: "fix",
    title: tx(lang, "AGD Medyk: napraw konto Google Ads"),
    lead: tx(lang, "Serwis AGD płaci za kliknięcia, a dostaje CV i pytania „jak samemu”. Znajdź błędy agencji."),
    minutes: 30,
    maxPoints: 100,
    ready: true,
    client: { name: "AGD Medyk", industry: tx(lang, "Serwis AGD"), page: "AGD Medyk", about: tx(lang, "Naprawa pralek, lodówek i zmywarek u klienta w Krakowie.") },
    today: TODAY,
    brief: briefOf(lang),
    truth: searchTruth({ geo: [{ id: "PL-KRK" }], cvr: 0.11, objectives: ["leads"] }),
    creatives: [],
    start: broken,
    reference,
    search: market,
    seeds: [
      {
        id: "broad",
        label: tx(lang, "Same słowa w dopasowaniu przybliżonym, bez wykluczeń"),
        present: (c) => termMatches(c, m).some((x) => x.keyword && ["job", "free", "diy"].includes(x.query.intent)),
        partly: (c) => {
          const waste = (x: Campaign) => new Set(termMatches(x, m).filter((r) => r.keyword && ["job", "free", "diy"].includes(r.query.intent)).map((r) => r.query.text)).size;
          return 1 - waste(c) / Math.max(1, waste(broken));
        },
        why: tx(lang, "Słowa w dopasowaniu przybliżonym i zero wykluczeń: reklama wyświetla się na „praca serwisant agd kraków”, „naprawa pralki za darmo” i „jak samemu naprawić pralkę”. Każde takie kliknięcie to stracone pieniądze."),
        fix: tx(lang, "Zmień główne słowa na dopasowanie do wyrażenia lub ścisłe i dodaj wykluczające słowa kluczowe: praca, darmo, darmowa, jak samemu, kurs (wykluczenia nie obejmują odmian, więc „darmo” nie zablokuje „darmowa”)."),
        slide: SLIDE("rec-2", 30),
      },
      {
        id: "display",
        label: tx(lang, "Włączona sieć reklamowa"),
        present: (c) => !!c.google?.display,
        why: tx(lang, "Kampania w sieci wyszukiwania z włączoną siecią reklamową: część budżetu idzie na banery w grach i na portalach, gdzie nikt nie szuka serwisu AGD."),
        fix: tx(lang, "W ustawieniach kampanii, w sekcji „Sieci”, odznacz „Sieć reklamowa Google”."),
        slide: SLIDE("rec-2", 18),
      },
      {
        id: "interest",
        label: tx(lang, "Lokalizacja: „obecność lub zainteresowanie”"),
        present: (c) => c.google?.locationMode !== "presence",
        why: tx(lang, "Opcja „Obecność lub zainteresowanie” pokazuje reklamę także ludziom spoza Krakowa, którzy tylko interesują się Krakowem. Serwis do nich nie dojedzie."),
        fix: tx(lang, "W „Opcjach lokalizacji” wybierz „Obecność: osoby przebywające w Twoich uwzględnionych lokalizacjach lub regularnie w nich bywające”."),
        slide: SLIDE("rec-2", 18),
      },
      {
        id: "duplicate",
        label: tx(lang, "Powtórzony nagłówek"),
        present: (c) => ads(c).some(({ ad }) => duplicates(ad.rsa!.headlines).length > 0),
        why: tx(lang, "„Szybko i tanio” jest dwa razy. Google składa reklamę z różnych nagłówków, więc powtórzenie to stracone miejsce i słabsza siła reklamy."),
        fix: tx(lang, "Usuń powtórzony nagłówek i dodaj nowe, różne (usługa, korzyść, dojazd, gwarancja)."),
        slide: SLIDE("rec-2", 33),
      },
      {
        id: "keyword",
        label: tx(lang, "Brak słowa kluczowego w nagłówkach"),
        present: (c) => sets(c).some((s) => s.ads.filter((a) => a.on && a.rsa).every((a) => keywordInHeadlines(a.rsa!, s.keywords ?? []) === 0)),
        why: tx(lang, "Żaden nagłówek nie mówi „naprawa pralek” ani „serwis AGD”. Trafność reklamy jest „poniżej średniej”, więc Wynik jakości spada, a każde kliknięcie kosztuje więcej."),
        fix: tx(lang, "W nagłówkach użyj słów kluczowych grupy, np. „Naprawa pralek Kraków”."),
        slide: SLIDE("rec-2", 25),
      },
      {
        id: "pins",
        label: tx(lang, "Wszystkie nagłówki przypięte"),
        present: (c) => ads(c).some(({ ad }) => allPinned(ad.rsa!)),
        why: tx(lang, "Każdy nagłówek jest przypięty do pozycji. Reklama elastyczna przestaje być elastyczna: Google nie może dobrać nagłówków do zapytania ani testować kombinacji."),
        fix: tx(lang, "Odepnij nagłówki. Na pozycji 1 można zostawić najwyżej nazwę firmy."),
        slide: SLIDE("rec-2", 32),
      },
      {
        id: "assets",
        label: tx(lang, "Brak zasobów (linków do podstron, objaśnień)"),
        present: (c) => (c.google?.sitelinks.length ?? 0) < 2 || (c.google?.callouts.length ?? 0) < 2,
        why: tx(lang, "Bez linków do podstron i objaśnień reklama jest mała i ma niższy ranking. Konkurencja zajmuje więcej miejsca za te same pieniądze."),
        fix: tx(lang, "Dodaj co najmniej 4 linki do podstron (pralki, lodówki, zmywarki, cennik), 2–4 objaśnienia i numer telefonu."),
        slide: SLIDE("rec-2", 34),
      },
      {
        id: "budget",
        label: tx(lang, "Budżet za niski na stawkę"),
        present: (c) => (c.budget?.amount ?? 0) < 10 * expectedCpc(c, market.typicalCpc),
        why: tx(lang, "25 zł dziennie przy maks. stawce 9 zł to 2–3 kliknięcia. Reklama znika rano, a Google nie zbierze danych o konwersjach."),
        fix: tx(lang, "Ustaw budżet z briefu (90 zł). Zasada: budżet dzienny to co najmniej 10 × koszt kliknięcia."),
        slide: SLIDE("rec-2", 36),
      },
      {
        id: "landing",
        label: tx(lang, "Zła strona docelowa"),
        present: (c) => ads(c).some(({ set, ad }) => landingLevel(ad.url, themeOfSet(c, set), m) === "below"),
        why: tx(lang, "Reklama prowadzi na /kariera, czyli stronę z ofertami pracy. Klient, który szuka naprawy pralki, od razu wychodzi, a Google obniża ocenę strony docelowej."),
        fix: tx(lang, "Końcowy URL to podstrona usługi, np. https://agdmedyk.pl/naprawa-pralek."),
        slide: SLIDE("rec-2", 25),
      },
    ],
  };
}

export const AGD_MARKET = market;
