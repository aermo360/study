/**
 * Finał gry „Wojna agencji” (boss): escape room „Zamknięci” we Wrocławiu. Jeden klient, jeden wspólny budżet
 * i trzy kampanie (Meta, TikTok, Google Search) o tym samym produkcie i w tych samych dniach. Drużyna dzieli budżet,
 * a trzy osoby konfigurują kampanie równolegle. Każdy konstruktor przyjmuje kwotę przydzieloną przez drużynę
 * (domyślnie po równo); optymalny podział jest w boss.ts (tylko serwer).
 */
import { emptyCampaign } from "../draft";
import { zl } from "../format";
import { tx, type Lang } from "../i18n";
import type { Scenario, SearchMarket, SearchQuery } from "../scenario-types";
import { cityForms } from "./cities";
import { ad, adSet, audience, campaign, lib, UTM, UTM_TT } from "./build";
import { adGroup, rsaAd, searchCampaign, searchTruth } from "./google-build";

export const ZAMKNIECI = {
  name: "Zamknięci",
  domain: "zamknieci.pl",
  address: "ul. Ruska 46",
  phone: "+48 71 320 11 22",
  today: "2027-01-08",
  start: "2027-01-11",
  end: "2027-01-17",
  days: 7,
  totalBudget: 4200,
  aov: 180,
  margin: 0.7,
} as const;

const Z = ZAMKNIECI;
const DEFAULT_PART = Z.totalBudget / 3;
const url = (p: string) => `https://${Z.domain}${p}`;
const page = "Zamknięci Escape Room";

/** Wrocław w formach języka gracza (polskie formy dla polskiej treści). */
const wroclaw = (lang?: Lang) => cityForms(lang, "PL-WRO", { nom: "Wrocław", gen: "Wrocławia", loc: "we Wrocławiu" });

/**
 * Wspólne akapity briefu (ten sam klient, produkt i daty w trzech kampaniach). `part` = zdanie o kwocie kanału;
 * bez niego to brief wspólny dla całej drużyny (ekran podziału budżetu).
 */
function sharedParagraphs(lang: Lang | undefined, part: string | null): string[] {
  const city = wroclaw(lang);
  return [
    tx(lang, "Mamy trzy pokoje escape room przy {address} {loc}, a od 11 stycznia otwieramy czwarty: „Laboratorium”. Gra trwa 60 minut, drużyna to 2–6 osób, cena za pokój od 160 do 200 zł.", { address: Z.address, loc: city.loc }),
    tx(lang, "Gracze rezerwują i płacą online na {page} (to nasza sprzedaż), część dzwoni ({phone}). Przyjeżdżają z {city}, najczęściej osoby 18–44 lata: znajomi, pary, firmy na integrację.", { page: `${Z.domain}/rezerwacja`, phone: Z.phone, city: city.gen }),
    [tx(lang, "Na tydzień otwarcia (11–17 stycznia) mamy {budget} na Meta, TikToka i Google razem. Podział ustala Wasza drużyna.", { budget: zl(Z.totalBudget) }), part].filter(Boolean).join(" "),
    tx(lang, "Z poprzednich kampanii: w Google rezerwacja kosztowała ok. 16 zł, ale przy budżecie 300 zł dziennie wydawało się tylko ok. 150 zł dziennie (więcej osób nie szukało). Na Facebooku i Instagramie rezerwacja kosztowała ok. 55 zł, a na TikToku, który próbowaliśmy raz, ok. 75 zł."),
  ];
}

