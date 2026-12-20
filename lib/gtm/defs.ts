/**
 * Definicje typów tagów, reguł i zmiennych: etykiety po polsku i pola formularzy.
 * Etykiety potwierdzone w polskiej pomocy GTM (support.google.com/tagmanager, hl=pl, 2026-11-27):
 * „Inicjacja zgody”, „Zdarzenie inicjujące”, „Wyświetlenie strony”, „Element DOM dostępny”, „Wczytanie okna”, „Grupa reguł”,
 * „równa się”, „zawiera”, „jest mniejsze niż”, „pasuje do wyrażenia regularnego”, nazwy zmiennych wbudowanych, ustawienia zgody,
 * „Prześlij”, „Opublikuj”, „Nazwa wersji”, „Wyjątki”, „Tag Google”, „Tag łączący konwersje”.
 * Pozostałe to tłumaczenia do potwierdzenia na koncie prowadzącego (lista w CHANGELOG).
 */
import type { BuiltIn, ConsentType, FiringOption, Op, ParamValue, TagType, TriggerType, UrlComponent, VariableType } from "./model";

export type FieldDef =
  | { key: string; label: string; kind: "text"; placeholder?: string; help?: string; required?: boolean }
  | { key: string; label: string; kind: "select"; options: { value: string; label: string }[]; help?: string }
  | { key: string; label: string; kind: "rows"; nameLabel: string; valueLabel: string; addLabel: string; help?: string; suggestions?: string[] }
  | { key: string; label: string; kind: "checkbox"; help?: string }
  | { key: string; label: string; kind: "code"; help?: string };

export type TagDef = {
  type: TagType;
  label: string;
  /** Kto dostarcza: Google albo szablon z Galerii szablonów społeczności. */
  vendor: string;
  group: "google" | "gallery" | "custom";
  description: string;
  fields: FieldDef[];
  /** Tag Google ma wbudowane mechanizmy sprawdzania zgody (Consent Mode). */
  builtInConsent: ConsentType[];
  /** Pole, które w UI pokazujemy tylko, gdy inne pole ma daną wartość. */
  showIf?: Record<string, { key: string; equals: string }>;
};

export const META_EVENTS = [
  "PageView",
  "ViewContent",
  "Search",
  "AddToCart",
  "AddToWishlist",
  "InitiateCheckout",
  "AddPaymentInfo",
  "Purchase",
  "Lead",
  "CompleteRegistration",
  "Contact",
  "Subscribe",
];

export const TIKTOK_EVENTS = [
  "PageView",
  "ViewContent",
  "Search",
  "AddToCart",
  "AddToWishlist",
  "InitiateCheckout",
  "AddPaymentInfo",
  "Purchase",
  "Lead",
  "CompleteRegistration",
  "Contact",
  "Subscribe",
  // Starsze nazwy, nadal przyjmowane przez TikTok (Purchase zastąpił CompletePayment, Lead zastąpił SubmitForm).
  "CompletePayment",
  "SubmitForm",
  "PlaceAnOrder",
];

