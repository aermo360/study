/**
 * Reddit Ads Manager (ads.reddit.com), stan z grudnia 2026 (nowe cele od 21.09.2026). Reddit nie ma polskiej wersji panelu, więc etykiety pól
 * są po angielsku, dokładnie jak w menedżerze; wyjaśnienia (InfoTip) i komunikaty walidacji są po polsku.
 * Nazwy celów, celów optymalizacji, zdarzeń, CTA i „Automated targeting” sprawdzone w pomocy Reddita
 * (business.reddithelp.com, 12.2026), bez konta prowadzącego. Gdy coś się zmieni, poprawiamy tylko ten plik.
 *
 * Mapowanie na wspólny model: zestaw reklam = ad group, lokalizacja konwersji = miejsce wyniku (strona, formularz),
 * cel skuteczności = „Optimization goal”, Advantage+ odbiorców = „Automated targeting”, umiejscowienia Advantage+ =
 * „Automatic placement”, budżet kampanii Advantage+ = „Campaign budget optimization”. Nagłówek posta to `primaryText`,
 * treść posta `body`, komentarze `allowComments`; społeczności `AdSet.communities`, słowa kluczowe `AdSet.keywords`.
 */
import { liveIssues } from "../live-issues";
import { hasAnyUtm } from "../utm";
import { communityOf, redditAudience, redditTargetingFit } from "../communities";
import { geoOf } from "../geo";
import { tx, type Lang } from "../i18n";
import type { Ad, Aspect, Campaign, Issue } from "../model";
import { allAds, isLive, scheduleDays } from "../model";
import type { GoalDef, LocationDef, ObjectiveDef, PlatformDef, TraitsLike } from "./types";

const conversions: GoalDef = {
  id: "conversions",
  label: "Conversion events",
  help: "System szuka osób, które wykonają wybrane zdarzenie Reddit Pixel (np. Purchase). Wymaga piksela albo Conversions API.",
  result: "conversion",
  needsPixel: true,
};
const clicks: GoalDef = { id: "link_clicks", label: "Clicks", help: "Najtańsze kliknięcia. System przyprowadzi ludzi, którzy klikają, niekoniecznie kupują.", result: "link_click" };
const lpv: GoalDef = { id: "lpv", label: "Landing Page Visits (beta)", help: "Osoby, które klikną i poczekają, aż strona się załaduje. To wciąż nie są zakupy.", result: "lpv" };
const impressions: GoalDef = { id: "impressions", label: "Impressions", help: "Jak najwięcej wyświetleń za budżet (rozliczenie za tysiąc wyświetleń, CPM).", result: "impressions" };
const views: GoalDef = { id: "video_views", label: "6-second video views", help: "Obejrzenia filmu przez co najmniej 6 sekund (rozliczenie za obejrzenie, CPV). Tylko z kreacją wideo.", result: "thruplay" };
const installs: GoalDef = { id: "installs", label: "App installs", help: "Wymaga aplikacji w sklepie i partnera pomiaru (MMP).", result: "install" };

const loc = (id: string, label: string, help: string, goals: GoalDef[]): LocationDef => ({ id, label, help, goals });

/**
 * Cele z kreatora Reddita (od 21.09.2026 pięć celów, bez grup lejka): Awareness and consideration, Traffic, Sales,
 * Lead generation, App promotion. Identyfikatory zostały po starych celach (awareness, conversions, app_installs),
 * żeby zapisane szkice i wzorce dalej działały. Formularze leadowe na Reddicie wygaszono 30.09.2026.
 */
