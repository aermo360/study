/**
 * Menedżer reklam Meta (Facebook, Instagram, Messenger, Audience Network): stan interfejsu z listopada 2026.
 * Etykiety po polsku jak w polskiej wersji narzędzia. Gdy Meta zmieni nazwy, poprawiamy tylko ten plik.
 */
import { liveIssues } from "../live-issues";
import { hasAnyUtm } from "../utm";
import { geoOf, usersIn } from "../geo";
import { tx, type Lang } from "../i18n";
import type { Aspect, Campaign, Issue } from "../model";
import { allAds, scheduleDays, isLive } from "../model";
import type { GoalDef, LocationDef, ObjectiveDef, PlatformDef } from "./types";

const conversions: GoalDef = {
  id: "conversions",
  label: "Maksymalizuj liczbę konwersji",
  help: "System pokazuje reklamę osobom, które najpewniej wykonają wybrane zdarzenie (np. zakup). Wymaga piksela.",
  result: "conversion",
  needsPixel: true,
};
const value: GoalDef = {
  id: "value",
  label: "Maksymalizuj wartość konwersji",
  help: "System szuka osób, które wydadzą najwięcej, a nie tylko kupią. Wymaga piksela przekazującego wartość zakupu.",
  result: "value",
  needsPixel: true,
};
const lpv: GoalDef = {
  id: "lpv",
  label: "Maksymalizuj liczbę wyświetleń strony docelowej",
  help: "Osoby, które klikną i poczekają, aż strona się załaduje. Lepsze niż same kliknięcia, ale to wciąż nie zakupy.",
  result: "lpv",
};
const linkClicks: GoalDef = {
  id: "link_clicks",
  label: "Maksymalizuj liczbę kliknięć linku",
  help: "Najtańsze kliknięcia. Uwaga: system przyprowadzi ludzi, którzy dużo klikają, niekoniecznie kupują.",
  result: "link_click",
};
const reach: GoalDef = { id: "reach", label: "Maksymalizuj zasięg reklam", help: "Jak najwięcej różnych osób zobaczy reklamę.", result: "reach" };
const impressions: GoalDef = {
  id: "impressions",
  label: "Maksymalizuj liczbę wyświetleń",
  help: "Jak najwięcej wyświetleń, także wielokrotnie tym samym osobom.",
  result: "impressions",
};
const adRecall: GoalDef = {
  id: "ad_recall",
  label: "Maksymalizuj wzrost zapamiętania reklamy",
  help: "Osoby, które najpewniej zapamiętają reklamę (szacunek Meta).",
  result: "ad_recall",
};
const thruplay: GoalDef = {
  id: "thruplay",
  label: "Maksymalizuj liczbę wyświetleń ThruPlay",
  help: "Obejrzenie filmu do końca albo co najmniej 15 sekund.",
  result: "thruplay",
};
const engagement: GoalDef = {
  id: "engagement",
  label: "Maksymalizuj aktywność dotyczącą posta",
  help: "Reakcje, komentarze i udostępnienia.",
  result: "engagement",
};
const leadsForm: GoalDef = {
  id: "leads",
  label: "Maksymalizuj liczbę kontaktów",
  help: "Formularz otwiera się w aplikacji, bez wychodzenia na stronę.",
  result: "lead",
};
const messages: GoalDef = { id: "messages", label: "Maksymalizuj liczbę rozmów", help: "Osoby, które napiszą wiadomość.", result: "message" };
const calls: GoalDef = { id: "calls", label: "Maksymalizuj liczbę połączeń", help: "Osoby, które zadzwonią do firmy.", result: "call" };
const installs: GoalDef = { id: "installs", label: "Maksymalizuj liczbę instalacji aplikacji", help: "Wymaga aplikacji w sklepie.", result: "install" };

const loc = (id: string, label: string, help: string, goals: GoalDef[]): LocationDef => ({ id, label, help, goals });

