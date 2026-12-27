/**
 * Google Ads, kampania w sieci wyszukiwania: stan interfejsu z 2025–2026 (zrzuty referencyjne są po angielsku).
 * Polskie etykiety biorą nazwy z oficjalnego polskiego interfejsu Google Ads tam, gdzie je znamy
 * („Wynik jakości”, „Siła reklamy”, „Wyszukiwane hasła”, „Wykluczające słowa kluczowe”, typy dopasowania).
 * Nazwy oznaczone w CHANGELOG 0.39.0 jako DO POTWIERDZENIA poprawiamy tylko w tym pliku (i w components/ads/google).
 *
 * Mapowanie na wspólny model: zestaw reklam = grupa reklam (słowa kluczowe w `AdSet.keywords`, domyślna maks. stawka CPC
 * w `AdSet.bidAmount`), reklama = elastyczna reklama w wyszukiwarce (`Ad.rsa`, strona docelowa w `Ad.url`).
 * Budżet jest zawsze budżetem dziennym kampanii (`campaignBudget: true`), a cała reszta ustawień kampanii
 * (sieci, lokalizacje, języki, daty, zasoby, wykluczenia) jest w `Campaign.google`.
 * Ten moduł trafia do przeglądarki: nie importuj tu scenariuszy.
 */
import { liveIssues } from "../live-issues";
import { hasAnyUtm } from "../utm";
import { geoOf } from "../geo";
import { coverage, parseKeyword, tokens } from "../keywords";
import type { Ad, AdSet, Campaign, GoogleSettings, Issue, Rsa } from "../model";
import { isLive } from "../model";
import { tx, type Lang } from "../i18n";
import type { GoalDef, ObjectiveDef, Option, PlatformDef } from "./types";

const goal = (id: string, label: string, help: string): GoalDef => ({ id, label, help, result: "conversion" });

const searchOnly = (goals: GoalDef[]): ObjectiveDef["locations"] => [{ id: "search", label: "Sieć wyszukiwania", help: "", goals }];

/** Cele w oknie „Nowa kampania”. Każdy pozwala utworzyć kampanię w sieci wyszukiwania. */
const objectives: ObjectiveDef[] = [
  {
    id: "sales",
    label: "Sprzedaż",
    help: "Zwiększ sprzedaż online, w aplikacji, telefonicznie lub w sklepie.",
    goodFor: ["Zakupy w sklepie internetowym", "Wartość zamówień"],
    hiddenLocation: true,
    locations: searchOnly([goal("conversions", "Konwersje", "")]),
  },
  {
    id: "leads",
    label: "Potencjalni klienci",
    help: "Zachęć klientów do wykonania działania i zdobądź potencjalnych klientów oraz inne konwersje.",
    goodFor: ["Telefony", "Formularze kontaktowe", "Zapytania o wycenę"],
    hiddenLocation: true,
    locations: searchOnly([goal("conversions", "Konwersje", "")]),
  },
  {
    id: "traffic",
    label: "Ruch w witrynie",
    help: "Zachęć odpowiednie osoby do odwiedzenia Twojej witryny.",
    goodFor: ["Odwiedziny strony", "Blog, treści"],
    hiddenLocation: true,
    locations: searchOnly([goal("clicks", "Kliknięcia", "")]),
  },
  {
    id: "none",
    label: "Utwórz kampanię bez wskazówek dotyczących celu",
    help: "Najpierw wybierz typ kampanii, a potem ustawienia. Google nie podpowie, co jest ważne dla Twojego celu.",
    goodFor: ["Doświadczeni reklamodawcy"],
    hiddenLocation: true,
    locations: searchOnly([goal("clicks", "Kliknięcia", "")]),
  },
];

/** Typy kampanii w kreatorze; w symulatorze działa tylko „Sieć wyszukiwania”. */
export const CAMPAIGN_TYPES: { id: string; label: string; help: string; ready: boolean }[] = [
  { id: "search", label: "Sieć wyszukiwania", help: "Reklamy tekstowe w wynikach wyszukiwania Google", ready: true },
  { id: "pmax", label: "Performance Max", help: "Wszystkie kanały Google w jednej kampanii", ready: false },
  { id: "demand_gen", label: "Generowanie popytu", help: "YouTube, Discover, Gmail", ready: false },
  { id: "display", label: "Sieć reklamowa", help: "Banery na stronach partnerów", ready: false },
  { id: "shopping", label: "Zakupy", help: "Produkty z Merchant Center", ready: false },
  { id: "video", label: "Wideo", help: "Reklamy na YouTube", ready: false },
];

