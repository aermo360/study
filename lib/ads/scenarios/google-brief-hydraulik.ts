/**
 * Brief Google Ads: pogotowie hydrauliczne „Szybki Kran” w dużym mieście. Kampania w sieci wyszukiwania na telefony
 * i formularze. Warianty: miasto i budżet (każdy gracz dostaje inne miasto, więc nie przepisze słów od sąsiada).
 */
import { tx, type Lang } from "../i18n";
import type { Scenario, SearchMarket, SearchQuery } from "../scenario-types";
import { cityForms } from "./cities";
import { adGroup, rsaAd, searchCampaign, searchTruth } from "./google-build";

const DOMAIN = "szybkikran.pl";
const TODAY = "2027-01-08";
const START = "2027-01-11";

type City = { name: string; low: string; geo: string; loc: string; budget: number; volume: number; phone: string; other: string };

const CITIES: City[] = [
  { name: "Wrocław", low: "wrocław", geo: "PL-WRO", loc: "we Wrocławiu", budget: 120, volume: 1, phone: "+48 71 300 20 10", other: "warszawa" },
  { name: "Poznań", low: "poznań", geo: "PL-POZ", loc: "w Poznaniu", budget: 100, volume: 0.85, phone: "+48 61 300 20 10", other: "wrocław" },
  { name: "Gdańsk", low: "gdańsk", geo: "PL-GDA", loc: "w Gdańsku", budget: 110, volume: 0.8, phone: "+48 58 300 20 10", other: "poznań" },
];

/** Pula zapytań w mieście (dziennie). Intencja decyduje, czy z wyszukiwania może być klient. */
export function plumberQueries(c: string, other: string, k = 1): SearchQuery[] {
  const q = (text: string, volume: number, intent: SearchQuery["intent"], cpc: number, theme: string | null, local: boolean, related?: string[]): SearchQuery => ({
    text,
    volume: Math.round(volume * k * 15) / 10,
    intent,
    cpc,
    theme,
    local,
    ...(related ? { related } : {}),
  });
  return [
    q(`hydraulik ${c}`, 40, "buy", 8, "pogotowie", true),
    q(`hydraulik ${c} 24h`, 10, "buy", 9, "pogotowie", true),
    q(`pogotowie hydrauliczne ${c}`, 14, "buy", 9.5, "pogotowie", true),
    q("hydraulik na już", 8, "buy", 7, "pogotowie", false),
    q("hydraulik w pobliżu", 12, "buy", 6.5, "pogotowie", false),
    q("awaria hydrauliczna", 6, "buy", 6, "pogotowie", false),
    q(`hydraulik cennik ${c}`, 9, "price", 5, "pogotowie", true),
    q(`dobry hydraulik ${c} opinie`, 6, "research", 4.5, "pogotowie", true),
    q(`udrażnianie rur ${c}`, 12, "buy", 7, "udraznianie", true),
    q(`przepychanie kanalizacji ${c}`, 7, "buy", 7, "udraznianie", true),
    q("udrażnianie kanalizacji", 9, "buy", 6, "udraznianie", false),
    q("zatkany odpływ w wannie", 10, "research", 3, "udraznianie", false, ["udrażnianie rur", "hydraulik"]),
    q(`wymiana baterii łazienkowej ${c}`, 5, "buy", 5, "baterie", true),
    q("montaż baterii kuchennej", 6, "buy", 4.5, "baterie", false),
    q("naprawa cieknącego kranu", 7, "research", 4, "baterie", false, ["hydraulik"]),
    q(`praca hydraulik ${c}`, 15, "job", 2, null, true),
    q("hydraulik praca od zaraz", 20, "job", 1.8, null, false),
    q("hydraulik za darmo", 3, "free", 3, null, false),
    q("darmowa porada hydraulika", 4, "free", 2.5, null, false),
    q("kurs hydraulika", 8, "job", 2, null, false),
    q("zarobki hydraulika", 10, "job", 1.5, null, false),
    q("jak samemu udrożnić odpływ", 25, "diy", 1.5, null, false, ["udrażnianie rur", "hydraulik"]),
    q("jak samemu wymienić baterię", 20, "diy", 1.2, null, false, ["hydraulik"]),
    q("bateria kuchenna castorama", 15, "shop", 1, null, false, ["montaż baterii"]),
    q("narzędzia hydrauliczne", 8, "shop", 1, null, false),
    q(`hydraulik ${other}`, 5, "elsewhere", 7, null, false),
  ];
}

export const PLUMBER_NEGATIVES = ['"praca"', "zarobki", "kurs", "darmo", "darmowa", '"jak samemu"', "castorama", "narzędzia"];

