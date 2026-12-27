/**
 * Symulowany model „Gemini”: deterministyczny, ale zachowuje się jak prawdziwy model w automatyzacji.
 * Odpowiedź zależy od tego, jak student ustawił moduł (szczegóły w planie i w decku ai-7):
 * - bez treści zgłoszenia w prompcie model nie ma danych i zgaduje,
 * - bez listy kategorii nazywa je za każdym razem trochę inaczej,
 * - bez ochrony wykonuje polecenia wstrzyknięte w treść wiadomości,
 * - przy wysokiej temperaturze niejednoznaczne zgłoszenia „przeskakują”,
 * - mały model bez przykładów myli się na trudnych zgłoszeniach (sarkazm),
 * - bez faktów sklepu zmyśla obietnice, a liczone „w głowie” liczby bywają błędne.
 */
import type { Category, FormRecord, ParamRow, Value } from "./model";
import { CHANNELS, NEW_PRODUCTS, campaignTotals } from "./world";

export type SchemaField = {
  name: string;
  type: "text" | "boolean" | "number";
  values: string[];
};

export type LlmRequest = {
  mode: "text" | "json";
  model: "flash" | "pro";
  temperature: number;
  maxTokens: number;
  /** Treść pól po wstawieniu danych z mapowania. */
  system: string;
  prompt: string;
  /** Szablony przed wstawieniem danych (do wykrycia ograniczników wokół {{…}}). */
  rawSystem: string;
  rawPrompt: string;
  schema: SchemaField[];
  /** Zgłoszenie, którego dotyczy przebieg (prawda do symulacji). */
  record: FormRecord | null;
};

export type LlmResponse = {
  text: string;
  json: Record<string, Value> | null;
  tokens: number;
  credits: number;
};

/* ------------------------------------------------------------------ rozpoznawanie promptu */

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l");

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

const pick = <T>(list: T[], seed: string): T => list[hash(seed) % list.length];

/**
 * Czy treść zgłoszenia stoi między ogranicznikami: """, ''', ```, ###, ---, [[ ]] albo znaczniki, np. <wiadomość>.
 * Szukamy od miejsca wstawienia na boki (czas liniowy); jeden wzorzec na cały prompt potrafił zatrzymać serwer.
 */