/** „Na czym chcesz się skupić?” (strategie ustalania stawek w kampanii w sieci wyszukiwania). */
export const FOCUS: { id: GoogleSettings["focus"]; label: string; strategy: string; help: string; target: string | null }[] = [
  {
    id: "conversions",
    label: "Konwersje",
    strategy: "Maksymalizacja liczby konwersji",
    help: "Google ustala stawkę w każdej aukcji tak, żeby zdobyć jak najwięcej konwersji w ramach budżetu. Działa tylko wtedy, gdy konto mierzy konwersje.",
    target: "Ustaw docelowy koszt działania (opcjonalnie)",
  },
  {
    id: "conversion_value",
    label: "Wartość konwersji",
    strategy: "Maksymalizacja wartości konwersji",
    help: "Google szuka konwersji o największej wartości (np. droższych zamówień). Wymaga przekazywania wartości konwersji.",
    target: "Ustaw docelowy zwrot z nakładów na reklamę (opcjonalnie)",
  },
  {
    id: "clicks",
    label: "Kliknięcia",
    strategy: "Maksymalizacja liczby kliknięć",
    help: "Jak najwięcej kliknięć w ramach budżetu, bez względu na to, czy ktoś zadzwoni lub kupi.",
    target: null,
  },
  {
    id: "impression_share",
    label: "Udział w wyświetleniach",
    strategy: "Docelowy udział w wyświetleniach",
    help: "Reklama ma się wyświetlać w jak największej części wyszukiwań. Dobre do kampanii na nazwę marki, drogie przy usługach.",
    target: "Docelowy udział w wyświetleniach (%)",
  },
];

/** Działania powodujące konwersję na koncie (cele konwersji kampanii). */
export const CONVERSION_GOALS: Option[] = [
  { id: "phone_call", label: "Połączenia telefoniczne", help: "Połączenia z reklam (zasób „Połączenie”) i kliknięcia numeru na stronie." },
  { id: "submit_lead_form", label: "Przesłanie formularza potencjalnego klienta", help: "Wysłany formularz kontaktowy lub wyceny na stronie." },
  { id: "purchase", label: "Zakup", help: "Zamówienie w sklepie internetowym." },
  { id: "contact", label: "Kontakt", help: "Kliknięcie w e-mail, czat lub WhatsApp na stronie." },
  { id: "page_view", label: "Wyświetlenie strony", help: "Wejście na wybraną podstronę. To nie jest wynik biznesowy." },
];

export const LANGUAGES: Option[] = [
  { id: "pl", label: "polski" },
  { id: "en", label: "angielski" },
  { id: "uk", label: "ukraiński" },
  { id: "de", label: "niemiecki" },
  { id: "all", label: "Wszystkie języki" },
];

/** Segmenty odbiorców (do obserwacji albo kierowania). */
export const AUDIENCES: Option[] = [
  { id: "home_owners", label: "Właściciele domów", help: "Segment zainteresowań: dom i ogród" },
  { id: "new_movers", label: "Osoby, które niedawno się przeprowadziły", help: "Zdarzenia z życia" },
  { id: "home_improvement", label: "Remont i wyposażenie domu", help: "Segment na rynku" },
  { id: "appliances", label: "Sprzęt AGD", help: "Segment na rynku" },
  { id: "site_visitors", label: "Użytkownicy witryny", help: "Twoje dane: osoby, które odwiedziły stronę" },
];

/** Nagłówki rozszerzeń informacji (zasób „Rozszerzenie informacji”). */
export const SNIPPET_HEADERS = ["Usługi", "Marki", "Typy", "Modele", "Dzielnice", "Udogodnienia", "Kursy"];

export const DAYS = ["pon.", "wt.", "śr.", "czw.", "pt.", "sob.", "niedz."];

export const LIMITS = { headline: 30, description: 90, path: 15, sitelink: 25, sitelinkLine: 35, callout: 25, snippet: 25, headlines: 15, descriptions: 4 };

