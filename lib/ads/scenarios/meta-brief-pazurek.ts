/**
 * Krótki brief Meta (ok. 10 min, gra „Wojna agencji”): salon groomerski „Pazurek”, rezerwacje wizyt przez stronę.
 * Wąski brief i mało decyzji: cel „Kontakty” z pikselem (zdarzenie „Kontakt” = rezerwacja), miasto zamiast Polski,
 * film z metamorfozą zamiast cennika i stocku. Warianty: miasto i budżet.
 */
import { emptyCampaign } from "../draft";
import { tx, type Lang } from "../i18n";
import type { Scenario } from "../scenario-types";
import { cityForms } from "./cities";
import { ad, adSet, audience, campaign, lib, UTM } from "./build";

const CITIES = [
  { id: "PL-LDZ", name: "Łódź", gen: "Łodzi", loc: "w Łodzi", address: "ul. Piotrkowska 140", budget: 30 },
  { id: "PL-KAT", name: "Katowice", gen: "Katowic", loc: "w Katowicach", address: "ul. Mariacka 9", budget: 25 },
  { id: "PL-GDA", name: "Gdańsk", gen: "Gdańska", loc: "w Gdańsku", address: "ul. Grunwaldzka 60", budget: 35 },
];

const DOMAIN = "pazurek-groomer.pl";

export function pazurekBrief(variant: number, lang?: Lang): Scenario {
  const city = CITIES[variant % CITIES.length];
  const f = cityForms(lang, city.id, { nom: city.name, gen: city.gen, loc: city.loc });
  const page = "Pazurek Groomer";
  const url = `https://${DOMAIN}/rezerwacja`;
  return {
    id: "meta-brief-pazurek",
    platform: "meta",
    kind: "brief",
    title: tx(lang, "Pazurek: wolne terminy u groomera"),
    lead: tx(lang, "Salon groomerski ma wolne terminy w przyszłym tygodniu. Klient chce rezerwacji, nie polubień."),
    minutes: 10,
    maxPoints: 100,
    ready: true,
    client: { name: "Pazurek", industry: tx(lang, "Salon groomerski (psy i koty)"), page, about: tx(lang, "Salon pielęgnacji psów i kotów przy {address} {loc}. Rezerwacja wizyt przez stronę.", { address: city.address, loc: f.loc }) },
    today: "2027-01-08",
    brief: {
      goal: "leads",
      paragraphs: [
        tx(lang, "Prowadzimy salon groomerski przy {address} {loc}. Kąpiel, strzyżenie, pazurki. W przyszłym tygodniu (11–17 stycznia) mamy sporo wolnych terminów.", { address: city.address, loc: f.loc }),
        tx(lang, "Klienci przyjeżdżają z całego miasta, spoza {city} nikt nie wozi do nas psa. Najczęściej to właściciele psów w wieku 25–54 lata.", { city: f.gen }),
        tx(lang, "Budżet: {budget} zł dziennie przez ten tydzień. Wizytę rezerwuje się na stronie {page}. Piksel Meta jest na stronie i po rezerwacji wysyła zdarzenie „Kontakt”.", { budget: city.budget, page: `${DOMAIN}/rezerwacja` }),
      ],
      facts: [
        { label: tx(lang, "Cel"), value: tx(lang, "Rezerwacje wizyt na stronie") },
        { label: tx(lang, "Budżet"), value: tx(lang, "{amount} dziennie", { amount: `${city.budget} zł` }) },
        { label: tx(lang, "Termin"), value: tx(lang, "11–17 stycznia 2027") },
        { label: tx(lang, "Gdzie"), value: `${f.nom}, ${city.address}` },
        { label: tx(lang, "Średnia wizyta"), value: "130 zł" },
        { label: tx(lang, "Marża"), value: "60%" },
        { label: tx(lang, "Piksel"), value: tx(lang, "Rezerwacja = zdarzenie „Kontakt”") },
        { label: tx(lang, "Strona"), value: url },
        { label: tx(lang, "Analityka"), value: tx(lang, "Google Analytics: linki z parametrami UTM") },
      ],
      domain: DOMAIN,
      aov: 130,
      margin: 0.6,
      budget: { kind: "daily", amount: city.budget },
      start: "2027-01-11",
      end: "2027-01-17",
      outcome: tx(lang, "Rezerwacje wizyt"),
    },
    truth: {
      geo: [{ id: city.id }],
      ageMin: 25,
      ageMax: 54,
      gender: "all",
      interests: ["pets", "dogs"],
      cvr: 0.07,
      objectives: ["leads"],
      goals: ["conversions"],
      event: "lead",
      ctas: ["book_now", "learn_more", "contact_us"],
      special: [],
      bestCreatives: ["pz-reel", "pz-photo"],
    },
    creatives: ["pz-reel", "pz-photo", "pz-price", "pz-stock"],
    start: emptyCampaign("c-start"),
    reference: campaign({
      id: "c-ref",
      name: `Pazurek | Kontakty | ${city.name} 01.2027`,
      objective: "leads",
      adSets: [
        adSet({
          id: "s-ref",
          name: `${city.name} | 25–54 | właściciele psów`,
          start: "2027-01-11",
          end: "2027-01-17",
          conversionLocation: "website",
          performanceGoal: "conversions",
          pixel: true,
          event: "lead",
          budget: { kind: "daily", amount: city.budget },
          audience: audience({ advantagePlus: true, locations: [{ id: city.id }], ageMin: 25, ageMax: 54, interests: ["dogs"] }),
          ads: [
            ad({ id: "a-ref-1", name: "Metamorfoza | 9:16", identity: page, format: "video", media: [lib("pz-reel")], primaryText: `Wszedł kudłaty, wyszedł puszysty. Wolne terminy w tym tygodniu, ${city.address}.`, headline: "Zarezerwuj wizytę online", cta: "book_now", url, urlParams: UTM("pazurek_0127") }),
            ad({ id: "a-ref-2", name: "Pies po strzyżeniu | 4:5", identity: page, media: [lib("pz-photo")], primaryText: `Kąpiel, strzyżenie i pazurki ${city.loc}. Rezerwacja online w minutę.`, headline: "Wolne terminy 11–17 stycznia", cta: "book_now", url, urlParams: UTM("pazurek_0127") }),
          ],
        }),
      ],
    }),
  };
}