const objectives: ObjectiveDef[] = [
  {
    id: "awareness",
    label: "Rozpoznawalność",
    help: "Pokaż reklamę osobom, które najpewniej ją zapamiętają.",
    goodFor: ["Zasięg", "Rozpoznawalność marki", "Wyświetlenia filmu"],
    hiddenLocation: true,
    locations: [loc("none", "", "", [reach, impressions, adRecall, thruplay])],
  },
  {
    id: "traffic",
    label: "Ruch",
    help: "Kieruj ludzi do miejsca docelowego, np. witryny, aplikacji lub profilu na Instagramie.",
    goodFor: ["Kliknięcia linku", "Wyświetlenia strony docelowej", "Połączenia"],
    locations: [
      loc("website", "Witryna", "Kieruj ruch do witryny.", [lpv, linkClicks]),
      loc("messaging", "Aplikacje do obsługi wiadomości", "Kieruj ruch do Messengera, Instagrama lub WhatsAppa.", [linkClicks]),
      loc("calls", "Połączenia", "Zachęć ludzi do telefonu.", [calls]),
    ],
  },
  {
    id: "engagement",
    label: "Aktywność",
    help: "Zdobądź więcej wiadomości, wyświetleń filmu, interakcji z postem lub polubień strony.",
    goodFor: ["Wiadomości", "Wyświetlenia filmu", "Aktywność dotycząca posta", "Konwersje"],
    locations: [
      loc("on_ad", "Twoja reklama", "Interakcje z reklamą: reakcje, komentarze, wyświetlenia filmu.", [engagement, thruplay]),
      loc("messaging", "Aplikacje do obsługi wiadomości", "Rozmowy w Messengerze, na Instagramie lub WhatsAppie.", [messages]),
      loc("website", "Witryna", "Działania na stronie.", [conversions, lpv]),
    ],
  },
  {
    id: "leads",
    label: "Kontakty",
    help: "Zbieraj kontakty do firmy lub marki.",
    goodFor: ["Formularze kontaktowe", "Wiadomości", "Konwersje", "Połączenia"],
    locations: [
      loc("instant_form", "Formularze błyskawiczne", "Formularz w aplikacji.", [leadsForm]),
      loc("website", "Witryna", "Formularz na Twojej stronie.", [conversions, lpv]),
      loc("messaging", "Aplikacje do obsługi wiadomości", "Kontakty z rozmów.", [messages]),
      loc("calls", "Połączenia", "Kontakty telefoniczne.", [calls]),
    ],
  },
  {
    id: "app",
    label: "Promocja aplikacji",
    help: "Znajdź nowe osoby, które zainstalują Twoją aplikację i będą z niej korzystać.",
    goodFor: ["Instalacje aplikacji", "Zdarzenia w aplikacji"],
    hiddenLocation: true,
    locations: [loc("app", "Aplikacja", "", [installs])],
  },
  {
    id: "sales",
    label: "Sprzedaż",
    help: "Znajdź osoby, które najpewniej kupią Twój produkt lub usługę.",
    goodFor: ["Konwersje", "Sprzedaż z katalogu", "Wiadomości", "Połączenia"],
    locations: [
      loc("website", "Witryna", "Sprzedaż w Twojej witrynie.", [conversions, value, lpv, linkClicks]),
      loc("messaging", "Aplikacje do obsługi wiadomości", "Sprzedaż przez rozmowy.", [messages]),
      loc("calls", "Połączenia", "Sprzedaż przez telefon.", [calls]),
    ],
  },
];

/** Gdzie w zestawie reklam jest lokalizacja konwersji „strona” (wymaga URL w reklamie). */
const WEBSITE_LOCATIONS = new Set(["website"]);