/** Kampania w sieci wyszukiwania po wybraniu celu i typu: wartości domyślne jak w kreatorze Google. */
export function defaultGoogleSettings(start: string): GoogleSettings {
  return {
    focus: "conversions",
    target: null,
    maxCpc: null,
    conversionGoals: [],
    // Google domyślnie zaznacza obie sieci i opcję „obecność lub zainteresowanie”: to klasyczne pułapki.
    searchPartners: true,
    display: true,
    locations: [{ id: "PL" }],
    locationMode: "interest",
    languages: ["pl"],
    audiences: [],
    audienceMode: "observation",
    schedule: null,
    start,
    end: null,
    autoTagging: true,
    trackingTemplate: "",
    urlSuffix: "",
    aiMax: false,
    negatives: [],
    sitelinks: [],
    callouts: [],
    snippet: null,
    phone: "",
  };
}

export function emptyRsa(): Rsa {
  return { headlines: [0, 1, 2].map(() => ({ text: "", pin: null })), descriptions: [0, 1].map(() => ({ text: "", pin: null })), path1: "", path2: "" };
}

export function emptySearchAd(id: string, name = "Elastyczna reklama w wyszukiwarce"): Ad {
  return { id, name, on: true, identity: "", format: "single", media: [], primaryText: "", headline: "", description: "", cta: "", url: "", urlParams: "", rsa: emptyRsa() };
}

export function emptyAdGroup(id: string, start: string, ad: Ad, name = "Grupa reklam 1"): AdSet {
  return {
    id,
    name,
    on: true,
    conversionLocation: "search",
    performanceGoal: "conversions",
    pixel: false,
    event: "",
    budget: null,
    bidAmount: null,
    start,
    end: null,
    audience: { advantagePlus: false, locations: [], ageMin: 18, ageMax: 65, gender: "all", interests: [] },
    placements: { advantage: false, selected: [] },
    ads: [ad],
    keywords: [],
  };
}

export function createGoogleCampaign(objective: string, start: string, ids: { campaign: string; adSet: string; ad: string }): Campaign {
  const o = objectives.find((x) => x.id === objective);
  return {
    id: ids.campaign,
    name: `Sieć wyszukiwania - ${o && o.id !== "none" ? o.label : "Kampania"} - 1`,
    on: true,
    objective,
    specialCategories: [],
    campaignBudget: true,
    budget: { kind: "daily", amount: 0 },
    bidStrategy: objective === "traffic" ? "clicks" : "conversions",
    adSets: [emptyAdGroup(ids.adSet, start, emptySearchAd(ids.ad))],
    google: { ...defaultGoogleSettings(start), focus: objective === "traffic" || objective === "none" ? "clicks" : "conversions" },
  };
}

// ── Siła reklamy ───────────────────────────────────────────────────────────────

export type StrengthLevel = "incomplete" | "poor" | "average" | "good" | "excellent";

export const STRENGTH_LABEL: Record<StrengthLevel, string> = {
  incomplete: "Niekompletna",
  poor: "Słaba",
  average: "Przeciętna",
  good: "Dobra",
  excellent: "Doskonała",
};

export type AdStrength = { level: StrengthLevel; score: number; tips: string[] };

const filled = (list: { text: string }[]) => list.map((x) => x.text.trim()).filter(Boolean);

/** Powtórzone teksty (bez wielkości liter i polskich znaków). */
export function duplicates(list: { text: string }[]): string[] {
  const seen = new Map<string, number>();
  for (const t of filled(list)) seen.set(tokens(t).join(" "), (seen.get(tokens(t).join(" ")) ?? 0) + 1);
  return filled(list).filter((t) => (seen.get(tokens(t).join(" ")) ?? 0) > 1);
}

/** Czy wszystkie wypełnione nagłówki są przypięte (Google nie ma wtedy czego testować). */
export function allPinned(rsa: Rsa): boolean {
  const h = rsa.headlines.filter((x) => x.text.trim());
  return h.length > 0 && h.every((x) => x.pin !== null);
}

