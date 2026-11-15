/**
 * Napraw konto Reddit (ok. 20 min): „Filamentownia”, łódzki producent filamentu do druku 3D. Stażysta przeniósł
 * na Reddita kampanię z Facebooka: memowe społeczności, cały świat, kliknięcia bez piksela, stock i krzyk.
 */
import { communityPrecision } from "../communities";
import { within } from "../geo";
import type { Campaign } from "../model";
import { allAds } from "../model";
import { redditTone } from "../platforms/reddit";
import type { Scenario } from "../scenario-types";
import { ad, adSet, audience, campaign, lib, UTM_RD } from "./build";

const page = "u/Filamentownia";
const DOMAIN = "filamentownia.pl";
const URL = `https://${DOMAIN}/petg`;
const SLIDE = (slide: number) => ({ deck: "sma-cw-5", slide });

const brief: Scenario["brief"] = {
  goal: "sales",
  paragraphs: [
    "Produkujemy filament PETG i PLA w Łodzi. Każdą partię testujemy na drukarkach w warsztacie, a w sklepie filamentownia.pl sprzedajemy szpule po 79 zł z wysyłką w całej Polsce (za granicę nie wysyłamy).",
    "Stażysta przeniósł na Reddita kampanię, która „działała na Facebooku”. Jest dużo kliknięć, a zamówień prawie nie ma, za to pod reklamą pojawiają się drwiny. Reddit Pixel jest na stronie i mierzy zakupy.",
    "Budżet: 100 zł dziennie, start w poniedziałek 11 stycznia, bez daty końca. Chętnie odpowiadamy na pytania o ustawienia druku, więc komentarze mogą zostać.",
    "Znajdźcie i poprawcie wszystko, co jest nie tak. Opublikujcie poprawioną kampanię.",
  ],
  facts: [
    { label: "Cel", value: "Zamówienia w filamentownia.pl" },
    { label: "Budżet", value: "100 zł dziennie" },
    { label: "Start", value: "11 stycznia 2027, bez daty końca" },
    { label: "Rynek", value: "Polska (bez wysyłki za granicę)" },
    { label: "Klienci", value: "Hobbyści druku 3D" },
    { label: "Średni koszyk", value: "190 zł" },
    { label: "Marża", value: "45%" },
    { label: "Komentarze", value: "Odpowiadamy na pytania" },
    { label: "Strona", value: URL },
  ],
  domain: DOMAIN,
  aov: 190,
  margin: 0.45,
  budget: { kind: "daily", amount: 100 },
  start: "2027-01-11",
  end: null,
  cpa: 35,
  outcome: "Zamówienia",
};

const truth: Scenario["truth"] = {
  geo: [{ id: "PL" }],
  ageMin: 18,
  ageMax: 65,
  gender: "all",
  interests: ["rd-maker", "rd-diy", "rd-tech"],
  cvr: 0.035,
  objectives: ["conversions"],
  goals: ["conversions"],
  event: "purchase",
  ctas: ["shop_now", "learn_more", "order_now"],
  special: [],
  bestCreatives: ["fl-benchy", "fl-timelapse"],
  communities: ["r/3Dprinting", "r/prusa3d", "r/FixMyPrint", "r/functionalprint"],
  topics: ["3dprint", "maker"],
  keywords: ["filament", "druk 3d", "petg", "pla", "drukark", "3d print"],
  comments: true,
};

const SALESY_TEXT = "NAJLEPSZY FILAMENT W POLSCE!!! Kup teraz -20% i nie przegap okazji";

const broken: Campaign = campaign({
  id: "c-fix",
  name: "Kampania Reddit (kopia FB)",
  objective: "conversions",
  bidStrategy: "lowest_cost",
  adSets: [
    adSet({
      id: "s-fix-1",
      name: "Wszyscy | memy",
      start: "2027-01-11",
      conversionLocation: "website",
      performanceGoal: "link_clicks",
      pixel: false,
      event: "",
      budget: { kind: "daily", amount: 100 },
      audience: audience({ locations: [{ id: "WORLD" }], interests: ["rd-humor"] }),
      communities: ["r/memes", "r/funny", "r/Polska"],
      ads: [
        ad({ id: "a-fix-1", name: "Fabryka | stock", identity: page, format: "single", media: [lib("fl-stock")], primaryText: SALESY_TEXT, cta: "shop_now", url: URL, urlParams: "", allowComments: true }),
        ad({ id: "a-fix-2", name: "Wyprzedaż | grafika", identity: page, format: "single", media: [lib("fl-sale")], primaryText: "Filament PETG i PLA z Łodzi, szpula 1 kg od 79 zł.", cta: "shop_now", url: URL, urlParams: "", allowComments: true }),
      ],
    }),
  ],
});

const on = (c: Campaign) => c.adSets.filter((s) => s.on);
const live = (c: Campaign) => allAds(c).filter(({ ad: a, adSet: s }) => s.on && a.on);
const WEAK = new Set(["fl-stock", "fl-sale"]);

