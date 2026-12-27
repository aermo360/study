/**
 * Napraw konto LinkedIn (ok. 20 min): „BiuroLiczy”, poznańskie biuro rachunkowe online dla małych spółek.
 * Agencja zostawiła domyślne ustawienia panelu i kampanię „na ruch”: cel Odwiedziny witryny, rozszerzenie grupy
 * odbiorców i Sieć odbiorców LinkedIn włączone, stażyści i początkujący w grupie, cały świat, bez Insight Tagu i UTM.
 */
import { within } from "../geo";
import { tx, type Lang } from "../i18n";
import type { Campaign, LinkedInTargeting } from "../model";
import { allAds } from "../model";
import { LI_NETWORK } from "../platforms/linkedin";
import type { Scenario } from "../scenario-types";
import { ad, adSet, audience, campaign, lib, UTM_LI } from "./build";

const page = "BiuroLiczy";
const DOMAIN = "biuroliczy.pl";
const URL = `https://${DOMAIN}/wycena`;
const START = "2027-01-11";
const END = "2027-01-24";
const JUNIOR = ["unpaid", "training", "entry"];
const SLIDE = (slide: number) => ({ deck: "pem-ppc", slide });

const briefOf = (lang?: Lang): Scenario["brief"] => ({
  goal: "leads",
  paragraphs: [
    tx(lang, "Prowadzimy księgowość online dla małych spółek z o.o. z całej Polski: od 2 do 50 pracowników. Za granicą nie obsługujemy firm. Klient wypełnia na stronie formularz „Wyceń księgowość”, a my oddzwaniamy z ofertą."),
    tx(lang, "O wyborze biura decyduje właściciel, prezes albo członek zarządu, czasem dyrektor finansowy. Księgowi na etacie i stażyści nie wybierają nam biura."),
    tx(lang, "Agencja ustawiła kampanię na LinkedIn: są tysiące kliknięć z całego świata, a zgłoszeń z formularza prawie nie ma. LinkedIn Insight Tag jest na stronie i mierzy wysłany formularz jako konwersję „Potencjalny klient”."),
    tx(lang, "Budżet: 300 zł dziennie, od 11 do 24 stycznia. Znajdźcie i poprawcie wszystko, co jest nie tak, i opublikujcie poprawioną kampanię."),
  ],
  facts: [
    { label: tx(lang, "Cel"), value: tx(lang, "Zgłoszenia z formularza „Wyceń księgowość” na stronie") },
    { label: tx(lang, "Budżet"), value: tx(lang, "{amount} dziennie", { amount: "300 zł" }) },
    { label: tx(lang, "Termin"), value: tx(lang, "11–24 stycznia 2027") },
    { label: tx(lang, "Rynek"), value: tx(lang, "Polska") },
    { label: tx(lang, "Decydują"), value: tx(lang, "Właściciele, prezesi, członkowie zarządu, dyrektorzy finansowi") },
    { label: tx(lang, "Firmy"), value: tx(lang, "2–50 pracowników") },
    { label: tx(lang, "Pomiar"), value: tx(lang, "Insight Tag, konwersja „Potencjalny klient”") },
    { label: tx(lang, "Wartość klienta"), value: tx(lang, "ok. {amount} rocznie", { amount: "6000 zł" }) },
    { label: tx(lang, "Strona"), value: URL },
  ],
  domain: DOMAIN,
  aov: 6000,
  margin: 0.5,
  budget: { kind: "daily", amount: 300 },
  start: START,
  end: END,
  cpa: 200,
  outcome: tx(lang, "Nowi klienci (szacunek)"),
});

const GOOD: LinkedInTargeting = {
  functions: ["entrepreneurship", "finance"],
  seniorities: ["owner", "cxo", "partner", "director"],
  titles: [],
  industries: [],
  sizes: ["s2", "s11"],
  locationType: "recent_or_permanent",
  language: "pl",
};