export const TAG_DEFS: Record<TagType, TagDef> = {
  googleTag: {
    type: "googleTag",
    label: "Tag Google",
    vendor: "Google",
    group: "google",
    description: "Wczytuje Google Analytics 4 (albo inną usługę Google) i domyślnie wysyła page_view.",
    builtInConsent: ["analytics_storage"],
    fields: [
      { key: "tagId", label: "Identyfikator tagu", kind: "text", placeholder: "G-XXXXXXXXXX", required: true, help: "Identyfikator pomiaru GA4 ze strumienia danych, zaczyna się od G-." },
      {
        key: "config",
        label: "Parametry konfiguracji",
        kind: "rows",
        nameLabel: "Parametr konfiguracji",
        valueLabel: "Wartość",
        addLabel: "Dodaj parametr",
        suggestions: ["send_page_view", "debug_mode", "cookie_domain", "user_id"],
      },
    ],
  },
  ga4Event: {
    type: "ga4Event",
    label: "Google Analytics: zdarzenie GA4",
    vendor: "Google",
    group: "google",
    description: "Wysyła do GA4 jedno zdarzenie z parametrami, np. generate_lead albo purchase.",
    builtInConsent: ["analytics_storage"],
    fields: [
      { key: "measurementId", label: "Identyfikator pomiaru", kind: "text", placeholder: "G-XXXXXXXXXX", required: true },
      { key: "eventName", label: "Nazwa zdarzenia", kind: "text", placeholder: "np. generate_lead", required: true, help: "Małe litery i podkreślenia. Nazwy zalecane przez Google: generate_lead, add_to_cart, purchase…" },
      {
        key: "eventParams",
        label: "Parametry zdarzenia",
        kind: "rows",
        nameLabel: "Nazwa parametru",
        valueLabel: "Wartość",
        addLabel: "Dodaj parametr",
        suggestions: ["value", "currency", "transaction_id", "items", "link_url", "link_text", "platform", "form_id", "method"],
      },
      { key: "sendEcommerce", label: "Wysyłaj dane e-commerce (źródło: warstwa danych)", kind: "checkbox", help: "Tag weźmie obiekt ecommerce z warstwy danych: items, value, currency, transaction_id." },
    ],
  },
  adsConversion: {
    type: "adsConversion",
    label: "Śledzenie konwersji Google Ads",
    vendor: "Google",
    group: "google",
    description: "Zapisuje konwersję w Google Ads, np. zakup z wartością.",
    builtInConsent: ["ad_storage"],
    fields: [
      { key: "conversionId", label: "Identyfikator konwersji", kind: "text", placeholder: "np. 1234567890", required: true, help: "Same cyfry, bez „AW-”." },
      { key: "conversionLabel", label: "Etykieta konwersji", kind: "text", placeholder: "np. AbC-D_efG", required: true },
      { key: "value", label: "Wartość konwersji", kind: "text", placeholder: "{{…}}" },
      { key: "transactionId", label: "Identyfikator transakcji", kind: "text", placeholder: "{{…}}" },
      { key: "currency", label: "Kod waluty", kind: "text", placeholder: "PLN" },
    ],
  },
  conversionLinker: {
    type: "conversionLinker",
    label: "Tag łączący konwersje",
    vendor: "Google",
    group: "google",
    description: "Zapisuje identyfikator kliknięcia reklamy (gclid) w pliku cookie, żeby konwersja trafiła do właściwej reklamy.",
    builtInConsent: ["ad_storage"],
    fields: [],
  },
  metaPixel: {
    type: "metaPixel",
    label: "Facebook Pixel",
    vendor: "facebookarchive · Galeria szablonów społeczności",
    group: "gallery",
    description: "Piksel Meta: inicjuje piksel i wysyła zdarzenie standardowe albo niestandardowe.",
    builtInConsent: [],
    fields: [
      { key: "pixelId", label: "Facebook Pixel ID(s)", kind: "text", placeholder: "np. 1234567890123456", required: true },
      {
        key: "eventName",
        label: "Event Name",
        kind: "select",
        options: [...META_EVENTS.map((e) => ({ value: e, label: e })), { value: "custom", label: "Custom…" }],
      },
      { key: "customEventName", label: "Custom Event Name", kind: "text", placeholder: "np. NewsletterSignup" },
      {
        key: "objectProps",
        label: "Object Properties",
        kind: "rows",
        nameLabel: "Property Name",
        valueLabel: "Property Value",
        addLabel: "Add property",
        suggestions: ["value", "currency", "content_ids", "content_type", "content_name", "num_items"],
      },
      { key: "eventId", label: "Event ID", kind: "text", placeholder: "{{…}}", help: "Ten sam identyfikator wysyła serwer (Conversions API): Meta usunie duplikat." },
    ],
    showIf: { customEventName: { key: "eventName", equals: "custom" } },
  },
  tiktokPixel: {
    type: "tiktokPixel",
    label: "TikTok Pixel",
    vendor: "TikTok · Galeria szablonów społeczności",
    group: "gallery",
    description: "Piksel TikTok: wysyła zdarzenie standardowe z parametrami.",
    builtInConsent: [],
    fields: [
      { key: "pixelId", label: "Pixel ID", kind: "text", placeholder: "np. CXXXXXXXXXXXXXXXXXXX", required: true },
      { key: "eventName", label: "Event", kind: "select", options: TIKTOK_EVENTS.map((e) => ({ value: e, label: e })) },
      {
        key: "eventParams",
        label: "Parameters",
        kind: "rows",
        nameLabel: "Parameter",
        valueLabel: "Value",
        addLabel: "Add parameter",
        suggestions: ["value", "currency", "content_id", "content_type", "content_name", "quantity"],
      },
      { key: "eventId", label: "Event ID", kind: "text", placeholder: "{{…}}" },
    ],
  },
  clarity: {
    type: "clarity",
    label: "Microsoft Clarity - Official",
    vendor: "Microsoft · Galeria szablonów społeczności",
    group: "gallery",
    description: "Wczytuje Microsoft Clarity: mapy cieplne i nagrania sesji. Uruchamiaj raz na stronę.",
    builtInConsent: [],
    fields: [{ key: "projectId", label: "Clarity Project ID", kind: "text", placeholder: "np. a1b2c3d4e5", required: true, help: "Identyfikator projektu z ustawień Clarity (10 znaków)." }],
  },
  html: {
    type: "html",
    label: "Niestandardowy kod HTML",
    vendor: "Google",
    group: "custom",
    description: "Dowolny kod HTML i JavaScript. W symulatorze kod nie jest wykonywany.",
    builtInConsent: [],
    fields: [{ key: "html", label: "HTML", kind: "code", help: "Symulator nie wykonuje tego kodu: użyj gotowego typu tagu." }],
  },
};