/** Ile słów kluczowych grupy (ich wyrazów) ma odpowiednik w którymś nagłówku: 0..1. */
export function keywordInHeadlines(rsa: Rsa, keywords: string[]): number {
  const kws = keywords.map(parseKeyword).filter((k): k is NonNullable<typeof k> => !!k);
  if (kws.length === 0) return 0;
  const heads = filled(rsa.headlines);
  return kws.filter((k) => heads.some((h) => coverage(k.text, h) >= 0.99)).length / kws.length;
}

/**
 * „Siła reklamy”: liczba i unikalność nagłówków oraz tekstów, słowa kluczowe w nagłówkach, przypinanie.
 * Uproszczony odpowiednik oceny Google (sama siła reklamy nie wpływa na aukcję, ale mówi, czy Google ma z czego składać).
 */
export function adStrength(rsa: Rsa | undefined, keywords: string[], lang?: Lang): AdStrength {
  if (!rsa) return { level: "incomplete", score: 0, tips: [tx(lang, "Dodaj nagłówki i teksty reklamy.")] };
  const heads = filled(rsa.headlines);
  const descs = filled(rsa.descriptions);
  if (heads.length < 3 || descs.length < 2) return { level: "incomplete", score: 0, tips: [tx(lang, "Dodaj co najmniej 3 nagłówki i 2 teksty reklamy.")] };
  const dupH = duplicates(rsa.headlines).length;
  const dupD = duplicates(rsa.descriptions).length;
  const unique = heads.length - Math.max(0, dupH - (dupH > 0 ? 1 : 0));
  const kw = keywordInHeadlines(rsa, keywords);
  const pinned = rsa.headlines.filter((x) => x.text.trim() && x.pin !== null).length;
  const tips: string[] = [];
  let score = 0;
  score += Math.min(1, (unique - 3) / 7) * 0.35;
  if (unique < 10) tips.push(tx(lang, "Dodaj więcej nagłówków (masz {n} unikalnych, zalecane 10–15).", { n: unique }));
  score += Math.min(1, (descs.length - 1) / 3) * 0.15;
  if (descs.length < 4) tips.push(tx(lang, "Dodaj więcej tekstów reklamy (do 4)."));
  score += kw * 0.3;
  if (kw < 0.5) tips.push(tx(lang, "Uwzględnij słowa kluczowe w nagłówkach."));
  if (dupH + dupD === 0) score += 0.1;
  else tips.push(tx(lang, "Nagłówki i teksty muszą się od siebie różnić."));
  const pinShare = heads.length ? pinned / heads.length : 0;
  score += (pinShare <= 0.2 ? 1 : pinShare >= 0.99 ? 0 : 0.5) * 0.1;
  if (pinShare > 0.2) tips.push(tx(lang, "Ogranicz przypinanie: przypięte nagłówki zmniejszają liczbę kombinacji."));
  const long = heads.filter((h) => h.length >= 20).length;
  if (long < 3) tips.push(tx(lang, "Wykorzystaj miejsce: kilka nagłówków powinno mieć ponad 20 znaków."));
  const level: StrengthLevel = score >= 0.85 ? "excellent" : score >= 0.65 ? "good" : score >= 0.4 ? "average" : "poor";
  return { level, score, tips };
}

// ── Walidacja ──────────────────────────────────────────────────────────────────

function validUrl(u: string): boolean {
  try {
    const url = new URL(u);
    return (url.protocol === "https:" || url.protocol === "http:") && url.hostname.includes(".");
  } catch {
    return false;
  }
}