function broken(): Campaign {
  return campaign({
    id: "c-fix",
    name: "BiuroLiczy | LinkedIn | 01.2027",
    objective: "website_visits",
    bidStrategy: "max_delivery",
    adSets: [
      adSet({
        id: "s-fix",
        name: "Właściciele firm | 2–50",
        start: START,
        end: END,
        conversionLocation: "website",
        performanceGoal: "lp_clicks",
        pixel: false,
        event: "",
        budget: { kind: "daily", amount: 300 },
        audience: audience({ advantagePlus: true, locations: [{ id: "WORLD" }] }),
        placements: { advantage: false, selected: ["li_feed", LI_NETWORK] },
        linkedin: { ...GOOD, seniorities: ["owner", "cxo", "entry", "training", "unpaid"] },
        ads: [
          ad({
            id: "a-fix-1",
            name: "Kalkulator | 1,91:1",
            identity: page,
            media: [lib("bl-calc")],
            primaryText: "Ile kosztuje księgowość spółki z o.o.? Policz w minutę i dostań wycenę od księgowej, nie od bota.",
            headline: "Wyceń księgowość swojej spółki",
            cta: "get_quote",
            url: URL,
          }),
          ad({
            id: "a-fix-2",
            name: "Zespół | 1:1",
            identity: page,
            media: [lib("bl-team")],
            primaryText: "Ania i Marek prowadzą księgowość 140 spółek z całej Polski. Jedna osoba od Twojej firmy, odpowiedź w 24 h.",
            headline: "Księgowość online dla spółek z o.o.",
            cta: "learn_more",
            url: URL,
          }),
        ],
      }),
    ],
  });
}

function fixed(): Campaign {
  const c = broken();
  const s = c.adSets[0];
  return {
    ...c,
    objective: "conversions",
    adSets: [
      {
        ...s,
        performanceGoal: "conversions",
        pixel: true,
        event: "lead",
        audience: audience({ locations: [{ id: "PL" }] }),
        placements: { advantage: false, selected: ["li_feed"] },
        linkedin: GOOD,
        ads: s.ads.map((a) => ({ ...a, urlParams: UTM_LI("wycena_0127") })),
      },
    ],
  };
}

const on = (c: Campaign) => c.adSets.filter((s) => s.on);

