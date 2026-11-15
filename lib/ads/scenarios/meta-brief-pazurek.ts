/**
 * Krótki brief Meta (ok. 10 min, gra „Wojna agencji”): salon groomerski „Pazurek”, rezerwacje wizyt przez stronę.
 * Wąski brief i mało decyzji: cel „Kontakty” z pikselem (zdarzenie „Kontakt” = rezerwacja), miasto zamiast Polski,
 * film z metamorfozą zamiast cennika i stocku. Warianty: miasto i budżet.
 */
import { emptyCampaign } from "../draft";
import type { Scenario } from "../scenario-types";
import { ad, adSet, audience, campaign, lib, UTM } from "./build";

const CITIES = [
  { id: "PL-LDZ", name: "Łódź", gen: "Łodzi", loc: "w Łodzi", address: "ul. Piotrkowska 140", budget: 30 },
  { id: "PL-KAT", name: "Katowice", gen: "Katowic", loc: "w Katowicach", address: "ul. Mariacka 9", budget: 25 },
  { id: "PL-GDA", name: "Gdańsk", gen: "Gdańska", loc: "w Gdańsku", address: "ul. Grunwaldzka 60", budget: 35 },
];

const DOMAIN = "pazurek-groomer.pl";

export function pazurekBrief(variant: number): Scenario {
  const city = CITIES[variant % CITIES.length];
  const page = "Pazurek Groomer";
  const url = `https://${DOMAIN}/rezerwacja`;
  return {
    id: "meta-brief-pazurek",
    platform: "meta",
    kind: "brief",
    title: "Pazurek: wolne terminy u groomera",
    lead: "Salon groomerski ma wolne terminy w przyszłym tygodniu. Klient chce rezerwacji, nie polubień.",
    minutes: 10,
    maxPoints: 100,
    ready: true,
    client: { name: "Pazurek", industry: "Salon groomerski (psy i koty)", page, about: `Salon pielęgnacji psów i kotów przy ${city.address} ${city.loc}. Rezerwacja wizyt przez stronę.` },
    today: "2027-01-08",
    brief: {
      goal: "leads",
      paragraphs: [
        `Prowadzimy salon groomerski przy ${city.address} ${city.loc}. Kąpiel, strzyżenie, pazurki. W przyszłym tygodniu (11–17 stycznia) mamy sporo wolnych terminów.`,
        `Klienci przyjeżdżają z całego miasta, spoza ${city.gen} nikt nie wozi do nas psa. Najczęściej to właściciele psów w wieku 25–54 lata.`,
        `Budżet: ${city.budget} zł dziennie przez ten tydzień. Wizytę rezerwuje się na stronie ${DOMAIN}/rezerwacja. Piksel Meta jest na stronie i po rezerwacji wysyła zdarzenie „Kontakt”.`,
      ],
      facts: [
        { label: "Cel", value: "Rezerwacje wizyt na stronie" },
        { label: "Budżet", value: `${city.budget} zł dziennie` },
        { label: "Termin", value: "11–17 stycznia 2027" },
        { label: "Gdzie", value: `${city.name}, ${city.address}` },
        { label: "Średnia wizyta", value: "130 zł" },
        { label: "Marża", value: "60%" },
        { label: "Piksel", value: "Rezerwacja = zdarzenie „Kontakt”" },
        { label: "Strona", value: url },
      ],
      domain: DOMAIN,
      aov: 130,
      margin: 0.6,
      budget: { kind: "daily", amount: city.budget },
      start: "2027-01-11",
      end: "2027-01-17",
      outcome: "Rezerwacje wizyt",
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