/** Fakty briefu; bez kanału (`channel` = null) bez obu pozycji budżetu (brief wspólny drużyny). */
function sharedFacts(lang: Lang | undefined, channel: { name: string; amount: number } | null): { label: string; value: string }[] {
  return [
    { label: tx(lang, "Cel"), value: tx(lang, "Rezerwacje opłacone online") },
    ...(channel
      ? [
          { label: tx(lang, "Budżet całej akcji"), value: tx(lang, "{budget} (Meta + TikTok + Google)", { budget: zl(Z.totalBudget) }) },
          { label: tx(lang, "Budżet: {channel}", { channel: channel.name }), value: tx(lang, "{budget} na 7 dni", { budget: zl(channel.amount) }) },
        ]
      : []),
    { label: tx(lang, "Termin"), value: tx(lang, "11–17 stycznia 2027") },
    { label: tx(lang, "Gdzie"), value: `${wroclaw(lang).nom}, ${Z.address}` },
    { label: tx(lang, "Grupa"), value: tx(lang, "{ages} lata", { ages: "18–44" }) },
    { label: tx(lang, "Średnia rezerwacja"), value: `${Z.aov} zł` },
    { label: tx(lang, "Marża"), value: "70%" },
    { label: tx(lang, "Koszt rezerwacji wcześniej"), value: tx(lang, "Google ok. 16 zł, Meta ok. 55 zł, TikTok ok. 75 zł") },
    { label: tx(lang, "Google: popyt"), value: tx(lang, "Przy 300 zł dziennie wydawało się ok. 150 zł") },
    { label: tx(lang, "Strona"), value: url("/rezerwacja") },
  ];
}

/** Brief finału wspólny dla drużyny: bez kwoty kanału (tę ustala podział) i bez akapitu o konkretnej platformie. */
export function zamknieciSharedBrief(lang?: Lang): { paragraphs: string[]; facts: { label: string; value: string }[] } {
  return { paragraphs: sharedParagraphs(lang, null), facts: sharedFacts(lang, null) };
}

function brief(lang: Lang | undefined, channel: string, amount: number, budget: Scenario["brief"]["budget"], extra: string): Scenario["brief"] {
  return {
    goal: "sales",
    paragraphs: [...sharedParagraphs(lang, tx(lang, "Twoja część na {channel}: {amount}.", { channel, amount: zl(amount) })), extra],
    facts: sharedFacts(lang, { name: channel, amount }),
    domain: Z.domain,
    aov: Z.aov,
    margin: Z.margin,
    budget,
    start: Z.start,
    end: Z.end,
    cpa: 55,
    outcome: tx(lang, "Rezerwacje"),
  };
}

const client = (lang: Lang | undefined, accounts?: string[]): Scenario["client"] => ({
  name: Z.name,
  industry: "Escape room",
  page,
  about: tx(lang, "Escape room {loc} ({address}): cztery pokoje, rezerwacja i płatność online.", { loc: wroclaw(lang).loc, address: Z.address }),
  ...(accounts ? { accounts } : {}),
});

const round2 = (n: number) => Math.round(n * 100) / 100;

