/**
 * LinkedIn w symulatorze: atrybuty odbiorców (firma, doświadczenie zawodowe), wielkość grupy odbiorców,
 * trafność kierowania B2B i formularz generowania potencjalnych klientów.
 *
 * Nazwy atrybutów i wartości jak w polskim Menedżerze kampanii (pomoc LinkedIn, ?lang=pl, 12.2026).
 * Udziały (`share`) to przybliżenia dydaktyczne dla członków LinkedIn w Polsce, nie dane LinkedIn.
 */
import { usersIn } from "./geo";
import type { Ad, AdSet, LeadForm, LinkedInTargeting } from "./model";
import type { Truth } from "./scenario-types";

export type LiValue = { id: string; label: string; share: number };

/** Funkcja stanowiska pracy (26 funkcji LinkedIn). */
export const LI_FUNCTIONS: LiValue[] = [
  { id: "accounting", label: "Księgowość", share: 0.045 },
  { id: "admin", label: "Administracja", share: 0.05 },
  { id: "arts", label: "Sztuka i projektowanie", share: 0.03 },
  { id: "bizdev", label: "Rozwój biznesu", share: 0.06 },
  { id: "community", label: "Usługi społeczne", share: 0.01 },
  { id: "consulting", label: "Doradztwo", share: 0.03 },
  { id: "education", label: "Edukacja", share: 0.04 },
  { id: "engineering", label: "Inżynieria", share: 0.1 },
  { id: "entrepreneurship", label: "Przedsiębiorczość", share: 0.04 },
  { id: "finance", label: "Finanse", share: 0.055 },
  { id: "healthcare", label: "Opieka zdrowotna", share: 0.03 },
  { id: "hr", label: "Zasoby ludzkie", share: 0.04 },
  { id: "it", label: "Technologie informacyjne", share: 0.09 },
  { id: "legal", label: "Prawo", share: 0.02 },
  { id: "marketing", label: "Marketing", share: 0.05 },
  { id: "media", label: "Media i komunikacja", share: 0.02 },
  { id: "military", label: "Wojsko i ochrona", share: 0.01 },
  { id: "operations", label: "Operacje", share: 0.07 },
  { id: "product", label: "Zarządzanie produktem", share: 0.02 },
  { id: "projects", label: "Zarządzanie programami i projektami", share: 0.04 },
  { id: "purchasing", label: "Zakupy", share: 0.02 },
  { id: "quality", label: "Zapewnienie jakości", share: 0.025 },
  { id: "realestate", label: "Nieruchomości", share: 0.01 },
  { id: "research", label: "Badania", share: 0.02 },
  { id: "sales", label: "Sprzedaż", share: 0.085 },
  { id: "support", label: "Wsparcie klienta", share: 0.04 },
];

/** Poziom w hierarchii (10 poziomów LinkedIn). */
export const LI_SENIORITIES: LiValue[] = [
  { id: "unpaid", label: "Bez wynagrodzenia", share: 0.02 },
  { id: "training", label: "Szkolenie", share: 0.04 },
  { id: "entry", label: "Początkujący", share: 0.3 },
  { id: "senior", label: "Starszy specjalista", share: 0.27 },
  { id: "manager", label: "Kierownik", share: 0.14 },
  { id: "director", label: "Dyrektor", share: 0.05 },
  { id: "vp", label: "Wiceprezes", share: 0.012 },
  { id: "cxo", label: "Członek zarządu", share: 0.018 },
  { id: "partner", label: "Partner", share: 0.01 },
  { id: "owner", label: "Właściciel", share: 0.12 },
];

/** Rozmiar firmy (liczba pracowników). */
export const LI_SIZES: LiValue[] = [
  { id: "s1", label: "1 pracownik", share: 0.05 },
  { id: "s2", label: "2–10 pracowników", share: 0.12 },
  { id: "s11", label: "11–50 pracowników", share: 0.14 },
  { id: "s51", label: "51–200 pracowników", share: 0.14 },
  { id: "s201", label: "201–500 pracowników", share: 0.09 },
  { id: "s501", label: "501–1000 pracowników", share: 0.07 },
  { id: "s1001", label: "1001–5000 pracowników", share: 0.13 },
  { id: "s5001", label: "5001–10 000 pracowników", share: 0.07 },
  { id: "s10001", label: "Ponad 10 000 pracowników", share: 0.19 },
];

