/** Napraw konto: kwiaciarnia „Bukiecik” (Poznań). Poprzednia agencja zostawiła kampanię pełną błędów. */
import { within } from "../geo";
import { libraryAspect } from "../creatives/library";
import type { Campaign } from "../model";
import { allAds } from "../model";
import { VERTICAL_PLACEMENTS } from "../platforms/meta";
import { reviewAd } from "../policy";
import { tx, type Lang } from "../i18n";
import type { Scenario } from "../scenario-types";
import { ad, adSet, audience, campaign, lib, UTM } from "./build";

const page = "Bukiecik Kwiaciarnia";
const DOMAIN = "bukiecik.pl";
const TODAY = "2026-11-20";

/** Brief w języku gracza (liczby te same w każdym języku). */
const briefOf = (lang?: Lang): Scenario["brief"] => ({
  goal: "sales",
  paragraphs: [
    tx(lang, "Prowadzimy kwiaciarnię w Poznaniu i sprzedajemy bukiety przez sklep bukiecik.pl z dostawą tylko na terenie Poznania i okolic (do 15 km)."),
    tx(lang, "Poprzednia agencja ustawiła nam kampanię, ale podobna działała cały październik i nie przyniosła ani jednego zamówienia. Kupują głównie osoby 22–60 lat, kobiety i mężczyźni (mężczyźni częściej na prezent)."),
    tx(lang, "Budżet: 50 zł dziennie, kampania ma ruszyć od poniedziałku i trwać bez daty końca. Piksel jest zainstalowany i mierzy zakupy."),
    tx(lang, "Znajdźcie i poprawcie wszystko, co jest nie tak. Opublikujcie poprawioną kampanię."),
  ],
  facts: [
    { label: tx(lang, "Cel"), value: tx(lang, "Zamówienia w sklepie {domain}", { domain: DOMAIN }) },
    { label: tx(lang, "Budżet"), value: tx(lang, "{amount} dziennie", { amount: "50 zł" }) },
    { label: tx(lang, "Start"), value: tx(lang, "23 listopada 2026, bez daty końca") },
    { label: tx(lang, "Dostawa"), value: tx(lang, "Poznań + 15 km") },
    { label: tx(lang, "Średni koszyk"), value: "180 zł" },
    { label: tx(lang, "Marża"), value: "45%" },
    { label: tx(lang, "Strona"), value: "https://bukiecik.pl" },
  ],
  domain: DOMAIN,
  aov: 180,
  margin: 0.45,
  budget: { kind: "daily", amount: 50 },
  start: "2026-11-23",
  end: null,
  cpa: 35,
  outcome: tx(lang, "Zamówienia"),
});

const brief = briefOf();

const truth: Scenario["truth"] = {
  // Dostawa „Poznań i okolice do 15 km” (brief): cały Poznań też jest dobrą odpowiedzią.
  geo: [{ id: "PL-POZ", radiusKm: 15 }],
  ageMin: 22,
  ageMax: 60,
  gender: "all",
  interests: ["flowers", "gifts", "weddings", "gardening"],
  cvr: 0.045,
  objectives: ["sales"],
  goals: ["conversions", "value"],
  event: "purchase",
  ctas: ["shop_now", "order_now"],
  special: [],
  bestCreatives: ["kf-unboxing", "kf-bouquet-45", "kf-bouquet-sq"],
};

const BAD_TEXT = "Masz depresję? Nasze kwiaty działają lepiej niż leki! ZAMÓW JUŻ DZIŚ!!!";
const names = ["Poznań 18-24", "Poznań 25-34", "Kobiety", "Mężczyźni", "Prezenty", "Śluby"];