export function zamknieciMeta(amount: number = DEFAULT_PART, lang?: Lang): Scenario {
  const budget = round2(amount);
  return {
    id: "boss-zamknieci-meta",
    platform: "meta",
    kind: "brief",
    title: tx(lang, "Zamknięci (finał): kampania Meta"),
    lead: tx(lang, "Escape room otwiera nowy pokój. Twoja część wspólnego budżetu idzie na Facebooka i Instagrama."),
    minutes: 15,
    maxPoints: 100,
    ready: true,
    client: client(lang),
    today: Z.today,
    brief: brief(lang, "Meta", budget, { kind: "lifetime", amount: budget }, tx(lang, "Piksel Meta mierzy opłacone rezerwacje jako „Zakup”. W bibliotece są nagrania z pokoi, zdjęcia drużyn i grafiki. Wybierzcie, co pokaże emocje gry.")),
    truth: {
      geo: [{ id: "PL-WRO" }],
      ageMin: 18,
      ageMax: 44,
      gender: "all",
      interests: ["entertainment", "board-games"],
      cvr: 0.035,
      objectives: ["sales"],
      goals: ["conversions", "value"],
      event: "purchase",
      ctas: ["book_now", "shop_now", "learn_more"],
      special: [],
      bestCreatives: ["zm-reaction", "zm-group"],
    },
    creatives: ["zm-reaction", "zm-group", "zm-trailer", "zm-text", "zm-stock"],
    start: emptyCampaign("c-start"),
    reference: campaign({
      id: "c-ref",
      name: "Zamknięci | Sprzedaż | Laboratorium",
      objective: "sales",
      adSets: [
        adSet({
          id: "s-ref",
          name: "Wrocław | 18–44 | Advantage+",
          start: Z.start,
          end: Z.end,
          budget: { kind: "lifetime", amount: budget },
          audience: audience({ advantagePlus: true, locations: [{ id: "PL-WRO" }], ageMin: 18, ageMax: 44, interests: ["entertainment"] }),
          ads: [
            ad({ id: "a-ref-1", name: "Ostatnie 30 sekund | 9:16", identity: page, format: "video", media: [lib("zm-reaction")], primaryText: "Zostało 30 sekund i ostatnia kłódka. Nowy pokój „Laboratorium” już otwarty.", headline: "Zarezerwuj pokój online", cta: "book_now", url: url("/rezerwacja"), urlParams: UTM("laboratorium_0127") }),
            ad({ id: "a-ref-2", name: "Drużyna 58:12 | 4:5", identity: page, media: [lib("zm-group")], primaryText: "Wyszli w 58:12. A Wy? Escape room przy ul. Ruskiej, 2–6 osób, 60 minut.", headline: "Nowy pokój: Laboratorium", cta: "book_now", url: url("/rezerwacja"), urlParams: UTM("laboratorium_0127") }),
          ],
        }),
      ],
    }),
  };
}

export function zamknieciTikTok(amount: number = DEFAULT_PART, lang?: Lang): Scenario {
  const budget = round2(amount);
  return {
    id: "boss-zamknieci-tiktok",
    platform: "tiktok",
    kind: "brief",
    title: tx(lang, "Zamknięci (finał): kampania TikTok"),
    lead: tx(lang, "Escape room otwiera nowy pokój. Twoja część wspólnego budżetu idzie na TikToka."),
    minutes: 15,
    maxPoints: 100,
    ready: true,
    client: client(lang, ["@zamknieci.wroclaw"]),
    today: Z.today,
    brief: brief(lang, "TikTok", budget, { kind: "lifetime", amount: budget }, tx(lang, "Piksel TikTok mierzy opłacone rezerwacje jako „Ukończona płatność”. W bibliotece są filmy z pokoi, zwiastun i intro z logo. Pamiętajcie o minimum 80 zł dziennie na grupę reklam.")),
    truth: {
      geo: [{ id: "PL-WRO" }],
      ageMin: 18,
      ageMax: 44,
      gender: "all",
      interests: ["entertainment", "video-entertainment"],
      cvr: 0.013,
      objectives: ["sales"],
      goals: ["conversions", "value"],
      event: "purchase",
      ctas: ["book_now", "shop_now", "learn_more"],
      special: [],
      bestCreatives: ["zm-pov", "zm-reaction"],
    },
    creatives: ["zm-pov", "zm-reaction", "zm-trailer", "zm-logo"],
    start: emptyCampaign("c-start"),
    reference: campaign({
      id: "c-ref",
      name: "Zamknięci | Sprzedaż | Laboratorium",
      objective: "sales",
      adSets: [
        adSet({
          id: "s-ref",
          name: "Wrocław | 18–44 | automatyczne",
          start: Z.start,
          end: Z.end,
          budget: { kind: "lifetime", amount: budget },
          audience: audience({ advantagePlus: true, locations: [{ id: "PL-WRO" }], ageMin: 18, ageMax: 44, interests: ["video-entertainment"] }),
          ads: [
            ad({ id: "a-ref-1", name: "POV 60 minut | 9:16", identity: page, format: "video", media: [lib("zm-pov")], primaryText: "Masz 60 minut, żeby wyjść. Nowy pokój Laboratorium we Wrocławiu.", cta: "book_now", url: url("/rezerwacja"), urlParams: UTM_TT("laboratorium_0127") }),
            ad({ id: "a-ref-2", name: "Ostatnie 30 sekund | 9:16", identity: page, format: "video", media: [lib("zm-reaction")], primaryText: "Zostało 30 sekund i ostatnia kłódka. Dacie radę szybciej?", cta: "book_now", url: url("/rezerwacja"), urlParams: UTM_TT("laboratorium_0127") }),
          ],
        }),
      ],
    }),
  };
}