export function plumberMarket(city: City): SearchMarket {
  return {
    queries: plumberQueries(city.low, city.other, city.volume),
    themes: [
      { id: "pogotowie", label: "Pogotowie hydrauliczne", page: "/pogotowie-hydrauliczne" },
      { id: "udraznianie", label: "Udrażnianie rur", page: "/udraznianie-rur" },
      { id: "baterie", label: "Baterie i krany", page: "/wymiana-baterii" },
    ],
    badPages: ["/kariera", "/blog"],
    conversionSplit: { phone_call: 0.65, submit_lead_form: 0.35 },
    typicalCpc: 6.5,
  };
}

export function hydraulikBrief(variant: number, lang?: Lang): Scenario {
  const city = CITIES[variant % CITIES.length];
  const f = cityForms(lang, city.geo, { nom: city.name, gen: city.name, loc: city.loc });
  const c = city.low;
  const url = (p: string) => `https://${DOMAIN}${p}`;
  const search = plumberMarket(city);
  return {
    id: "google-brief-hydraulik",
    platform: "google",
    kind: "brief",
    title: tx(lang, "Szybki Kran: hydraulik w wyszukiwarce"),
    lead: tx(lang, "Pogotowie hydrauliczne chce telefonów od ludzi, którzy właśnie szukają hydraulika. Zbuduj kampanię w sieci wyszukiwania."),
    minutes: 40,
    maxPoints: 100,
    ready: true,
    client: { name: "Szybki Kran", industry: tx(lang, "Pogotowie hydrauliczne"), page: "Szybki Kran", about: tx(lang, "Hydraulicy {loc}: awarie 24 h, udrażnianie rur, wymiana baterii.", { loc: f.loc }) },
    today: TODAY,
    brief: {
      goal: "leads",
      paragraphs: [
        tx(lang, "Jesteśmy pogotowiem hydraulicznym {loc}. Mamy pięciu hydraulików i trzy usługi: awarie (24 h, dojazd do 60 minut), udrażnianie rur i kanalizacji oraz wymianę baterii i naprawę kranów. Każda usługa ma podstronę w {domain}.", { loc: f.loc, domain: DOMAIN }),
        tx(lang, "Pracujemy tylko w granicach miasta. Klienci najczęściej dzwonią (ok. 2/3 zleceń), reszta wysyła formularz na stronie. Telefon: {phone}. Tag Google mierzy już połączenia i formularze.", { phone: city.phone }),
        tx(lang, "Budżet: {budget} zł dziennie, start w poniedziałek 11 stycznia, bez daty końca. Średnie zlecenie to ok. 380 zł, zostaje nam połowa.", { budget: city.budget }),
        tx(lang, "Nie chcemy płacić za ludzi, którzy szukają pracy, darmowych porad albo instrukcji, jak zrobić coś samemu."),
      ],
      facts: [
        { label: tx(lang, "Cel"), value: tx(lang, "Telefony i formularze (zlecenia)") },
        { label: tx(lang, "Obszar"), value: tx(lang, "{city} (miasto)", { city: f.nom }) },
        { label: tx(lang, "Budżet"), value: tx(lang, "{amount} dziennie", { amount: `${city.budget} zł` }) },
        { label: tx(lang, "Start"), value: tx(lang, "11 stycznia 2027, bez daty końca") },
        { label: tx(lang, "Usługi"), value: tx(lang, "Awarie 24 h, udrażnianie, baterie i krany") },
        { label: tx(lang, "Średnie zlecenie"), value: "380 zł" },
        { label: tx(lang, "Marża"), value: "50%" },
        { label: tx(lang, "Strona"), value: `https://${DOMAIN}` },
        { label: tx(lang, "Atuty"), value: tx(lang, "Gwarancja 12 miesięcy, płatność kartą, cena podana przed pracą") },
        { label: tx(lang, "Telefon"), value: city.phone },
      ],
      domain: DOMAIN,
      aov: 380,
      margin: 0.5,
      budget: { kind: "daily", amount: city.budget },
      start: START,
      end: null,
      cpa: 45,
      outcome: tx(lang, "Zlecenia (telefony i formularze)"),
    },
    truth: searchTruth({ geo: [{ id: city.geo }], cvr: 0.105, objectives: ["leads"] }),
    creatives: [],
    start: { id: "c-gh", name: "", on: true, objective: null, specialCategories: [], campaignBudget: true, budget: null, bidStrategy: "conversions", adSets: [] },
    reference: searchCampaign({
      id: "c-gh",
      name: `Szybki Kran | Search | ${city.name}`,
      objective: "leads",
      budget: city.budget,
      google: {
        start: START,
        focus: "conversions",
        conversionGoals: ["phone_call", "submit_lead_form"],
        searchPartners: false,
        display: false,
        locations: [{ id: city.geo }],
        locationMode: "presence",
        negatives: PLUMBER_NEGATIVES,
        sitelinks: [
          { text: "Pogotowie 24 h", line1: "Dojazd do 60 minut", line2: "Także w nocy i w święta", url: url("/pogotowie-hydrauliczne") },
          { text: "Udrażnianie rur", line1: "Kanalizacja, odpływy, piony", line2: "Sprzęt mechaniczny", url: url("/udraznianie-rur") },
          { text: "Wymiana baterii", line1: "Łazienka i kuchnia", line2: "Montaż w godzinę", url: url("/wymiana-baterii") },
          { text: "Cennik usług", line1: "Ceny podane z góry", line2: "Bez ukrytych kosztów", url: url("/") },
        ],
        callouts: ["Dojazd do 60 minut", "Całą dobę, 7 dni", "Gwarancja 12 miesięcy", "Płatność kartą"],
        snippet: { header: "Usługi", values: ["Awarie", "Udrażnianie rur", "Wymiana baterii", "Naprawa kranów"] },
        phone: city.phone,
      },
      adSets: [
        adGroup({
          id: "g-gh-1",
          name: "Pogotowie hydrauliczne",
          start: START,
          keywords: [`"hydraulik ${c}"`, `[hydraulik ${c}]`, '"pogotowie hydrauliczne"', '"hydraulik 24h"', '"hydraulik na już"', '"hydraulik w pobliżu"', '"awaria hydrauliczna"', '"hydraulik cennik"'],
          ads: [
            rsaAd({
              id: "a-gh-1",
              url: url("/pogotowie-hydrauliczne"),
              path1: "pogotowie",
              path2: c.replace("ł", "l").replace("ń", "n").replace("ś", "s"),
              headlines: [
                `Hydraulik ${city.name} 24h`,
                "Pogotowie hydrauliczne",
                "Hydraulik na już",
                "Hydraulik w pobliżu",
                "Dojazd do 60 minut",
                "Awaria? Dzwoń całą dobę",
                "Cennik podany przed pracą",
                "Gwarancja 12 miesięcy",
                "5 hydraulików w terenie",
                "Płatność kartą na miejscu",
              ],
              descriptions: [
                `Pogotowie hydrauliczne ${city.loc}. Dojazd do 60 minut, także w nocy i w święta.`,
                "Cieknie, zalewa, nie ma wody? Zadzwoń, powiemy od razu, ile to kosztuje.",
                "Doświadczeni hydraulicy, gwarancja 12 miesięcy na wykonane prace.",
              ],
            }),
          ],
        }),
        adGroup({
          id: "g-gh-2",
          name: "Udrażnianie rur",
          start: START,
          keywords: ['"udrażnianie rur"', '"przepychanie kanalizacji"', '"udrażnianie kanalizacji"', `[udrażnianie rur ${c}]`, '"zatkany odpływ"'],
          ads: [
            rsaAd({
              id: "a-gh-2",
              url: url("/udraznianie-rur"),
              path1: "udraznianie",
              headlines: [
                `Udrażnianie rur ${city.name}`,
                "Udrażnianie kanalizacji",
                "Przepychanie kanalizacji",
                "Zatkany odpływ? Dzwoń",
                "Dojazd do 60 minut",
                "Sprzęt mechaniczny",
                "Kamera inspekcyjna",
                "Cena podana z góry",
              ],
              descriptions: [
                `Udrażniamy rury, odpływy i piony ${city.loc}. Dojazd do 60 minut.`,
                "Mechaniczne czyszczenie i kamera inspekcyjna. Bez kucia i bałaganu.",
              ],
            }),
          ],
        }),
        adGroup({
          id: "g-gh-3",
          name: "Baterie i krany",
          start: START,
          keywords: ['"wymiana baterii"', '"montaż baterii"', '"naprawa cieknącego kranu"', '"naprawa kranu"'],
          ads: [
            rsaAd({
              id: "a-gh-3",
              url: url("/wymiana-baterii"),
              path1: "baterie",
              headlines: [
                "Wymiana baterii w godzinę",
                "Montaż baterii kuchennej",
                "Naprawa cieknącego kranu",
                `Hydraulik ${city.name}`,
                "Łazienka i kuchnia",
                "Gwarancja 12 miesięcy",
                "Termin nawet dziś",
                "Cena podana z góry",
              ],
              descriptions: [
                `Wymiana i montaż baterii ${city.loc}. Przyjedziemy nawet dziś.`,
                "Cieknący kran? Naprawimy albo wymienimy baterię. Gwarancja 12 miesięcy.",
              ],
            }),
          ],
        }),
      ],
    }),
    search,
  };
}