const objectives: ObjectiveDef[] = [
  {
    id: "awareness",
    label: "Awareness and consideration",
    help: "Pokaż markę jak największej liczbie osób albo zbierz obejrzenia filmu. Rozliczenie za wyświetlenia (CPM) albo obejrzenia (CPV).",
    goodFor: ["Zasięg", "Rozpoznawalność marki", "Obejrzenia filmu"],
    hiddenLocation: true,
    locations: [loc("none", "", "", [impressions, views])],
  },
  {
    id: "traffic",
    label: "Traffic",
    help: "Kieruj ludzi na stronę. Rozliczenie za kliknięcie (CPC) albo za wyświetlenia przy Landing Page Visits.",
    goodFor: ["Kliknięcia", "Wejścia na stronę", "Artykuły i poradniki"],
    locations: [loc("website", "Website", "Ruch do witryny.", [clicks, lpv])],
  },
  {
    id: "conversions",
    label: "Sales",
    help: "Zakupy, zapisy i inne działania na stronie, mierzone przez Reddit Pixel i Conversions API.",
    goodFor: ["Zakupy w sklepie", "Rejestracje", "Konwersje"],
    locations: [loc("website", "Website", "Konwersje w Twojej witrynie.", [conversions, clicks])],
  },
  {
    id: "leads",
    label: "Lead generation",
    help: "Zbieraj kontakty formularzem na swojej stronie (zdarzenie Lead albo Sign Up w Reddit Pixel).",
    goodFor: ["Formularze kontaktowe", "Zapisy", "Wyceny"],
    locations: [loc("website", "Website", "Formularz na Twojej stronie (zdarzenie Lead w Reddit Pixel).", [conversions, clicks])],
  },
  {
    id: "app_installs",
    label: "App promotion",
    help: "Instalacje aplikacji mobilnej i działania w aplikacji.",
    goodFor: ["Instalacje aplikacji"],
    locations: [loc("app", "App", "Instalacje w sklepie z aplikacjami.", [installs])],
  },
];

/**
 * Umiejscowienia: kanał (Home, Popular, subreddity) i wątek (pod postem, między komentarzami). Kanał najlepiej
 * pokazuje kwadrat i 4:5; pion 9:16 jest przycinany. W wątku reklama jest mniejsza, poziom i kwadrat wyglądają dobrze.
 */
export const REDDIT_PLACEMENTS: PlatformDef["placements"] = [
  { id: "feed", label: "Feed", group: "Feed", aspects: { "1:1": 1, "4:5": 1, "16:9": 0.85, "1.91:1": 0.8, "9:16": 0.7 } },
  { id: "conversation", label: "Conversation", group: "Conversation", aspects: { "1:1": 0.95, "4:5": 0.85, "16:9": 0.9, "1.91:1": 0.9, "9:16": 0.5 } },
];

export const REDDIT_PLACEMENT_HELP: Record<string, string> = {
  feed: "Kanał Home, Popular i strony subredditów: reklama wygląda jak post, między postami.",
  conversation: "Strona wątku: pod postem i między komentarzami. Ludzie czytają dyskusję, więc trafiasz w temat rozmowy.",
};

export function activeRedditPlacements(p: { advantage: boolean; selected: string[] }): string[] {
  return p.advantage ? REDDIT_PLACEMENTS.map((x) => x.id) : p.selected;
}

const ctas = [
  { id: "learn_more", label: "Learn More" },
  { id: "shop_now", label: "Shop Now" },
  { id: "sign_up", label: "Sign Up" },
  { id: "order_now", label: "Order Now" },
  { id: "get_quote", label: "Get Quote" },
  { id: "contact_us", label: "Contact Us" },
  { id: "download", label: "Download" },
  { id: "install", label: "Install" },
  { id: "apply_now", label: "Apply Now" },
  { id: "watch_now", label: "Watch Now" },
  { id: "see_more", label: "View More" },
  { id: "read_more", label: "Read More" },
  { id: "subscribe", label: "Subscribe" },
  { id: "visit_store", label: "Visit Store" },
  { id: "book_now", label: "Book Now" },
];

const bidStrategies = [
  { id: "lowest_cost", label: "Lowest cost", help: "Zalecane. System sam ustala stawki, żeby za budżet zdobyć jak najwięcej wyników. Wyda cały budżet, bez kontroli kosztu jednego wyniku." },
  { id: "cost_cap", label: "Cost cap", help: "Średni koszt kliknięcia (CPC) albo wyświetleń nie przekroczy podanej kwoty. Za niska kwota = budżet nie zostanie wydany. Od 10.02.2027 niedostępne przy Sales i Lead generation." },
  { id: "manual", label: "Manual bid", help: "Jedna stała stawka w każdej aukcji (CPC, CPM albo CPV zależnie od celu). Dla zaawansowanych: za niska = brak wyświetleń." },
];

/** Zdarzenia Reddit Pixel, pod które można optymalizować (identyfikatory jak w Meta, nazwy jak w panelu Reddita). */
const events = [
  { id: "purchase", label: "Purchase" },
  { id: "add_to_cart", label: "Add to Cart" },
  { id: "lead", label: "Lead" },
  { id: "complete_registration", label: "Sign Up" },
  { id: "view_content", label: "Page Visit" },
];