export const META_PLACEMENTS: PlatformDef["placements"] = [
  { id: "fb_feed", label: "Kanał Facebooka", group: "Kanały", aspects: { "4:5": 1, "1:1": 0.95, "1.91:1": 0.8, "9:16": 0.75, "16:9": 0.75 } },
  { id: "ig_feed", label: "Kanał Instagrama", group: "Kanały", aspects: { "4:5": 1, "1:1": 0.95, "1.91:1": 0.7, "9:16": 0.75, "16:9": 0.65 } },
  { id: "fb_marketplace", label: "Facebook Marketplace", group: "Kanały", aspects: { "1:1": 1, "4:5": 0.95, "1.91:1": 0.85, "9:16": 0.7, "16:9": 0.8 } },
  { id: "ig_explore", label: "Eksploruj na Instagramie", group: "Kanały", aspects: { "4:5": 1, "1:1": 0.95, "9:16": 0.8, "1.91:1": 0.7, "16:9": 0.65 } },
  { id: "fb_right", label: "Prawa kolumna Facebooka", group: "Kanały", aspects: { "1.91:1": 1, "1:1": 0.9, "4:5": 0.6, "9:16": 0.4, "16:9": 0.95 } },
  { id: "fb_stories", label: "Relacje na Facebooku", group: "Relacje, status i rolki", aspects: { "9:16": 1, "4:5": 0.6, "1:1": 0.5, "1.91:1": 0.35, "16:9": 0.35 } },
  { id: "ig_stories", label: "Relacje na Instagramie", group: "Relacje, status i rolki", aspects: { "9:16": 1, "4:5": 0.6, "1:1": 0.5, "1.91:1": 0.35, "16:9": 0.35 } },
  { id: "fb_reels", label: "Rolki na Facebooku", group: "Relacje, status i rolki", aspects: { "9:16": 1, "4:5": 0.55, "1:1": 0.45, "1.91:1": 0.3, "16:9": 0.3 } },
  { id: "ig_reels", label: "Rolki na Instagramie", group: "Relacje, status i rolki", aspects: { "9:16": 1, "4:5": 0.55, "1:1": 0.45, "1.91:1": 0.3, "16:9": 0.3 } },
  { id: "messenger_inbox", label: "Skrzynka odbiorcza Messengera", group: "Wiadomości", aspects: { "1:1": 0.8, "1.91:1": 0.8, "4:5": 0.7, "9:16": 0.6, "16:9": 0.75 } },
  { id: "an_native", label: "Audience Network: natywne, banerowe i pełnoekranowe", group: "Aplikacje i witryny", aspects: { "1:1": 0.7, "4:5": 0.7, "9:16": 0.7, "1.91:1": 0.7, "16:9": 0.7 } },
];

/** Umiejscowienia, w których kreacja jest na cały ekran (pion 9:16). */
export const VERTICAL_PLACEMENTS = new Set(["fb_stories", "ig_stories", "fb_reels", "ig_reels"]);

const ADVANTAGE_PLACEMENTS = META_PLACEMENTS.map((p) => p.id);

/** Lista umiejscowień, w których reklama faktycznie się wyświetli. */
export function activePlacements(p: { advantage: boolean; selected: string[] }): string[] {
  return p.advantage ? ADVANTAGE_PLACEMENTS : p.selected;
}

const ctas = [
  { id: "shop_now", label: "Kup teraz" },
  { id: "order_now", label: "Zamów teraz" },
  { id: "learn_more", label: "Dowiedz się więcej" },
  { id: "sign_up", label: "Zarejestruj się" },
  { id: "book_now", label: "Zarezerwuj teraz" },
  { id: "send_message", label: "Wyślij wiadomość" },
  { id: "call_now", label: "Zadzwoń teraz" },
  { id: "get_directions", label: "Uzyskaj wskazówki dojazdu" },
  { id: "see_menu", label: "Zobacz menu" },
  { id: "contact_us", label: "Skontaktuj się z nami" },
  { id: "apply_now", label: "Aplikuj teraz" },
  { id: "download", label: "Pobierz" },
  { id: "none", label: "Brak przycisku" },
];

const bidStrategies = [
  { id: "highest_volume", label: "Najwyższy wolumen", help: "Wydaj cały budżet i zdobądź jak najwięcej wyników. Bez kontroli kosztu pojedynczego wyniku." },
  { id: "cost_cap", label: "Docelowy koszt na wynik", help: "Średni koszt wyniku ma się trzymać kwoty, którą podasz. Za niska kwota = budżet nie zostanie wydany." },
  { id: "bid_cap", label: "Limit stawki", help: "Maksymalna stawka w każdej aukcji. Dla zaawansowanych." },
  { id: "highest_value", label: "Najwyższa wartość", help: "Tylko przy celu „wartość konwersji”: jak największa wartość zakupów." },
  { id: "roas_goal", label: "Docelowy ROAS", help: "Tylko przy celu „wartość konwersji”: utrzymaj zwrot z wydatków na reklamę na podanym poziomie." },
];