export const TAG_ORDER: TagType[] = ["googleTag", "ga4Event", "adsConversion", "conversionLinker", "metaPixel", "tiktokPixel", "clarity", "html"];

/** Domyślne parametry nowego tagu danego typu. */
export function defaultParams(type: TagType): Record<string, ParamValue> {
  const p: Record<string, ParamValue> = {};
  for (const f of TAG_DEFS[type].fields) {
    if (f.kind === "rows") p[f.key] = [];
    else if (f.kind === "checkbox") p[f.key] = false;
    else if (f.kind === "select") p[f.key] = f.options[0]?.value ?? "";
    else p[f.key] = "";
  }
  return p;
}

export type TriggerDef = {
  type: TriggerType;
  label: string;
  group: "Wyświetlenie strony" | "Kliknięcie" | "Interakcja użytkownika" | "Inne";
  /** Etykieta wyboru „Wszystkie …” / „Niektóre …” (null = brak wyboru). */
  allLabel: string | null;
  someLabel: string | null;
  /** Zdarzenie GTM, przy którym reguła jest sprawdzana (customEvent: własne, group: gtm.triggerGroup). */
  gtmEvent: string;
  description: string;
};

export const TRIGGER_DEFS: Record<TriggerType, TriggerDef> = {
  consentInit: {
    type: "consentInit",
    label: "Inicjacja zgody",
    group: "Wyświetlenie strony",
    allLabel: null,
    someLabel: null,
    gtmEvent: "gtm.init_consent",
    description: "Przed wszystkim innym: tylko dla tagów ustawiających zgodę.",
  },
  init: {
    type: "init",
    label: "Zdarzenie inicjujące",
    group: "Wyświetlenie strony",
    allLabel: null,
    someLabel: null,
    gtmEvent: "gtm.init",
    description: "Przed wyświetleniem strony, po inicjacji zgody.",
  },
  pageview: {
    type: "pageview",
    label: "Wyświetlenie strony",
    group: "Wyświetlenie strony",
    allLabel: "Wszystkie wyświetlenia strony",
    someLabel: "Niektóre wyświetlenia strony",
    gtmEvent: "gtm.js",
    description: "Gdy przeglądarka zaczyna wczytywać stronę (zdarzenie gtm.js).",
  },
  domReady: {
    type: "domReady",
    label: "Element DOM dostępny",
    group: "Wyświetlenie strony",
    allLabel: "Wszystkie zdarzenia Element DOM dostępny",
    someLabel: "Niektóre zdarzenia Element DOM dostępny",
    gtmEvent: "gtm.dom",
    description: "Gdy kod HTML strony jest wczytany (gtm.dom).",
  },
  windowLoaded: {
    type: "windowLoaded",
    label: "Wczytanie okna",
    group: "Wyświetlenie strony",
    allLabel: "Wszystkie zdarzenia Wczytanie okna",
    someLabel: "Niektóre zdarzenia Wczytanie okna",
    gtmEvent: "gtm.load",
    description: "Gdy strona wczytała się w całości, z obrazami (gtm.load).",
  },
  clickAll: {
    type: "clickAll",
    label: "Kliknięcie – wszystkie elementy",
    group: "Kliknięcie",
    allLabel: "Wszystkie kliknięcia",
    someLabel: "Niektóre kliknięcia",
    gtmEvent: "gtm.click",
    description: "Kliknięcie dowolnego elementu: przycisku, obrazka, linku.",
  },
  clickLinks: {
    type: "clickLinks",
    label: "Kliknięcie – tylko linki",
    group: "Kliknięcie",
    allLabel: "Wszystkie kliknięcia linków",
    someLabel: "Niektóre kliknięcia linków",
    gtmEvent: "gtm.linkClick",
    description: "Kliknięcie linku (elementu a z adresem).",
  },
  formSubmit: {
    type: "formSubmit",
    label: "Przesłanie formularza",
    group: "Interakcja użytkownika",
    allLabel: "Wszystkie formularze",
    someLabel: "Niektóre formularze",
    gtmEvent: "gtm.formSubmit",
    description: "Wysłanie formularza na stronie.",
  },
  scrollDepth: {
    type: "scrollDepth",
    label: "Głębokość przewijania",
    group: "Interakcja użytkownika",
    allLabel: "Wszystkie strony",
    someLabel: "Niektóre strony",
    gtmEvent: "gtm.scrollDepth",
    description: "Przewinięcie strony do progu w procentach.",
  },
  customEvent: {
    type: "customEvent",
    label: "Zdarzenie niestandardowe",
    group: "Inne",
    allLabel: "Wszystkie zdarzenia niestandardowe",
    someLabel: "Niektóre zdarzenia niestandardowe",
    gtmEvent: "",
    description: "Zdarzenie wypchnięte przez stronę do warstwy danych: dataLayer.push({event: 'nazwa'}).",
  },
  group: {
    type: "group",
    label: "Grupa reguł",
    group: "Inne",
    allLabel: null,
    someLabel: null,
    gtmEvent: "gtm.triggerGroup",
    description: "Uruchamia się, gdy każda z wybranych reguł zajdzie co najmniej raz na stronie.",
  },
};