/** Branża firmy (wybrane branże z listy LinkedIn). */
export const LI_INDUSTRIES: LiValue[] = [
  { id: "software", label: "Tworzenie oprogramowania", share: 0.05 },
  { id: "itservices", label: "Usługi IT i doradztwo informatyczne", share: 0.07 },
  { id: "manufacturing", label: "Produkcja", share: 0.12 },
  { id: "retail", label: "Handel detaliczny", share: 0.07 },
  { id: "wholesale", label: "Handel hurtowy", share: 0.04 },
  { id: "construction", label: "Budownictwo", share: 0.05 },
  { id: "logistics", label: "Transport, logistyka i magazynowanie", share: 0.05 },
  { id: "financial", label: "Usługi finansowe", share: 0.05 },
  { id: "banking", label: "Bankowość", share: 0.03 },
  { id: "insurance", label: "Ubezpieczenia", share: 0.015 },
  { id: "health", label: "Szpitale i opieka zdrowotna", share: 0.05 },
  { id: "education", label: "Edukacja", share: 0.05 },
  { id: "government", label: "Administracja publiczna", share: 0.04 },
  { id: "accounting", label: "Usługi księgowe", share: 0.02 },
  { id: "legal", label: "Usługi prawne", share: 0.015 },
  { id: "consulting", label: "Doradztwo biznesowe", share: 0.04 },
  { id: "advertising", label: "Usługi reklamowe", share: 0.02 },
  { id: "staffing", label: "Rekrutacja i zatrudnienie", share: 0.015 },
  { id: "realestate", label: "Nieruchomości", share: 0.02 },
  { id: "hospitality", label: "Hotelarstwo i gastronomia", share: 0.025 },
  { id: "energy", label: "Energetyka", share: 0.02 },
];

/** Stanowiska (wybrane; wyszukiwarka jak w panelu). `fn` = funkcja, do której należy stanowisko. */
export const LI_TITLES: (LiValue & { fn: string })[] = [
  { id: "hr-director", label: "Dyrektor HR", share: 0.002, fn: "hr" },
  { id: "hr-manager", label: "Kierownik działu kadr", share: 0.004, fn: "hr" },
  { id: "hrbp", label: "HR Business Partner", share: 0.004, fn: "hr" },
  { id: "payroll", label: "Specjalista ds. kadr i płac", share: 0.006, fn: "hr" },
  { id: "recruiter", label: "Rekruter", share: 0.008, fn: "hr" },
  { id: "cfo", label: "Dyrektor finansowy", share: 0.002, fn: "finance" },
  { id: "chief-accountant", label: "Główny księgowy", share: 0.004, fn: "accounting" },
  { id: "controller", label: "Kontroler finansowy", share: 0.003, fn: "finance" },
  { id: "accountant", label: "Księgowy", share: 0.012, fn: "accounting" },
  { id: "ceo", label: "Prezes zarządu", share: 0.004, fn: "entrepreneurship" },
  { id: "owner", label: "Właściciel firmy", share: 0.03, fn: "entrepreneurship" },
  { id: "office-manager", label: "Office manager", share: 0.006, fn: "admin" },
  { id: "developer", label: "Programista", share: 0.03, fn: "engineering" },
  { id: "cto", label: "Dyrektor ds. technologii", share: 0.002, fn: "engineering" },
  { id: "marketing-manager", label: "Kierownik marketingu", share: 0.004, fn: "marketing" },
  { id: "sales-manager", label: "Kierownik sprzedaży", share: 0.006, fn: "sales" },
  { id: "student", label: "Student", share: 0.04, fn: "education" },
];

/** Pola formularza z profilu LinkedIn (wypełniają się same). Imię, nazwisko i e-mail są domyślnie zaznaczone. */
export const LI_FORM_FIELDS: { id: string; label: string; group: "Kontakt" | "Praca" | "Firma"; cost: number }[] = [
  { id: "first_name", label: "Imię", group: "Kontakt", cost: 0 },
  { id: "last_name", label: "Nazwisko", group: "Kontakt", cost: 0 },
  { id: "email", label: "Adres e-mail", group: "Kontakt", cost: 0 },
  { id: "work_email", label: "Służbowy adres e-mail", group: "Kontakt", cost: 0.06 },
  { id: "phone", label: "Numer telefonu", group: "Kontakt", cost: 0.15 },
  { id: "city", label: "Miasto", group: "Kontakt", cost: 0.03 },
  { id: "title", label: "Stanowisko", group: "Praca", cost: 0.03 },
  { id: "seniority", label: "Poziom w hierarchii", group: "Praca", cost: 0.03 },
  { id: "function", label: "Funkcja stanowiska pracy", group: "Praca", cost: 0.03 },
  { id: "company", label: "Nazwa firmy", group: "Firma", cost: 0.03 },
  { id: "company_size", label: "Rozmiar firmy", group: "Firma", cost: 0.03 },
  { id: "industry", label: "Branża", group: "Firma", cost: 0.03 },
];