const broken: Campaign = campaign({
  id: "c-fix",
  name: "Kampania kwiaty",
  objective: "awareness",
  adSets: names.map((name, i) =>
    adSet({
      id: `s-fix-${i + 1}`,
      name,
      start: "2026-11-23",
      end: "2026-11-10",
      conversionLocation: "none",
      performanceGoal: "reach",
      pixel: false,
      event: "",
      budget: { kind: "daily", amount: 8 },
      audience: audience({ locations: [{ id: "WORLD" }], ageMin: 13, ageMax: 65 }),
      placements: { advantage: false, selected: ["ig_stories", "fb_stories"] },
      ads: [
        ad({
          id: `a-fix-${i + 1}`,
          name: `Reklama ${i + 1}`,
          identity: page,
          media: [lib(i % 2 ? "kf-sale" : "kf-bouquet-sq")],
          primaryText: BAD_TEXT,
          headline: "Kwiaty",
          cta: "learn_more",
          url: "https://bukeicik.pl",
          urlParams: "",
        }),
      ],
    }),
  ),
});

const on = (c: Campaign) => c.adSets.filter((s) => s.on);

export function kwiaciarniaFix(lang?: Lang): Scenario {
  return {
    id: "meta-fix-kwiaciarnia",
    platform: "meta",
    kind: "fix",
    title: tx(lang, "Bukiecik: napraw konto"),
    lead: tx(lang, "Kwiaciarnia wydaje pieniądze i nie ma zamówień. Znajdź błędy poprzedniej agencji."),
    minutes: 25,
    maxPoints: 100,
    ready: true,
    client: { name: "Bukiecik", industry: tx(lang, "Kwiaciarnia z dostawą"), page, about: tx(lang, "Kwiaciarnia w Poznaniu ze sklepem internetowym i dostawą w mieście.") },
    today: TODAY,
    brief: briefOf(lang),
    truth,
    creatives: ["kf-bouquet-sq", "kf-unboxing", "kf-bouquet-45", "kf-sale"],
    start: broken,
    reference: campaign({
      id: "c-fix",
      name: "Bukiecik | Sprzedaż | Poznań",
      objective: "sales",
      adSets: [
        adSet({
          id: "s-fix-1",
          name: "Poznań +15 km | 22–60 | Advantage+",
          start: "2026-11-23",
          budget: { kind: "daily", amount: 50 },
          audience: audience({ advantagePlus: true, locations: [{ id: "PL-POZ", radiusKm: 15 }], ageMin: 22, ageMax: 60 }),
          ads: [
            ad({ id: "a-fix-1", name: "Dostawa | 9:16", identity: page, format: "video", media: [lib("kf-unboxing")], primaryText: "Bukiety z dostawą w Poznaniu nawet w 3 godziny. Zamów do 15:00, dostarczymy dziś.", headline: "Kwiaty z dostawą dziś", cta: "shop_now", url: "https://bukiecik.pl", urlParams: UTM("poznan_dostawa") }),
            ad({ id: "a-fix-2", name: "Bukiet | 4:5", identity: page, media: [lib("kf-bouquet-45")], primaryText: "Świeże bukiety prosto z pracowni. Dostawa w Poznaniu i okolicach.", headline: "Bukiecik: kwiaty na prezent", cta: "order_now", url: "https://bukiecik.pl", urlParams: UTM("poznan_dostawa") }),
          ],
        }),
      ],
    }),
    seeds: [
      { id: "objective", label: tx(lang, "Cel „Rozpoznawalność” przy sprzedaży"), present: (c) => c.objective !== "sales", why: tx(lang, "Rozpoznawalność każe systemowi szukać ludzi, którzy zobaczą reklamę najtaniej, a nie tych, którzy kupią."), fix: tx(lang, "Zmień cel kampanii na „Sprzedaż”."), slide: { deck: "sma-cw-1", slide: 15 } },
      { id: "pixel", label: tx(lang, "Brak piksela i zdarzenia „Zakup”"), present: (c) => on(c).some((s) => !s.pixel || s.event !== "purchase"), why: tx(lang, "Bez zdarzenia konwersji system nie wie, kto kupuje, a Wy nie widzicie zamówień w wynikach."), fix: tx(lang, "Lokalizacja konwersji: Witryna, cel: konwersje, zbiór danych klienta, zdarzenie „Zakup”."), slide: { deck: "paid-ads", slide: 31 } },
      { id: "geo", label: tx(lang, "Lokalizacja „Cały świat” przy dostawie w Poznaniu"), present: (c) => on(c).some((s) => s.audience.locations.some((l) => !within(l.id, "PL-WP"))), why: tx(lang, "Większość budżetu szła do ludzi, którzy nie mogą zamówić dostawy."), fix: tx(lang, "Ustaw Poznań (z promieniem do ok. 15 km)."), slide: { deck: "sma-cw-1", slide: 19 } },
      { id: "age", label: tx(lang, "Wiek od 13 lat"), present: (c) => on(c).some((s) => s.audience.ageMin < 18), why: tx(lang, "Nastolatki nie kupują bukietów z dostawą, a część produktów reklamuje się tylko pełnoletnim."), fix: tx(lang, "Ustaw wiek od 18 (najlepiej ok. 22–60) albo Advantage+ z sugestią wieku."), slide: { deck: "sma-cw-1", slide: 19 } },
      { id: "split", label: tx(lang, "6 zestawów po 8 zł"), present: (c) => on(c).length > 2, why: tx(lang, "Rozdrobniony budżet: żaden zestaw nie zbierze danych i wszystkie utkną w fazie nauki."), fix: tx(lang, "Zostaw jeden zestaw z całym budżetem klienta (50 zł dziennie), resztę wyłącz albo usuń."), slide: { deck: "sma-cw-1", slide: 26 } },
      { id: "stories", label: tx(lang, "Kwadratowe kreacje tylko w relacjach"), present: (c) => on(c).some((s) => !s.placements.advantage && s.placements.selected.length > 0 && s.placements.selected.every((p) => VERTICAL_PLACEMENTS.has(p)) && s.ads.some((a) => a.on && a.media.some((m) => (m.kind === "upload" ? m.aspect : libraryAspect(m.id)) !== "9:16"))), why: tx(lang, "Relacje są pionowe: kwadrat wyświetla się z pasami i wygląda jak reklama."), fix: tx(lang, "Włącz umiejscowienia Advantage+ albo podmień kwadratową kreację na 9:16 (wyłącz reklamy z kwadratem: sama dodatkowa kreacja 9:16 nie wystarczy)."), slide: { deck: "sma-cw-1", slide: 20 } },
      { id: "domain", label: tx(lang, "Literówka w domenie (bukeicik.pl)"), present: (c) => allAds(c).some(({ ad: a, adSet: s }) => s.on && a.on && !/^https?:\/\/(www\.)?bukiecik\.pl(\/|$)/.test(a.url)), why: tx(lang, "Kliknięcia prowadziły na nieistniejącą stronę: płaciliście za błąd 404."), fix: tx(lang, "Popraw adres na https://bukiecik.pl.") },
      { id: "utm", label: tx(lang, "Brak parametrów UTM"), present: (c) => allAds(c).some(({ ad: a, adSet: s }) => s.on && a.on && !a.urlParams.includes("utm_source=")), why: tx(lang, "Bez UTM-ów klient nie odróżni w analityce ruchu z reklam."), fix: tx(lang, "Dodaj utm_source, utm_medium i utm_campaign."), slide: { deck: "paid-ads", slide: 32 } },
      { id: "policy", label: tx(lang, "Tekst łamiący zasady („Masz depresję?”)"), present: (c) => allAds(c).some(({ ad: a, adSet: s }) => s.on && a.on && reviewAd(a, c, { brief, truth }).some((f) => f.level === "reject")), why: tx(lang, "Sugerowanie choroby odbiorcy i obietnice zdrowotne = odrzucona reklama."), fix: tx(lang, "Napisz tekst o produkcie i dostawie, bez pytań o zdrowie i bez krzyku."), slide: { deck: "sma-cw-1", slide: 28 } },
      { id: "end", label: tx(lang, "Data końca w przeszłości"), present: (c) => on(c).some((s) => s.end !== null && s.end < TODAY), why: tx(lang, "Zestawy z datą końca w przeszłości w ogóle się nie wyświetlą (a klient chciał kampanii bez końca)."), fix: tx(lang, "Usuń datę zakończenia.") },
    ],
  };
}
