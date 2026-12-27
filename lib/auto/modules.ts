/**
 * Definicje modułów symulatora (aplikacje i akcje jak w Make): etykiety, pola formularza, domyślne wartości
 * i pola wyjściowe, które można mapować dalej jako {{n.pole}}.
 */
import type { AppId, Module, ModuleType, ParamValue } from "./model";
import { FORM_FIELDS, FORM_LABELS, SHEETS, SLACK_CHANNELS, sheetById } from "./world";

export type FieldDef =
  | {
      key: string;
      label: string;
      kind: "text";
      placeholder?: string;
      help?: string;
      required?: boolean;
    }
  | {
      key: string;
      label: string;
      kind: "area";
      placeholder?: string;
      help?: string;
      required?: boolean;
      rows?: number;
    }
  | {
      key: string;
      label: string;
      kind: "select";
      options: { value: string; label: string }[];
      help?: string;
    }
  | {
      key: string;
      label: string;
      kind: "number";
      min: number;
      max: number;
      step: number;
      help?: string;
    }
  | {
      key: string;
      label: string;
      kind: "rows";
      nameLabel: string;
      valueLabel: string;
      addLabel: string;
      help?: string;
    }
  | { key: string; label: string; kind: "schema"; help?: string }
  | {
      key: string;
      label: string;
      kind: "columns";
      sheetKey: string;
      help?: string;
    }
  | { key: string; label: string; kind: "source"; help?: string };

export type AppDef = { id: AppId; label: string; color: string; glyph: string };

export const APPS: Record<AppId, AppDef> = {
  forms: {
    id: "forms",
    label: "Formularze Google",
    color: "#7248b9",
    glyph: "F",
  },
  schedule: {
    id: "schedule",
    label: "Harmonogram",
    color: "#5f6368",
    glyph: "⏱",
  },
  webhook: { id: "webhook", label: "Webhooki", color: "#c2185b", glyph: "W" },
  gemini: {
    id: "gemini",
    label: "Google Gemini AI",
    color: "#1a73e8",
    glyph: "✦",
  },
  flow: {
    id: "flow",
    label: "Sterowanie przepływem",
    color: "#8bc34a",
    glyph: "⑂",
  },
  tools: { id: "tools", label: "Narzędzia", color: "#6f42c1", glyph: "⚙" },
  sheets: {
    id: "sheets",
    label: "Arkusze Google",
    color: "#188038",
    glyph: "▦",
  },
  gmail: { id: "gmail", label: "Gmail", color: "#d93025", glyph: "✉" },
  slack: { id: "slack", label: "Slack", color: "#4a154b", glyph: "#" },
  crm: { id: "crm", label: "CRM", color: "#e8710a", glyph: "☺" },
};

export type ModuleDef = {
  type: ModuleType;
  app: AppId;
  label: string;
  description: string;
  trigger?: boolean;
  fields: FieldDef[];
  /** Pola wyjściowe do mapowania: nazwa i etykieta. */
  outputs: (m: Module) => { name: string; label: string }[];
  defaults: () => Record<string, ParamValue>;
};

const sheetOptions = (filter?: (id: string) => boolean) =>
  SHEETS.filter((s) => !filter || filter(s.id)).map((s) => ({
    value: s.id,
    label: `${s.file} › ${s.tab}`,
  }));

const rowsOf = (v: ParamValue | undefined) => (Array.isArray(v) ? v : []);