export function biuroLiczyFix(lang?: Lang): Scenario {
  return {
    id: "linkedin-fix-biuroliczy",
    platform: "linkedin",
    kind: "fix",
    title: tx(lang, "Napraw konto: BiuroLiczy na LinkedIn"),
    lead: tx(lang, "Biuro rachunkowe płaci za kliknięcia z całego świata, a zgłoszeń nie ma. Znajdź 7 błędów w ustawieniach."),
    minutes: 20,
    maxPoints: 100,
    ready: true,
    client: { name: "BiuroLiczy", industry: tx(lang, "Biuro rachunkowe online"), page, about: tx(lang, "Poznańskie biuro rachunkowe online dla małych spółek z o.o. z całej Polski.") },
    today: "2027-01-08",
    brief: briefOf(lang),
    truth: {
      geo: [{ id: "PL" }],
      ageMin: 25,
      ageMax: 65,
      gender: "all",
      interests: [],
      cvr: 0.02,
      leadsPerCustomer: 8,
      objectives: ["conversions"],
      goals: ["conversions"],
      event: "lead",
      ctas: ["get_quote", "learn_more", "request_demo"],
      special: [],
      bestCreatives: ["bl-calc", "bl-team"],
      li: { functions: ["entrepreneurship", "finance"], seniorities: ["owner", "cxo", "partner", "director", "vp"], sizes: ["s2", "s11"], titles: ["owner", "ceo", "cfo"] },
    },
    creatives: ["bl-calc", "bl-team", "bl-guide", "bl-stock"],
    start: broken(),
    reference: fixed(),
    seeds: [
      {
        id: "objective",
        slide: SLIDE(118),
        label: tx(lang, "Cel „Odwiedziny witryny” zamiast „Konwersje w witrynie”"),
        present: (c) => c.objective !== "conversions",
        why: tx(lang, "Przy celu Odwiedziny witryny LinkedIn szuka ludzi, którzy klikają. Klikających jest dużo, ale formularza nie wysyłają. Klient chce zgłoszeń, a nie ruchu."),
        fix: tx(lang, "Zmień cel kampanii na „Konwersje w witrynie”, a cel optymalizacji na „Konwersje w witrynie”."),
      },
      {
        id: "insight",
        slide: SLIDE(118),
        label: tx(lang, "Brak konwersji z Insight Tagu"),
        present: (c) => on(c).some((s) => !s.pixel || s.event !== "lead"),
        why: tx(lang, "Insight Tag jest na stronie, ale grupa reklam nie ma wybranej konwersji. LinkedIn nie wie, kto wysłał formularz, więc nie ma czego szukać, a raport nie pokaże zgłoszeń."),
        fix: tx(lang, "W grupie reklam wybierz konwersję z LinkedIn Insight Tag: „Potencjalny klient”."),
      },
      {
        id: "world",
        slide: SLIDE(116),
        label: tx(lang, "Lokalizacja: cały świat, choć biuro obsługuje tylko Polskę"),
        present: (c) => on(c).some((s) => s.audience.locations.some((l) => !within(l.id, "PL"))),
        why: tx(lang, "Biuro obsługuje tylko polskie spółki. Właściciele firm z całego świata klikają, ale nie mogą zostać klientami: to stąd tysiące kliknięć bez zgłoszeń."),
        fix: tx(lang, "W lokalizacji zostaw tylko „Polska”."),
      },
      {
        id: "junior",
        slide: SLIDE(116),
        label: tx(lang, "Poziomy „Początkujący”, „Szkolenie” i „Bez wynagrodzenia” w grupie odbiorców"),
        // Skasowanie całego kierowania to nie naprawa: reklama idzie wtedy do wszystkich, także do początkujących.
        present: (c) => on(c).some((s) => (s.linkedin?.seniorities ?? []).some((x) => JUNIOR.includes(x)) || !(s.linkedin?.seniorities.length || s.linkedin?.titles.length)),
        why: tx(lang, "Początkujący, stażyści i wolontariusze to duża część członków LinkedIn. Chętnie klikają, ale nie wybierają biura rachunkowego dla firmy. Płacisz za nich tyle samo co za prezesów."),
        fix: tx(lang, "W „Poziomie w hierarchii” zostaw tylko Właściciel, Członek zarządu, Partner i Dyrektor."),
      },
      {
        id: "expansion",
        slide: SLIDE(119),
        label: tx(lang, "Włączone rozszerzenie grupy odbiorców"),
        present: (c) => on(c).some((s) => s.audience.advantagePlus),
        why: tx(lang, "Rozszerzenie grupy odbiorców jest domyślnie włączone. LinkedIn dokłada wtedy „podobne” osoby spoza wybranych atrybutów, czyli rozmywa precyzyjne kierowanie na decydentów."),
        fix: tx(lang, "Odznacz „Włącz rozszerzenie grupy odbiorców”."),
      },
      {
        id: "network",
        slide: SLIDE(119),
        label: tx(lang, "Włączona Sieć odbiorców LinkedIn"),
        present: (c) => on(c).some((s) => s.placements.selected.includes(LI_NETWORK)),
        why: tx(lang, "Sieć odbiorców LinkedIn wyświetla reklamę w aplikacjach i na stronach partnerów. Kliknięcia są tańsze, ale często przypadkowe, a formularza nikt potem nie wysyła."),
        fix: tx(lang, "W umiejscowieniach odznacz „Sieć odbiorców LinkedIn”."),
      },
      {
        id: "utm",
        slide: SLIDE(117),
        label: tx(lang, "Brak parametrów UTM w reklamach"),
        present: (c) => allAds(c).some(({ ad: a }) => a.on && !!a.url && !(a.urlParams.includes("utm_source=") && a.urlParams.includes("utm_campaign="))),
        why: tx(lang, "Bez UTM wejścia z LinkedIna w Google Analytics wyglądają jak zwykłe odesłania ze strony linkedin.com: nie da się ich porównać z innymi kampaniami."),
        fix: tx(lang, "W reklamach dodaj parametry: utm_source=linkedin, utm_medium=paid_social, utm_campaign=…"),
      },
    ],
  };
}