export function filamentowniaFix(): Scenario {
  return {
    id: "reddit-fix-filamentownia",
    platform: "reddit",
    kind: "fix",
    title: "Filamentownia: napraw konto Reddit",
    lead: "Kampanię z Facebooka przeniesiono na Reddita 1:1. Są kliknięcia i drwiny, nie ma zamówień.",
    minutes: 20,
    maxPoints: 100,
    ready: true,
    client: { name: "Filamentownia", industry: "Filament do druku 3D (producent)", page, about: "Łódzki producent filamentu PETG i PLA. Sklep filamentownia.pl, wysyłka w całej Polsce." },
    today: "2027-01-08",
    brief,
    truth,
    creatives: ["fl-benchy", "fl-timelapse", "fl-spools", "fl-sale", "fl-stock"],
    start: broken,
    reference: campaign({
      id: "c-fix",
      name: "Filamentownia | Conversions | PETG",
      objective: "conversions",
      bidStrategy: "lowest_cost",
      adSets: [
        adSet({
          id: "s-fix-1",
          name: "PL | druk 3D | społeczności",
          start: "2027-01-11",
          budget: { kind: "daily", amount: 100 },
          audience: audience({ interests: ["rd-maker"] }),
          communities: ["r/3Dprinting", "r/prusa3d", "r/FixMyPrint", "r/functionalprint"],
          ads: [
            ad({ id: "a-fix-1", name: "Benchy | 1:1", identity: page, format: "single", media: [lib("fl-benchy")], primaryText: "Robimy filament PETG w Łodzi i testujemy każdą partię na drukarkach w warsztacie. Benchy na naszym PETG: 0,2 mm, 240°C. Pytajcie o ustawienia.", cta: "shop_now", url: URL, urlParams: UTM_RD("petg_pl"), allowComments: true }),
            ad({ id: "a-fix-2", name: "Timelapse | 1:1", identity: page, format: "video", media: [lib("fl-timelapse")], primaryText: "8 godzin druku w 20 sekund, na naszym PETG z Łodzi. Szpula 1 kg za 79 zł. Co drukujecie najczęściej?", cta: "shop_now", url: URL, urlParams: UTM_RD("petg_pl"), allowComments: true }),
          ],
        }),
      ],
    }),
    seeds: [
      {
        id: "communities",
        label: "Memowe i ogólne społeczności (r/memes, r/funny, r/Polska)",
        present: (c) => on(c).some((s) => (communityPrecision(s.communities ?? [], truth) ?? 0) < 0.6),
        why: "Na r/memes i r/funny są miliony ludzi, ale nikt tam nie szuka filamentu: reklama wygląda jak intruz, zbiera drwiny, a budżet idzie na przypadkowe kliknięcia.",
        fix: "W „Communities” usuń memowe i ogólne, dodaj te o druku 3D: r/3Dprinting, r/prusa3d, r/FixMyPrint, r/functionalprint.",
        slide: SLIDE(5),
      },
      {
        id: "world",
        label: "Lokalizacja: cały świat, choć sklep wysyła tylko w Polsce",
        present: (c) => on(c).some((s) => s.audience.locations.some((l) => !within(l.id, "PL"))),
        why: "Klient nie wysyła za granicę, a r/3Dprinting jest globalne. Bez lokalizacji „Polska” prawie cały budżet trafia do ludzi, którzy nie mogą kupić.",
        fix: "W lokalizacji zostaw tylko „Polska”.",
        slide: SLIDE(5),
      },
      {
        id: "pixel",
        label: "Optymalizacja pod kliknięcia, bez Reddit Pixel",
        present: (c) => on(c).some((s) => !s.pixel || s.event !== "purchase" || s.performanceGoal !== "conversions"),
        why: "Cel „Clicks” przyprowadza ludzi, którzy klikają, a nie kupują. Bez piksela i zdarzenia „Purchase” system nie wie, kto kupił, a kolumna wyników nie pokaże sprzedaży.",
        fix: "Optimization goal: „Conversion events”, Reddit Pixel klienta, zdarzenie „Purchase”.",
        slide: SLIDE(10),
      },
      {
        id: "creative",
        label: "Zdjęcie stockowe i krzykliwa grafika zamiast prawdziwych wydruków",
        present: (c) => live(c).some(({ ad: a }) => a.media.some((m) => m.kind === "library" && WEAK.has(m.id))),
        why: "Stockowa fabryka z robotem i grafika „WYPRZEDAŻ!!!” od razu wyglądają jak reklama. Redditorzy od druku 3D chcą zobaczyć wydruk: warstwy, ustawienia, efekt.",
        fix: "Podmień kreacje na zdjęcie wydruku testowego (Benchy) i timelapse.",
        slide: SLIDE(8),
      },
      {
        id: "tone",
        label: "Nagłówek jak z ulotki („NAJLEPSZY FILAMENT…!!! Kup teraz”)",
        present: (c) => live(c).some(({ ad: a }) => {
          const t = redditTone(a);
          return t.salesy.length > 0 || t.caps;
        }),
        why: "Wielkie litery, wykrzykniki, „najlepszy”, „kup teraz”, „nie przegap okazji”: na Reddicie to najszybsza droga do minusów i komentarzy w stylu „kolejny spam”. Przy włączonych komentarzach to widzą wszyscy.",
        fix: "Napisz nagłówek jak człowiek z firmy: kim jesteście, co testujecie, konkretne ustawienia i cena, zaproszenie do pytań.",
        slide: SLIDE(8),
      },
      {
        id: "utm",
        label: "Brak parametrów UTM",
        present: (c) => live(c).some(({ ad: a }) => !a.urlParams.includes("utm_source=")),
        why: "Bez UTM-ów klient nie odróżni w Google Analytics ruchu z Reddita od innego.",
        fix: "Dodaj utm_source=reddit, utm_medium i utm_campaign.",
        slide: SLIDE(10),
      },
    ],
  };
}
