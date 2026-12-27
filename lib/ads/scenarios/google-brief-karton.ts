/**
 * Krótki brief Google Ads (ok. 10 min, gra „Wojna agencji”): firma przeprowadzkowa „Lekki Karton”.
 * Dwie usługi (przeprowadzki mieszkań i transport mebli), mało decyzji: dwie grupy reklam, dopasowanie do wyrażenia,
 * wykluczenia (praca, darmowe kartony, „jak się spakować”, wynajem busa), obecność w mieście i cele: formularz + telefon.
 * Warianty: miasto i budżet.
 */
import { tx, type Lang } from "../i18n";
import type { Scenario, SearchMarket, SearchQuery } from "../scenario-types";
import { cityForms } from "./cities";
import { adGroup, rsaAd, searchCampaign, searchTruth } from "./google-build";

const DOMAIN = "lekkikarton.pl";
const TODAY = "2027-01-08";
const START = "2027-01-11";

type City = { name: string; low: string; slug: string; geo: string; loc: string; budget: number; volume: number; phone: string; other: string };

const CITIES: City[] = [
  { name: "Warszawa", low: "warszawa", slug: "warszawa", geo: "PL-WAW", loc: "w Warszawie", budget: 100, volume: 1.4, phone: "+48 22 310 40 50", other: "kraków" },
  { name: "Kraków", low: "kraków", slug: "krakow", geo: "PL-KRK", loc: "w Krakowie", budget: 90, volume: 1, phone: "+48 12 310 40 50", other: "warszawa" },
  { name: "Łódź", low: "łódź", slug: "lodz", geo: "PL-LDZ", loc: "w Łodzi", budget: 80, volume: 0.85, phone: "+48 42 310 40 50", other: "warszawa" },
];

function movingQueries(c: string, other: string, k: number): SearchQuery[] {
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
    q(`przeprowadzki ${c}`, 30, "buy", 6, "przeprowadzki", true),
    q(`firma przeprowadzkowa ${c}`, 12, "buy", 6.5, "przeprowadzki", true),
    q(`tania przeprowadzka ${c}`, 6, "buy", 5, "przeprowadzki", true),
    q("przeprowadzka mieszkania", 10, "buy", 5.5, "przeprowadzki", false),
    q("przeprowadzki cennik", 8, "price", 5, "przeprowadzki", false),
    q("ile kosztuje przeprowadzka", 9, "price", 4, "przeprowadzki", false),
    q(`transport mebli ${c}`, 14, "buy", 4.5, "transport", true),
    q("przewóz mebli", 8, "buy", 4, "transport", false),
    q("transport kanapy", 5, "buy", 3.5, "transport", false, ["transport mebli"]),
    q("praca przeprowadzki", 10, "job", 1.5, null, false),
    q(`praca przy przeprowadzkach ${c}`, 6, "job", 1.5, null, true),
    q("kartony do przeprowadzki za darmo", 8, "free", 1.2, null, false, ["przeprowadzka"]),
    q("jak spakować się do przeprowadzki", 15, "diy", 0.8, null, false, ["przeprowadzka"]),
    q("wynajem busa na przeprowadzkę", 20, "diy", 2, null, false, ["przeprowadzki", "transport mebli"]),
    q("kartony do przeprowadzki allegro", 12, "shop", 1, null, false, ["przeprowadzka"]),
    q(`przeprowadzki ${other}`, 5, "elsewhere", 6, null, false),
  ];
}

export function movingMarket(city: City): SearchMarket {
  return {
    queries: movingQueries(city.low, city.other, city.volume),
    themes: [
      { id: "przeprowadzki", label: "Przeprowadzki mieszkań", page: "/przeprowadzki" },
      { id: "transport", label: "Transport mebli", page: "/transport-mebli" },
    ],
    badPages: ["/praca", "/blog"],
    conversionSplit: { submit_lead_form: 0.6, phone_call: 0.4 },
    typicalCpc: 5.5,
  };
}

