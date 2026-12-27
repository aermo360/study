/**
 * TikTok Ads Manager: stan interfejsu z 2025–2026 (zrzuty referencyjne są po angielsku), sprawdzony z pomocą TikToka 12.2026.
 * Polskie etykiety to nasze tłumaczenia angielskich nazw: TikTok ma polską wersję panelu, ale prowadzący nie ma konta,
 * więc nazwy są DO POTWIERDZENIA (lista w CHANGELOG 0.38.0). Gdy się potwierdzą albo zmienią, poprawiamy tylko ten plik.
 *
 * Mapowanie na wspólny model: zestaw reklam = grupa reklam, lokalizacja konwersji = lokalizacja optymalizacji,
 * cel skuteczności = cel optymalizacji, Advantage+ odbiorców = automatyczne targetowanie,
 * umiejscowienia Advantage+ = automatyczne umiejscowienie, budżet kampanii Advantage+ = optymalizacja budżetu kampanii (CBO).
 */
import { liveIssues } from "../live-issues";
import { hasAnyUtm } from "../utm";
import { geoOf, usersIn, within } from "../geo";
import { tx, type Lang } from "../i18n";
import type { Aspect, Campaign, Issue } from "../model";
import { allAds, scheduleDays, isLive } from "../model";
import type { GoalDef, LocationDef, ObjectiveDef, PlatformDef } from "./types";

const conversions: GoalDef = {
  id: "conversions",
  label: "Konwersja",
  help: "System pokazuje reklamę osobom, które najpewniej wykonają wybrane zdarzenie (np. ukończą płatność). Wymaga piksela TikTok.",
  result: "conversion",
  needsPixel: true,
};
const value: GoalDef = {
  id: "value",
  label: "Wartość",
  help: "System szuka osób, które wydadzą najwięcej (optymalizacja pod wartość, VBO). Wymaga piksela przekazującego wartość zamówienia.",
  result: "value",
  needsPixel: true,
};
const lpv: GoalDef = {
  id: "lpv",
  label: "Wyświetlenie strony docelowej",
  help: "Osoby, które klikną i poczekają, aż strona się załaduje. To wciąż nie są zakupy.",
  result: "lpv",
};
const clicks: GoalDef = {
  id: "link_clicks",
  label: "Kliknięcie",
  help: "Najtańsze kliknięcia. System przyprowadzi ludzi, którzy dużo klikają, niekoniecznie kupują.",
  result: "link_click",
};
const reach: GoalDef = { id: "reach", label: "Zasięg", help: "Jak najwięcej różnych osób zobaczy reklamę.", result: "reach" };
const views6s: GoalDef = {
  id: "views_6s",
  label: "Wyświetlenia przez 6 sekund (skupione wyświetlenie)",
  help: "Osoby, które obejrzą co najmniej 6 sekund filmu bez przerwy albo wejdą z nim w interakcję. Rozliczenie za skupione wyświetlenie (CPV).",
  result: "thruplay",
};
const views15s: GoalDef = {
  id: "views_15s",
  label: "Wyświetlenia przez 15 sekund",
  help: "Osoby, które obejrzą co najmniej 15 sekund filmu. Droższe, ale widz poznaje większą część historii.",
  result: "thruplay",
};
const follows: GoalDef = { id: "follows", label: "Obserwujący", help: "Osoby, które zaczną obserwować konto marki.", result: "engagement" };
const profileVisits: GoalDef = { id: "profile_visits", label: "Wizyty w profilu", help: "Osoby, które wejdą na profil marki.", result: "engagement" };
const leadsForm: GoalDef = {
  id: "leads",
  label: "Kontakty",
  help: "Formularz błyskawiczny otwiera się w aplikacji, bez wychodzenia na stronę.",
  result: "lead",
};
const installs: GoalDef = { id: "installs", label: "Instalacja aplikacji", help: "Wymaga aplikacji w sklepie.", result: "install" };

const loc = (id: string, label: string, help: string, goals: GoalDef[]): LocationDef => ({ id, label, help, goals });