const specialCategories = [
  { id: "financial", label: "Produkty i usługi finansowe", help: "Kredyty, pożyczki, karty, ubezpieczenia, inwestycje." },
  { id: "employment", label: "Zatrudnienie", help: "Oferty pracy, staże, agencje pracy." },
  { id: "housing", label: "Mieszkalnictwo", help: "Sprzedaż i wynajem nieruchomości, ubezpieczenia domu." },
  { id: "social", label: "Kwestie społeczne, wybory lub polityka", help: "Wymaga autoryzacji i oznaczenia „Opłacone przez”. W Unii Europejskiej Meta nie przyjmuje takich reklam od października 2025." },
];

const events = [
  { id: "purchase", label: "Zakup" },
  { id: "add_to_cart", label: "Dodanie do koszyka" },
  { id: "initiate_checkout", label: "Rozpoczęcie realizacji zakupu" },
  { id: "lead", label: "Kontakt" },
  { id: "complete_registration", label: "Ukończenie rejestracji" },
  { id: "view_content", label: "Wyświetlenie zawartości" },
];

const LIMITS = { primaryText: 125, headline: 40, description: 30 };
const MIN_DAILY = 5;

function validUrl(u: string): boolean {
  try {
    const url = new URL(u);
    return (url.protocol === "https:" || url.protocol === "http:") && url.hostname.includes(".");
  } catch {
    return false;
  }
}

