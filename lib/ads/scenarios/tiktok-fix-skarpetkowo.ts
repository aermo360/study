/**
 * Krótkie „napraw konto” TikTok (ok. 10 min, gra „Wojna agencji”): sklep z kolorowymi skarpetkami „Skarpetkowo”.
 * Pięć błędów: optymalizacja pod kliknięcia bez piksela, poziomy spot z telewizji, TikTok Ad Network (Pangle), Niemcy w lokalizacji
 * (sklep wysyła tylko w Polsce) i data końca po trzech dniach, choć kampania ma działać stale.
 */
import { libraryAspect } from "../creatives/library";
import type { Campaign } from "../model";
import { allAds } from "../model";
import { within } from "../geo";
import { tx, type Lang } from "../i18n";
import type { Scenario } from "../scenario-types";
import { ad, adSet, audience, campaign, lib, UTM_TT } from "./build";

const page = "Skarpetkowo";
const DOMAIN = "skarpetkowo.pl";
const START = "2027-01-11";
const SLIDE = (slide: number) => ({ deck: "sma-cw-3", slide });

/** Brief w języku gracza (liczby te same w każdym języku). */
const briefOf = (lang?: Lang): Scenario["brief"] => ({
  goal: "sales",
  paragraphs: [
    tx(lang, "Sprzedajemy kolorowe skarpetki i pudełka prezentowe w sklepie skarpetkowo.pl. Wysyłamy tylko w Polsce."),
    tx(lang, "Stażysta ustawił kampanię na TikToku. Kliknięć jest dużo, a zamówień prawie nie ma. Kupują osoby 18–44 lata, często na prezent."),
    tx(lang, "Budżet: 120 zł dziennie, start w poniedziałek 11 stycznia, kampania ma działać stale (bez daty końca). Piksel TikTok mierzy płatności."),
    tx(lang, "Znajdźcie i poprawcie błędy, potem opublikujcie kampanię."),
  ],
  facts: [
    { label: tx(lang, "Cel"), value: tx(lang, "Zamówienia w {domain}", { domain: DOMAIN }) },
    { label: tx(lang, "Budżet"), value: tx(lang, "{amount} dziennie", { amount: "120 zł" }) },
    { label: tx(lang, "Start"), value: tx(lang, "11 stycznia 2027, bez daty końca") },
    { label: tx(lang, "Rynek"), value: tx(lang, "Tylko Polska") },
    { label: tx(lang, "Grupa"), value: tx(lang, "{ages} lata", { ages: "18–44" }) },
    { label: tx(lang, "Średni koszyk"), value: "75 zł" },
    { label: tx(lang, "Marża"), value: "50%" },
    { label: tx(lang, "Strona"), value: `https://${DOMAIN}` },
  ],
  domain: DOMAIN,
  aov: 75,
  margin: 0.5,
  budget: { kind: "daily", amount: 120 },
  start: START,
  end: null,
  cpa: 25,
  outcome: tx(lang, "Zamówienia"),
});

const truth: Scenario["truth"] = {
  geo: [{ id: "PL" }],
  ageMin: 18,
  ageMax: 44,
  gender: "all",
  interests: ["fashion", "gifts", "video-fashion"],
  cvr: 0.03,
  objectives: ["sales"],
  goals: ["conversions", "value"],
  event: "purchase",
  ctas: ["shop_now", "order_now"],
  special: [],
  bestCreatives: ["sk-try", "sk-gift"],
};

const broken: Campaign = campaign({
  id: "c-fix",
  name: "Skarpetkowo | TikTok",
  objective: "sales",
  adSets: [
    adSet({
      id: "s-fix-1",
      name: "PL + DE | 18–44",
      start: START,
      end: "2027-01-13",
      conversionLocation: "website",
      performanceGoal: "link_clicks",
      pixel: false,
      event: "",
      budget: { kind: "daily", amount: 120 },
      audience: audience({ advantagePlus: true, locations: [{ id: "PL" }, { id: "DE" }], ageMin: 18, ageMax: 44 }),
      placements: { advantage: false, selected: ["tiktok", "pangle"] },
      ads: [
        ad({ id: "a-fix-1", name: "Spot TV", identity: page, format: "video", media: [lib("sk-tv")], primaryText: "Kolorowe skarpetki na co dzień i na prezent. Zamów w skarpetkowo.pl.", cta: "shop_now", url: `https://${DOMAIN}`, urlParams: UTM_TT("skarpetki_pl") }),
        ad({ id: "a-fix-2", name: "3 pary | 9:16", identity: page, format: "video", media: [lib("sk-try")], primaryText: "Trzy pary na nudny poniedziałek. Która jest Twoja? 3 pary za 59 zł.", cta: "shop_now", url: `https://${DOMAIN}`, urlParams: UTM_TT("skarpetki_pl") }),
      ],
    }),
  ],
});

const on = (c: Campaign) => c.adSets.filter((s) => s.on);
const live = (c: Campaign) => allAds(c).filter(({ ad: a, adSet: s }) => s.on && a.on);
const aspect = (m: Campaign["adSets"][number]["ads"][number]["media"][number]) => (m.kind === "upload" ? m.aspect : libraryAspect(m.id));