/** Nagłówek posta: najwyżej 300 znaków (twardy limit Reddita). Opisu i osobnego nagłówka linku nie ma. */
const LIMITS = { primaryText: 300, headline: 0, description: 0 };
/** Treść posta (body). Reddit przyjmuje dużo dłuższą; symulator zapisuje do 2500 znaków. */
export const REDDIT_BODY_LIMIT = 2500;
/** Karuzela: 2–6 kart. */
export const REDDIT_CAROUSEL_MAX = 6;
/** Minimalny budżet dzienny grupy reklam i kampanii (5 USD, przeliczone i zaokrąglone). DO POTWIERDZENIA na koncie w PLN. */
export const REDDIT_MIN_DAILY = 20;
/** Najwięcej społeczności w grupie reklam w symulatorze (Reddit zaleca co najmniej 15, limitu nie podaje). */
export const REDDIT_MAX_COMMUNITIES = 50;

/** Post tekstowy (free-form) bez obrazu: bardzo natywny, ale słabiej zatrzymuje wzrok niż dobre zdjęcie. */
export const REDDIT_TEXT_POST: TraitsLike = { hook: 0.5, native: 0.95, text: 0.3, relevance: 0.75 };

// ── Ton posta ─────────────────────────────────────────────────────────────────

/** Język sprzedażowy, który na Reddicie zbiera minusy i złośliwe komentarze. */
const SALESY = [
  /kup(uj)? teraz/iu,
  /nie przegap/iu,
  /okazj/iu,
  /tylko (dziś|dzis|teraz)/iu,
  /\bmega\b/iu,
  /promocj/iu,
  /wyprzeda/iu,
  /najlepsz/iu,
  /rewolucyjn/iu,
  /niesamowit/iu,
  /ostatnia szansa/iu,
  /bestseller/iu,
  /zamów już|zamow juz/iu,
  /!{2,}/u,
  /🔥|💥|🚀/u,
];
/** Głos człowieka z firmy: pierwsza osoba, konkret, zaproszenie do rozmowy. */
const AUTHENTIC =
  /(\p{L}+(liśmy|łyśmy|łem|łam)(?!\p{L})|(?<!\p{L})(jestem|jesteśmy|robię|robimy|odlewam|odlewamy|składam|składamy|szyję|szyjemy|testuję|testujemy|sprawdzamy|produkujemy|nagrywamy|pracujemy|pytajcie|zapytajcie|odpowiemy|odpowiadamy|AMA|feedback|opinie)(?!\p{L})|w komentarzach|co myślicie|\?)/iu;

export type RedditTone = { salesy: string[]; authentic: boolean; caps: boolean };

/** Ton nagłówka i treści posta. */
export function redditTone(ad: Pick<Ad, "primaryText" | "body">): RedditTone {
  const text = `${ad.primaryText} ${ad.body ?? ""}`;
  const salesy = SALESY.map((r) => r.exec(text)?.[0]).filter((x): x is string => !!x);
  const letters = (text.match(/\p{L}/gu) ?? []).length;
  const upper = (text.match(/\p{Lu}/gu) ?? []).length;
  const caps = letters > 15 && upper / letters > 0.4;
  return { salesy, caps, authentic: AUTHENTIC.test(text) && salesy.length === 0 && !caps };
}

const avgNative = (t: TraitsLike[]) => (t.length ? t.reduce((s, x) => s + x.native, 0) / t.length : 0);

/** CTR: nachalny ton traci, autentyczny głos zyskuje; komentarze wzmacniają jedno i drugie. */
export function redditAdCtr(ad: Ad, traits: TraitsLike[]): number {
  const tone = redditTone(ad);
  const pushy = tone.salesy.length + (tone.caps ? 1 : 0);
  let f = pushy >= 2 ? 0.75 : pushy === 1 ? 0.88 : tone.authentic ? 1.08 : 1;
  if (ad.allowComments) f *= pushy > 0 ? 0.85 : tone.authentic && avgNative(traits) >= 0.5 ? 1.08 : 1;
  return f;
}

/** Konwersja: pod nachalną reklamą z komentarzami ludzie czytają drwiny; pod autentyczną pytania i odpowiedzi marki. */
export function redditAdCvr(ad: Ad): number {
  if (!ad.allowComments) return 1;
  const tone = redditTone(ad);
  if (tone.salesy.length || tone.caps) return 0.85;
  return tone.authentic ? 1.05 : 1;
}

// ── Walidacja ─────────────────────────────────────────────────────────────────

function validUrl(u: string): boolean {
  try {
    const url = new URL(u);
    return (url.protocol === "https:" || url.protocol === "http:") && url.hostname.includes(".");
  } catch {
    return false;
  }
}