function validate(c: Campaign, today: string, aspectOf: (mediaId: string) => Aspect | undefined, lang?: Lang): Issue[] {
  const out: Issue[] = [];
  const err = (path: string, message: string) => out.push({ level: "error", path, message });
  const warn = (path: string, message: string) => out.push({ level: "warning", path, message });

  if (!c.name.trim()) err("name", tx(lang, "Nazwij kampanię."));
  const objective = objectives.find((o) => o.id === c.objective);
  if (!objective) err("objective", tx(lang, "Wybierz cel kampanii."));
  if (c.campaignBudget) {
    if (!c.budget || !(c.budget.amount > 0)) err("budget", tx(lang, "Podaj budżet kampanii Advantage+."));
    else if (c.budget.kind === "daily" && c.budget.amount < MIN_DAILY) err("budget", tx(lang, "Budżet dzienny musi wynosić co najmniej {min} zł.", { min: MIN_DAILY }));
  }
  if ((c.bidStrategy === "highest_value" || c.bidStrategy === "roas_goal") && !c.adSets.some((s) => s.performanceGoal === "value")) {
    err("bidStrategy", tx(lang, "Ta strategia działa tylko z celem skuteczności „Maksymalizuj wartość konwersji”."));
  }
  if (c.adSets.length === 0) err("adSets", tx(lang, "Kampania musi mieć co najmniej jeden zestaw reklam."));
  else if (!isLive(c)) err("adSets", tx(lang, "Nic się nie wyświetli: włącz kampanię, co najmniej jeden zestaw reklam i reklamę w nim."));
  const special = c.specialCategories.length > 0;

  c.adSets.forEach((s, i) => {
    const p = `adSets.${i}`;
    if (!s.name.trim()) err(`${p}.name`, tx(lang, "Nazwij zestaw reklam."));
    const location = objective?.locations.find((l) => l.id === s.conversionLocation);
    if (objective && !location) err(`${p}.conversionLocation`, tx(lang, "Wybierz lokalizację konwersji."));
    const goal = location?.goals.find((g) => g.id === s.performanceGoal);
    if (location && !goal) err(`${p}.performanceGoal`, tx(lang, "Wybierz cel skuteczności."));
    if (goal?.needsPixel && !s.pixel) err(`${p}.pixel`, tx(lang, "Wybierz zbiór danych (piksel), żeby optymalizować pod konwersje."));
    if (goal?.needsPixel && s.pixel && !s.event) err(`${p}.event`, tx(lang, "Wybierz zdarzenie konwersji."));
    if (goal?.result === "lpv" && !s.pixel) warn(`${p}.pixel`, tx(lang, "Wyświetlenia strony docelowej mierzy piksel Meta: bez zbioru danych system nie wie, kto doczekał załadowania strony."));
    if (objective?.id === "app") err(`${p}.conversionLocation`, tx(lang, "To konto nie ma połączonej aplikacji."));

    if (!c.campaignBudget) {
      if (!s.budget || !(s.budget.amount > 0)) err(`${p}.budget`, tx(lang, "Podaj budżet zestawu reklam."));
      else if (s.budget.kind === "daily" && s.budget.amount < MIN_DAILY) err(`${p}.budget`, tx(lang, "Budżet dzienny musi wynosić co najmniej {min} zł.", { min: MIN_DAILY }));
    }
    const budget = c.campaignBudget ? c.budget : s.budget;
    if (budget?.kind === "lifetime" && !s.end) err(`${p}.end`, tx(lang, "Przy budżecie całkowitym ustaw datę zakończenia."));
    if ((c.bidStrategy === "cost_cap" || c.bidStrategy === "bid_cap" || c.bidStrategy === "roas_goal") && !(s.bidAmount && s.bidAmount > 0)) {
      err(`${p}.bidAmount`, tx(lang, "Podaj kwotę dla wybranej strategii stawek."));
    }
    if (s.start < today) err(`${p}.start`, tx(lang, "Data rozpoczęcia jest w przeszłości."));
    if (s.end && s.end < s.start) err(`${p}.end`, tx(lang, "Data zakończenia jest wcześniejsza niż data rozpoczęcia."));
    if (s.end && s.end < today) err(`${p}.end`, tx(lang, "Data zakończenia jest w przeszłości."));
    const days = scheduleDays(s.start, s.end);
    if (budget?.kind === "lifetime" && days && budget.amount / days < MIN_DAILY) {
      err(`${p}.budget`, tx(lang, "Budżet całkowity musi dawać co najmniej {min} zł dziennie.", { min: MIN_DAILY }));
    }

    const a = s.audience;
    if (a.locations.length === 0) err(`${p}.audience.locations`, tx(lang, "Dodaj co najmniej jedną lokalizację."));
    for (const l of a.locations) if (!geoOf(l.id)) err(`${p}.audience.locations`, tx(lang, "Nieznana lokalizacja."));
    if (a.ageMin < 13 || a.ageMax > 65 || a.ageMin > a.ageMax) err(`${p}.audience.age`, tx(lang, "Nieprawidłowy przedział wieku."));
    if (special) {
      if (a.ageMin !== 18 || a.ageMax !== 65) err(`${p}.audience.age`, tx(lang, "W kategorii reklam specjalnych wiek musi obejmować 18–65+."));
      if (a.gender !== "all") err(`${p}.audience.gender`, tx(lang, "W kategorii reklam specjalnych nie można wybrać płci."));
      if (a.locations.some((l) => l.radiusKm !== undefined && l.radiusKm < 25)) err(`${p}.audience.locations`, tx(lang, "W kategorii reklam specjalnych promień musi mieć co najmniej 25 km (15 mil)."));
    } else if (a.ageMin < 18) {
      warn(`${p}.audience.age`, tx(lang, "Grupa obejmuje niepełnoletnich. Część produktów (np. alkohol, kredyty) wymaga 18+."));
    }
    if (a.locations.some((l) => l.id === "WORLD")) warn(`${p}.audience.locations`, tx(lang, "Reklama będzie wyświetlana na całym świecie."));
    const users = a.locations.reduce((sum, l) => sum + usersIn(l), 0);
    if (users > 0 && users < 5000) warn(`${p}.audience.locations`, tx(lang, "Grupa odbiorców jest bardzo mała. Reklama może się nie wyświetlać."));

    const placements = activePlacements(s.placements);
    if (!s.placements.advantage && placements.length === 0) err(`${p}.placements`, tx(lang, "Wybierz co najmniej jedno umiejscowienie."));

    if (s.ads.length === 0) err(`${p}.ads`, tx(lang, "Zestaw reklam musi mieć co najmniej jedną reklamę."));
    s.ads.forEach((ad, j) => {
      const q = `${p}.ads.${j}`;
      if (!ad.name.trim()) err(`${q}.name`, tx(lang, "Nazwij reklamę."));
      if (!ad.identity) err(`${q}.identity`, tx(lang, "Wybierz stronę na Facebooku."));
      if (ad.media.length === 0) err(`${q}.media`, tx(lang, "Dodaj obraz lub film."));
      if (ad.format === "carousel" && ad.media.length < 2) err(`${q}.media`, tx(lang, "Karuzela potrzebuje co najmniej 2 kart."));
      if (ad.format === "video" && ad.media.some((m) => m.kind === "upload" && !m.declared.video)) err(`${q}.media`, tx(lang, "Format „Film” wymaga filmu."));
      if (!ad.primaryText.trim()) err(`${q}.primaryText`, tx(lang, "Dodaj tekst główny."));
      if (ad.primaryText.length > 2200) err(`${q}.primaryText`, tx(lang, "Tekst główny jest za długi."));
      if (ad.primaryText.length > LIMITS.primaryText) warn(`${q}.primaryText`, tx(lang, "Tekst główny ma ponad {n} znaków: w kanale zostanie ucięty („…Zobacz więcej”).", { n: LIMITS.primaryText }));
      if (ad.headline.length > LIMITS.headline) warn(`${q}.headline`, tx(lang, "Nagłówek ma ponad {n} znaków i może zostać ucięty.", { n: LIMITS.headline }));
      if (ad.description.length > LIMITS.description) warn(`${q}.description`, tx(lang, "Opis ma ponad {n} znaków i może zostać ucięty.", { n: LIMITS.description }));
      if (location && WEBSITE_LOCATIONS.has(location.id)) {
        if (!ad.url.trim()) err(`${q}.url`, tx(lang, "Podaj adres URL witryny."));
        else if (!validUrl(ad.url)) err(`${q}.url`, tx(lang, "Adres URL jest nieprawidłowy."));
      }
      if (ad.url && !hasAnyUtm(ad.url, ad.urlParams)) warn(`${q}.urlParams`, tx(lang, "Brak parametrów UTM: w Google Analytics ruch z reklamy nie będzie odróżniony od innego."));
      const aspects = ad.media.map((m) => (m.kind === "upload" ? m.aspect : aspectOf(m.id))).filter((x): x is Aspect => !!x);
      const onlyVertical = placements.length > 0 && placements.every((pl) => VERTICAL_PLACEMENTS.has(pl));
      if (onlyVertical && aspects.some((asp) => asp !== "9:16")) {
        warn(`${q}.media`, tx(lang, "Relacje i rolki są pionowe (9:16). Ta kreacja zostanie wyświetlona z pasami lub przycięta."));
      }
    });
  });

  const on = c.adSets.filter((s) => s.on);
  if (allAds(c).length > 0 && on.length > 3) {
    const perSet = c.campaignBudget ? (c.budget?.amount ?? 0) / on.length : Math.min(...on.map((s) => s.budget?.amount ?? 0));
    if (perSet < 20) warn("adSets", tx(lang, "Wiele zestawów z małym budżetem: żaden nie zbierze danych, żeby wyjść z fazy nauki."));
  }
  return out;
}

export const metaPlatform: PlatformDef = {
  id: "meta",
  name: "Meta",
  levels: { campaign: "Kampania", adSet: "Zestaw reklam", adSets: "Zestawy reklam", ad: "Reklama", ads: "Reklamy" },
  objectives,
  placements: META_PLACEMENTS,
  ctas,
  bidStrategies,
  specialCategories,
  events,
  limits: LIMITS,
  bench: { cpm: 18, ctr: 0.009, learningEvents: 50, minDaily: MIN_DAILY },
  terms: {
    autoAudience: "grupę odbiorców Advantage+",
    autoPlacements: "umiejscowienia Advantage+",
    verticalPlaces: "relacjach i rolkach",
    pixel: "zbiór danych klienta",
    purchase: "Zakup",
    utmSource: "facebook",
  },
  validate: (c, today, aspectOf, lang) => liveIssues(c, validate(c, today, aspectOf, lang)),
};
