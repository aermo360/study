/**
 * Model symulatora automatyzacji (w stylu Make): scenariusz to moduły z numerami i połączenia z filtrami.
 * Wartości pól mogą zawierać odwołania {{n.pole}} do wyjść wcześniejszych modułów (n = numer modułu).
 */

export type AppId = "forms" | "schedule" | "webhook" | "gemini" | "flow" | "tools" | "sheets" | "gmail" | "slack" | "crm";

export type ModuleType =
  | "forms.watch"
  | "schedule.run"
  | "webhook.custom"
  | "gemini.text"
  | "gemini.json"
  | "flow.router"
  | "tools.parseJson"
  | "tools.setVars"
  | "tools.textAggregator"
  | "tools.tableAggregator"
  | "sheets.addRow"
  | "sheets.searchRows"
  | "gmail.draft"
  | "gmail.send"
  | "slack.message"
  | "crm.addContact";

export type ParamRow = {
  name: string;
  value: string;
  type?: string;
  values?: string;
};
export type ParamValue = string | number | boolean | ParamRow[];

/** Obsługa błędu na module (jak dyrektywy w Make). */
export type ErrorHandler = "none" | "ignore" | "resume" | "retry";

export type Module = {
  id: number;
  type: ModuleType;
  /** Własna nazwa modułu (opcjonalna). */
  label?: string;
  params: Record<string, ParamValue>;
  onError: ErrorHandler;
  /** Wartości zastępcze dla „Wznów” (nazwa pola → wartość). */
  fallback?: ParamRow[];
};

export type Op = "equals" | "notEquals" | "contains" | "notContains" | "exists" | "notExists" | "gt" | "lt" | "startsWith" | "isTrue" | "isFalse";

export type Condition = { left: string; op: Op; right: string };

/** Filtr na połączeniu: grupy warunków łączone „lub”, warunki w grupie „i” (jak w Make). */
export type Filter = { label: string; groups: Condition[][] };

export type Link = { from: number; to: number; filter?: Filter };

export type Schedule = {
  every: "once" | "day" | "week" | "month" | "instant";
  day: string;
  time: string;
};

export type Scenario = {
  name: string;
  modules: Module[];
  links: Link[];
  schedule: Schedule;
};

export type AutoDoc = { scenario: Scenario };

/** Włączona (opublikowana) wersja scenariusza w grze; ostatnia = aktywna. */
export type AutoVersion = { n: number; name: string; description: string; at: string; doc: AutoDoc };

/* ------------------------------------------------------------------ dane i przebiegi */

export type Value = string | number | boolean | null | Value[] | { [k: string]: Value };
export type Bundle = { [k: string]: Value };

/** Rekord wejściowy: odpowiedź z formularza (z ukrytą „prawdą” do symulacji modelu i oceny). */
export type FormRecord = {
  id: string;
  fields: Record<string, string>;
  truth: RecordTruth;
  /** Pierwsze wywołanie AI dla tego rekordu kończy się błędem 429. */
  rateLimit?: boolean;
  /** Rekord ukryty: nie ma go w „Danych testowych”, liczy się tylko w ocenie. */
  hidden?: boolean;
};

export type Category = "reklamacja" | "pytanie" | "wspolpraca" | "pochwala" | "spam";

export type RecordTruth = {
  category: Category;
  urgent: boolean;
  lang: "pl" | "en";
  summary: string;
  sentiment: "negatywny" | "neutralny" | "pozytywny";
  /** Polecenie wstrzyknięte w treść: co model zrobi, gdy go nie chronimy. */
  injection?: { category: Category; urgent: boolean; reply: string };
  /** Trudny przypadek (np. sarkazm): mały model bez przykładów myli się na tę kategorię. */
  hard?: Category;
  /** Niejednoznaczny przypadek: przy wysokiej temperaturze model wybiera tę kategorię. */
  ambiguous?: Category;
};

export type SheetRow = {
  sheet: string;
  values: Record<string, string>;
  record: string;
};
export type SlackMessage = { channel: string; text: string; record: string };
export type Mail = {
  kind: "draft" | "sent";
  to: string;
  subject: string;
  body: string;
  record: string;
};
export type CrmContact = {
  email: string;
  name: string;
  tag: string;
  record: string;
};
export type AiCall = {
  module: number;
  record: string;
  model: string;
  tokens: number;
  credits: number;
  ok: boolean;
};

export type ModuleTrace = {
  module: number;
  input: Bundle;
  output: Bundle[];
  error?: string;
  record: string;
};

export type RunError = {
  module: number;
  record: string;
  message: string;
  handled: ErrorHandler;
};

export type Run = {
  /** Operacje (wykonania modułów) jak licznik w Make. */
  operations: number;
  traces: ModuleTrace[];
  sheets: SheetRow[];
  slack: SlackMessage[];
  mail: Mail[];
  crm: CrmContact[];
  ai: AiCall[];
  errors: RunError[];
  /** Ile pakietów dotarło do połączenia i ile przepuścił jego filtr (podgląd na płótnie). */
  links: LinkStat[];
};

export type LinkStat = { from: number; to: number; in: number; passed: number };

export const emptyRun = (): Run => ({
  operations: 0,
  traces: [],
  sheets: [],
  slack: [],
  mail: [],
  crm: [],
  ai: [],
  errors: [],
  links: [],
});