const objectives: ObjectiveDef[] = [
  {
    id: "reach",
    label: "Zasięg",
    help: "Pokaż reklamę jak największej liczbie osób. Grupa: Świadomość.",
    goodFor: ["Zasięg", "Rozpoznawalność marki", "Premiera produktu"],
    hiddenLocation: true,
    locations: [loc("none", "", "", [reach])],
  },
  {
    id: "traffic",
    label: "Ruch",
    help: "Kieruj ludzi na stronę internetową albo do aplikacji. Grupa: Rozważanie.",
    goodFor: ["Kliknięcia", "Wyświetlenia strony docelowej"],
    locations: [loc("website", "Witryna", "Kieruj ruch do witryny.", [lpv, clicks])],
  },
  {
    id: "video_views",
    label: "Wyświetlenia wideo",
    help: "Zdobądź jak najwięcej obejrzeń filmu. Grupa: Rozważanie.",
    goodFor: ["Wyświetlenia filmu", "Zaangażowanie w treść"],
    hiddenLocation: true,
    locations: [loc("none", "", "", [views6s, views15s])],
  },
  {
    id: "community",
    label: "Interakcje z kontem",
    help: "Zdobądź obserwujących i wizyty w profilu konta TikTok. Grupa: Rozważanie.",
    goodFor: ["Obserwujący", "Wizyty w profilu"],
    locations: [loc("tiktok_account", "Konto TikTok", "Wynik dzieje się na profilu marki.", [follows, profileVisits])],
  },
  {
    id: "leads",
    label: "Generowanie kontaktów",
    help: "Zbieraj kontakty przez formularz błyskawiczny albo formularz na stronie. Grupa: Konwersja.",
    goodFor: ["Formularze kontaktowe", "Zapisy"],
    locations: [
      loc("instant_form", "Formularz błyskawiczny", "Formularz w aplikacji TikTok.", [leadsForm]),
      loc("website", "Witryna", "Formularz na Twojej stronie (zdarzenie piksela).", [conversions, lpv]),
    ],
  },
  {
    id: "sales",
    label: "Sprzedaż",
    help: "Zachęć do zakupu w sklepie internetowym (dawniej „Konwersje w witrynie”). Grupa: Konwersja.",
    goodFor: ["Zakupy w witrynie", "Wartość zamówień", "Konwersje"],
    locations: [
      loc("website", "Witryna", "Sprzedaż w Twojej witrynie.", [conversions, value, lpv, clicks]),
      loc("app", "Aplikacja", "Sprzedaż w aplikacji mobilnej.", [installs]),
    ],
  },
];

/**
 * Umiejscowienia: kanał TikToka (Dla Ciebie, pionowy pełny ekran), Global App Bundle (CapCut i inne aplikacje
 * ByteDance) i TikTok Ad Network (dawniej Pangle, sieć aplikacji partnerskich). Kreacja nie-pionowa w kanale TikToka
 * dostaje pasy. Sieć i Global App Bundle nie działają przy kierowaniu na UE (w Polsce realnie zostaje sam TikTok);
 * symulator ich nie blokuje, żeby dało się pokazać, czemu ruch z aplikacji partnerskich jest słaby.
 */
export const TIKTOK_PLACEMENTS: PlatformDef["placements"] = [
  { id: "tiktok", label: "TikTok", group: "TikTok", aspects: { "9:16": 1, "4:5": 0.55, "1:1": 0.45, "16:9": 0.3, "1.91:1": 0.25 } },
  { id: "global_app_bundle", label: "Global App Bundle", group: "Global App Bundle", aspects: { "9:16": 0.9, "4:5": 0.6, "1:1": 0.6, "16:9": 0.5, "1.91:1": 0.45 } },
  { id: "pangle", label: "TikTok Ad Network (dawniej Pangle)", group: "TikTok Ad Network", aspects: { "9:16": 0.8, "4:5": 0.75, "1:1": 0.8, "16:9": 0.8, "1.91:1": 0.75 } },
];

export const PLACEMENT_HELP: Record<string, string> = {
  tiktok: "Kanał Dla Ciebie, pełny ekran w pionie. Tu ludzie oglądają i kupują.",
  global_app_bundle: "Aplikacje partnerskie, np. CapCut. Niedostępne przy kierowaniu na kraje UE, m.in. Polskę.",
  pangle: "Sieć aplikacji partnerskich (gry, narzędzia). Tanie wyświetlenia, dużo przypadkowych kliknięć. Niedostępne przy kierowaniu na kraje UE, m.in. Polskę.",
};