export function skarpetkowoFix(lang?: Lang): Scenario {
  return {
    id: "tiktok-fix-skarpetkowo",
    platform: "tiktok",
    kind: "fix",
    title: tx(lang, "Skarpetkowo: napraw konto TikTok"),
    lead: tx(lang, "Sklep ze skarpetkami ma dużo kliknięć i mało zamówień. Znajdź 5 błędów stażysty."),
    minutes: 10,
    maxPoints: 100,
    ready: true,
    client: { name: "Skarpetkowo", industry: tx(lang, "Sklep z kolorowymi skarpetkami"), page, about: tx(lang, "Sklep internetowy z kolorowymi skarpetkami i pudełkami prezentowymi, wysyłka w Polsce."), accounts: ["@skarpetkowo"] },
    today: "2027-01-08",
    brief: briefOf(lang),
    truth,
    creatives: ["sk-try", "sk-gift", "sk-tv", "sk-flat"],
    start: broken,
    reference: campaign({
      id: "c-fix",
      name: "Skarpetkowo | Sprzedaż | PL",
      objective: "sales",
      adSets: [
        adSet({
          id: "s-fix-1",
          name: "PL | 18–44 | automatyczne",
          start: START,
          budget: { kind: "daily", amount: 120 },
          audience: audience({ advantagePlus: true, ageMin: 18, ageMax: 44 }),
          ads: [
            ad({ id: "a-fix-1", name: "Prezent dla taty | 9:16", identity: page, format: "video", media: [lib("sk-gift")], primaryText: "Prezent dla taty, który ma wszystko: skarpetki z jego hobby. Pudełko 79 zł.", cta: "shop_now", url: `https://${DOMAIN}`, urlParams: UTM_TT("skarpetki_pl") }),
            ad({ id: "a-fix-2", name: "3 pary | 9:16", identity: page, format: "video", media: [lib("sk-try")], primaryText: "Trzy pary na nudny poniedziałek. Która jest Twoja? 3 pary za 59 zł.", cta: "shop_now", url: `https://${DOMAIN}`, urlParams: UTM_TT("skarpetki_pl") }),
          ],
        }),
      ],
    }),
    seeds: [
      {
        id: "pixel",
        label: tx(lang, "Optymalizacja pod kliknięcia, bez piksela"),
        present: (c) => on(c).some((s) => !s.pixel || s.event !== "purchase" || !["conversions", "value"].includes(s.performanceGoal)),
        why: tx(lang, "Cel „Kliknięcie” każe TikTokowi szukać ludzi, którzy klikają, a nie kupują. Stąd dużo kliknięć i mało zamówień. Bez piksela i zdarzenia „Zakup” system nie wie, kto kupił."),
        fix: tx(lang, "Cel optymalizacji: Konwersja, piksel TikTok klienta, zdarzenie „Zakup”."),
        slide: SLIDE(10),
      },
      {
        id: "vertical",
        label: tx(lang, "Poziomy spot z telewizji (16:9) w kanale TikToka"),
        present: (c) => live(c).some(({ ad: a }) => a.media.some((m) => aspect(m) !== "9:16")),
        why: tx(lang, "Kanał TikToka jest pionowy. Poziomy spot wyświetla się jako pasek na środku ekranu, zaczyna się od logo i od razu wygląda jak reklama, więc ludzie przewijają."),
        fix: tx(lang, "Wyłącz albo podmień reklamę ze spotem na pionowy film nagrany telefonem (np. prezent dla taty)."),
        slide: SLIDE(8),
      },
      {
        id: "pangle",
        label: tx(lang, "TikTok Ad Network (dawniej Pangle) przy sprzedaży w sklepie"),
        present: (c) => on(c).some((s) => !s.placements.advantage && s.placements.selected.some((p) => p === "pangle" || p === "global_app_bundle")),
        why: tx(lang, "TikTok Ad Network (dawniej Pangle) to sieć aplikacji partnerskich: tanie wyświetlenia i dużo przypadkowych kliknięć w grach. To one pompują liczbę kliknięć bez zamówień."),
        fix: tx(lang, "Odznacz TikTok Ad Network (zostaw TikTok) albo włącz automatyczne umiejscowienie."),
        slide: SLIDE(5),
      },
      {
        id: "geo",
        label: tx(lang, "Niemcy w lokalizacji, choć sklep wysyła tylko w Polsce"),
        present: (c) => on(c).some((s) => s.audience.locations.some((l) => !within(l.id, "PL"))),
        why: tx(lang, "Sklep wysyła tylko w Polsce, a grupa obejmuje też Niemcy. Część budżetu idzie do ludzi, którzy nie mogą złożyć zamówienia, a do tego reklama jest po polsku."),
        fix: tx(lang, "Zostaw w lokalizacji tylko Polskę."),
        slide: SLIDE(6),
      },
      {
        id: "end",
        label: tx(lang, "Data końca po 3 dniach, choć kampania ma działać stale"),
        present: (c) => on(c).some((s) => s.end !== null),
        why: tx(lang, "Klient chce kampanii bez daty końca, a grupa kończy się 13 stycznia. Po trzech dniach reklama zniknie, zanim system wyjdzie z fazy nauki."),
        fix: tx(lang, "Usuń datę zakończenia (emisja bez końca)."),
        slide: SLIDE(7),
      },
    ],
  };
}
