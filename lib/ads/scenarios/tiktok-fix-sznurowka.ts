/** Napraw konto TikTok: sklep z limitowanymi sneakersami „Sznurówka”. Freelancer zostawił kampanię pełną błędów. */
import { libraryAspect } from "../creatives/library";
import { estimateAudience } from "../estimate";
import { daypartFactor, deviceShare } from "../factors";
import type { Campaign } from "../model";
import { allAds } from "../model";
import { reviewAd } from "../policy";
import { tx, type Lang } from "../i18n";
import type { Scenario } from "../scenario-types";
import { ad, adSet, audience, campaign, lib, UTM_TT } from "./build";

const page = "Sznurówka";
const DOMAIN = "sznurowka.pl";
const TODAY = "2027-01-08";
const SLIDE = (slide: number) => ({ deck: "sma-cw-3", slide });

/** Brief w języku gracza (liczby te same w każdym języku). */
const briefOf = (lang?: Lang): Scenario["brief"] => ({
  goal: "sales",
  paragraphs: [
    tx(lang, "Sprzedajemy limitowane sneakersy w sklepie sznurowka.pl, wysyłka w 24 h w całej Polsce. Każdą parę sprawdzamy, czy jest oryginalna."),
    tx(lang, "Freelancer ustawił nam kampanię na TikToku. Podobna działała w grudniu: wydała pieniądze, a zamówień z TikToka prawie nie było. Kupują osoby 18–34 lata, coraz więcej dziewczyn."),
    tx(lang, "Budżet: 150 zł dziennie, start w poniedziałek 11 stycznia, bez daty końca. Piksel TikTok mamy zainstalowany i mierzy płatności."),
    tx(lang, "Znajdźcie i poprawcie wszystko, co jest nie tak. Opublikujcie poprawioną kampanię."),
  ],
  facts: [
    { label: tx(lang, "Cel"), value: tx(lang, "Zamówienia w {domain}", { domain: DOMAIN }) },
    { label: tx(lang, "Budżet"), value: tx(lang, "{amount} dziennie", { amount: "150 zł" }) },
    { label: tx(lang, "Start"), value: tx(lang, "11 stycznia 2027, bez daty końca") },
    { label: tx(lang, "Rynek"), value: tx(lang, "Cała Polska") },
    { label: tx(lang, "Grupa"), value: tx(lang, "18–34 lata, wszyscy") },
    { label: tx(lang, "Średni koszyk"), value: "640 zł" },
    { label: tx(lang, "Marża"), value: "22%" },
    { label: tx(lang, "Strona"), value: "https://sznurowka.pl" },
  ],
  domain: DOMAIN,
  aov: 640,
  margin: 0.22,
  budget: { kind: "daily", amount: 150 },
  start: "2027-01-11",
  end: null,
  cpa: 70,
  outcome: tx(lang, "Zamówienia"),
});

const brief = briefOf();

const truth: Scenario["truth"] = {
  geo: [{ id: "PL" }],
  ageMin: 18,
  ageMax: 34,
  gender: "all",
  interests: ["sneakers", "streetwear", "fashion", "video-fashion", "creator-unboxing"],
  cvr: 0.012,
  objectives: ["sales"],
  goals: ["conversions", "value"],
  event: "purchase",
  ctas: ["shop_now", "order_now"],
  special: [],
  bestCreatives: ["sn-unbox", "sn-legit"],
};

/** Nocne godziny 1:00–5:59 w każdy dzień tygodnia. */
const NIGHT = Array.from({ length: 7 }, (_, d) => [1, 2, 3, 4, 5].map((h) => d * 24 + h)).flat();
const BAD_TEXT =
  "Gwarantujemy szczęście albo zwrot pieniędzy!!! Oryginalne sneakersy, limitowane modele, wysyłka 24 h, płatność przy odbiorze. Sprawdź!";

const broken: Campaign = campaign({
  id: "c-fix",
  name: "Kampania TT",
  objective: "sales",
  adSets: [
    adSet({
      id: "s-fix-1",
      name: "Chłopaki 18-24 sneakers",
      start: "2027-01-11",
      conversionLocation: "website",
      performanceGoal: "link_clicks",
      pixel: false,
      event: "",
      budget: { kind: "daily", amount: 30 },
      audience: audience({ advantagePlus: false, ageMin: 18, ageMax: 24, gender: "male", interests: ["sneakers"] }),
      devices: "ios",
      dayparting: NIGHT,
      placements: { advantage: false, selected: ["tiktok", "pangle"] },
      ads: [
        ad({ id: "a-fix-1", name: "Kolekcja z YouTube", identity: page, format: "video", media: [lib("sn-yt")], primaryText: BAD_TEXT, cta: "learn_more", url: "https://sznurowka.pl", urlParams: "" }),
        ad({ id: "a-fix-2", name: "Intro z logo", identity: page, format: "video", media: [lib("sn-logo")], primaryText: "Limitowane modele. Wysyłka 24 h.", cta: "shop_now", url: "https://sznurowka.pl", urlParams: "" }),
      ],
    }),
  ],
});