export function kartonBrief(variant: number, lang?: Lang): Scenario {
  const city = CITIES[variant % CITIES.length];
  const f = cityForms(lang, city.geo, { nom: city.name, gen: city.name, loc: city.loc });
  const c = city.low;
  const url = (p: string) => `https://${DOMAIN}${p}`;
  return {
    id: "google-brief-karton",
    platform: "google",
    kind: "brief",
    title: tx(lang, "Lekki Karton: przeprowadzki w wyszukiwarce"),
    lead: tx(lang, "Firma przeprowadzkowa chce zapytań o wycenę od ludzi, którzy właśnie się przeprowadzają."),
    minutes: 10,
    maxPoints: 100,
    ready: true,
    client: { name: "Lekki Karton", industry: tx(lang, "Przeprowadzki i transport mebli"), page: "Lekki Karton", about: tx(lang, "Przeprowadzki mieszkań i transport mebli {loc}.", { loc: f.loc }) },
    today: TODAY,
    brief: {
      goal: "leads",
      paragraphs: [
        tx(lang, "Robimy przeprowadzki mieszkań i transport pojedynczych mebli {loc}, tylko w granicach miasta. Każda usługa ma podstronę: {page1} i {page2}.", { loc: f.loc, page1: `${DOMAIN}/przeprowadzki`, page2: `${DOMAIN}/transport-mebli` }),
        tx(lang, "Klient zostawia formularz bezpłatnej wyceny (ok. 60%) albo dzwoni ({phone}). Tag Google mierzy jedno i drugie.", { phone: city.phone }),
        tx(lang, "Budżet: {budget} zł dziennie od poniedziałku 11 stycznia, bez daty końca. Nie płacimy za ludzi, którzy szukają pracy, darmowych kartonów albo busa, żeby przewieźć się sami.", { budget: city.budget }),
      ],
      facts: [
        { label: tx(lang, "Cel"), value: tx(lang, "Formularze wyceny i telefony") },
        { label: tx(lang, "Obszar"), value: tx(lang, "{city} (miasto)", { city: f.nom }) },
        { label: tx(lang, "Budżet"), value: tx(lang, "{amount} dziennie", { amount: `${city.budget} zł` }) },
        { label: tx(lang, "Start"), value: tx(lang, "11 stycznia 2027, bez daty końca") },
        { label: tx(lang, "Usługi"), value: tx(lang, "Przeprowadzki mieszkań, transport mebli") },
        { label: tx(lang, "Średnie zlecenie"), value: "900 zł" },
        { label: tx(lang, "Marża"), value: "35%" },
        { label: tx(lang, "Strona"), value: `https://${DOMAIN}` },
        { label: tx(lang, "Atuty"), value: tx(lang, "Bezpłatna wycena, ubezpieczenie mienia, praca w soboty, faktura VAT") },
        { label: tx(lang, "Telefon"), value: city.phone },
      ],
      domain: DOMAIN,
      aov: 900,
      margin: 0.35,
      budget: { kind: "daily", amount: city.budget },
      start: START,
      end: null,
      cpa: 60,
      outcome: tx(lang, "Zlecenia (formularze i telefony)"),
    },
    // Wycena jest naprawdę bezpłatna (brief), więc „Bezpłatna wycena” przechodzi też zaostrzoną moderację.
    truth: { ...searchTruth({ geo: [{ id: city.geo }], cvr: 0.07, objectives: ["leads"] }), free: true },
    creatives: [],
    start: { id: "c-gk", name: "", on: true, objective: null, specialCategories: [], campaignBudget: true, budget: null, bidStrategy: "conversions", adSets: [] },
    reference: searchCampaign({
      id: "c-gk",
      name: `Lekki Karton | Search | ${city.name}`,
      objective: "leads",
      budget: city.budget,
      google: {
        start: START,
        focus: "conversions",
        conversionGoals: ["submit_lead_form", "phone_call"],
        searchPartners: false,
        display: false,
        locations: [{ id: city.geo }],
        locationMode: "presence",
        negatives: ['"praca"', "darmo", '"jak spakować"', "busa", "wynajem", "kartony", city.other],
        sitelinks: [
          { text: "Przeprowadzki mieszkań", line1: "Pakowanie i montaż mebli", line2: "Ekipa z autem", url: url("/przeprowadzki") },
          { text: "Transport mebli", line1: "Kanapa, szafa, pianino", line2: "Nawet tego samego dnia", url: url("/transport-mebli") },
          { text: "Bezpłatna wycena", line1: "Odpowiadamy w 2 godziny", line2: "Cena bez niespodzianek", url: url("/przeprowadzki") },
          { text: "Cennik", line1: "Stawki za godzinę i kurs", line2: "Bez ukrytych opłat", url: url("/") },
        ],
        callouts: ["Bezpłatna wycena", "Ubezpieczenie mienia", "Pracujemy też w soboty", "Faktura VAT"],
        snippet: { header: "Usługi", values: ["Przeprowadzki", "Transport mebli", "Pakowanie", "Montaż mebli"] },
        phone: city.phone,
      },
      adSets: [
        adGroup({
          id: "g-gk-1",
          name: "Przeprowadzki mieszkań",
          start: START,
          keywords: [`"przeprowadzki ${c}"`, `[przeprowadzki ${c}]`, '"firma przeprowadzkowa"', '"przeprowadzka mieszkania"', '"tania przeprowadzka"', '"przeprowadzki cennik"', '"ile kosztuje przeprowadzka"'],
          ads: [
            rsaAd({
              id: "a-gk-1",
              url: url("/przeprowadzki"),
              path1: "przeprowadzki",
              path2: city.slug,
              headlines: [
                `Przeprowadzki ${city.name}`,
                "Firma przeprowadzkowa",
                "Przeprowadzka mieszkania",
                "Bezpłatna wycena w 2 h",
                "Ile kosztuje przeprowadzka?",
                "Pakowanie i montaż mebli",
                "Ubezpieczenie mienia",
                "Pracujemy też w soboty",
                "Cena znana przed startem",
              ],
              descriptions: [
                `Przeprowadzki mieszkań ${city.loc}. Ekipa z autem, pakowanie i montaż mebli.`,
                "Wyślij formularz, a w 2 godziny podamy cenę. Bez ukrytych opłat.",
              ],
            }),
          ],
        }),
        adGroup({
          id: "g-gk-2",
          name: "Transport mebli",
          start: START,
          keywords: [`"transport mebli ${c}"`, '"transport mebli"', '"przewóz mebli"', '"transport kanapy"'],
          ads: [
            rsaAd({
              id: "a-gk-2",
              url: url("/transport-mebli"),
              path1: "transport-mebli",
              headlines: [
                `Transport mebli ${city.name}`,
                "Przewóz mebli z wniesieniem",
                "Transport kanapy i szafy",
                "Nawet tego samego dnia",
                "Bezpłatna wycena w 2 h",
                "Ubezpieczenie mienia",
                "Dwie osoby do noszenia",
                "Cena znana przed startem",
              ],
              descriptions: [
                `Transport pojedynczych mebli ${city.loc}, z wniesieniem i zabezpieczeniem.`,
                "Kanapa ze sklepu, szafa z ogłoszenia? Przewieziemy nawet dziś.",
              ],
            }),
          ],
        }),
      ],
    }),
    search: movingMarket(city),
  };
}