/** Lista umiejscowień, w których reklama faktycznie się wyświetli. */
export function activeTikTokPlacements(p: { advantage: boolean; selected: string[] }): string[] {
  return p.advantage ? TIKTOK_PLACEMENTS.map((x) => x.id) : p.selected;
}

const ctas = [
  { id: "shop_now", label: "Kup teraz" },
  { id: "order_now", label: "Zamów teraz" },
  { id: "learn_more", label: "Dowiedz się więcej" },
  { id: "sign_up", label: "Zarejestruj się" },
  { id: "book_now", label: "Zarezerwuj" },
  { id: "contact_us", label: "Skontaktuj się z nami" },
  { id: "download", label: "Pobierz" },
  { id: "apply_now", label: "Aplikuj teraz" },
  { id: "watch_now", label: "Obejrzyj teraz" },
  { id: "get_quote", label: "Uzyskaj wycenę" },
];

const bidStrategies = [
  { id: "highest_volume", label: "Maksymalne dostarczanie", help: "Wydaj cały budżet i zdobądź jak najwięcej wyników. Bez kontroli kosztu pojedynczego wyniku." },
  { id: "cost_cap", label: "Limit kosztów", help: "Średni koszt wyniku ma się trzymać kwoty, którą podasz. Za niska kwota = budżet nie zostanie wydany." },
  { id: "bid_cap", label: "Limit stawki", help: "Maksymalna stawka w każdej aukcji. Dla zaawansowanych." },
  { id: "highest_value", label: "Najwyższa wartość", help: "Tylko przy celu optymalizacji „Wartość”: jak największa wartość zamówień." },
  { id: "roas_goal", label: "Minimalny ROAS", help: "Tylko przy celu „Wartość”: utrzymaj zwrot z wydatków na reklamę co najmniej na podanym poziomie." },
];

const specialCategories = [
  { id: "financial", label: "Kredyty", help: "Kredyty, pożyczki, karty kredytowe." },
  { id: "employment", label: "Zatrudnienie", help: "Oferty pracy, staże, agencje pracy." },
  { id: "housing", label: "Mieszkalnictwo", help: "Sprzedaż i wynajem nieruchomości." },
];

/** Zdarzenia piksela TikTok (ten sam identyfikator co w Meta, inna nazwa). Od 2025 „Complete Payment” to „Purchase”, a „Submit Form” to „Lead”. */
const events = [
  { id: "purchase", label: "Zakup" },
  { id: "add_to_cart", label: "Dodanie do koszyka" },
  { id: "initiate_checkout", label: "Rozpoczęcie płatności" },
  { id: "lead", label: "Lead (potencjalny klient)" },
  { id: "complete_registration", label: "Ukończona rejestracja" },
  { id: "view_content", label: "Wyświetlenie treści" },
];

/** Tekst reklamy: 1–100 znaków (twardy limit w panelu). Nagłówka i opisu TikTok nie ma. */
const LIMITS = { primaryText: 100, headline: 0, description: 0 };
/**
 * Minimalne budżety (założenie: 20 USD na grupę i 50 USD na kampanię dziennie, przeliczone na złote i zaokrąglone).
 * DO POTWIERDZENIA na koncie w PLN.
 */
export const TIKTOK_MIN_DAILY = 80;
export const TIKTOK_MIN_CAMPAIGN_DAILY = 200;

/** Godziny emisji: pełny tydzień. */
export const ALL_HOURS = Array.from({ length: 168 }, (_, i) => i);

function validUrl(u: string): boolean {
  try {
    const url = new URL(u);
    return (url.protocol === "https:" || url.protocol === "http:") && url.hostname.includes(".");
  } catch {
    return false;
  }
}

/** Kraje UE z listy lokalizacji symulatora (reklamy dla 13–17 lat bez personalizacji, bez TikTok Ad Network). */
const EU = ["PL", "DE", "CZ"];

