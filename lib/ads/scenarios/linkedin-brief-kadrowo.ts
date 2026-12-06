/**
 * Brief LinkedIn (ok. 30 min): „Kadrowo”, wrocławskie oprogramowanie kadrowo-płacowe (SaaS B2B). Cel: zapisy na demo
 * formularzem generowania potencjalnych klientów. Uczy tego, co na LinkedIn najważniejsze: kierowania na stanowisko,
 * poziom w hierarchii i rozmiar firmy, wyłączania domyślnych przełączników (rozszerzenie grupy odbiorców, Sieć
 * odbiorców LinkedIn), krótkiego formularza i wiarygodnej kreacji (mem, stock i trend z TikToka przegrywają).
 * Warianty gracza: budżet całkowity.
 */
import { emptyCampaign } from "../draft";
import { zl } from "../format";
import { tx, type Lang } from "../i18n";
import type { LeadForm, LinkedInTargeting } from "../model";
import type { Scenario } from "../scenario-types";
import { ad, adSet, audience, campaign, lib, UTM_LI } from "./build";

const VARIANTS = [{ budget: 8400 }, { budget: 9450 }, { budget: 10500 }];

const DOMAIN = "kadrowo.pl";
const START = "2027-01-11";
const END = "2027-01-31";

export function kadrowoBrief(variant: number, lang?: Lang): Scenario {
  const v = VARIANTS[variant % VARIANTS.length];
  const page = "Kadrowo";
  const daily = Math.round(v.budget / 21);
  const form: LeadForm = {
    name: "Kadrowo | Demo | 01.2027",
    headline: "Umów 20-minutowe demo Kadrowo",
    details: "Pokażemy, jak zamknąć listę płac w jeden dzień. Odezwiemy się mailem z propozycją terminu.",
    fields: ["first_name", "last_name", "email", "company", "company_size"],
    questions: [],
    privacyUrl: `https://${DOMAIN}/polityka-prywatnosci`,
    thankYou: "Dziękujemy! W ciągu jednego dnia roboczego napiszemy na podany e-mail z propozycją terminu demo.",
    thankYouUrl: `https://${DOMAIN}/demo?${UTM_LI("demo_0127")}`,
  };
  const li: LinkedInTargeting = {
    functions: ["hr", "finance", "accounting"],
    seniorities: ["manager", "director", "cxo", "owner"],
    titles: [],
    industries: [],
    sizes: ["s51", "s201"],
    locationType: "recent_or_permanent",
    language: "pl",
  };
  return {
    id: "linkedin-brief-kadrowo",
    platform: "linkedin",
    kind: "brief",
    title: tx(lang, "Kadrowo: leady B2B na LinkedIn"),
    lead: tx(lang, "Program do kadr i płac szuka firm, które chcą demo. Do kogo w firmie mówić i jak zebrać kontakty bez przepalania drogich wyświetleń?"),
    minutes: 30,
    maxPoints: 100,
    ready: true,
    client: { name: "Kadrowo", industry: tx(lang, "Oprogramowanie kadrowo-płacowe (SaaS B2B)"), page, about: tx(lang, "Wrocławska firma, która robi program do kadr i płac w chmurze dla firm zatrudniających od 50 do 500 osób. Abonament od 900 zł miesięcznie.") },
    today: "2027-01-08",
    brief: {
      goal: "leads",
      paragraphs: [
        tx(lang, "Dzień dobry! Kadrowo to program do kadr i płac w chmurze. Najlepiej sprawdza się w firmach, które zatrudniają od 50 do 500 osób: mniejszym wystarcza biuro rachunkowe, większe mają własne systemy."),
        tx(lang, "O zakupie decyduje kierownik albo dyrektor działu kadr (HR) lub finansów, czasem główny księgowy, a w mniejszych firmach prezes albo właściciel. Szeregowi pracownicy i stażyści nie kupują, choć chętnie klikają."),
        tx(lang, "Chcemy zapisów na 20-minutowe demo. Formularz ma zostać w LinkedIn, bez przechodzenia na stronę. Handlowiec musi wiedzieć, z jakiej firmy jest osoba i ile osób ta firma zatrudnia, bo od tego zależy cena. Demo umawiamy mailem, telefonu nie potrzebujemy. Polityka prywatności: {url}.", { url: `https://${DOMAIN}/polityka-prywatnosci` }),
        tx(lang, "Budżet: {budget} na całą kampanię, od 11 do 31 stycznia. Sprzedajemy tylko w Polsce. W bibliotece są zrzuty ekranu programu, zdjęcie naszej klientki z cytatem, raport o zmianach w płacach, film demo, a do tego mem i film z TikToka od stażysty.", { budget: zl(v.budget) }),
      ],
      facts: [
        { label: tx(lang, "Cel"), value: tx(lang, "Zapisy na demo (formularz w LinkedIn)") },
        { label: tx(lang, "Budżet"), value: tx(lang, "{amount} na całość (ok. {daily} dziennie)", { amount: zl(v.budget), daily: zl(daily) }) },
        { label: tx(lang, "Termin"), value: tx(lang, "11–31 stycznia 2027") },
        { label: tx(lang, "Rynek"), value: tx(lang, "Polska") },
        { label: tx(lang, "Decydują"), value: tx(lang, "Kierownicy i dyrektorzy HR oraz finansów, główni księgowi, prezesi") },
        { label: tx(lang, "Firmy"), value: tx(lang, "51–500 pracowników") },
        { label: tx(lang, "Dane do formularza"), value: tx(lang, "Firma i jej wielkość; bez telefonu") },
        { label: tx(lang, "Wartość klienta"), value: tx(lang, "ok. {amount} rocznie", { amount: "7200 zł" }) },
        { label: tx(lang, "Koszt leada (cel)"), value: tx(lang, "do {amount}", { amount: "180 zł" }) },
      ],
      domain: DOMAIN,
      aov: 7200,
      margin: 0.7,
      budget: { kind: "lifetime", amount: v.budget },
      start: START,
      end: END,
      cpa: 180,
      outcome: tx(lang, "Podpisane umowy (szacunek)"),
    },
    truth: {
      geo: [{ id: "PL" }],
      ageMin: 25,
      ageMax: 65,
      gender: "all",
      interests: [],
      cvr: 0.012,
      objectives: ["leads"],
      goals: ["leads"],
      ctas: ["request_demo", "sign_up", "register", "learn_more"],
      special: [],
      bestCreatives: ["kd-quote", "kd-dashboard", "kd-demo"],
      li: {
        functions: ["hr", "finance", "accounting"],
        seniorities: ["manager", "director", "vp", "cxo", "owner", "partner"],
        sizes: ["s51", "s201"],
        titles: ["hr-director", "hr-manager", "hrbp", "cfo", "chief-accountant", "controller", "ceo", "owner"],
        formFields: ["company", "company_size"],
      },
    },
    creatives: ["kd-quote", "kd-dashboard", "kd-report", "kd-demo", "kd-stock", "kd-meme", "kd-tiktok"],
    start: emptyCampaign("c-start"),
    reference: campaign({
      id: "c-ref",
      name: "Kadrowo | Leady | Demo 01.2027",
      objective: "leads",
      bidStrategy: "max_delivery",
      adSets: [
        adSet({
          id: "s-ref",
          name: "PL | HR i finanse | 51–500",
          start: START,
          end: END,
          conversionLocation: "lead_form",
          performanceGoal: "leads",
          pixel: false,
          event: "",
          budget: { kind: "lifetime", amount: v.budget },
          audience: audience({}),
          placements: { advantage: false, selected: ["li_feed"] },
          linkedin: li,
          ads: [
            ad({
              id: "a-ref-1",
              name: "Klientka | cytat | 1:1",
              identity: page,
              media: [lib("kd-quote")],
              primaryText: "„Płace dla 180 osób zamykamy w jeden dzień zamiast trzech”. Zobacz, jak to robi dział kadr z Opola.",
              headline: "Umów 20-minutowe demo Kadrowo",
              cta: "request_demo",
              leadForm: form,
            }),
            ad({
              id: "a-ref-2",
              name: "Lista płac | 1,91:1",
              identity: page,
              media: [lib("kd-dashboard")],
              primaryText: "Lista płac na 120 osób w 15 minut, ze zmianami w przepisach na 2027. Pokażemy to na demo.",
              headline: "Kadry i płace w chmurze dla firm 50–500 osób",
              cta: "request_demo",
              leadForm: form,
            }),
          ],
        }),
      ],
    }),
  };
}