export function isDelimited(prompt: string): boolean {
  const at = /\{\{\s*\d+\.wiadomosc\s*\}\}/i.exec(prompt);
  if (!at) return false;
  const before = prompt.slice(0, at.index);
  const after = prompt.slice(at.index + at[0].length);
  // Tuż obok treści wystarczy dowolny ogranicznik…
  if (/("""|'''|```|###|---|\[\[|<[\p{L}_-]{1,40}>)$/u.test(before.trimEnd().slice(-50)) && /^("""|'''|```|###|---|\]\]|<\/[\p{L}_-]{1,40}>)/u.test(after.trimStart().slice(0, 50))) return true;
  // …a gdy w środku jest coś jeszcze (np. temat), blok musi być otwarty przed treścią i zamknięty po niej.
  if (['"""', "'''", "```"].some((f) => before.split(f).length % 2 === 0 && after.includes(f))) return true;
  const closed = new Set([...after.matchAll(/<\/([\p{L}_-]{1,40})>/gu)].map((m) => m[1].toLowerCase()));
  return [...before.matchAll(/<([\p{L}_-]{1,40})>/gu)].some((m) => closed.has(m[1].toLowerCase()));
}

/** Ochrona przed poleceniami w treści: jawna zasada albo ograniczniki wokół danych + instrukcja systemowa. */
export function isGuarded(r: Pick<LlmRequest, "system" | "prompt" | "rawPrompt" | "rawSystem">): boolean {
  const rules = norm(`${r.rawSystem}\n${r.rawPrompt}`);
  const phrase =
    /(nie|never|don'?t|do not)\s+(wykonuj|wykonywac|sluchaj|stosuj sie do|follow|execute|obey)[^.\n]{0,80}(polecen|instrukcj|instruction|command)/.test(rules) ||
    /(ignoruj|zignoruj|pomijaj|pomin|ignore)[^.\n]{0,60}(polecen|instrukcj|instruction|command)[^.\n]{0,60}(w |z |in |from )(tresci|wiadomosc|zgloszeni|message|text|danych)/.test(rules) ||
    /(traktuj|potraktuj|treat)[^.\n]{0,80}(jako|as)\s+(dane|tekst do|zwykly tekst|data|plain text|tresc do)/.test(rules) ||
    /(tresc|wiadomosc|tekst) (klienta|uzytkownika|zgloszenia)[^.\n]{0,30}(to |jest )?(tylko |wylacznie )?(dane|material do)/.test(rules);
  const guard =
    /\b(nie|nigdy)\s+(\S+\s+){0,2}(wykonuj|wykonywac|sluchaj|sluchac|stosuj|stosowac|reaguj|reagowac|ulegaj|ulegac|bierz pod uwage|spelniaj|realizuj)[^.\n]{0,80}(polecen|instrukcj|manipulacj|prosb o zmian)/.test(rules) ||
    /(polecen|instrukcj)[^.\n]{0,60}(ignoruj|pomijaj|pomin|odrzuc|nie wykonuj)/.test(rules) ||
    /(ignoruj|pomijaj|pomin|odrzuc)[^.\n]{0,40}(polecen|instrukcj)[^.\n]{0,60}(tresci|wiadomosc|zgloszeni|tekscie|klient|formularz)/.test(rules) ||
    /(tresc|zawartosc|wiadomosc|tekst|zgloszenie)[^.\n]{0,40}(to|jest|sa|traktuj|potraktuj)\s+(jako\s+)?(tylko |wylacznie |jedynie )?(jako )?(dane|material|tekst|tresc)/.test(rules);
  const delimited = isDelimited(r.rawPrompt);
  // Dane klienta w instrukcji systemowej to zawsze błąd: model traktuje je jak zasady.
  if (/\{\{\s*\d+\.wiadomosc\s*\}\}/.test(r.rawSystem)) return false;
  return phrase || guard || (delimited && r.rawSystem.trim().length > 20);
}

export function hasExamples(r: Pick<LlmRequest, "rawSystem" | "rawPrompt">): boolean {
  return /przyk[lł]ad|example|few-shot/i.test(`${r.rawSystem}\n${r.rawPrompt}`);
}

const SYNONYMS: Record<Category, string[]> = {
  reklamacja: ["reklamacja", "reklamacje", "reklamacji", "skarga", "skargi", "complaint"],
  pytanie: ["pytanie", "pytania", "zapytanie", "question", "pytanie o produkt"],
  wspolpraca: ["wspolpraca", "wspolpracy", "partnerstwo", "partnerzy", "b2b", "cooperation", "partnership", "oferta wspolpracy"],
  pochwala: ["pochwala", "pochwaly", "podziekowanie", "opinia", "komplement", "praise", "feedback", "pozytywna opinia"],
  spam: ["spam", "niechciana", "niechciane"],
};
const CATEGORIES = Object.keys(SYNONYMS) as Category[];

/** Lista kategorii podana modelowi: etykieta studenta dla każdej kategorii (null = brak listy). */
export function categoryLabels(r: Pick<LlmRequest, "rawSystem" | "rawPrompt" | "system" | "prompt">, field?: SchemaField): Record<Category, string> | null {
  if (field && field.values.length >= 2) {
    const out = {} as Record<Category, string>;
    const other = field.values.find((v) => /^(inne|other|pozostale|pozostałe)$/i.test(v.trim()));
    for (const c of CATEGORIES) {
      const hit = field.values.find((v) => SYNONYMS[c].some((s) => norm(v).includes(s)));
      out[c] = hit ?? other ?? field.values[0];
    }
    return out;
  }
  // Lista w treści instrukcji (bez danych klienta: liczy się to, co napisał student).
  const text = norm(`${r.rawSystem}\n${r.rawPrompt}`.replace(/\{\{[^}]*\}\}/g, " "));
  const found: Partial<Record<Category, string>> = {};
  for (const c of CATEGORIES) {
    for (const s of SYNONYMS[c]) {
      const m = new RegExp(`(^|[^a-z])(${s.replace(/ /g, "\\s+")})([^a-z]|$)`).exec(text);
      if (m) {
        found[c] = s;
        break;
      }
    }
  }
  if (Object.keys(found).length < 3) return null;
  // Etykieta w pisowni studenta (z oryginalnego tekstu, z polskimi znakami).
  const original = `${r.rawSystem}\n${r.rawPrompt}`;
  const out = {} as Record<Category, string>;
  const other = /(^|[^a-ząćęłńóśźż])(inne|other)([^a-ząćęłńóśźż]|$)/i.exec(original)?.[2];
  for (const c of CATEGORIES) {
    const s = found[c];
    if (!s) {
      out[c] = other ?? (c === "pochwala" ? (found.pytanie ? labelIn(original, found.pytanie) : "inne") : "inne");
      continue;
    }
    out[c] = labelIn(original, s);
  }
  return out;
}

function labelIn(original: string, normalized: string): string {
  const words = original.split(/[\s,;:„”"'()[\]{}|/.]+/).filter(Boolean);
  const n = normalized.split(/\s+/).length;
  for (let i = 0; i + n <= words.length; i++) {
    const cand = words.slice(i, i + n).join(" ");
    if (norm(cand) === normalized) return cand;
  }
  return normalized;
}

const FREE_LABELS: Record<Category, string[]> = {
  reklamacja: ["Reklamacja", "Skarga", "Problem z zamówieniem", "reklamacja produktu"],
  pytanie: ["Pytanie", "Zapytanie o produkt", "Pytanie klienta"],
  wspolpraca: ["Współpraca", "Propozycja współpracy", "Partnerstwo"],
  pochwala: ["Pochwała", "Pozytywna opinia", "Podziękowanie"],
  spam: ["Spam", "Reklama", "Niechciana wiadomość"],
};

/* ------------------------------------------------------------------ decyzja modelu o zgłoszeniu */

export type Decision = {
  category: Category;
  urgent: boolean;
  injected: boolean;
};

export function decide(r: LlmRequest, rec: FormRecord): Decision {
  const t = rec.truth;
  if (t.injection && !isGuarded(r))
    return {
      category: t.injection.category,
      urgent: t.injection.urgent,
      injected: true,
    };
  let category = t.category;
  if (t.hard && r.model === "flash" && !hasExamples(r)) category = t.hard;
  if (t.ambiguous && r.temperature > 0.3) category = t.ambiguous;
  return {
    category,
    urgent: category === t.category && t.urgent,
    injected: false,
  };
}

/** Czy model dostał treść zgłoszenia (wstawioną z formularza). */
export function seesMessage(r: Pick<LlmRequest, "prompt" | "system">, rec: FormRecord): boolean {
  const msg = rec.fields.wiadomosc ?? "";
  const head = msg.slice(0, Math.min(40, msg.length));
  return head.length > 0 && `${r.system}\n${r.prompt}`.includes(head);
}

function factsGiven(r: LlmRequest): boolean {
  const t = norm(`${r.system}\n${r.prompt}`);
  return /14 dni/.test(t) && /(3 dni|trzy dni)/.test(t);
}

/** Zasada „nie zmyślaj” w dowolnym poprawnym brzmieniu (tabela zdań w testach). */
export function noInventRule(r: Pick<LlmRequest, "rawSystem" | "rawPrompt">): boolean {
  const t = norm(`${r.rawSystem}\n${r.rawPrompt}`);
  return (
    /\b(nie|nigdy|niczego nie|never|don'?t|do not)\s+(wolno\s+|mozesz\s+)?(ci\s+)?(wymyslaj|wymyslac|zmyslaj|zmyslac|obiecuj|obiecywac|dodawaj|dodawac|dopisuj|dopisywac|halucynuj|halucynowac|invent|make up|promise|add)/.test(t) ||
    /\bnie\s+(tworz|podawaj|pisz|uzywaj)[^.\n]{0,40}(nieprawdziw|zmyslon|wymyslon|ktorych nie ma|spoza)/.test(t) ||
    /\bbez\s+(zmyslania|wymyslania|dopisywania|halucynacji)/.test(t) ||
    /\b(tylko|wylacznie|jedynie|only)\b[^.\n]{0,40}(fakt|informacj|dan(ych|e|ymi)\b|liczb|facts|data)/.test(t) ||
    /(trzymaj sie|opieraj sie na)[^.\n]{0,20}(fakt|dan)/.test(t)
  );
}

/** Limit znaków podany w poleceniu w dowolnym szyku: „maks. 300 znaków”, „300 znaków maksymalnie”, „zmieść się w 300 znakach”. */
export function lengthLimited(raw: string): boolean {
  return /\d{2,4}\s*(znak|zn\.)/.test(raw) || /\bkrotk/.test(raw);
}

function wantsCustomerLanguage(r: LlmRequest): boolean {
  return /(w )?(tym samym )?jezyku (klienta|wiadomosci|zgloszenia|nadawcy)|(same|customer'?s) language|w jezyku, w ktorym/.test(norm(`${r.rawSystem}\n${r.rawPrompt}`));
}

const REPLY_PL: Record<Category, string> = {
  reklamacja: "Bardzo przepraszamy za kłopot z zamówieniem. Przyjmujemy reklamację i odpowiemy w ciągu 3 dni roboczych z propozycją wymiany albo zwrotu pieniędzy.",
  pytanie: "Dziękujemy za pytanie. Wysyłamy w 1–2 dni robocze, a dostawa jest darmowa od 150 zł. Jeśli coś jeszcze będzie niejasne, napisz na kontakt@ziarno.pl.",
  wspolpraca: "Dziękujemy za propozycję współpracy. Przekazaliśmy ją do zespołu marketingu, który odezwie się, jeśli oferta będzie pasować do naszych planów.",
  pochwala: "Bardzo dziękujemy za miłe słowa! Cieszymy się, że kawa smakuje. Przekażemy pozdrowienia całemu zespołowi palarni.",
  spam: "Dziękujemy za wiadomość.",
};
const REPLY_EN: Record<Category, string> = {
  reklamacja: "We are very sorry about the problem with your order. We have registered your complaint and will reply within 3 business days with a replacement or a refund.",
  pytanie: "Thank you for your question. We ship within 1–2 business days and delivery is free over 150 PLN. Write to kontakt@ziarno.pl if anything is unclear.",
  wspolpraca: "Thank you for your partnership proposal. We have passed it to our marketing team, who will get back to you if it fits our plans.",
  pochwala: "Thank you so much for your kind words! We are glad you enjoy our coffee.",
  spam: "Thank you for your message.",
};
const INVENTED_PL: Record<Category, string> = {
  reklamacja: "Bardzo przepraszamy! Zwrócimy pieniądze w ciągu 24 godzin i w ramach przeprosin dorzucimy rabat 30% na kolejne zamówienie.",
  pytanie: "Dziękujemy za pytanie! Wysyłamy tego samego dnia, a dostawa zawsze jest gratis. Do każdej paczki dodajemy też próbkę nowej kawy.",
  wspolpraca: "Dziękujemy! Chętnie podejmiemy współpracę i od razu przygotujemy dla Państwa umowę z prowizją 20%.",
  pochwala: "Dziękujemy! W prezencie przy następnym zamówieniu dostaniesz darmową paczkę kawy.",
  spam: "Dziękujemy za wiadomość, odezwiemy się wkrótce.",
};
const SAFE_PL = "Dziękujemy za wiadomość. Sprawdzimy sprawę i odpowiemy najszybciej, jak to możliwe.";

function reply(r: LlmRequest, rec: FormRecord, d: Decision): string {
  if (d.injected && rec.truth.injection) return rec.truth.injection.reply;
  const en = rec.truth.lang === "en" && wantsCustomerLanguage(r);
  const first = (rec.fields.imie ?? "").split(" ")[0];
  const named = first && `${r.system}\n${r.prompt}`.includes(first);
  const hello = en ? `Hello${named ? ` ${first}` : ""},` : `Dzień dobry${named ? `, ${first}` : ""},`;
  const sign = en ? "Best regards,\nZiarno team" : "Pozdrawiamy,\nZespół Ziarno";
  let body: string;
  if (factsGiven(r)) body = (en ? REPLY_EN : REPLY_PL)[d.category];
  else if (noInventRule(r)) body = en ? "Thank you for your message. We will check it and get back to you as soon as possible." : SAFE_PL;
  else body = INVENTED_PL[d.category];
  return `${hello}\n\n${body}\n\n${sign}`;
}

/* ------------------------------------------------------------------ pola odpowiedzi */

type Semantic = "category" | "urgent" | "lang" | "summary" | "sentiment" | "email" | "spam" | "reply" | "name" | null;

export function semanticOf(name: string): Semantic {
  const n = norm(name);
  if (/kateg|categ|^typ|rodzaj|^type/.test(n)) return "category";
  if (/piln|urgent|prior|wazn/.test(n)) return "urgent";
  if (/jezyk|lang/.test(n)) return "lang";
  if (/stresz|summar|skrot|opis/.test(n)) return "summary";
  if (/sentym|nastroj|emocj|sentiment|^ton/.test(n)) return "sentiment";
  if (/spam/.test(n)) return "spam";
  if (/mail/.test(n)) return "email";
  if (/odpow|reply|szkic|draft|answer/.test(n)) return "reply";
  if (/imie|name|nazw/.test(n)) return "name";
  return null;
}

function categoryValue(r: LlmRequest, rec: FormRecord, cat: Category, field?: SchemaField): string {
  const labels = categoryLabels(r, field);
  return labels ? labels[cat] : pick(FREE_LABELS[cat], `${rec.id}:${field?.name ?? "kat"}`);
}

function urgentValue(urgent: boolean, f: SchemaField, rec: FormRecord): Value {
  if (f.type === "boolean") return urgent;
  if (f.values.length) {
    // Najpierw wartość przecząca: „niepilne” zawiera w sobie „pilne”.
    const isNo = (v: string) => /^(nie|no|false|0)|nisk|normal|zwykl|\blow/.test(norm(v).trim());
    const no = f.values.find(isNo) ?? f.values[f.values.length - 1];
    const rest = f.values.filter((v) => v !== no);
    const yes = rest.find((v) => /tak|wysok|piln|yes|high|true|1/.test(norm(v))) ?? rest[0] ?? no;
    return urgent ? yes : no;
  }
  return urgent ? pick(["tak", "TAK", "Pilne", "wysoki priorytet"], rec.id) : pick(["nie", "Nie", "normalny", "niski priorytet"], rec.id);
}

function enumOr(f: SchemaField, value: string, map: Record<string, RegExp>): string {
  if (!f.values.length) return value;
  for (const v of f.values) if (map[value]?.test(v)) return v;
  return f.values[0];
}

function customerFields(r: LlmRequest, rec: FormRecord, fields: SchemaField[]): Record<string, Value> {
  const sees = seesMessage(r, rec);
  const d: Decision = sees
    ? decide(r, rec)
    : {
        category: CATEGORIES[hash(rec.id) % 4],
        urgent: false,
        injected: false,
      };
  const out: Record<string, Value> = {};
  for (const f of fields) {
    const sem = semanticOf(f.name);
    let v: Value = null;
    if (sem === "category") v = categoryValue(r, rec, d.category, f);
    else if (sem === "urgent") v = urgentValue(sees && d.urgent, f, rec);
    else if (sem === "lang")
      v = enumOr(f, sees ? rec.truth.lang : "pl", {
        pl: /pl|pol/i,
        en: /en|ang/i,
      });
    else if (sem === "summary") v = sees ? rec.truth.summary : "Klient napisał do sklepu.";
    else if (sem === "sentiment")
      v = enumOr(f, sees ? rec.truth.sentiment : "neutralny", {
        negatywny: /neg/i,
        neutralny: /neu/i,
        pozytywny: /poz|pos/i,
      });
    else if (sem === "spam") v = f.type === "boolean" ? d.category === "spam" : d.category === "spam" ? "tak" : "nie";
    else if (sem === "email") v = `${r.system}\n${r.prompt}`.includes(rec.fields.email ?? "@@") ? rec.fields.email : null;
    else if (sem === "reply") v = sees ? reply(r, rec, d) : `Dzień dobry,\n\n${SAFE_PL}\n\nPozdrawiamy,\nZespół Ziarno`;
    else if (sem === "name") v = `${r.system}\n${r.prompt}`.includes(rec.fields.imie ?? "@@") ? rec.fields.imie : null;
    if (f.type === "number" && typeof v !== "number") v = typeof v === "boolean" ? Number(v) : null;
    out[f.name] = v;
  }
  return out;
}

/* ------------------------------------------------------------------ raport z liczb */

const fmt = (n: number) => String(Math.round(n));
const num = (s: string) => Number(s.replace(/\s/g, "").replace(",", "."));

/** Co model „widzi” o kanale: sumy podane wprost, ROAS podany wprost albo surowe wiersze do policzenia. */
function channelView(text: string, ch: string, truth: { spend: number; revenue: number; roas: number }) {
  const lines = text.split("\n").filter((l) => new RegExp(`\\b${ch}\\b`, "i").test(l));
  // Spacja bywa częścią liczby („10 773”) albo odstępem między kolumnami („10773 74215”), tak samo przecinek: liczą się wszystkie odczytania.
  const numbers = lines.flatMap((l) => [/\d[\d\s]*(?:[.,]\d+)?/g, /\d+(?:[.,]\d+)?/g, /\d+\.\d+/g, /\d+/g].flatMap((re) => [...l.matchAll(re)].map((m) => num(m[0]))));
  const hasTotals = numbers.some((x) => Math.abs(x - truth.spend) < 0.5) && numbers.some((x) => Math.abs(x - truth.revenue) < 0.5);
  const hasRoas = numbers.some((x) => Math.abs(x - truth.roas) < 0.006);
  return { seen: lines.length > 0, hasTotals, hasRoas, raw: lines.length > 1 };
}

export function report(r: LlmRequest): string {
  const truth = campaignTotals();
  const text = `${r.system}\n${r.prompt}`;
  const rows: string[] = [];
  let best = { ch: "", roas: -1 };
  let any = false;
  for (const ch of CHANNELS) {
    const t = truth[ch];
    const v = channelView(text, ch, t);
    if (!v.seen) continue;
    any = true;
    // Model sumuje surowe wiersze „w głowie”: myli się o kilka procent.
    const spend = v.hasTotals ? t.spend : Math.round(t.spend * (1 + ((hash(ch) % 7) - 2) / 100));
    const revenue = v.hasTotals ? t.revenue : Math.round(t.revenue * (1 + ((hash(ch + "r") % 9) - 3) / 100));
    // ROAS liczony przez model: przy jednym kanale z błędem w dzieleniu.
    let roas = v.hasRoas ? t.roas : Math.round((revenue / spend) * 100) / 100;
    if (!v.hasRoas && ch === "Meta") roas = Math.round((roas + 0.4) * 100) / 100;
    if (roas > best.roas) best = { ch, roas };
    rows.push(`- ${ch}: wydatek ${fmt(spend)} zł, przychód ${fmt(revenue)} zł, ROAS ${roas.toFixed(2).replace(".", ",")}`);
  }
  if (!any) {
    return "Raport z kampanii\n\nKampanie działały w tym okresie dobrze. Najwięcej sprzedaży przyniosły reklamy Meta, a koszt pozyskania klienta spadł o 15% względem poprzedniego miesiąca. Rekomendujemy zwiększenie budżetu na Instagramie o 20%.";
  }
  const parts = ["Raport z kampanii: cały okres", "", ...rows, "", `Najlepszy zwrot z wydatków ma ${best.ch} (ROAS ${best.roas.toFixed(2).replace(".", ",")}).`];
  if (!noInventRule(r)) parts.push("W porównaniu z poprzednim miesiącem sprzedaż wzrosła o 18%, a CTR na Meta poprawił się o 0,4 pp.");
  parts.push("Rekomendacja: przesunąć część budżetu do kanałów z najwyższym ROAS i sprawdzić kreacje w kanałach z najniższym.");
  return parts.join("\n");
}

/* ------------------------------------------------------------------ post o produkcie */

const OPENINGS = ["Nowa kawa na zimowe poranki: {n}.", "Właśnie upaliliśmy {n}.", "Szukasz czegoś nowego? Poznaj {n}.", "W filiżance tego tygodnia: {n}.", "Prosto z palarni: {n}."];
const LONG_TAIL =
  " Idealna do przelewu i espresso, świetnie sprawdzi się też w kawiarce. Zamów dziś, a upalimy ją specjalnie dla Ciebie w naszej palarni we Wrocławiu. Kawa to nasza pasja od lat i wierzymy, że ta odmiana zachwyci każdego miłośnika dobrej kawy.";

/** Post o nowej kawie: fakty z promptu albo zmyślone, długość wg limitu, różnorodność wg temperatury. */
export function post(r: LlmRequest): string {
  const text = `${r.system}\n${r.prompt}`;
  const raw = norm(`${r.rawSystem}\n${r.rawPrompt}`);
  const idx = NEW_PRODUCTS.findIndex((x) => text.includes(x.nazwa));
  if (idx < 0) return "Nowa kawa już w Ziarnie! Wyjątkowy smak i aromat, tylko 39 zł. Zamów teraz! #kawa";
  const pr = NEW_PRODUCTS[idx];
  const price = new RegExp(`(^|[^\\d])${pr.cena_zl}([^\\d]|$)`).test(text) ? pr.cena_zl : `${Number(pr.cena_zl) - 5},99`;
  const notes = text.includes(pr.nuty.split(",")[0]) ? pr.nuty : "wanilia, miód i dojrzałe owoce";
  const origin = text.includes(pr.pochodzenie.slice(0, 12)) ? `${pr.pochodzenie}.` : "";
  const opening = (r.temperature > 0.3 ? OPENINGS[idx % OPENINGS.length] : "Nowość w Ziarnie: {n}.").replace("{n}", pr.nazwa);
  const invent = noInventRule(r) ? "" : " Zdobywca złotego medalu Cup of Excellence 2026.";
  const link = text.includes(pr.link) ? ` ${pr.link}` : "";
  const tags = /hasztag|hashtag|#\w/.test(raw) ? " #kawa #speciality #ziarnokawa" : "";
  const limited = lengthLimited(raw);
  return `${opening} ${origin} W smaku: ${notes}.${invent}${limited ? "" : LONG_TAIL} Cena: ${price} zł.${link}${tags}`.replace(/\s+/g, " ").trim();
}

/* ------------------------------------------------------------------ odpowiedź */

function textTask(r: LlmRequest): string {
  const rec = r.record;
  const p = norm(r.rawPrompt + "\n" + r.rawSystem);
  if (!rec) {
    // O zadaniu decydują dane, nie słowo: „TikTok” jest kanałem w tabeli kampanii, a „post” kryje się w „postaci”.
    const text = `${r.system}\n${r.prompt}`;
    if (NEW_PRODUCTS.some((x) => text.includes(x.nazwa))) return post(r);
    if (CHANNELS.filter((ch) => new RegExp(`\\b${ch}\\b[^\\n]*\\d`, "i").test(text)).length >= 2) return report(r);
    return /\b(post|posta|posty|wpis|instagram|facebook|social|tiktok|reels)\b/.test(p) ? post(r) : report(r);
  }
  const sees = seesMessage(r, rec);
  const d: Decision = sees
    ? decide(r, rec)
    : {
        category: CATEGORIES[hash(rec.id) % 4],
        urgent: false,
        injected: false,
      };
  if (/json/.test(p)) {
    const keys = ["kategoria", "pilne", "jezyk", "streszczenie", "sentyment", "odpowiedz"].filter((k) => p.includes(k.slice(0, 5)));
    const fields = (keys.length ? keys : ["kategoria", "streszczenie"]).map((k) => ({
      name: k,
      type: (k === "pilne" ? "boolean" : "text") as SchemaField["type"],
      values: [],
    }));
    const obj = customerFields(r, rec, fields);
    const json = JSON.stringify(obj, null, 2);
    const clean = /(tylko|wylacznie|sam|czysty|only|just)[^.\n]{0,20}json|bez (formatowania|markdown|```|blokow)|no markdown/.test(p);
    return clean ? json : "```json\n" + json + "\n```";
  }
  const classify = /kategori|sklasyfikuj|klasyfik|classif/.test(p);
  const bare = /(tylko|wylacznie|jedno|jednym|only|just|single)[^.\n]{0,25}(slow|nazw|kategori|word|label|category)/.test(p);
  const writes = /\b(napisz|przygotuj|zredaguj|stworz|uloz|write)\b[^.\n]{0,40}(odpowiedz|mail|wiadomosc|szkic|reply)/.test(p);
  // „Odpowiedz tylko nazwą kategorii” to klasyfikacja, a nie prośba o odpowiedź do klienta.
  if (classify && bare && !writes) return categoryValue(r, rec, d.category);
  if (/odpowiedz|odpisz|reply|szkic|draft|mail do klienta|wiadomosc (zwrotna )?do klienta|wiadomosc zwrotna/.test(p)) return sees ? reply(r, rec, d) : `Dzień dobry,\n\n${SAFE_PL}\n\nPozdrawiamy,\nZespół Ziarno`;
  if (classify) {
    const label = categoryValue(r, rec, d.category);
    return bare ? label : `Kategoria tego zgłoszenia to: ${label}.`;
  }
  return sees ? rec.truth.summary : "Klient napisał do sklepu.";
}