function validate(c: Campaign, today: string, aspectOf: (mediaId: string) => Aspect | undefined, lang?: Lang): Issue[] {
  const out: Issue[] = [];
  const err = (path: string, message: string) => out.push({ level: "error", path, message });
  const warn = (path: string, message: string) => out.push({ level: "warning", path, message });

  if (!c.name.trim()) err("name", tx(lang, "Nazwij kampanię."));
  const objective = objectives.find((o) => o.id === c.objective);
  if (!objective) err("objective", tx(lang, "Wybierz cel reklamowy."));
  if (c.campaignBudget) {
    if (!c.budget || !(c.budget.amount > 0)) err("budget", tx(lang, "Podaj budżet kampanii (optymalizacja budżetu kampanii jest włączona)."));
    else if (c.budget.kind === "daily" && c.budget.amount < TIKTOK_MIN_CAMPAIGN_DAILY) err("budget", tx(lang, "Dzienny budżet kampanii musi wynosić co najmniej {min} zł.", { min: TIKTOK_MIN_CAMPAIGN_DAILY }));
  }
  if (c.adSets.length === 0) err("adSets", tx(lang, "Kampania musi mieć co najmniej jedną grupę reklam."));
  else if (!isLive(c)) err("adSets", tx(lang, "Nic się nie wyświetli: włącz kampanię, co najmniej jedną grupę reklam i reklamę w niej."));
  const special = c.specialCategories.length > 0;

  c.adSets.forEach((s, i) => {
    const p = `adSets.${i}`;
    if (!s.name.trim()) err(`${p}.name`, tx(lang, "Nazwij grupę reklam."));
    const location = objective?.locations.find((l) => l.id === s.conversionLocation);
    if (objective && !location) err(`${p}.conversionLocation`, tx(lang, "Wybierz lokalizację optymalizacji."));
    const goal = location?.goals.find((g) => g.id === s.performanceGoal);
    if (location && !goal) err(`${p}.performanceGoal`, tx(lang, "Wybierz cel optymalizacji."));
    if (goal?.needsPixel && !s.pixel) err(`${p}.pixel`, tx(lang, "Wybierz piksel TikTok, żeby optymalizować pod konwersje."));
    if (goal?.needsPixel && s.pixel && !s.event) err(`${p}.event`, tx(lang, "Wybierz zdarzenie optymalizacji."));
    if (location?.id === "app") err(`${p}.conversionLocation`, tx(lang, "To konto nie ma połączonej aplikacji."));
    if ((c.bidStrategy === "highest_value" || c.bidStrategy === "roas_goal") && s.performanceGoal !== "value") {
      err(`${p}.bidStrategy`, tx(lang, "Ta strategia działa tylko z celem optymalizacji „Wartość”."));
    }
    if ((c.bidStrategy === "cost_cap" || c.bidStrategy === "bid_cap" || c.bidStrategy === "roas_goal") && !(s.bidAmount && s.bidAmount > 0)) {
      err(`${p}.bidAmount`, tx(lang, "Podaj kwotę dla wybranej strategii stawek."));
    }

    if (!c.campaignBudget) {
      if (!s.budget || !(s.budget.amount > 0)) err(`${p}.budget`, tx(lang, "Podaj budżet grupy reklam."));
      else if (s.budget.kind === "daily" && s.budget.amount < TIKTOK_MIN_DAILY) err(`${p}.budget`, tx(lang, "Dzienny budżet grupy reklam musi wynosić co najmniej {min} zł.", { min: TIKTOK_MIN_DAILY }));
    }
    const budget = c.campaignBudget ? c.budget : s.budget;
    if (budget?.kind === "lifetime" && !s.end) err(`${p}.end`, tx(lang, "Przy budżecie całkowitym ustaw datę zakończenia."));
    if (s.start < today) err(`${p}.start`, tx(lang, "Data rozpoczęcia jest w przeszłości."));
    if (s.end && s.end < s.start) err(`${p}.end`, tx(lang, "Data zakończenia jest wcześniejsza niż data rozpoczęcia."));
    if (s.end && s.end < today) err(`${p}.end`, tx(lang, "Data zakończenia jest w przeszłości."));
    const days = scheduleDays(s.start, s.end);
    const min = c.campaignBudget ? TIKTOK_MIN_CAMPAIGN_DAILY : TIKTOK_MIN_DAILY;
    if (budget?.kind === "lifetime" && days && budget.amount / days < min) {
      err(c.campaignBudget ? "budget" : `${p}.budget`, tx(lang, "Budżet całkowity musi dawać co najmniej {min} zł dziennie.", { min }));
    }
    if (s.dayparting && s.dayparting.length === 0) err(`${p}.dayparting`, tx(lang, "Zaznacz godziny emisji albo wybierz „Cały dzień”."));
    else if (s.dayparting && s.dayparting.length < 42) warn(`${p}.dayparting`, tx(lang, "Reklama wyświetla się mniej niż 6 godzin dziennie: budżet będzie wydawany drożej."));

    const a = s.audience;
    if (a.locations.length === 0) err(`${p}.audience.locations`, tx(lang, "Dodaj co najmniej jedną lokalizację."));
    for (const l of a.locations) if (!geoOf(l.id)) err(`${p}.audience.locations`, tx(lang, "Nieznana lokalizacja."));
    if (a.ageMin < 13 || a.ageMax > 65 || a.ageMin > a.ageMax) err(`${p}.audience.age`, tx(lang, "Nieprawidłowy przedział wieku."));
    if (special) {
      if (a.ageMin !== 18 || a.ageMax !== 65) err(`${p}.audience.age`, tx(lang, "W kategorii reklam specjalnych wiek musi obejmować 18–55+."));
      if (a.gender !== "all") err(`${p}.audience.gender`, tx(lang, "W kategorii reklam specjalnych nie można wybrać płci."));
    } else if (a.ageMin < 18 && a.locations.some((l) => EU.some((x) => within(l.id, x)))) {
      warn(`${p}.audience.age`, tx(lang, "W UE TikTok nie pokazuje osobom 13–17 reklam spersonalizowanych, a gdy są w grupie, wyłącza m.in. zainteresowania i zachowania. Zacznij od 18 lat."));
    } else if (a.ageMin < 18) {
      warn(`${p}.audience.age`, tx(lang, "Grupa obejmuje osoby 13–17. Wiele produktów (np. alkohol, kredyty, część kosmetyków) wymaga 18+."));
    }
    if (a.locations.some((l) => l.id === "WORLD")) warn(`${p}.audience.locations`, tx(lang, "Reklama będzie wyświetlana na całym świecie."));
    const users = a.locations.reduce((sum, l) => sum + usersIn(l), 0);
    if (users > 0 && users < 5000) warn(`${p}.audience.locations`, tx(lang, "Grupa odbiorców jest bardzo mała. Reklama może się nie wyświetlać."));

    const placements = activeTikTokPlacements(s.placements);
    if (!s.placements.advantage && placements.length === 0) err(`${p}.placements`, tx(lang, "Wybierz co najmniej jedno umiejscowienie."));

    if (s.ads.length === 0) err(`${p}.ads`, tx(lang, "Grupa reklam musi mieć co najmniej jedną reklamę."));
    s.ads.forEach((ad, j) => {
      const q = `${p}.ads.${j}`;
      if (!ad.name.trim()) err(`${q}.name`, tx(lang, "Nazwij reklamę."));
      if (!ad.identity) err(`${q}.identity`, ad.spark ? tx(lang, "Wybierz konto TikTok i post.") : tx(lang, "Ustaw własną tożsamość (nazwę wyświetlaną)."));
      if (ad.media.length === 0) err(`${q}.media`, ad.spark ? tx(lang, "Wybierz post TikTok.") : tx(lang, "Dodaj film."));
      if (ad.format === "carousel" && ad.media.length < 2) err(`${q}.media`, tx(lang, "Karuzela potrzebuje co najmniej 2 obrazów."));
      const videos = ad.media.map((m) => (m.kind === "upload" ? m.declared.video : null));
      if (ad.spark && (ad.format === "carousel" || videos.some((v) => v === false))) err(`${q}.media`, tx(lang, "Spark Ads wymaga posta z filmem."));
      if (!ad.primaryText.trim() && !ad.spark) err(`${q}.primaryText`, tx(lang, "Dodaj tekst reklamy."));
      if (ad.primaryText.length > LIMITS.primaryText) err(`${q}.primaryText`, tx(lang, "Tekst reklamy może mieć najwyżej {max} znaków.", { max: LIMITS.primaryText }));
      if (location && location.id === "website") {
        if (!ad.url.trim()) err(`${q}.url`, tx(lang, "Podaj adres URL witryny."));
        else if (!validUrl(ad.url)) err(`${q}.url`, tx(lang, "Adres URL jest nieprawidłowy."));
      }
      if (ad.url && !hasAnyUtm(ad.url, ad.urlParams)) warn(`${q}.urlParams`, tx(lang, "Brak parametrów UTM: w Google Analytics ruch z TikToka nie będzie odróżniony od innego."));
      const aspects = ad.media.map((m) => (m.kind === "upload" ? m.aspect : aspectOf(m.id))).filter((x): x is Aspect => !!x);
      if (placements.includes("tiktok") && aspects.some((asp) => asp !== "9:16")) {
        warn(`${q}.media`, tx(lang, "Kanał TikToka jest pionowy (9:16). Ta kreacja wyświetli się z pasami i od razu wygląda jak reklama."));
      }
    });
  });

  const on = c.adSets.filter((s) => s.on);
  if (allAds(c).length > 0 && on.length > 3) {
    const perSet = c.campaignBudget ? (c.budget?.amount ?? 0) / on.length : Math.min(...on.map((s) => s.budget?.amount ?? 0));
    if (perSet < 150) warn("adSets", tx(lang, "Wiele grup z małym budżetem: żadna nie zbierze danych, żeby wyjść z fazy nauki."));
  }
  return out;
}