export const LI_DEFAULT_FIELDS = ["first_name", "last_name", "email"];
export const LI_MAX_FIELDS = 12;
export const LI_MAX_QUESTIONS = 3;

const byId = <T extends { id: string }>(list: T[]) => new Map(list.map((x) => [x.id, x]));
const FN = byId(LI_FUNCTIONS);
const SEN = byId(LI_SENIORITIES);
const SIZE = byId(LI_SIZES);
const IND = byId(LI_INDUSTRIES);
const TITLE = byId(LI_TITLES);

export const liFunction = (id: string) => FN.get(id);
export const liSeniority = (id: string) => SEN.get(id);
export const liSize = (id: string) => SIZE.get(id);
export const liIndustry = (id: string) => IND.get(id);
export const liTitle = (id: string) => TITLE.get(id);
export const liField = (id: string) => LI_FORM_FIELDS.find((f) => f.id === id);

export const EMPTY_LI: LinkedInTargeting = { functions: [], seniorities: [], titles: [], industries: [], sizes: [], locationType: "recent_or_permanent", language: "pl" };

/** Jaka część użytkowników platform (lib/ads/geo.ts, `users`) ma konto na LinkedIn. Polska: ok. 6,5 mln członków. */
export const LINKEDIN_SHARE = 0.27;
/** Minimalna grupa odbiorców LinkedIn: poniżej 300 osób panel nie zapisze grupy reklam. */
export const LI_MIN_AUDIENCE = 300;

const sum = (ids: string[], map: Map<string, LiValue>) => Math.min(1, ids.reduce((a, id) => a + (map.get(id)?.share ?? 0), 0));

/** Udział stanowisk (funkcje LUB stanowiska; stanowisko z wybranej funkcji nic nie dodaje). */
function jobShare(li: LinkedInTargeting): number {
  if (!li.functions.length && !li.titles.length) return 1;
  const extra = li.titles.filter((t) => !li.functions.includes(TITLE.get(t)?.fn ?? "")).reduce((a, t) => a + (TITLE.get(t)?.share ?? 0), 0);
  return Math.min(1, sum(li.functions, FN) + extra);
}

/**
 * Wielkość grupy odbiorców grupy reklam na LinkedIn. W obrębie atrybutu wartości łączą się przez LUB,
 * a atrybuty („Zawęź”) przez I. Rozszerzenie grupy odbiorców dokłada podobne osoby spoza wyboru.
 */
export function linkedinAudience(s: AdSet): number {
  const li = s.linkedin ?? EMPTY_LI;
  const geo = s.audience.locations.reduce((a, l) => a + usersIn(l), 0) * LINKEDIN_SHARE;
  const lang = li.language === "en" ? 0.3 : 0.75;
  const pick = (ids: string[], map: Map<string, LiValue>) => (ids.length ? sum(ids, map) : 1);
  const users = geo * lang * jobShare(li) * pick(li.seniorities, SEN) * pick(li.sizes, SIZE) * pick(li.industries, IND);
  return Math.round(s.audience.advantagePlus ? Math.min(geo * lang, users * 1.6) : users);
}

/** Precyzja jednego atrybutu: jaka część osób z wybranych wartości to klienci z briefu (brak wyboru = wszyscy). */
function precision(chosen: string[], wanted: string[] | undefined, map: Map<string, LiValue>, all: LiValue[]): number {
  if (!wanted?.length) return 1;
  const pool = chosen.length ? chosen : all.map((x) => x.id);
  const total = pool.reduce((a, id) => a + (map.get(id)?.share ?? 0), 0);
  const good = pool.filter((id) => wanted.includes(id)).reduce((a, id) => a + (map.get(id)?.share ?? 0), 0);
  return total > 0 ? good / total : 0;
}