function validate(c: Campaign, today: string, lang?: Lang): Issue[] {
  const out: Issue[] = [];
  const err = (path: string, message: string) => out.push({ level: "error", path, message });
  const warn = (path: string, message: string) => out.push({ level: "warning", path, message });
  const g = c.google;

  if (!c.name.trim()) err("name", tx(lang, "Wpisz nazwę kampanii."));
  if (!objectives.some((o) => o.id === c.objective)) err("objective", tx(lang, "Wybierz cel kampanii."));
  if (!g) {
    err("google", tx(lang, "To nie jest kampania w sieci wyszukiwania."));
    return out;
  }

  // Stawki
  if ((g.focus === "conversions" || g.focus === "conversion_value") && g.conversionGoals.length === 0) {
    err("google.conversionGoals", tx(lang, "Ta strategia wymaga celów konwersji. Wybierz działania, które mają być liczone jako konwersje."));
  }
  if (g.focus === "conversion_value" && !g.conversionGoals.includes("purchase")) {
    warn("google.conversionGoals", tx(lang, "Wartość konwersji ma sens, gdy konwersje mają różną wartość (np. zakupy)."));
  }
  if (g.target !== null && !(g.target > 0)) err("google.target", tx(lang, "Wartość docelowa musi być większa od zera."));
  if (g.focus === "impression_share" && g.target !== null && g.target > 100) err("google.target", tx(lang, "Udział w wyświetleniach może wynosić najwyżej 100%."));
  if (g.maxCpc !== null && !(g.maxCpc >= 0.1)) err("google.maxCpc", tx(lang, "Limit stawki CPC musi wynosić co najmniej 0,10 zł."));

  // Ustawienia kampanii
  if (g.locations.length === 0) err("google.locations", tx(lang, "Wybierz co najmniej jedną lokalizację."));
  for (const l of g.locations) if (!geoOf(l.id)) err("google.locations", tx(lang, "Nieznana lokalizacja."));
  if (g.languages.length === 0) err("google.languages", tx(lang, "Wybierz co najmniej jeden język."));
  if (g.audienceMode === "targeting" && g.audiences.length > 0) warn("google.audiences", tx(lang, "Kierowanie na segmenty zawęża zasięg w sieci wyszukiwania. Zwykle wystarczy obserwacja."));
  if (g.schedule && (g.schedule.days.length === 0 || g.schedule.from >= g.schedule.to)) err("google.schedule", tx(lang, "Harmonogram nie obejmuje żadnej godziny."));
  if (g.start < today) err("google.start", tx(lang, "Data rozpoczęcia jest w przeszłości."));
  if (g.end && g.end < g.start) err("google.end", tx(lang, "Data zakończenia jest wcześniejsza niż data rozpoczęcia."));
  if (g.end && g.end < today) err("google.end", tx(lang, "Data zakończenia jest w przeszłości."));
  if (g.trackingTemplate && !g.trackingTemplate.includes("{lpurl}")) err("google.trackingTemplate", tx(lang, "Szablon śledzenia musi zawierać {lpurl}."));
  if (g.urlSuffix && /^[?&]/.test(g.urlSuffix)) err("google.urlSuffix", tx(lang, "Sufiks końcowego URL wpisz bez „?” na początku."));
  if (!g.autoTagging && !hasAnyUtm("", g.urlSuffix)) warn("google.urlSuffix", tx(lang, "Automatyczne tagowanie jest wyłączone i brak parametrów UTM: Google Analytics nie odróżni ruchu z reklam."));

  // Zasoby
  g.sitelinks.forEach((s, i) => {
    const p = `google.sitelinks.${i}`;
    if (!s.text.trim()) err(p, tx(lang, "Wpisz tekst linku do podstrony."));
    if (s.text.length > LIMITS.sitelink) err(p, tx(lang, "Tekst linku do podstrony może mieć najwyżej {n} znaków.", { n: LIMITS.sitelink }));
    if (s.line1.length > LIMITS.sitelinkLine || s.line2.length > LIMITS.sitelinkLine) err(p, tx(lang, "Wiersz opisu może mieć najwyżej {n} znaków.", { n: LIMITS.sitelinkLine }));
    if (!validUrl(s.url)) err(p, tx(lang, "Link do podstrony ma nieprawidłowy adres URL."));
  });
  if (g.sitelinks.length > 0 && g.sitelinks.length < 2) warn("google.sitelinks", tx(lang, "Linki do podstron wyświetlają się, gdy są co najmniej 2."));
  g.callouts.forEach((t, i) => {
    if (t.length > LIMITS.callout) err(`google.callouts.${i}`, tx(lang, "Objaśnienie może mieć najwyżej {n} znaków.", { n: LIMITS.callout }));
  });
  if (g.snippet) {
    if (!SNIPPET_HEADERS.includes(g.snippet.header)) err("google.snippet", tx(lang, "Wybierz nagłówek rozszerzenia informacji."));
    if (g.snippet.values.filter((v) => v.trim()).length < 3) err("google.snippet", tx(lang, "Rozszerzenie informacji wymaga co najmniej 3 wartości."));
    if (g.snippet.values.some((v) => v.length > LIMITS.snippet)) err("google.snippet", tx(lang, "Wartość rozszerzenia informacji może mieć najwyżej {n} znaków.", { n: LIMITS.snippet }));
  }
  if (g.phone && !/^\+?[\d\s-]{9,15}$/.test(g.phone.trim())) err("google.phone", tx(lang, "Numer telefonu jest nieprawidłowy."));
  if (g.sitelinks.length === 0 && g.callouts.length === 0 && !g.phone) warn("google.sitelinks", tx(lang, "Kampania nie ma zasobów: reklama zajmie mniej miejsca i będzie miała niższy ranking."));

  const negatives = g.negatives.map(parseKeyword);
  if (negatives.some((k) => !k)) err("google.negatives", tx(lang, "Nieprawidłowe wykluczające słowo kluczowe."));

  // Budżet
  if (!c.budget || !(c.budget.amount > 0)) err("budget", tx(lang, "Wpisz średni budżet dzienny."));
  else {
    const bid = g.maxCpc ?? (g.focus === "conversions" && g.target ? g.target / 8 : null);
    if (bid && c.budget.amount < bid * 10) warn("budget", tx(lang, "Budżet {amount} zł wystarczy na kilka kliknięć dziennie przy tej stawce. Reklama będzie się wyświetlać tylko przez część dnia.", { amount: c.budget.amount }));
  }

  // Grupy reklam
  if (c.adSets.length === 0) err("adSets", tx(lang, "Dodaj co najmniej jedną grupę reklam."));
  else if (!isLive(c)) err("adSets", tx(lang, "Nic się nie wyświetli: włącz kampanię, co najmniej jedną grupę reklam i reklamę w niej."));
  // Sieci, „zainteresowanie” i same dopasowania przybliżone bez wykluczeń to pułapki, przed którymi Google NIE ostrzega
  // (oznacza je nawet jako „zalecane”), więc walidacja też milczy: wyłapuje je dopiero ocena.
  c.adSets.forEach((s, i) => {
    const p = `adSets.${i}`;
    if (!s.name.trim()) err(`${p}.name`, tx(lang, "Wpisz nazwę grupy reklam."));
    const kws = s.keywords ?? [];
    if (kws.length === 0) err(`${p}.keywords`, tx(lang, "Dodaj słowa kluczowe do grupy reklam."));
    if (kws.some((k) => !parseKeyword(k))) err(`${p}.keywords`, tx(lang, "Nieprawidłowe słowo kluczowe."));
    if (kws.some((k) => (parseKeyword(k)?.text.split(" ").length ?? 0) > 10)) err(`${p}.keywords`, tx(lang, "Słowo kluczowe może mieć najwyżej 10 wyrazów."));
    if (s.bidAmount !== null && !(s.bidAmount >= 0.1)) err(`${p}.bidAmount`, tx(lang, "Domyślna maks. stawka CPC musi wynosić co najmniej 0,10 zł."));
    if (s.ads.length === 0) err(`${p}.ads`, tx(lang, "Grupa reklam musi mieć co najmniej jedną reklamę."));
    s.ads.forEach((ad, j) => validateAd(ad, kws, `${p}.ads.${j}`, err, warn, lang));
  });
  return out;
}

