/**
 * Rundy optymalizacji: Szprycha po Black Friday, kampania świąteczna już działa (3 zestawy).
 * Ukryte lekcje: wąski zestaw utknie w ograniczonej fazie nauki, jedna reklama jest odrzucona,
 * reklama we Wrocławiu wypala się przy rosnącej częstotliwości, dobry zestaw jest ograniczony budżetem.
 */
import { tx, type Lang } from "../i18n";
import type { Scenario } from "../scenario-types";
import { ad, adSet, audience, campaign, lib, UTM } from "./build";

const page = "Szprycha Rowery";
const URL = "https://szprycha.pl/prezenty";
const START = "2026-12-01";

export function szprychaRounds(lang?: Lang): Scenario {
  const running = campaign({
    id: "c-xmas",
    name: "Szprycha | Sprzedaż | Święta 2026",
    objective: "sales",
    adSets: [
      adSet({
        id: "s-broad",
        name: "PL | Advantage+ | prezenty",
        start: START,
        end: "2026-12-12",
        budget: { kind: "daily", amount: 60 },
        audience: audience({ advantagePlus: true, ageMin: 25, ageMax: 54 }),
        ads: [
          ad({ id: "a-reel", name: "Mechanik | 9:16", identity: page, format: "video", media: [lib("sz-ugc-reel")], primaryText: "Prezent dla rowerzysty? Przegląd zimowy i akcesoria z dostawą przed świętami.", headline: "Prezenty dla rowerzystów", cta: "shop_now", url: URL, urlParams: UTM("swieta2026") }),
          ad({ id: "a-diet", name: "Schudnij | 1:1", identity: page, media: [lib("sz-bf-text")], primaryText: "SCHUDNIJ na rowerze 5 kg w 14 dni!!! Rowery -15%.", headline: "Rower = mniej kilogramów", cta: "shop_now", url: URL, urlParams: UTM("swieta2026") }),
        ],
      }),
      adSet({
        id: "s-mtb",
        name: "PL | 25–34 M | kolarstwo górskie",
        start: START,
        end: "2026-12-12",
        budget: { kind: "daily", amount: 40 },
        audience: audience({ ageMin: 25, ageMax: 34, gender: "male", interests: ["mtb"] }),
        placements: { advantage: false, selected: ["fb_feed", "ig_feed"] },
        ads: [ad({ id: "a-spot", name: "Spot | 9:16", identity: page, format: "video", media: [lib("sz-spot")], primaryText: "Nowa kolekcja 2027 już w sklepie.", headline: "Kolekcja 2027", cta: "learn_more", url: URL, urlParams: UTM("swieta2026") })],
      }),
      adSet({
        id: "s-wro",
        name: "Wrocław +10 km | katalog",
        start: START,
        end: "2026-12-12",
        budget: { kind: "daily", amount: 25 },
        audience: audience({ locations: [{ id: "PL-WRO", radiusKm: 10 }], ageMin: 25, ageMax: 54, interests: ["cycling"] }),
        ads: [ad({ id: "a-cat", name: "Katalog | 1:1", identity: page, media: [lib("sz-catalog")], primaryText: "Akcesoria od 49 zł, odbiór w serwisie przy ul. Legnickiej.", headline: "Prezenty od 49 zł", cta: "shop_now", url: URL, urlParams: UTM("swieta2026") })],
      }),
    ],
  });

  return {
    id: "meta-rounds-szprycha",
    platform: "meta",
    kind: "rounds",
    title: tx(lang, "Szprycha: rundy optymalizacji"),
    lead: tx(lang, "Kampania świąteczna działa od 3 dni. Co wyłączyć, co skalować, co podmienić?"),
    minutes: 45,
    maxPoints: 100,
    ready: true,
    client: { name: "Szprycha", industry: tx(lang, "Sklep i serwis rowerowy"), page, about: tx(lang, "Sklep internetowy z rowerami i akcesoriami oraz serwis we Wrocławiu.") },
    today: "2026-12-03",
    brief: {
      goal: "sales",
      paragraphs: [
        tx(lang, "Kampania świąteczna działa od 1 grudnia i potrwa do 12 grudnia (potem nie zdążymy z wysyłką przed świętami)."),
        tx(lang, "Co kilka dni dostajecie wyniki. Możecie wyłączać i włączać zestawy i reklamy, zmieniać budżety zestawów i podmieniać kreacje na inne z biblioteki."),
        tx(lang, "Liczy się zysk: przychód × marża (35%) minus wydatki na reklamę. Łączny budżet możecie zmieniać, ale każda złotówka musi się zwrócić."),
      ],
      facts: [
        { label: tx(lang, "Cel"), value: tx(lang, "Zysk ze sprzedaży przed świętami") },
        { label: tx(lang, "Okres"), value: tx(lang, "1–12 grudnia 2026") },
        { label: tx(lang, "Średni koszyk"), value: "260 zł" },
        { label: tx(lang, "Marża"), value: "35%" },
        { label: tx(lang, "Opłacalny koszt zakupu"), value: tx(lang, "do ok. {amount}", { amount: "90 zł" }) },
      ],
      domain: "szprycha.pl",
      aov: 260,
      margin: 0.35,
      budget: { kind: "daily", amount: 125 },
      start: START,
      end: "2026-12-12",
      cpa: 45,
      outcome: tx(lang, "Zakupy"),
    },
    truth: {
      geo: [{ id: "PL" }],
      ageMin: 25,
      ageMax: 54,
      gender: "all",
      interests: ["cycling", "mtb", "bike-touring", "outdoor", "gifts"],
      cvr: 0.04,
      objectives: ["sales"],
      goals: ["conversions", "value"],
      event: "purchase",
      ctas: ["shop_now", "order_now"],
      special: [],
      bestCreatives: ["sz-ugc-reel", "sz-ugc-photo", "sz-catalog"],
    },
    creatives: ["sz-bf-product", "sz-ugc-reel", "sz-bf-text", "sz-lifestyle", "sz-spot", "sz-catalog", "sz-ugc-photo"],
    start: running,
    reference: running,
    rounds: {
      firstDay: 3,
      lastDay: 12,
      step: 3,
      ideal: [
        { day: 4, kind: "toggle", target: "s-mtb", on: false },
        { day: 4, kind: "budget", target: "s-broad", amount: 75 },
        { day: 7, kind: "swap", target: "a-cat", mediaId: "sz-ugc-photo" },
        { day: 7, kind: "budget", target: "s-broad", amount: 90 },
        { day: 10, kind: "budget", target: "s-broad", amount: 105 },
      ],
      lessons: [
        tx(lang, "Zestaw „kolarstwo górskie” jest za wąski i ma słabą kreację (studyjny spot): utknie w ograniczonej fazie nauki."),
        tx(lang, "Reklama „Schudnij” została odrzucona (obietnica zdrowotna): nie wydaje pieniędzy, ale i nie sprzedaje."),
        tx(lang, "We Wrocławiu grupa jest mała: częstotliwość rośnie, CTR spada. Pomaga świeża kreacja."),
        tx(lang, "Szeroki zestaw Advantage+ ma najlepszy koszt zakupu: to tam warto stopniowo dokładać budżet (najwyżej o 20% na raz)."),
      ],
    },
  };
}