const NEEDS_BID = new Set(["cost_cap", "manual"]);

function validate(c: Campaign, today: string, aspectOf: (mediaId: string) => Aspect | undefined, lang?: Lang): Issue[] {
  const out: Issue[] = [];
  const err = (path: string, message: string) => out.push({ level: "error", path, message });
  const warn = (path: string, message: string) => out.push({ level: "warning", path, message });

  if (!c.name.trim()) err("name", tx(lang, "Nazwij kampanię (Campaign name)."));
  const objective = objectives.find((o) => o.id === c.objective);
  if (!objective) err("objective", tx(lang, "Wybierz cel kampanii (objective)."));
  if (c.campaignBudget) {
    if (!c.budget || !(c.budget.amount > 0)) err("budget", tx(lang, "Podaj budżet kampanii (Campaign budget optimization jest włączone)."));
    else if (c.budget.kind === "daily" && c.budget.amount < REDDIT_MIN_DAILY) err("budget", tx(lang, "Dzienny budżet kampanii musi wynosić co najmniej {min} zł.", { min: REDDIT_MIN_DAILY }));
  }
  if (c.adSets.length === 0) err("adSets", tx(lang, "Kampania musi mieć co najmniej jedną grupę reklam (ad group)."));
  else if (!isLive(c)) err("adSets", tx(lang, "Nic się nie wyświetli: włącz kampanię, co najmniej jedną grupę reklam i reklamę w niej."));
  const bidOk = bidStrategies.some((b) => b.id === c.bidStrategy);

  c.adSets.forEach((s, i) => {
    const p = `adSets.${i}`;
    if (!s.name.trim()) err(`${p}.name`, tx(lang, "Nazwij grupę reklam (Ad group name)."));
    const location = objective?.locations.find((l) => l.id === s.conversionLocation);
    if (objective && !location) err(`${p}.conversionLocation`, tx(lang, "Wybierz, gdzie ma się dziać wynik (Website albo Lead gen form)."));
    const goal = location?.goals.find((g) => g.id === s.performanceGoal);
    if (location && !goal) err(`${p}.performanceGoal`, tx(lang, "Wybierz cel optymalizacji (Optimization goal)."));
    if (goal?.needsPixel && !s.pixel) err(`${p}.pixel`, tx(lang, "Wybierz Reddit Pixel, żeby optymalizować pod konwersje."));
    if (goal?.needsPixel && s.pixel && !s.event) err(`${p}.event`, tx(lang, "Wybierz zdarzenie konwersji (Conversion event)."));
    if (location?.id === "app") err(`${p}.conversionLocation`, tx(lang, "To konto nie ma połączonej aplikacji."));
    if (!bidOk) err(`${p}.bidStrategy`, tx(lang, "Wybierz strategię stawek (Bid strategy)."));
    if (NEEDS_BID.has(c.bidStrategy) && !(s.bidAmount && s.bidAmount > 0)) err(`${p}.bidAmount`, tx(lang, "Podaj kwotę dla wybranej strategii stawek."));
    else if (c.bidStrategy === "manual" && s.bidAmount !== null && s.bidAmount < 1) warn(`${p}.bidAmount`, tx(lang, "Stawka poniżej 1 zł prawie nie wygrywa aukcji: reklama może się nie wyświetlać."));

    if (!c.campaignBudget) {
      if (!s.budget || !(s.budget.amount > 0)) err(`${p}.budget`, tx(lang, "Podaj budżet grupy reklam."));
      else if (s.budget.kind === "daily" && s.budget.amount < REDDIT_MIN_DAILY) err(`${p}.budget`, tx(lang, "Dzienny budżet grupy reklam musi wynosić co najmniej {min} zł.", { min: REDDIT_MIN_DAILY }));
    }
    const budget = c.campaignBudget ? c.budget : s.budget;
    if (budget?.kind === "lifetime" && !s.end) err(`${p}.end`, tx(lang, "Przy budżecie całkowitym (Lifetime) ustaw datę zakończenia."));
    if (s.start < today) err(`${p}.start`, tx(lang, "Data rozpoczęcia jest w przeszłości."));
    if (s.end && s.end < s.start) err(`${p}.end`, tx(lang, "Data zakończenia jest wcześniejsza niż data rozpoczęcia."));
    if (s.end && s.end < today) err(`${p}.end`, tx(lang, "Data zakończenia jest w przeszłości."));
    const days = scheduleDays(s.start, s.end);
    if (budget?.kind === "lifetime" && days && budget.amount / days < REDDIT_MIN_DAILY) err(c.campaignBudget ? "budget" : `${p}.budget`, tx(lang, "Budżet całkowity musi dawać co najmniej {min} zł dziennie.", { min: REDDIT_MIN_DAILY }));

    const a = s.audience;
    if (a.locations.length === 0) err(`${p}.audience.locations`, tx(lang, "Dodaj co najmniej jedną lokalizację."));
    for (const l of a.locations) {
      const g = geoOf(l.id);
      if (!g) err(`${p}.audience.locations`, tx(lang, "Nieznana lokalizacja."));
      else if (g.kind === "address" || g.kind === "city" || l.radiusKm) err(`${p}.audience.locations`, tx(lang, "Reddit nie kieruje na miasto, adres ani promień: wybierz kraj albo region."));
    }
    if (a.locations.some((l) => l.id === "WORLD")) warn(`${p}.audience.locations`, tx(lang, "Reklama będzie wyświetlana na całym świecie."));
    const communities = s.communities ?? [];
    if (communities.some((id) => !communityOf(id))) err(`${p}.communities`, tx(lang, "Nieznana społeczność."));
    const polish = (s.keywords ?? []).filter((k) => /[ąćęłńóśźż]/iu.test(k));
    if (polish.length) warn(`${p}.keywords`, tx(lang, "Reddit nie obsługuje słów kluczowych po polsku ({words}). Słowa kluczowe działają po angielsku, niemiecku, francusku, włosku, hiszpańsku i niderlandzku.", { words: polish.map((k) => `„${k}”`).join(", ") }));
    if (communities.length > REDDIT_MAX_COMMUNITIES) err(`${p}.communities`, tx(lang, "Najwyżej {max} społeczności w grupie reklam.", { max: REDDIT_MAX_COMMUNITIES }));
    if (!a.advantagePlus && communities.length === 0 && a.interests.length === 0 && !(s.keywords ?? []).length) {
      warn(`${p}.communities`, tx(lang, "Bez społeczności, zainteresowań i słów kluczowych reklama trafi do przypadkowych osób na Reddicie."));
    }
    const users = redditAudience(s);
    if (users > 0 && users < 2000) warn(`${p}.audience.locations`, tx(lang, "Grupa odbiorców jest bardzo mała. Reklama może się nie wyświetlać."));

    const placements = activeRedditPlacements(s.placements);
    if (!s.placements.advantage && placements.length === 0) err(`${p}.placements`, tx(lang, "Wybierz co najmniej jedno umiejscowienie (Feed albo Conversation)."));

    if (s.ads.length === 0) err(`${p}.ads`, tx(lang, "Grupa reklam musi mieć co najmniej jedną reklamę."));
    s.ads.forEach((ad, j) => {
      const q = `${p}.ads.${j}`;
      if (!ad.name.trim()) err(`${q}.name`, tx(lang, "Nazwij reklamę (Ad name)."));
      if (!ad.identity) err(`${q}.identity`, tx(lang, "Wybierz profil, z którego publikujesz post."));
      const video = (m: Ad["media"][number]) => (m.kind === "upload" ? m.declared.video : null);
      if (ad.format === "text") {
        if (!(ad.body ?? "").trim()) err(`${q}.body`, tx(lang, "Post tekstowy potrzebuje treści (body)."));
      } else if (ad.media.length === 0) err(`${q}.media`, ad.format === "video" ? tx(lang, "Dodaj film.") : ad.format === "carousel" ? tx(lang, "Dodaj obrazy karuzeli.") : tx(lang, "Dodaj obraz."));
      if (ad.format === "carousel" && (ad.media.length < 2 || ad.media.length > REDDIT_CAROUSEL_MAX)) err(`${q}.media`, tx(lang, "Karuzela ma od 2 do {max} kart.", { max: REDDIT_CAROUSEL_MAX }));
      if (ad.format === "video" && ad.media.some((m) => video(m) === false)) err(`${q}.media`, tx(lang, "Post wideo wymaga filmu."));
      if (!ad.primaryText.trim()) err(`${q}.primaryText`, tx(lang, "Dodaj nagłówek posta (Headline)."));
      if (ad.primaryText.length > LIMITS.primaryText) err(`${q}.primaryText`, tx(lang, "Nagłówek może mieć najwyżej {max} znaków.", { max: LIMITS.primaryText }));
      if ((ad.body ?? "").length > REDDIT_BODY_LIMIT) err(`${q}.body`, tx(lang, "Treść może mieć najwyżej {max} znaków.", { max: REDDIT_BODY_LIMIT }));
      if (location?.id === "website") {
        if (!ad.url.trim()) err(`${q}.url`, tx(lang, "Podaj adres strony (Destination URL)."));
        else if (!validUrl(ad.url)) err(`${q}.url`, tx(lang, "Adres URL jest nieprawidłowy."));
      }
      if (ad.url && !hasAnyUtm(ad.url, ad.urlParams)) warn(`${q}.urlParams`, tx(lang, "Brak parametrów UTM: w Google Analytics ruch z Reddita nie będzie odróżniony od innego."));
      const tone = redditTone(ad);
      if (tone.salesy.length >= 2 || tone.caps) warn(`${q}.primaryText`, tx(lang, "Ton jak z ulotki: na Reddicie takie posty zbierają minusy i złośliwe komentarze. Pisz jak człowiek z firmy, konkretnie."));
      const aspects = ad.media.map((m) => (m.kind === "upload" ? m.aspect : aspectOf(m.id))).filter((x): x is Aspect => !!x);
      if (placements.includes("feed") && aspects.some((asp) => asp === "9:16")) warn(`${q}.media`, tx(lang, "Pion 9:16 w kanale Reddita jest przycinany. Najlepiej działa kwadrat (1:1) albo 4:5."));
    });
  });

  const on = c.adSets.filter((s) => s.on);
  if (allAds(c).length > 0 && on.length > 3) {
    const perSet = c.campaignBudget ? (c.budget?.amount ?? 0) / on.length : Math.min(...on.map((s) => s.budget?.amount ?? 0));
    if (perSet < 100) warn("adSets", tx(lang, "Wiele grup z małym budżetem: żadna nie zbierze danych, żeby wyjść z fazy nauki."));
  }
  return out;
}