function validateAd(ad: Ad, keywords: string[], q: string, err: (p: string, m: string) => void, warn: (p: string, m: string) => void, lang?: Lang): void {
  const rsa = ad.rsa;
  if (!rsa) return err(q, tx(lang, "Reklama nie jest elastyczną reklamą w wyszukiwarce."));
  if (!ad.url.trim()) err(`${q}.url`, tx(lang, "Wpisz końcowy URL."));
  else if (!validUrl(ad.url)) err(`${q}.url`, tx(lang, "Końcowy URL jest nieprawidłowy."));
  const heads = rsa.headlines.filter((h) => h.text.trim());
  const descs = rsa.descriptions.filter((d) => d.text.trim());
  if (heads.length < 3) err(`${q}.headlines`, tx(lang, "Dodaj co najmniej 3 nagłówki."));
  if (descs.length < 2) err(`${q}.descriptions`, tx(lang, "Dodaj co najmniej 2 teksty reklamy."));
  rsa.headlines.forEach((h, k) => {
    if (h.text.length > LIMITS.headline) err(`${q}.headlines.${k}`, tx(lang, "Nagłówek może mieć najwyżej {n} znaków.", { n: LIMITS.headline }));
  });
  rsa.descriptions.forEach((d, k) => {
    if (d.text.length > LIMITS.description) err(`${q}.descriptions.${k}`, tx(lang, "Tekst reklamy może mieć najwyżej {n} znaków.", { n: LIMITS.description }));
  });
  if (rsa.path1.length > LIMITS.path || rsa.path2.length > LIMITS.path) err(`${q}.path`, tx(lang, "Ścieżka może mieć najwyżej {n} znaków.", { n: LIMITS.path }));
  if (rsa.path2 && !rsa.path1) err(`${q}.path`, tx(lang, "Najpierw wypełnij pierwszą część ścieżki."));
  if ([...heads, ...descs].some((x) => /!.*!|!!/.test(x.text))) err(`${q}.headlines`, tx(lang, "Wykrzyknik może wystąpić najwyżej raz i nie w nagłówku (zasady redakcyjne Google)."));
  else if (heads.some((h) => h.text.includes("!"))) err(`${q}.headlines`, tx(lang, "Nagłówek nie może zawierać wykrzyknika (zasady redakcyjne Google)."));
  if (heads.some((h) => { const l = h.text.replace(/[^\p{L}]/gu, ""); return l.length > 6 && l === l.toUpperCase(); })) err(`${q}.headlines`, tx(lang, "Nadmierne użycie wielkich liter (zasady redakcyjne Google)."));
  const dups = duplicates(rsa.headlines);
  if (dups.length) warn(`${q}.headlines`, tx(lang, "Powtórzony nagłówek: „{text}”. Google pokaże mniej różnych kombinacji.", { text: dups[0] }));
  if (allPinned(rsa)) warn(`${q}.headlines`, tx(lang, "Wszystkie nagłówki są przypięte: Google nie może testować kombinacji."));
  if (keywords.length > 0 && heads.length >= 3 && keywordInHeadlines(rsa, keywords) === 0) warn(`${q}.headlines`, tx(lang, "Żaden nagłówek nie zawiera słowa kluczowego z grupy reklam."));
}