export const TRIGGER_ORDER: TriggerType[] = [
  "consentInit",
  "init",
  "pageview",
  "domReady",
  "windowLoaded",
  "clickAll",
  "clickLinks",
  "formSubmit",
  "scrollDepth",
  "customEvent",
  "group",
];

/** Typy reguł z GTM, których symulator nie obsługuje (pokazywane jako niedostępne). */
export const TRIGGER_UNAVAILABLE = ["Widoczność elementu", "Film w YouTube", "Zmiana historii", "Błąd JavaScriptu", "Licznik czasu"];

export const OP_LABELS: Record<Op, string> = {
  equals: "równa się",
  contains: "zawiera",
  startsWith: "zaczyna się od",
  endsWith: "kończy się na",
  regex: "pasuje do wyrażenia regularnego",
  regexI: "pasuje do wyrażenia regularnego (bez rozróżniania wielkości liter)",
  css: "pasuje do selektora CSS",
  lt: "jest mniejsze niż",
  lte: "jest mniejsze lub równe",
  gt: "jest większe niż",
  gte: "jest większe lub równe",
  notEquals: "nie równa się",
  notContains: "nie zawiera",
  notStartsWith: "nie zaczyna się od",
  notEndsWith: "nie kończy się na",
  notRegex: "nie pasuje do wyrażenia regularnego",
  notRegexI: "nie pasuje do wyrażenia regularnego (bez rozróżniania wielkości liter)",
  notCss: "nie pasuje do selektora CSS",
};