export const redditPlatform: PlatformDef = {
  id: "reddit",
  name: "Reddit",
  levels: { campaign: "Kampania", adSet: "Grupa reklam", adSets: "Grupy reklam", ad: "Reklama", ads: "Reklamy" },
  objectives,
  placements: REDDIT_PLACEMENTS,
  ctas,
  bidStrategies,
  // Reddit nie ma w kreatorze kategorii reklam specjalnych jak Meta (ograniczenia branż są w zasadach reklamowych).
  specialCategories: [],
  events,
  limits: LIMITS,
  // CPM podobny do Meta, CTR niższy. Kreacja: liczy się natywność (wygląda jak post), mniej hook; stock i „spot” są karane.
  bench: {
    cpm: 14,
    ctr: 0.007,
    learningEvents: 50,
    minDaily: REDDIT_MIN_DAILY,
    creative: { hook: 0.2, native: 0.45, relevance: 0.25, text: 0.1, hookCut: 0, nativeCut: 0.5 },
    fatigue: { start: 2.2, rate: 0.25 },
    minAudience: 15_000,
  },
  terms: {
    autoAudience: "„Automated targeting” (automatyczne poszerzanie grupy)",
    autoPlacements: "automatyczne umiejscowienie (Automatic placement)",
    verticalPlaces: "kanale Reddita",
    pixel: "Reddit Pixel klienta",
    purchase: "Purchase",
    utmSource: "reddit",
  },
  slides: {
    objective: { deck: "sma-cw-5", slide: 4 },
    goal: { deck: "sma-cw-5", slide: 4 },
    tracking: { deck: "sma-cw-5", slide: 10 },
    utm: { deck: "sma-cw-5", slide: 10 },
    budget: { deck: "sma-cw-5", slide: 7 },
    schedule: { deck: "sma-cw-5", slide: 7 },
    geo: { deck: "sma-cw-5", slide: 5 },
    demo: { deck: "sma-cw-5", slide: 5 },
    breadth: { deck: "sma-cw-5", slide: 5 },
    communities: { deck: "sma-cw-5", slide: 5 },
    placements: { deck: "sma-cw-5", slide: 6 },
    creative: { deck: "sma-cw-5", slide: 8 },
    tone: { deck: "sma-cw-5", slide: 8 },
    copy: { deck: "sma-cw-5", slide: 8 },
    comments: { deck: "sma-cw-5", slide: 9 },
  },
  validate: (c, today, aspectOf, lang) => liveIssues(c, validate(c, today, aspectOf, lang)),
  audienceUsers: redditAudience,
  targetingFit: redditTargetingFit,
  adCtr: redditAdCtr,
  adCvr: redditAdCvr,
  textPost: REDDIT_TEXT_POST,
};