export const googlePlatform: PlatformDef = {
  id: "google",
  name: "Google Ads",
  levels: { campaign: "Kampania", adSet: "Grupa reklam", adSets: "Grupy reklam", ad: "Reklama", ads: "Reklamy" },
  objectives,
  placements: [],
  ctas: [],
  bidStrategies: FOCUS.map((f) => ({ id: f.id, label: f.strategy, help: f.help })),
  specialCategories: [],
  events: CONVERSION_GOALS,
  limits: { primaryText: LIMITS.description, headline: LIMITS.headline, description: LIMITS.description },
  // Pola dla silnika feedu; wyszukiwarka ma własny silnik (lib/ads/search.ts).
  bench: { cpm: 0, ctr: 0.05, learningEvents: 30, minDaily: 1 },
  terms: {
    autoAudience: "segmenty odbiorców w trybie obserwacji",
    autoPlacements: "tylko sieć wyszukiwania",
    verticalPlaces: "wynikach wyszukiwania",
    pixel: "tag Google",
    purchase: "Zakup",
    utmSource: "google",
  },
  slides: {
    objective: { deck: "rec-2", slide: 18 },
    conversions: { deck: "rec-2", slide: 41 },
    matching: { deck: "rec-2", slide: 30 },
    structure: { deck: "rec-2", slide: 17 },
    rsa_keyword: { deck: "rec-2", slide: 32 },
    rsa_unique: { deck: "rec-2", slide: 33 },
    rsa_pins: { deck: "rec-2", slide: 32 },
    assets: { deck: "rec-2", slide: 34 },
    location: { deck: "rec-2", slide: 18 },
    networks: { deck: "rec-2", slide: 15 },
    budget: { deck: "rec-2", slide: 36 },
    url: { deck: "paid-ads", slide: 32 },
    quality: { deck: "rec-2", slide: 25 },
  },
  validate: (c, today, _aspectOf, lang) => liveIssues(c, validate(c, today, lang)),
};