/** Liczby w puli pisane „na oko” (proporcje fraz); ×6 to dzienne wyszukiwania we Wrocławiu. */
const VOLUME = 6;

const q = (text: string, volume: number, intent: SearchQuery["intent"], cpc: number, theme: string | null, local: boolean, related?: string[]): SearchQuery => ({
  text,
  volume: volume * VOLUME,
  intent,
  cpc,
  theme,
  local,
  ...(related ? { related } : {}),
});

/** Popyt w wyszukiwarce jest ograniczony: tyle osób dziennie szuka escape roomu we Wrocławiu (tego Google nie przeskoczy). */
export const ZAMKNIECI_MARKET: SearchMarket = {
  queries: [
    q("escape room wrocław", 40, "buy", 2.6, "escape", true),
    q("escape room wrocław rezerwacja", 8, "buy", 2.8, "escape", true),
    q("pokój zagadek wrocław", 10, "buy", 2.4, "escape", true),
    q("escape room", 30, "buy", 2.2, "escape", false),
    q("escape room dla dwojga", 6, "buy", 2.2, "escape", false),
    q("escape room cena", 8, "price", 2, "escape", false),
    q("najlepszy escape room wrocław opinie", 6, "research", 1.8, "escape", true),
    q("integracja firmowa wrocław", 8, "buy", 4, "firmy", true),
    q("escape room dla firm", 5, "buy", 3.5, "firmy", false),
    q("team building wrocław", 5, "buy", 4, "firmy", true),
    q("escape room praca", 5, "job", 1, null, false),
    q("escape room online za darmo", 10, "free", 1, null, false, ["escape room"]),
    q("escape room do druku", 8, "diy", 0.8, null, false, ["escape room"]),
    q("jak zrobić escape room w domu", 10, "diy", 0.8, null, false, ["escape room"]),
    q("escape room gra planszowa", 12, "shop", 1, null, false, ["escape room"]),
    q("escape room kraków", 8, "elsewhere", 2.5, null, false),
  ],
  themes: [
    { id: "escape", label: "Escape room (gracze)", page: "/rezerwacja" },
    { id: "firmy", label: "Integracja dla firm", page: "/dla-firm" },
  ],
  badPages: ["/praca", "/blog"],
  conversionSplit: { purchase: 0.8, phone_call: 0.2 },
  typicalCpc: 2.5,
};