/** Precyzja stanowisk: funkcje i stanowiska razem; stanowisko jest trafne, gdy pasuje do funkcji albo stanowisk z briefu. */
function jobPrecision(li: LinkedInTargeting, t: NonNullable<Truth["li"]>): number {
  if (!t.functions.length && !t.titles?.length) return 1;
  const okTitle = (id: string) => (t.titles ?? []).includes(id) || t.functions.includes(TITLE.get(id)?.fn ?? "");
  if (!li.functions.length && !li.titles.length) return precision([], t.functions, FN, LI_FUNCTIONS);
  let total = 0;
  let good = 0;
  for (const id of li.functions) {
    const share = FN.get(id)?.share ?? 0;
    total += share;
    if (t.functions.includes(id)) good += share;
  }
  for (const id of li.titles) {
    if (li.functions.includes(TITLE.get(id)?.fn ?? "")) continue;
    const share = TITLE.get(id)?.share ?? 0;
    total += share;
    if (okTitle(id)) good += share;
  }
  return total > 0 ? good / total : 0;
}

export type LiFit = { job: number; seniority: number; size: number; industry: number; all: number };

/** Precyzja kierowania B2B względem prawdy briefu (0..1 w każdym atrybucie, `all` = iloczyn). */
export function linkedinPrecision(s: AdSet, truth: Truth): LiFit | null {
  const t = truth.li;
  if (!t) return null;
  const li = s.linkedin ?? EMPTY_LI;
  const job = jobPrecision(li, t);
  // Stanowiska z briefu („Kierownik HR”) same mówią o poziomie, więc bez wybranego poziomu są tak samo trafne.
  const exactTitles = !li.functions.length && !li.seniorities.length && li.titles.length > 0 && li.titles.every((id) => (t.titles ?? []).includes(id));
  const seniority = exactTitles ? 1 : precision(li.seniorities, t.seniorities, SEN, LI_SENIORITIES);
  const size = precision(li.sizes, t.sizes, SIZE, LI_SIZES);
  const industry = precision(li.industries, t.industries, IND, LI_INDUSTRIES);
  return { job, seniority, size, industry, all: job * seniority * size * industry };
}

/** Zawężenie wynika z briefu: wszystkie wybrane atrybuty są trafne i żaden nie jest spoza briefu (np. przypadkowa branża). */
export function narrowedByBrief(s: AdSet, truth: Truth): boolean {
  const p = linkedinPrecision(s, truth);
  if (!p || !truth.li || !s.linkedin) return false;
  const extra = s.linkedin.industries.length > 0 && !truth.li.industries?.length;
  return !extra && Math.min(p.job, p.seniority, p.size, p.industry) >= 0.8;
}

/**
 * Mnożnik dopasowania odbiorców na LinkedIn: trafne stanowisko, poziom i rozmiar firmy dają premię (do 1,25),
 * reklama do wszystkich członków LinkedIn traci (ok. 0,5). Rozszerzenie grupy odbiorców rozmywa trafny wybór.
 */
export function linkedinTargetingFit(s: AdSet, truth: Truth): number {
  const p = linkedinPrecision(s, truth);
  if (!p) return 1;
  let f = 0.35 + 0.9 * Math.pow(p.all, 0.35);
  if (s.audience.advantagePlus && p.all > 0.3) f *= 0.85;
  return f;
}

/** Ile kosztuje formularz: każde pole ponad podstawowe i każde pytanie niestandardowe obniża odsetek wypełnień. */
export function formFactor(form: LeadForm | undefined): number {
  if (!form) return 1;
  let f = 1;
  for (const id of form.fields) f *= 1 - (liField(id)?.cost ?? 0.05);
  f *= Math.pow(0.9, form.questions.filter((q) => q.trim()).length);
  if (form.fields.length > 6) f *= Math.pow(0.95, form.fields.length - 6);
  return f;
}

/** Odsetek kliknięć, które kończą się wysłanym formularzem (LinkedIn: ok. 10–13% przy krótkim formularzu). */
export function linkedinLeadRate(ad: Ad): number {
  return 0.13 * formFactor(ad.leadForm);
}

/** Konwersja leadów w klientów: dłuższy formularz to mniej, ale odrobinę lepszych leadów. */
export function linkedinAdCvr(ad: Ad): number {
  return ad.leadForm ? Math.pow(formFactor(ad.leadForm), 0.7) : 1;
}

/** Pusty formularz z domyślnymi polami (imię, nazwisko, e-mail). */
export function emptyLeadForm(name: string): LeadForm {
  return { name, headline: "", details: "", fields: [...LI_DEFAULT_FIELDS], questions: [], privacyUrl: "", thankYou: "", thankYouUrl: "" };
}
