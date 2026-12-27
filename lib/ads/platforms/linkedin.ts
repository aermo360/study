/**
 * Menedżer kampanii LinkedIn (Campaign Manager), stan z grudnia 2026, polska wersja panelu.
 * Nazwy celów, celów optymalizacji, atrybutów odbiorców, strategii stawek, sekcji formularza i przełączników
 * sprawdzone w polskiej pomocy LinkedIn (linkedin.com/help/lms, ?lang=pl, 12.2026), bez konta prowadzącego.
 * Polskich nazw przycisków CTA pomoc nie podaje: są wiernym przekładem z wersji angielskiej.
 *
 * Hierarchia po zmianie nazw z 10.2025: Kampania (dawniej grupa kampanii) → Grupa reklam (dawniej kampania) → Reklama.
 * Mapowanie na wspólny model: zestaw reklam = grupa reklam, Advantage+ odbiorców = „rozszerzenie grupy odbiorców”,
 * Sieć odbiorców LinkedIn = umiejscowienie `li_network`, budżet kampanii Advantage+ = „Dynamiczny budżet grupy”,
 * Insight Tag = piksel. Tekst wstępu to `primaryText`, formularz `Ad.leadForm`, atrybuty odbiorców `AdSet.linkedin`.
 */
import { liveIssues } from "../live-issues";
import { hasAnyUtm } from "../utm";
import { geoOf } from "../geo";
import { tx, type Lang } from "../i18n";
import { LI_MAX_FIELDS, LI_MAX_QUESTIONS, LI_MIN_AUDIENCE, linkedinAdCvr, linkedinAudience, linkedinLeadRate, linkedinTargetingFit } from "../linkedin-audience";
import type { Ad, Aspect, Campaign, Issue } from "../model";
import { allAds, isLive, scheduleDays } from "../model";
import type { GoalDef, LocationDef, ObjectiveDef, PlatformDef } from "./types";

const reach: GoalDef = { id: "reach", label: "Zasięg", help: "Jak najwięcej różnych osób z grupy odbiorców. Rozliczenie za wyświetlenia (CPM).", result: "reach" };
const impressions: GoalDef = { id: "impressions", label: "Wyświetlenia", help: "Jak najwięcej wyświetleń za budżet (CPM). Te same osoby mogą widzieć reklamę wiele razy.", result: "impressions" };
const lpClicks: GoalDef = { id: "lp_clicks", label: "Kliknięcia URL strony docelowej", help: "Kliknięcia w link do strony. System przyprowadzi ludzi, którzy klikają, niekoniecznie zostawiają kontakt.", result: "link_click" };
const engagement: GoalDef = { id: "engagement_clicks", label: "Kliknięcia zainteresowania", help: "Reakcje, komentarze, udostępnienia i kliknięcia w reklamę. Dobre do zasięgu treści, nie do leadów.", result: "engagement" };
const videoViews: GoalDef = { id: "video_views", label: "Wyświetlenia wideo", help: "Obejrzenia filmu (co najmniej 2 sekundy przy 50% widoczności). Tylko z reklamą wideo.", result: "thruplay" };
const leads: GoalDef = { id: "leads", label: "Potencjalni klienci", help: "System szuka osób, które wyślą formularz generowania potencjalnych klientów. Wynik to wysłany formularz.", result: "lead" };
const conversions: GoalDef = {
  id: "conversions",
  label: "Konwersje w witrynie",
  help: "System szuka osób, które wykonają działanie na stronie mierzone przez LinkedIn Insight Tag (np. zgłoszenie, zakup).",
  result: "conversion",
  needsPixel: true,
};

const loc = (id: string, label: string, help: string, goals: GoalDef[]): LocationDef => ({ id, label, help, goals });

/** Grupy lejka w oknie wyboru celu. */
export const LI_FUNNEL: { id: string; label: string; objectives: string[] }[] = [
  { id: "awareness", label: "Świadomość marki", objectives: ["awareness"] },
  { id: "consideration", label: "Zainteresowanie", objectives: ["website_visits", "engagement", "video_views"] },
  { id: "conversions", label: "Konwersje", objectives: ["leads", "conversions"] },
];