export const OP_ORDER: Op[] = [
  "equals",
  "contains",
  "startsWith",
  "endsWith",
  "css",
  "regex",
  "regexI",
  "lt",
  "lte",
  "gt",
  "gte",
  "notEquals",
  "notContains",
  "notStartsWith",
  "notEndsWith",
  "notCss",
  "notRegex",
  "notRegexI",
];

export const VARIABLE_DEFS: Record<VariableType, { label: string; description: string }> = {
  dlv: { label: "Zmienna warstwy danych", description: "Wartość z dataLayer, np. ecommerce.value." },
  constant: { label: "Stała", description: "Stała wartość, np. identyfikator piksela." },
  url: { label: "URL", description: "Część adresu strony, np. parametr utm_source." },
  lookup: { label: "Tabela przeglądowa", description: "Zamienia wartość wejściową na inną wg tabeli." },
};

export const VARIABLE_ORDER: VariableType[] = ["dlv", "constant", "url", "lookup"];

/** Typy zmiennych z GTM poza symulatorem. */
export const VARIABLE_UNAVAILABLE = ["Zmienna JavaScript", "Własny kod JavaScript", "Własny plik cookie", "Element DOM", "Tabela RegEx", "Ustawienia tagu Google"];

export const URL_COMPONENTS: { value: UrlComponent; label: string }[] = [
  { value: "full", label: "Pełny URL" },
  { value: "protocol", label: "Protokół" },
  { value: "host", label: "Nazwa hosta" },
  { value: "port", label: "Port" },
  { value: "path", label: "Ścieżka" },
  { value: "query", label: "Zapytanie" },
  { value: "fragment", label: "Fragment" },
];

/** Polskie nazwy zmiennych wbudowanych (z pomocy GTM); w kodzie i w {{…}} zostają angielskie. */
export const BUILT_IN_LABELS: Record<BuiltIn, string> = {
  "Page URL": "Page URL",
  "Page Hostname": "Page Hostname",
  "Page Path": "Page Path",
  Referrer: "Referrer",
  Event: "Zdarzenie",
  "Click Element": "Element kliknięcia",
  "Click Classes": "Klasy kliknięcia",
  "Click ID": "Identyfikator kliknięcia",
  "Click Target": "Cel kliknięcia",
  "Click URL": "URL kliknięcia",
  "Click Text": "Tekst kliknięcia",
  "Form Element": "Element formularza",
  "Form Classes": "Klasy formularza",
  "Form ID": "Identyfikator formularza",
  "Form Target": "Cel formularza",
  "Form URL": "URL formularza",
  "Form Text": "Tekst formularza",
  "Scroll Depth Threshold": "Próg głębokości przewijania",
  "Scroll Depth Units": "Jednostki głębokości przewijania",
  "Scroll Direction": "Kierunek przewijania",
  "Container ID": "Container ID",
};

export const FIRING_LABELS: Record<FiringOption, string> = {
  oncePerEvent: "Raz na zdarzenie",
  oncePerLoad: "Raz na stronę",
  unlimited: "Bez ograniczeń",
};

export const CONSENT_MODE_LABELS = {
  notSet: "Nie ustawiono",
  none: "Brak wymogu uzyskania dodatkowej zgody",
  require: "Wymagaj dodatkowej zgody na uruchomienie tagu",
} as const;

/** Odwołania {{Nazwa}} w tekście. */
export function refsIn(text: string): string[] {
  return [...text.matchAll(/\{\{([^{}]+)\}\}/g)].map((m) => m[1].trim());
}
