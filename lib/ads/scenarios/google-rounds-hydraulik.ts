/**
 * Rundy optymalizacji Google Ads: „Szybki Kran” we Wrocławiu. Kampania już działa, ale słowa są w dopasowaniu
 * przybliżonym bez wykluczeń. Po 3 dniach student widzi raport wyszukiwanych haseł i co rundę decyduje:
 * wykluczenia, nowe słowa (ścisłe), budżet, docelowy CPA.
 */
import { tx, type Lang } from "../i18n";
import type { Decision } from "../model";
import { cityForms } from "./cities";
import type { Scenario } from "../scenario-types";
import { hydraulikBrief, PLUMBER_NEGATIVES } from "./google-brief-hydraulik";
import { adGroup, rsaAd, searchCampaign } from "./google-build";

const START = "2027-01-04";

export function hydraulikRounds(lang?: Lang): Scenario {
  const base = hydraulikBrief(0, lang);
  const wroclaw = cityForms(lang, "PL-WRO", { nom: "Wrocław", gen: "Wrocławia", loc: "we Wrocławiu" }).nom;
  const url = (p: string) => `https://szybkikran.pl${p}`;
  const running = searchCampaign({
    id: "c-gr",
    name: "Szybki Kran | Search | Wrocław",
    objective: "leads",
    budget: 120,
    google: {
      start: START,
      focus: "conversions",
      conversionGoals: ["phone_call", "submit_lead_form"],
      searchPartners: false,
      display: false,
      locations: [{ id: "PL-WRO" }],
      locationMode: "presence",
      negatives: [],
      sitelinks: base.reference.google!.sitelinks,
      callouts: base.reference.google!.callouts,
      phone: base.reference.google!.phone,
    },
    adSets: [
      adGroup({
        id: "g-gr-1",
        name: "Hydraulik",
        start: START,
        keywords: ["hydraulik", "pogotowie hydrauliczne", "udrażnianie", "bateria"],
        ads: [
          rsaAd({
            id: "a-gr-1",
            url: url("/pogotowie-hydrauliczne"),
            path1: "pogotowie",
            headlines: ["Hydraulik Wrocław 24h", "Pogotowie hydrauliczne", "Udrażnianie rur", "Wymiana baterii", "Dojazd do 60 minut", "Awaria? Dzwoń całą dobę", "Cennik podany przed pracą", "Gwarancja 12 miesięcy"],
            descriptions: ["Pogotowie hydrauliczne we Wrocławiu. Dojazd do 60 minut, także w nocy.", "Udrażnianie rur i wymiana baterii. Cena podana z góry, gwarancja 12 miesięcy."],
          }),
        ],
      }),
    ],
  });

  const ideal: Decision[] = [
    ...[...PLUMBER_NEGATIVES, "warszawa"].map((text): Decision => ({ day: 4, kind: "negative", target: "c-gr", text })),
    { day: 4, kind: "keyword", target: "g-gr-1", text: "[hydraulik wrocław]" },
  ];

  return {
    ...base,
    id: "google-rounds-hydraulik",
    kind: "rounds",
    title: tx(lang, "Szybki Kran: raport wyszukiwanych haseł (rundy)"),
    lead: tx(lang, "Kampania działa od 3 dni i przepala budżet. Co rundę przejrzyj wyszukiwane hasła, dodaj wykluczenia i popraw stawki."),
    minutes: 25,
    today: START,
    brief: {
      ...base.brief,
      budget: { kind: "daily", amount: 120 },
      start: START,
      paragraphs: [
        tx(lang, "Kampania „Szybki Kran” działa od poniedziałku. Telefon dzwoni, ale coraz częściej ktoś pyta o pracę albo o to, jak samemu udrożnić odpływ."),
        tx(lang, "Co 3 dni dostajesz nowe dane. Sprawdź raport „Wyszukiwane hasła”: co przynosi telefony, a co tylko kosztuje? Zmiany działają od następnego dnia."),
        tx(lang, "Budżet: 120 zł dziennie. Klient nie chce wydawać więcej, dopóki koszt zlecenia nie spadnie."),
      ],
      facts: [
        { label: tx(lang, "Cel"), value: tx(lang, "Telefony i formularze (zlecenia)") },
        { label: tx(lang, "Obszar"), value: tx(lang, "{city} (miasto)", { city: wroclaw }) },
        { label: tx(lang, "Budżet"), value: tx(lang, "{amount} dziennie", { amount: "120 zł" }) },
        { label: tx(lang, "Średnie zlecenie"), value: "380 zł" },
        { label: tx(lang, "Marża"), value: "50%" },
        { label: tx(lang, "Strona"), value: "https://szybkikran.pl" },
      ],
    },
    start: running,
    reference: running,
    // Styczeń: dużo ludzi szuka pracy i porad „zrób to sam”, więc śmieciowych zapytań jest dwa razy więcej niż w briefie.
    search: { ...base.search!, queries: base.search!.queries.map((q) => (["job", "free", "diy", "shop"].includes(q.intent) ? { ...q, volume: q.volume * 2 } : q)) },
    rounds: {
      firstDay: 3,
      lastDay: 12,
      step: 3,
      ideal,
      lessons: [
        tx(lang, "Dopasowanie przybliżone bez wykluczeń łapie zapytania o pracę, zarobki, kursy i „jak samemu”. Każde z nich kosztuje, a nie da zlecenia."),
        tx(lang, "Wykluczenia dodawaj z raportu wyszukiwanych haseł: najlepiej całe wyrażenia („jak samemu”) albo pojedyncze słowa (praca, kurs)."),
        tx(lang, "Zapytania, które dają telefony, dodaj jako słowa w dopasowaniu ścisłym: wtedy wygrywają aukcję zamiast słowa przybliżonego."),
        tx(lang, "Budżetu nie zwiększaj, dopóki kampania płaci za śmieciowe zapytania: najpierw porządek, potem skala."),
      ],
    },
  };
}