const objectives: ObjectiveDef[] = [
  {
    id: "awareness",
    label: "Świadomość marki",
    help: "Pokaż markę jak największej liczbie osób z grupy odbiorców. Rozliczenie za wyświetlenia (CPM).",
    goodFor: ["Rozpoznawalność marki", "Zasięg w grupie docelowej"],
    hiddenLocation: true,
    locations: [loc("none", "", "", [reach, impressions])],
  },
  {
    id: "website_visits",
    label: "Odwiedziny witryny",
    help: "Kieruj ludzi na stronę: artykuł, ofertę, stronę wydarzenia. Liczą się kliknięcia w link.",
    goodFor: ["Ruch na stronie", "Artykuły i raporty", "Strony wydarzeń"],
    locations: [loc("website", "Witryna", "Ruch do witryny.", [lpClicks, impressions])],
  },
  {
    id: "engagement",
    label: "Zaangażowanie",
    help: "Reakcje, komentarze, udostępnienia i obserwujący stronę firmy.",
    goodFor: ["Zasięg treści eksperckich", "Obserwujący stronę firmy"],
    hiddenLocation: true,
    locations: [loc("none", "", "", [engagement, impressions])],
  },
  {
    id: "video_views",
    label: "Wyświetlenia wideo",
    help: "Obejrzenia filmu: opowieść o marce, wywiad, pokaz produktu. Tylko reklamy wideo.",
    goodFor: ["Film o marce", "Wywiady i webinary"],
    hiddenLocation: true,
    locations: [loc("none", "", "", [videoViews])],
  },
  {
    id: "leads",
    label: "Generowanie potencjalnych klientów",
    help: "Zbieraj kontakty formularzem, który otwiera się w LinkedIn i wypełnia się danymi z profilu. Odbiorca nie wychodzi na stronę.",
    goodFor: ["Zapisy na demo", "Raporty i e-booki za kontakt", "Zapytania ofertowe B2B"],
    locations: [loc("lead_form", "Formularz generowania potencjalnych klientów", "Formularz w LinkedIn, wypełniony danymi z profilu.", [leads, lpClicks, impressions])],
  },
  {
    id: "conversions",
    label: "Konwersje w witrynie",
    help: "Działania na Twojej stronie (zgłoszenie, rejestracja, zakup), mierzone przez LinkedIn Insight Tag albo API konwersji.",
    goodFor: ["Zgłoszenia na stronie", "Rejestracje", "Zakupy"],
    locations: [loc("website", "Witryna", "Konwersje w Twojej witrynie (Insight Tag).", [conversions, lpClicks, impressions])],
  },
];

/** Umiejscowienia: kanał LinkedIn i Sieć odbiorców LinkedIn (aplikacje i strony partnerów). Kanał przyjmuje poziom, kwadrat, 4:5 i pion. */
export const LI_PLACEMENTS: PlatformDef["placements"] = [
  { id: "li_feed", label: "LinkedIn", group: "LinkedIn", aspects: { "1.91:1": 1, "1:1": 1, "4:5": 1, "16:9": 0.95, "9:16": 0.85 } },
  { id: "li_network", label: "Sieć odbiorców LinkedIn", group: "Sieć", aspects: { "1.91:1": 1, "1:1": 0.95, "4:5": 0.85, "16:9": 0.95, "9:16": 0.7 } },
];

export const LI_NETWORK = "li_network";

const ctas = [
  { id: "learn_more", label: "Dowiedz się więcej" },
  { id: "download", label: "Pobierz" },
  { id: "sign_up", label: "Zarejestruj się" },
  { id: "subscribe", label: "Subskrybuj" },
  { id: "request_demo", label: "Poproś o demo" },
  { id: "get_quote", label: "Zobacz wycenę" },
  { id: "register", label: "Zapisz się na wydarzenie" },
  { id: "apply", label: "Aplikuj" },
  { id: "join", label: "Dołącz" },
  { id: "attend", label: "Weź udział" },
];