export function zamknieciGoogle(amount: number = DEFAULT_PART, lang?: Lang): Scenario {
  const total = round2(amount);
  const daily = round2(amount / Z.days);
  return {
    id: "boss-zamknieci-google",
    platform: "google",
    kind: "brief",
    title: tx(lang, "Zamknięci (finał): kampania Google Search"),
    lead: tx(lang, "Escape room otwiera nowy pokój. Twoja część wspólnego budżetu idzie na reklamy w wyszukiwarce."),
    minutes: 15,
    maxPoints: 100,
    ready: true,
    client: client(lang),
    today: Z.today,
    brief: brief(
      lang,
      "Google",
      total,
      { kind: "daily", amount: daily },
      tx(lang, "W Google ustawiacie budżet dzienny: {daily} (część na 7 dni podzielona na dni). Tag Google mierzy opłacone rezerwacje („Zakup”) i połączenia. Mamy podstrony {page1} i {page2} (integracje firmowe). Nie płacimy za szukających pracy, gier online, wersji do druku i planszówek.", { daily: zl(daily), page1: `${Z.domain}/rezerwacja`, page2: `${Z.domain}/dla-firm` }),
    ),
    truth: searchTruth({ geo: [{ id: "PL-WRO" }], cvr: 0.09, objectives: ["sales"] }),
    creatives: [],
    start: { id: "c-gz", name: "", on: true, objective: null, specialCategories: [], campaignBudget: true, budget: null, bidStrategy: "conversions", adSets: [] },
    reference: searchCampaign({
      id: "c-gz",
      name: "Zamknięci | Search | Wrocław",
      objective: "sales",
      budget: daily,
      google: {
        start: Z.start,
        end: Z.end,
        focus: "conversions",
        conversionGoals: ["purchase", "phone_call"],
        searchPartners: false,
        display: false,
        locations: [{ id: "PL-WRO" }],
        locationMode: "presence",
        negatives: ['"praca"', "darmo", "online", '"do druku"', '"jak zrobić"', "planszowa", "kraków"],
        sitelinks: [
          { text: "Nowy pokój: Laboratorium", line1: "Otwarcie 11 stycznia", line2: "2–6 osób, 60 minut", url: url("/rezerwacja") },
          { text: "Rezerwacja online", line1: "Wolne terminy na dziś", line2: "Płatność od razu", url: url("/rezerwacja") },
          { text: "Integracja dla firm", line1: "Kilka pokoi naraz", line2: "Faktura VAT", url: url("/dla-firm") },
          { text: "Cennik", line1: "Od 160 zł za pokój", line2: "Cena za całą drużynę", url: url("/") },
        ],
        callouts: ["4 pokoje w centrum", "Od 160 zł za drużynę", "Gra dla 2–6 osób", "Faktura dla firm"],
        snippet: { header: "Typy", values: ["Laboratorium", "Skarbiec", "Więzienie", "Strych"] },
        phone: Z.phone,
      },
      adSets: [
        adGroup({
          id: "g-gz-1",
          name: "Escape room Wrocław",
          start: Z.start,
          keywords: ['"escape room wrocław"', "[escape room wrocław]", '"escape room"', '"pokój zagadek"'],
          ads: [
            rsaAd({
              id: "a-gz-1",
              url: url("/rezerwacja"),
              path1: "escape-room",
              path2: "wroclaw",
              headlines: [
                "Escape Room Wrocław",
                "Nowy pokój: Laboratorium",
                "Pokój zagadek w centrum",
                "Rezerwacja online",
                "Od 160 zł za drużynę",
                "Gra dla 2–6 osób",
                "60 minut, jedno wyjście",
                "Wolne terminy na dziś",
                "Escape room dla dwojga",
              ],
              descriptions: ["Nowy pokój Laboratorium przy ul. Ruskiej we Wrocławiu. 2–6 osób, 60 minut.", "Zarezerwuj i zapłać online. Cena za całą drużynę, od 160 zł."],
            }),
          ],
        }),
        adGroup({
          id: "g-gz-2",
          name: "Integracja dla firm",
          start: Z.start,
          keywords: ['"integracja firmowa"', '"escape room dla firm"', '"team building"'],
          ads: [
            rsaAd({
              id: "a-gz-2",
              url: url("/dla-firm"),
              path1: "dla-firm",
              headlines: [
                "Integracja firmowa Wrocław",
                "Escape room dla firm",
                "Team building w centrum",
                "Kilka pokoi naraz",
                "Do 24 osób jednocześnie",
                "Faktura VAT",
                "Termin także wieczorem",
                "Wycena w 1 dzień",
              ],
              descriptions: ["Integracja firmowa w escape roomie: cztery pokoje naraz, do 24 osób.", "Zapytaj o termin i wycenę. Faktura VAT, płatność przelewem."],
            }),
          ],
        }),
      ],
    }),
    search: ZAMKNIECI_MARKET,
  };
}