export const tiktokPlatform: PlatformDef = {
  id: "tiktok",
  name: "TikTok",
  levels: { campaign: "Kampania", adSet: "Grupa reklam", adSets: "Grupy reklam", ad: "Reklama", ads: "Reklamy" },
  objectives,
  placements: TIKTOK_PLACEMENTS,
  ctas,
  bidStrategies,
  specialCategories,
  events,
  limits: LIMITS,
  // CPM niższy niż w Meta, ale kreacja waży więcej: hook ma większą wagę i karę, „spot” jest karany, kreacje męczą się szybciej.
  bench: {
    cpm: 11,
    ctr: 0.01,
    learningEvents: 50,
    minDaily: TIKTOK_MIN_DAILY,
    creative: { hook: 0.5, native: 0.25, relevance: 0.15, text: 0.1, hookCut: 0.55, nativeCut: 0.35 },
    fatigue: { start: 1.8, rate: 0.32 },
  },
  terms: {
    autoAudience: "automatyczne targetowanie",
    autoPlacements: "automatyczne umiejscowienie",
    verticalPlaces: "pionowym kanale TikToka",
    pixel: "piksel TikTok klienta",
    purchase: "Zakup",
    utmSource: "tiktok",
  },
  slides: {
    objective: { deck: "sma-cw-3", slide: 4 },
    goal: { deck: "sma-cw-3", slide: 4 },
    tracking: { deck: "sma-cw-3", slide: 10 },
    audience: { deck: "sma-cw-3", slide: 6 },
    geo: { deck: "sma-cw-3", slide: 6 },
    demo: { deck: "sma-cw-3", slide: 6 },
    breadth: { deck: "sma-cw-3", slide: 6 },
    placements: { deck: "sma-cw-3", slide: 5 },
    network: { deck: "sma-cw-3", slide: 5 },
    creative: { deck: "sma-cw-3", slide: 8 },
    hook: { deck: "sma-cw-3", slide: 8 },
    spark: { deck: "sma-cw-3", slide: 9 },
    budget: { deck: "sma-cw-3", slide: 7 },
    daypart: { deck: "sma-cw-3", slide: 7 },
    copy: { deck: "sma-cw-3", slide: 11 },
    utm: { deck: "sma-cw-3", slide: 10 },
    special: { deck: "sma-cw-3", slide: 11 },
  },
  validate: (c, today, aspectOf, lang) => liveIssues(c, validate(c, today, aspectOf, lang)),
};