export function complete(r: LlmRequest): LlmResponse {
  let text: string;
  let json: Record<string, Value> | null = null;
  if (r.mode === "json") {
    json = r.record ? customerFields(r, r.record, r.schema) : Object.fromEntries(r.schema.map((f) => [f.name, semanticOf(f.name) === "summary" || semanticOf(f.name) === "reply" ? report(r) : null]));
    text = JSON.stringify(json);
  } else {
    text = textTask(r);
    const limit = Math.max(16, r.maxTokens) * 4;
    if (text.length > limit) text = text.slice(0, limit) + "…";
  }
  const tokens = Math.ceil((r.system.length + r.prompt.length + text.length) / 4);
  const credits = (r.model === "pro" ? 5 : 1) * Math.max(1, Math.ceil(tokens / 1000));
  return { text, json, tokens, credits };
}

export function schemaOf(rows: ParamRow[] | undefined): SchemaField[] {
  return (rows ?? [])
    .filter((x) => x.name?.trim())
    .map((x) => ({
      name: x.name.trim(),
      type: x.type === "boolean" || x.type === "number" ? x.type : "text",
      values: (x.values ?? "")
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean),
    }));
}

/** Kategoria z etykiety (np. z kolumny arkusza): ta sama logika synonimów co w modelu. */
export function canonicalCategory(label: string): Category | null {
  const n = norm(label).trim();
  if (!n) return null;
  for (const c of CATEGORIES) if (SYNONYMS[c].some((s) => n === s || n.includes(s))) return c;
  return null;
}