export const MODULE_DEFS: Record<ModuleType, ModuleDef> = {
  "forms.watch": {
    type: "forms.watch",
    app: "forms",
    label: "Obserwuj odpowiedzi",
    description: "Uruchamia scenariusz przy każdej nowej odpowiedzi w formularzu kontaktowym sklepu.",
    trigger: true,
    fields: [
      {
        key: "form",
        label: "Formularz",
        kind: "select",
        options: [{ value: "kontakt", label: "Ziarno · Kontakt ze sklepem" }],
      },
    ],
    outputs: () => FORM_FIELDS.map((f) => ({ name: f, label: FORM_LABELS[f] })),
    defaults: () => ({ form: "kontakt" }),
  },
  "schedule.run": {
    type: "schedule.run",
    app: "schedule",
    label: "Uruchom według harmonogramu",
    description: "Uruchamia scenariusz o ustalonej porze (ustawienia w „Planowanie”).",
    trigger: true,
    fields: [],
    outputs: () => [{ name: "data", label: "Data uruchomienia" }],
    defaults: () => ({}),
  },
  "webhook.custom": {
    type: "webhook.custom",
    app: "webhook",
    label: "Własny webhook",
    description: "Przyjmuje dane wysłane z innej aplikacji. W symulatorze nikt nie wysyła danych na webhook.",
    trigger: true,
    fields: [],
    outputs: () => [],
    defaults: () => ({}),
  },
  "gemini.text": {
    type: "gemini.text",
    app: "gemini",
    label: "Generuj tekst",
    description: "Wysyła prompt do modelu Gemini i zwraca odpowiedź jako tekst.",
    fields: [
      {
        key: "model",
        label: "Model",
        kind: "select",
        options: [
          { value: "flash", label: "gemini-flash (szybki, tani)" },
          { value: "pro", label: "gemini-pro (dokładniejszy, ok. 5× droższy)" },
        ],
      },
      {
        key: "system",
        label: "Instrukcja systemowa",
        kind: "area",
        rows: 3,
        help: "Stałe zasady dla modelu: rola, czego nie robić. Nie mieszaj ich z danymi od klienta.",
      },
      {
        key: "prompt",
        label: "Prompt",
        kind: "area",
        rows: 8,
        required: true,
        help: "Wstaw dane z poprzednich modułów przyciskiem „Wstaw”, np. {{1.wiadomosc}}.",
      },
      {
        key: "temperature",
        label: "Temperatura",
        kind: "number",
        min: 0,
        max: 2,
        step: 0.1,
        help: "0 = zawsze ta sama odpowiedź (klasyfikacja, dane). Wyżej = więcej różnorodności (pomysły, hasła).",
      },
      {
        key: "maxTokens",
        label: "Maks. liczba tokenów odpowiedzi",
        kind: "number",
        min: 16,
        max: 4096,
        step: 16,
      },
    ],
    outputs: () => [
      { name: "text", label: "Odpowiedź (tekst)" },
      { name: "tokens", label: "Zużyte tokeny" },
    ],
    defaults: () => ({
      model: "flash",
      system: "",
      prompt: "",
      temperature: 1,
      maxTokens: 1024,
    }),
  },
  "gemini.json": {
    type: "gemini.json",
    app: "gemini",
    label: "Wyodrębnij dane strukturalne (JSON)",
    description: "Model zwraca odpowiedź w podanym schemacie JSON: każde pole jest od razu dostępne do mapowania.",
    fields: [
      {
        key: "model",
        label: "Model",
        kind: "select",
        options: [
          { value: "flash", label: "gemini-flash (szybki, tani)" },
          { value: "pro", label: "gemini-pro (dokładniejszy, ok. 5× droższy)" },
        ],
      },
      {
        key: "system",
        label: "Instrukcja systemowa",
        kind: "area",
        rows: 3,
        help: "Stałe zasady dla modelu: rola, czego nie robić. Nie mieszaj ich z danymi od klienta.",
      },
      {
        key: "prompt",
        label: "Prompt",
        kind: "area",
        rows: 8,
        required: true,
        help: "Wstaw dane z poprzednich modułów przyciskiem „Wstaw”, np. {{1.wiadomosc}}.",
      },
      {
        key: "schema",
        label: "Schemat odpowiedzi",
        kind: "schema",
        help: "Pola, które model ma zwrócić. „Dozwolone wartości” (po przecinku) zawężają odpowiedź do listy.",
      },
      {
        key: "temperature",
        label: "Temperatura",
        kind: "number",
        min: 0,
        max: 2,
        step: 0.1,
        help: "0 = zawsze ta sama odpowiedź (klasyfikacja, dane). Wyżej = więcej różnorodności.",
      },
    ],
    outputs: (m) =>
      rowsOf(m.params.schema)
        .filter((r) => r.name)
        .map((r) => ({
          name: r.name,
          label: `${r.name} (${r.type ?? "tekst"})`,
        })),
    defaults: () => ({
      model: "flash",
      system: "",
      prompt: "",
      schema: [],
      temperature: 1,
    }),
  },
  "flow.router": {
    type: "flow.router",
    app: "flow",
    label: "Router",
    description: "Rozdziela przepływ na trasy. Każda trasa ma własny filtr; pakiet idzie każdą trasą, której filtr przepuści.",
    fields: [],
    outputs: () => [],
    defaults: () => ({}),
  },
  "tools.parseJson": {
    type: "tools.parseJson",
    app: "tools",
    label: "Parsuj JSON",
    description: "Zamienia tekst w formacie JSON na pola do mapowania. Tekst musi być czystym JSON-em.",
    fields: [
      {
        key: "json",
        label: "Ciąg JSON",
        kind: "text",
        required: true,
        placeholder: "{{2.text}}",
      },
      {
        key: "structure",
        label: "Struktura danych (pola)",
        kind: "rows",
        nameLabel: "Nazwa pola",
        valueLabel: "Opis",
        addLabel: "Dodaj pole",
      },
    ],
    outputs: (m) =>
      rowsOf(m.params.structure)
        .filter((r) => r.name)
        .map((r) => ({ name: r.name, label: r.name })),
    defaults: () => ({ json: "", structure: [] }),
  },
  "tools.setVars": {
    type: "tools.setVars",
    app: "tools",
    label: "Ustaw zmienne / oblicz",
    description: "Tworzy zmienne. Wartość może być działaniem: + − × ÷ i nawiasy, np. {{3.przychod}} / {{3.wydatek}}; round(x) zaokrągla do całości, a round(x * 100) / 100 do dwóch miejsc po przecinku.",
    fields: [
      {
        key: "vars",
        label: "Zmienne",
        kind: "rows",
        nameLabel: "Nazwa zmiennej",
        valueLabel: "Wartość / działanie",
        addLabel: "Dodaj zmienną",
      },
    ],
    outputs: (m) =>
      rowsOf(m.params.vars)
        .filter((r) => r.name)
        .map((r) => ({ name: r.name, label: r.name })),
    defaults: () => ({ vars: [] }),
  },
  "tools.textAggregator": {
    type: "tools.textAggregator",
    app: "tools",
    label: "Agregator tekstu",
    description: "Skleja wiele pakietów (np. wierszy) w jeden tekst, linijka po linijce.",
    fields: [
      {
        key: "source",
        label: "Moduł źródłowy",
        kind: "source",
        help: "Od którego modułu zbierać pakiety.",
      },
      {
        key: "row",
        label: "Tekst dla jednego pakietu",
        kind: "text",
        required: true,
        placeholder: "{{3.kanal}}: {{3.wydatek}} zł",
      },
      {
        key: "separator",
        label: "Separator",
        kind: "select",
        options: [
          { value: "newline", label: "Nowy wiersz" },
          { value: "comma", label: "Przecinek" },
        ],
      },
    ],
    outputs: () => [{ name: "text", label: "Tekst" }],
    defaults: () => ({ source: "", row: "", separator: "newline" }),
  },
  "tools.tableAggregator": {
    type: "tools.tableAggregator",
    app: "tools",
    label: "Agregator liczbowy (sumy w grupach)",
    description: "Sumuje liczby z wielu pakietów, osobno dla każdej grupy (np. dla każdego kanału).",
    fields: [
      { key: "source", label: "Moduł źródłowy", kind: "source" },
      {
        key: "groupBy",
        label: "Grupuj według",
        kind: "text",
        placeholder: "{{2.kanal}}",
      },
      {
        key: "sums",
        label: "Sumy",
        kind: "rows",
        nameLabel: "Nazwa wyniku",
        valueLabel: "Sumowana wartość",
        addLabel: "Dodaj sumę",
      },
    ],
    outputs: (m) => [
      { name: "grupa", label: "Grupa" },
      ...rowsOf(m.params.sums)
        .filter((r) => r.name)
        .map((r) => ({ name: r.name, label: `${r.name} (suma)` })),
    ],
    defaults: () => ({ source: "", groupBy: "", sums: [] }),
  },
  "sheets.addRow": {
    type: "sheets.addRow",
    app: "sheets",
    label: "Dodaj wiersz",
    description: "Dopisuje wiersz na końcu wybranego arkusza.",
    fields: [
      {
        key: "sheet",
        label: "Arkusz",
        kind: "select",
        options: sheetOptions((id) => id !== "kampanie" && id !== "nowosci"),
      },
      {
        key: "values",
        label: "Wartości kolumn",
        kind: "columns",
        sheetKey: "sheet",
      },
    ],
    outputs: () => [{ name: "row", label: "Numer wiersza" }],
    defaults: () => ({ sheet: "zgloszenia", values: [] }),
  },
  "sheets.searchRows": {
    type: "sheets.searchRows",
    app: "sheets",
    label: "Pobierz wiersze",
    description: "Pobiera wiersze z arkusza: każdy wiersz to osobny pakiet (dalsze moduły wykonają się dla każdego).",
    fields: [
      {
        key: "sheet",
        label: "Arkusz",
        kind: "select",
        options: sheetOptions((id) => id === "kampanie" || id === "nowosci"),
      },
    ],
    outputs: (m) =>
      (sheetById(String(m.params.sheet))?.headers ?? []).map((h) => ({
        name: h,
        label: h,
      })),
    defaults: () => ({ sheet: "kampanie" }),
  },
  "gmail.draft": {
    type: "gmail.draft",
    app: "gmail",
    label: "Utwórz wersję roboczą",
    description: "Zapisuje maila w wersjach roboczych. Człowiek czyta i sam klika „Wyślij”.",
    fields: [
      { key: "to", label: "Do", kind: "text", required: true },
      { key: "subject", label: "Temat", kind: "text", required: true },
      { key: "body", label: "Treść", kind: "area", rows: 6, required: true },
    ],
    outputs: () => [{ name: "id", label: "ID wiadomości" }],
    defaults: () => ({ to: "", subject: "", body: "" }),
  },
  "gmail.send": {
    type: "gmail.send",
    app: "gmail",
    label: "Wyślij e-mail",
    description: "Od razu wysyła maila do odbiorcy.",
    fields: [
      { key: "to", label: "Do", kind: "text", required: true },
      { key: "subject", label: "Temat", kind: "text", required: true },
      { key: "body", label: "Treść", kind: "area", rows: 6, required: true },
    ],
    outputs: () => [{ name: "id", label: "ID wiadomości" }],
    defaults: () => ({ to: "", subject: "", body: "" }),
  },
  "slack.message": {
    type: "slack.message",
    app: "slack",
    label: "Wyślij wiadomość",
    description: "Wysyła wiadomość na kanał Slacka zespołu.",
    fields: [
      {
        key: "channel",
        label: "Kanał",
        kind: "select",
        options: SLACK_CHANNELS.map((c) => ({ value: c, label: c })),
      },
      { key: "text", label: "Tekst", kind: "area", rows: 4, required: true },
    ],
    outputs: () => [{ name: "ts", label: "ID wiadomości" }],
    defaults: () => ({ channel: "#obsluga", text: "" }),
  },
  "crm.addContact": {
    type: "crm.addContact",
    app: "crm",
    label: "Dodaj kontakt",
    description: "Dodaje kontakt do CRM-u sklepu z tagiem.",
    fields: [
      { key: "email", label: "E-mail", kind: "text", required: true },
      { key: "name", label: "Imię i nazwisko", kind: "text" },
      { key: "tag", label: "Tag", kind: "text" },
    ],
    outputs: () => [{ name: "id", label: "ID kontaktu" }],
    defaults: () => ({ email: "", name: "", tag: "" }),
  },
};

