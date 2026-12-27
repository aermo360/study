/** Brief: lokalna kawiarnia „Ziarno”, ruch do lokalu. Miasto i adres zależą od wariantu gracza. */
import { emptyCampaign } from "../draft";
import { tx, type Lang } from "../i18n";
import type { Scenario } from "../scenario-types";
import { cityForms, landmark } from "./cities";
import { ad, adSet, audience, campaign, lib, UTM } from "./build";

const CITIES = [
  { id: "PL-WRO", name: "Wrocław", address: "ul. Ruska 12", near: "Rynku" },
  { id: "PL-KRK", name: "Kraków", address: "ul. Józefińska 8", near: "Kazimierza" },
  { id: "PL-POZ", name: "Poznań", address: "ul. Półwiejska 20", near: "Starego Browaru" },
];

export function kawiarniaBrief(variant: number, lang?: Lang): Scenario {
  const city = CITIES[variant % CITIES.length];
  // Treść briefu w języku gracza: miasto i punkt orientacyjny w formach przekładu, adres po polsku.
  const place = { address: city.address, city: cityForms(lang, city.id, { nom: city.name, gen: city.name, loc: city.name }).nom, near: landmark(lang, city.near) };
  const page = "Ziarno Kawiarnia";
  return {
    id: "meta-brief-kawiarnia",
    platform: "meta",
    kind: "brief",
    title: tx(lang, "Ziarno: kawiarnia w okolicy"),
    lead: tx(lang, "Nowa kawiarnia chce, żeby ludzie z okolicy przyszli na pierwszą kawę."),
    minutes: 20,
    maxPoints: 60,
    ready: true,
    client: { name: "Ziarno", industry: tx(lang, "Kawiarnia"), page, about: tx(lang, "Kawiarnia specialty ({address}, {city}), blisko {near}.", place) },
    today: "2026-11-20",
    brief: {
      goal: "visits",
      paragraphs: [
        tx(lang, "Otworzyliśmy kawiarnię: {address}, {city}, blisko {near}. Do 10:00 pierwsza kawa jest gratis.", place),
        tx(lang, "Chcemy, żeby przyszli ludzie, którzy mieszkają albo pracują w promieniu kilku kilometrów. Z innego końca Polski nikt do nas na kawę nie przyjedzie."),
        tx(lang, "Budżet: 30 zł dziennie przez tydzień od poniedziałku. Sklepu internetowego nie mamy, więc nic nie sprzedajemy online. Mamy stronę z mapą i menu, a na niej piksel Meta (mierzy tylko odwiedziny)."),
      ],
      facts: [
        { label: tx(lang, "Cel"), value: tx(lang, "Wizyty w kawiarni") },
        { label: tx(lang, "Budżet"), value: tx(lang, "{amount} dziennie", { amount: "30 zł" }) },
        { label: tx(lang, "Termin"), value: tx(lang, "od 23 listopada, 7 dni") },
        { label: tx(lang, "Gdzie"), value: `${place.city}, ${city.address}` },
        { label: tx(lang, "Strona"), value: "https://kawiarnia-ziarno.pl" },
        { label: tx(lang, "Analityka"), value: tx(lang, "Google Analytics: linki z parametrami UTM") },
      ],
      domain: "kawiarnia-ziarno.pl",
      aov: 24,
      margin: 0.65,
      budget: { kind: "daily", amount: 30 },
      start: "2026-11-23",
      end: "2026-11-29",
      outcome: tx(lang, "Wizyty w kawiarni (szacunek)"),
    },
    truth: {
      geo: [{ id: city.id, radiusKm: 4 }],
      ageMin: 18,
      ageMax: 54,
      gender: "all",
      interests: ["coffee", "cafes", "breakfast", "students"],
      cvr: 0.25,
      objectives: ["traffic", "awareness"],
      goals: ["lpv", "link_clicks", "reach"],
      ctas: ["get_directions", "see_menu", "learn_more"],
      special: [],
      bestCreatives: ["kw-barista", "kw-latte"],
      free: true,
    },
    creatives: ["kw-latte", "kw-barista", "kw-menu", "kw-interior", "kw-stock"],
    start: emptyCampaign("c-start"),
    reference: campaign({
      id: "c-ref",
      name: "Ziarno | Ruch | Otwarcie",
      objective: "traffic",
      adSets: [
        adSet({
          id: "s-ref",
          name: `${city.name} +3 km | 18–54`,
          start: "2026-11-23",
          end: "2026-11-29",
          performanceGoal: "lpv",
          pixel: true,
          event: "",
          budget: { kind: "daily", amount: 30 },
          audience: audience({ locations: [{ id: city.id, radiusKm: 3 }], ageMin: 18, ageMax: 54 }),
          ads: [
            ad({ id: "a-ref-1", name: "Barista | 9:16", identity: page, format: "video", media: [lib("kw-barista")], primaryText: `Pierwsza kawa gratis do 10:00. ${city.address}, blisko ${city.near}.`, headline: "Wpadnij na kawę", cta: "get_directions", url: "https://kawiarnia-ziarno.pl/dojazd", urlParams: UTM("otwarcie") }),
            ad({ id: "a-ref-2", name: "Latte | 4:5", identity: page, media: [lib("kw-latte")], primaryText: `Kawa specialty i rogale z piekarni obok. ${city.address}.`, headline: "Ziarno: nowa kawiarnia", cta: "see_menu", url: "https://kawiarnia-ziarno.pl/menu", urlParams: UTM("otwarcie") }),
          ],
        }),
      ],
    }),
  };
}