const bidStrategies = [
  { id: "max_delivery", label: "Maksymalne dostarczanie", help: "Zalecane na start. LinkedIn sam ustala stawki, żeby za budżet zdobyć jak najwięcej wyników. Wyda cały budżet." },
  { id: "cost_cap", label: "Limit kosztów", help: "Średni koszt wyniku nie przekroczy podanej kwoty. Za niska kwota = budżet nie zostanie wydany. Niedostępne przy celu Konwersje w witrynie." },
  { id: "manual", label: "Ręczne ustawianie stawki", help: "Ty ustalasz maksymalną stawkę w aukcji (CPC albo CPM). Za niska stawka = mało wyświetleń; za wysoka = przepłacasz." },
];

/** Zdarzenia konwersji (Insight Tag); identyfikatory jak we wspólnym modelu, nazwy jak w polskim panelu. */
const events = [
  { id: "lead", label: "Potencjalny klient" },
  { id: "complete_registration", label: "Zarejestruj się" },
  { id: "purchase", label: "Kup" },
  { id: "add_to_cart", label: "Dodaj do koszyka" },
  { id: "view_content", label: "Wyświetlenie głównej strony" },
];

/** Tekst wstępu: 150 znaków widać przed „…więcej”, twardy limit 3000. Nagłówek: zalecane 70, limit 200. Opis: 300. */
const LIMITS = { primaryText: 3000, headline: 200, description: 300 };
export const LI_INTRO_VISIBLE = 150;
export const LI_HEADLINE_REC = 70;
/** Karuzela: 2–10 kart. */
export const LI_CAROUSEL_MAX = 10;
/** Minimalny budżet dzienny grupy reklam (10 USD, przeliczone i zaokrąglone). */
export const LI_MIN_DAILY = 40;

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

  if (!c.name.trim()) err("name", tx(lang, "Nazwij kampanię."));
  const objective = objectives.find((o) => o.id === c.objective);
  if (!objective) err("objective", tx(lang, "Wybierz cel."));
  if (c.campaignBudget) {
    if (!c.budget || !(c.budget.amount > 0)) err("budget", tx(lang, "Podaj budżet kampanii (włączony jest dynamiczny budżet grupy)."));
    else if (c.budget.kind === "daily" && c.budget.amount < LI_MIN_DAILY) err("budget", tx(lang, "Dzienny budżet kampanii musi wynosić co najmniej {min} zł.", { min: LI_MIN_DAILY }));
  }
  if (c.adSets.length === 0) err("adSets", tx(lang, "Kampania musi mieć co najmniej jedną grupę reklam."));
  else if (!isLive(c)) err("adSets", tx(lang, "Nic się nie wyświetli: włącz kampanię, co najmniej jedną grupę reklam i reklamę w niej."));
  const bidOk = bidStrategies.some((b) => b.id === c.bidStrategy);

  c.adSets.forEach((s, i) => {
    const p = `adSets.${i}`;
    if (!s.name.trim()) err(`${p}.name`, tx(lang, "Nazwij grupę reklam."));
    const location = objective?.locations.find((l) => l.id === s.conversionLocation);
    if (objective && !location) err(`${p}.conversionLocation`, tx(lang, "Ta grupa reklam nie pasuje do celu kampanii."));
    const goal = location?.goals.find((g) => g.id === s.performanceGoal);
    if (location && !goal) err(`${p}.performanceGoal`, tx(lang, "Wybierz cel optymalizacji."));
    if (goal?.needsPixel && !s.pixel) err(`${p}.pixel`, tx(lang, "Wybierz konwersję mierzoną przez LinkedIn Insight Tag, żeby optymalizować pod konwersje w witrynie."));
    if (goal?.needsPixel && s.pixel && !s.event) err(`${p}.event`, tx(lang, "Wybierz typ konwersji."));
    if (!bidOk) err(`${p}.bidStrategy`, tx(lang, "Wybierz strategię określania stawek."));
    if (c.bidStrategy === "cost_cap" && c.objective === "conversions") err(`${p}.bidStrategy`, tx(lang, "Limit kosztów jest niedostępny przy celu Konwersje w witrynie."));
    if (c.bidStrategy === "cost_cap" && s.performanceGoal === "reach") err(`${p}.bidStrategy`, tx(lang, "Przy optymalizacji pod zasięg dostępne jest tylko maksymalne dostarczanie."));
    if (NEEDS_BID.has(c.bidStrategy) && !(s.bidAmount && s.bidAmount > 0)) err(`${p}.bidAmount`, tx(lang, "Podaj kwotę dla wybranej strategii stawek."));
    else if (c.bidStrategy === "manual" && s.bidAmount !== null && s.bidAmount < 8) warn(`${p}.bidAmount`, tx(lang, "Stawka poniżej 8 zł rzadko wygrywa aukcję na LinkedIn: reklama może się prawie nie wyświetlać."));

    if (!c.campaignBudget) {
      if (!s.budget || !(s.budget.amount > 0)) err(`${p}.budget`, tx(lang, "Podaj budżet grupy reklam."));
      else if (s.budget.kind === "daily" && s.budget.amount < LI_MIN_DAILY) err(`${p}.budget`, tx(lang, "Dzienny budżet grupy reklam musi wynosić co najmniej {min} zł.", { min: LI_MIN_DAILY }));
    }
    const budget = c.campaignBudget ? c.budget : s.budget;
    if (budget?.kind === "lifetime" && !s.end) err(`${p}.end`, tx(lang, "Przy budżecie całkowitym ustaw datę zakończenia."));
    if (s.start < today) err(`${p}.start`, tx(lang, "Data rozpoczęcia jest w przeszłości."));
    if (s.end && s.end < s.start) err(`${p}.end`, tx(lang, "Data zakończenia jest wcześniejsza niż data rozpoczęcia."));
    if (s.end && s.end < today) err(`${p}.end`, tx(lang, "Data zakończenia jest w przeszłości."));
    const days = scheduleDays(s.start, s.end);
    if (budget?.kind === "lifetime" && days && budget.amount / days < LI_MIN_DAILY) err(c.campaignBudget ? "budget" : `${p}.budget`, tx(lang, "Budżet całkowity musi dawać co najmniej {min} zł dziennie.", { min: LI_MIN_DAILY }));

    const a = s.audience;
    if (a.locations.length === 0) err(`${p}.audience.locations`, tx(lang, "Lokalizacja jest wymagana: dodaj co najmniej jedną."));
    for (const l of a.locations) {
      const g = geoOf(l.id);
      if (!g) err(`${p}.audience.locations`, tx(lang, "Nieznana lokalizacja."));
      else if (g.kind === "address" || l.radiusKm) err(`${p}.audience.locations`, tx(lang, "LinkedIn nie kieruje na adres ani promień: wybierz kraj, region albo miasto."));
    }
    if (a.locations.some((l) => l.id === "WORLD")) warn(`${p}.audience.locations`, tx(lang, "Reklama będzie wyświetlana na całym świecie."));
    const users = linkedinAudience(s);
    if (a.locations.length && users < LI_MIN_AUDIENCE) err(`${p}.audience`, tx(lang, "Grupa odbiorców jest zbyt wąska: LinkedIn wymaga co najmniej {min} członków. Usuń część atrybutów albo poszerz lokalizację.", { min: LI_MIN_AUDIENCE }));
    const li = s.linkedin;
    if (!a.advantagePlus && li && !li.functions.length && !li.titles.length && !li.seniorities.length && !li.sizes.length && !li.industries.length) {
      warn(`${p}.audience`, tx(lang, "Bez atrybutów odbiorców reklama trafi do wszystkich członków LinkedIn w lokalizacji, a każde wyświetlenie jest tu drogie."));
    }

    const placements = s.placements.selected;
    if (!placements.includes("li_feed")) err(`${p}.placements`, tx(lang, "Reklama musi wyświetlać się w kanale LinkedIn."));

    if (s.ads.length === 0) err(`${p}.ads`, tx(lang, "Grupa reklam musi mieć co najmniej jedną reklamę."));
    s.ads.forEach((ad, j) => {
      const q = `${p}.ads.${j}`;
      if (!ad.name.trim()) err(`${q}.name`, tx(lang, "Nazwij reklamę."));
      if (!ad.identity) err(`${q}.identity`, tx(lang, "Wybierz stronę firmy, w imieniu której publikujesz reklamę."));
      const video = (m: Ad["media"][number]) => (m.kind === "upload" ? m.declared.video : null);
      if (ad.media.length === 0) err(`${q}.media`, ad.format === "video" ? tx(lang, "Dodaj film.") : ad.format === "carousel" ? tx(lang, "Dodaj obrazy karuzeli.") : tx(lang, "Dodaj obraz."));
      if (ad.format === "carousel" && (ad.media.length < 2 || ad.media.length > LI_CAROUSEL_MAX)) err(`${q}.media`, tx(lang, "Karuzela ma od 2 do {max} kart.", { max: LI_CAROUSEL_MAX }));
      if (ad.format === "video" && ad.media.some((m) => video(m) === false)) err(`${q}.media`, tx(lang, "Reklama wideo wymaga filmu."));
      if (c.objective === "video_views" && ad.format !== "video") err(`${q}.format`, tx(lang, "Cel Wyświetlenia wideo przyjmuje tylko reklamy wideo."));
      if (!ad.primaryText.trim()) err(`${q}.primaryText`, tx(lang, "Dodaj tekst wstępu."));
      if (ad.primaryText.length > LIMITS.primaryText) err(`${q}.primaryText`, tx(lang, "Tekst wstępu może mieć najwyżej {max} znaków.", { max: LIMITS.primaryText }));
      else if (ad.primaryText.length > LI_INTRO_VISIBLE) warn(`${q}.primaryText`, tx(lang, "W kanale widać ok. {n} pierwszych znaków, reszta chowa się pod „…więcej”. Najważniejsze napisz na początku.", { n: LI_INTRO_VISIBLE }));
      if (ad.format !== "video" && !ad.headline.trim()) warn(`${q}.headline`, tx(lang, "Dodaj nagłówek: to drugi najważniejszy tekst reklamy, pod obrazem."));
      if (ad.headline.length > LIMITS.headline) err(`${q}.headline`, tx(lang, "Nagłówek może mieć najwyżej {max} znaków.", { max: LIMITS.headline }));
      if (location?.id === "lead_form") {
        const f = ad.leadForm;
        if (!f) err(`${q}.leadForm`, tx(lang, "Utwórz formularz generowania potencjalnych klientów."));
        else {
          if (!f.name.trim()) err(`${q}.leadForm`, tx(lang, "Nazwij formularz."));
          if (!f.headline.trim()) err(`${q}.leadForm`, tx(lang, "Dodaj nagłówek formularza."));
          if (f.fields.length > LI_MAX_FIELDS) err(`${q}.leadForm`, tx(lang, "Formularz może mieć najwyżej {max} pól.", { max: LI_MAX_FIELDS }));
          if (f.questions.length > LI_MAX_QUESTIONS) err(`${q}.leadForm`, tx(lang, "Najwyżej {max} pytania niestandardowe.", { max: LI_MAX_QUESTIONS }));
          if (!f.privacyUrl.trim()) err(`${q}.leadForm.privacy`, tx(lang, "Podaj adres polityki prywatności: bez niego formularza nie da się zapisać."));
          else if (!validUrl(f.privacyUrl)) err(`${q}.leadForm.privacy`, tx(lang, "Adres polityki prywatności jest nieprawidłowy."));
          if (!f.thankYou.trim()) warn(`${q}.leadForm.thanks`, tx(lang, "Dodaj wiadomość z podziękowaniem: powiedz, co stanie się dalej (np. kiedy zadzwoni handlowiec)."));
          if (f.thankYouUrl && !validUrl(f.thankYouUrl)) err(`${q}.leadForm.thanks`, tx(lang, "Link w potwierdzeniu jest nieprawidłowy."));
          if (f.fields.length > 6) warn(`${q}.leadForm`, tx(lang, "Formularz ma {n} pól. Każde dodatkowe pole obniża liczbę wysłanych formularzy.", { n: f.fields.length }));
        }
      }
      if (location?.id === "website") {
        if (!ad.url.trim()) err(`${q}.url`, tx(lang, "Podaj adres strony docelowej."));
        else if (!validUrl(ad.url)) err(`${q}.url`, tx(lang, "Adres URL jest nieprawidłowy."));
      }
      if (ad.url && !hasAnyUtm(ad.url, ad.urlParams)) warn(`${q}.urlParams`, tx(lang, "Brak parametrów UTM: w Google Analytics ruch z LinkedIna nie będzie odróżniony od innego."));
      const aspects = ad.media.map((m) => (m.kind === "upload" ? m.aspect : aspectOf(m.id))).filter((x): x is Aspect => !!x);
      if (ad.format !== "video" && aspects.some((asp) => asp === "9:16")) warn(`${q}.media`, tx(lang, "Obraz 9:16 w kanale LinkedIn jest przycinany. Najlepiej działa 1,91:1 (1200 × 628), kwadrat albo 4:5."));
    });
  });

  const on = c.adSets.filter((s) => s.on);
  if (allAds(c).length > 0 && on.length > 3) {
    const perSet = c.campaignBudget ? (c.budget?.amount ?? 0) / on.length : Math.min(...on.map((s) => s.budget?.amount ?? 0));
    if (perSet < 150) warn("adSets", tx(lang, "Wiele grup z małym budżetem: żadna nie zbierze danych, żeby wyjść z fazy nauki."));
  }
  return out;
}