/** Kolejność w wyszukiwarce „Dodaj moduł”. */
export const MODULE_ORDER: ModuleType[] = [
  "gemini.json",
  "gemini.text",
  "flow.router",
  "sheets.addRow",
  "sheets.searchRows",
  "gmail.draft",
  "gmail.send",
  "slack.message",
  "crm.addContact",
  "tools.parseJson",
  "tools.setVars",
  "tools.textAggregator",
  "tools.tableAggregator",
];

export const TRIGGER_ORDER: ModuleType[] = ["forms.watch", "schedule.run", "webhook.custom"];

/** Aplikacje z Make, których symulator nie ma (pokazywane jako niedostępne). */
export const UNAVAILABLE_APPS = ["OpenAI (ChatGPT)", "Anthropic Claude", "Facebook Lead Ads", "Shopify", "HubSpot CRM", "Notion", "Trello", "WhatsApp Business", "HTTP (dowolne API)"];

export const OP_LABELS: Record<string, string> = {
  equals: "równa się",
  notEquals: "nie równa się",
  contains: "zawiera",
  notContains: "nie zawiera",
  startsWith: "zaczyna się od",
  exists: "istnieje",
  notExists: "nie istnieje",
  gt: "większe niż",
  lt: "mniejsze niż",
  isTrue: "prawda (true)",
  isFalse: "fałsz (false)",
};

export const ERROR_LABELS: Record<string, string> = {
  none: "Brak (błąd zatrzymuje przebieg)",
  ignore: "Ignoruj (pomiń pakiet)",
  resume: "Wznów (użyj wartości zastępczych)",
  retry: "Ponów (spróbuj ponownie po chwili)",
};

export const SCHEDULE_LABELS: Record<string, string> = {
  instant: "Natychmiast (gdy przyjdą dane)",
  once: "Raz",
  day: "Codziennie",
  week: "Co tydzień",
  month: "Co miesiąc",
};

export const DAYS = ["poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota", "niedziela"];

export function newModule(type: ModuleType, id: number): Module {
  return { id, type, params: MODULE_DEFS[type].defaults(), onError: "none" };
}

export function moduleTitle(m: Module): string {
  const d = MODULE_DEFS[m.type];
  return m.label?.trim() || `${APPS[d.app].label} · ${d.label}`;
}