const on = (c: Campaign) => c.adSets.filter((s) => s.on);
const live = (c: Campaign) => allAds(c).filter(({ ad: a, adSet: s }) => s.on && a.on);
const aspect = (m: Campaign["adSets"][number]["ads"][number]["media"][number]) => (m.kind === "upload" ? m.aspect : libraryAspect(m.id));
const NO_HOOK = new Set(["sn-logo", "sn-yt"]);

export function sznurowkaFix(lang?: Lang): Scenario {
  return {
    id: "tiktok-fix-sznurowka",
    platform: "tiktok",
    kind: "fix",
    title: tx(lang, "Sznurówka: napraw konto TikTok"),
    lead: tx(lang, "Sklep ze sneakersami płaci za TikToka i nie ma zamówień. Znajdź błędy freelancera."),
    minutes: 25,
    maxPoints: 100,
    ready: true,
    client: { name: "Sznurówka", industry: tx(lang, "Sklep z limitowanymi sneakersami"), page, about: tx(lang, "Sklep internetowy z limitowanymi i sprawdzonymi sneakersami, wysyłka w całej Polsce."), accounts: ["@sznurowka.pl"] },
    today: TODAY,
    brief: briefOf(lang),
    truth,
    creatives: ["sn-unbox", "sn-legit", "sn-yt", "sn-square", "sn-logo"],
    start: broken,
    reference: campaign({
      id: "c-fix",
      name: "Sznurówka | Sprzedaż | PL",
      objective: "sales",
      adSets: [
        adSet({
          id: "s-fix-1",
          name: "PL | 18–34 | automatyczne",
          start: "2027-01-11",
          budget: { kind: "daily", amount: 150 },
          audience: audience({ advantagePlus: true, ageMin: 18, ageMax: 34 }),
          ads: [
            ad({ id: "a-fix-1", name: "Unboxing | 9:16", identity: page, format: "video", media: [lib("sn-unbox")], primaryText: "Wyprzedały się w 4 minuty. Mamy ostatnie pary, każda sprawdzona. Wysyłka 24 h.", cta: "shop_now", url: "https://sznurowka.pl", urlParams: UTM_TT("sneakers_pl") }),
            ad({ id: "a-fix-2", name: "Legit check | 9:16", identity: page, format: "video", media: [lib("sn-legit")], primaryText: "Oryginał czy podróbka? Każdą parę sprawdzamy, zanim ją wyślemy.", cta: "shop_now", url: "https://sznurowka.pl", urlParams: UTM_TT("sneakers_pl") }),
          ],
        }),
      ],
    }),
    seeds: [
      {
        id: "vertical",
        label: tx(lang, "Poziomy film z YouTube (16:9) w kanale TikToka"),
        present: (c) => live(c).some(({ ad: a }) => a.media.some((m) => aspect(m) !== "9:16")),
        why: tx(lang, "Kanał TikToka jest pionowy. Poziomy film wyświetla się jako mały pasek na środku ekranu: od razu widać, że to reklama, i każdy przewija."),
        fix: tx(lang, "Wyłącz albo podmień reklamę na film 9:16 nagrany telefonem."),
        slide: SLIDE(8),
      },
      {
        id: "hook",
        label: tx(lang, "Film zaczyna się od logo (brak hooka)"),
        present: (c) => live(c).some(({ ad: a }) => a.media.some((m) => m.kind === "library" && NO_HOOK.has(m.id))),
        why: tx(lang, "Przez pierwsze 4 sekundy widać tylko animowane logo. Na TikToku o obejrzeniu decydują 2 pierwsze sekundy, a logo nikogo nie zatrzymuje."),
        fix: tx(lang, "Użyj filmu, który od pierwszej sekundy pokazuje buty albo emocję (unboxing, legit check)."),
        slide: SLIDE(8),
      },
      {
        id: "pangle",
        label: tx(lang, "TikTok Ad Network (dawniej Pangle) przy sprzedaży w sklepie"),
        present: (c) => on(c).some((s) => !s.placements.advantage && s.placements.selected.some((p) => p === "pangle" || p === "global_app_bundle")),
        why: tx(lang, "TikTok Ad Network (dawniej Pangle) to sieć aplikacji partnerskich: tanie wyświetlenia w grach i narzędziach, dużo przypadkowych kliknięć. Przy butach za 640 zł to przepalony budżet."),
        fix: tx(lang, "Odznacz TikTok Ad Network (zostaw TikTok) albo włącz automatyczne umiejscowienie."),
        slide: SLIDE(5),
      },
      {
        id: "narrow",
        label: tx(lang, "Za wąskie targetowanie (18–24, mężczyźni, „Sneakersy”, tylko iOS)"),
        // Ten sam próg co etykieta „Wąska” w panelu grupy odbiorców (poniżej 200 tys. osób).
        present: (c) => on(c).some((s) => !s.audience.advantagePlus && estimateAudience(s.audience).users * deviceShare(s.devices) < 200_000),
        why: tx(lang, "Grupa ma kilkanaście tysięcy osób. Na TikToku algorytm sam szuka kupujących po tym, co ludzie oglądają; wąska grupa to drogie wyświetlenia i szybkie zmęczenie kreacji. Do tego klient sprzedaje też kobietom i osobom do 34 lat."),
        fix: tx(lang, "Włącz automatyczne targetowanie albo poszerz grupę tak, żeby panel po prawej nie pokazywał „Wąska”: 18–34, wszyscy, wszystkie systemy (zainteresowanie „Sneakersy” może zostać)."),
        slide: SLIDE(6),
      },
      {
        id: "budget",
        label: tx(lang, "Budżet 30 zł poniżej minimum grupy reklam"),
        present: (c) => !c.campaignBudget && on(c).some((s) => !s.budget || (s.budget.kind === "daily" && s.budget.amount < 80)),
        why: tx(lang, "TikTok nie przyjmie grupy reklam z budżetem poniżej minimum. Klient zresztą daje 150 zł dziennie."),
        fix: tx(lang, "Ustaw budżet dzienny 150 zł (jedna grupa reklam)."),
        slide: SLIDE(7),
      },
      {
        id: "pixel",
        label: tx(lang, "Optymalizacja pod kliknięcia, bez piksela"),
        present: (c) => on(c).some((s) => !s.pixel || s.event !== "purchase" || !["conversions", "value"].includes(s.performanceGoal)),
        why: tx(lang, "Cel „Kliknięcie” przyprowadza ludzi, którzy klikają, a nie kupują. Bez piksela i zdarzenia „Zakup” system nie wie, kto kupił."),
        fix: tx(lang, "Cel optymalizacji: Konwersja, piksel TikTok klienta, zdarzenie „Zakup”."),
        slide: SLIDE(10),
      },
      {
        id: "utm",
        label: tx(lang, "Brak parametrów UTM"),
        present: (c) => live(c).some(({ ad: a }) => !a.urlParams.includes("utm_source=")),
        why: tx(lang, "Bez UTM-ów klient nie odróżni w Google Analytics ruchu z TikToka od innego."),
        fix: tx(lang, "Dodaj utm_source=tiktok, utm_medium i utm_campaign."),
        slide: SLIDE(10),
      },
      {
        id: "copy",
        label: tx(lang, "Tekst za długi i łamiący zasady („Gwarantujemy szczęście”)"),
        present: (c) => live(c).some(({ ad: a }) => a.primaryText.length > 100 || reviewAd(a, c, { brief, truth }).some((f) => f.level === "reject")),
        why: tx(lang, "Tekst reklamy na TikToku ma najwyżej 100 znaków, a „gwarantowane” efekty i krzyk („!!!”) łamią zasady reklamowe."),
        fix: tx(lang, "Napisz krótko (do 100 znaków), konkretnie o produkcie, bez obietnic i wykrzykników."),
        slide: SLIDE(11),
      },
      {
        id: "daypart",
        label: tx(lang, "Emisja tylko w nocy (1:00–6:00)"),
        present: (c) => on(c).some((s) => daypartFactor(s.dayparting).volume < 0.5),
        why: tx(lang, "Reklama wyświetlała się tylko w nocy: wtedy jest kilka procent ruchu, a ludzie przewijają przed snem i rzadko kupują. Cały budżet szedł w najgorsze godziny."),
        fix: tx(lang, "W „Dayparting” wybierz „Cały dzień”."),
        slide: SLIDE(7),
      },
    ],
  };
}