export const linkedinPlatform: PlatformDef = {
  id: "linkedin",
  name: "LinkedIn",
  levels: { campaign: "Kampania", adSet: "Grupa reklam", adSets: "Grupy reklam", ad: "Reklama", ads: "Reklamy" },
  objectives,
  placements: LI_PLACEMENTS,
  ctas,
  bidStrategies,
  // LinkedIn nie ma w kreatorze kategorii reklam specjalnych jak Meta (ograniczenia są w zasadach reklamowych).
  specialCategories: [],
  events,
  limits: LIMITS,
  // Drogie wyświetlenia (CPM ok. 125 zł w EMEA), niski CTR; liczy się trafność i wiarygodność, a nie hook z TikToka.
  bench: {
    cpm: 125,
    ctr: 0.0045,
    learningEvents: 15,
    minDaily: LI_MIN_DAILY,
    creative: { hook: 0.25, native: 0.3, relevance: 0.35, text: 0.1, hookCut: 0, nativeCut: 0.3 },
    fatigue: { start: 3, rate: 0.2 },
    minAudience: 20_000,
  },
  terms: {
    autoAudience: "rozszerzenie grupy odbiorców",
    autoPlacements: "Sieć odbiorców LinkedIn",
    verticalPlaces: "kanale LinkedIn",
    pixel: "LinkedIn Insight Tag klienta",
    purchase: "Potencjalny klient",
    utmSource: "linkedin",
  },
  // Slajdy w pem-ppc, blok 4, temat 3 „LinkedIn” (116 kierowanie, 117 reklama i formularz, 118 koszt leada, 119 domyślne przełączniki i formularz).
  slides: {
    goal: { deck: "pem-ppc", slide: 118 },
    budget: { deck: "pem-ppc", slide: 118 },
    geo: { deck: "pem-ppc", slide: 116 },
    demo: { deck: "pem-ppc", slide: 116 },
    breadth: { deck: "pem-ppc", slide: 116 },
    professional: { deck: "pem-ppc", slide: 116 },
    expansion: { deck: "pem-ppc", slide: 119 },
    network: { deck: "pem-ppc", slide: 119 },
    placements: { deck: "pem-ppc", slide: 119 },
    creative: { deck: "pem-ppc", slide: 117 },
    copy: { deck: "pem-ppc", slide: 117 },
    leadform: { deck: "pem-ppc", slide: 119 },
  },
  validate: (c, today, aspectOf, lang) => liveIssues(c, validate(c, today, aspectOf, lang)),
  audienceUsers: linkedinAudience,
  targetingFit: linkedinTargetingFit,
  adCvr: linkedinAdCvr,
  leadRate: linkedinLeadRate,
};
