/**
 * Zabawna cenzura czatu: przekleństwa zamieniają się w słowa z gry (HTML: „kaskada”, „div”; SEO: „kanibalizacja”,
 * „noindex”), a wyzwiska w komplementy („debilu” → „geniuszu”). Z zachowaniem odmiany: każde słowo ma listę form
 * (przypadek, liczba, osoba) i równoległą listę form zamiennika w tych samych kategoriach.
 *
 * Wykrywanie odporne na proste obejścia: wielkie litery, brak polskich znaków („kurwe”), powtórzone litery
 * („kuuurwa”), cyfry i znaki zamiast liter („k0rw@”), gwiazdka w miejscu litery („k*rwa”).
 * Forma spoza słownika ze znanym rdzeniem (np. rzadki czasownik z przedrostkiem) zamienia się na „🥙”.
 *
 * Czysta funkcja, bez stanu. Słownik jest celowo krótki i obejmuje najczęstsze słowa; da się go łatwo rozszerzyć.
 */

/** Motyw zamienników (każda paczka wybiera jeden w `censorTheme`). */
export type CensorTheme = "html" | "seo";

/** Formy rzeczownika: lp. M D C B N Ms W, lm. M D C B N Ms W. */
type Noun14 = [string, string, string, string, string, string, string, string, string, string, string, string, string, string];

const noun = (s: string) => s.split(/\s+/) as Noun14;

/** Rzeczowniki: forma przekleństwa → forma zamiennika w tym samym przypadku i liczbie. */
const NOUNS: { swear: Noun14; repl: Record<CensorTheme, Noun14> }[] = [
  {
    swear: noun("kurwa kurwy kurwie kurwę kurwą kurwie kurwo kurwy kurew kurwom kurwy kurwami kurwach kurwy"),
    repl: {
      html: noun("kaskada kaskady kaskadzie kaskadę kaskadą kaskadzie kaskado kaskady kaskad kaskadom kaskady kaskadami kaskadach kaskady"),
      seo: noun("kanibalizacja kanibalizacji kanibalizacji kanibalizację kanibalizacją kanibalizacji kanibalizacjo kanibalizacje kanibalizacji kanibalizacjom kanibalizacje kanibalizacjami kanibalizacjach kanibalizacje"),
    },
  },
  {
    swear: noun("chuj chuja chujowi chuja chujem chuju chuju chuje chujów chujom chujów chujami chujach chuje"),
    repl: {
      html: noun("div diva divowi diva divem divie divie divy divów divom divy divami divach divy"),
      seo: noun("noindex noindeksu noindeksowi noindex noindeksem noindeksie noindeksie noindeksy noindeksów noindeksom noindeksy noindeksami noindeksach noindeksy"),
    },
  },
  {
    swear: noun("huj huja hujowi huja hujem huju huju huje hujów hujom hujów hujami hujach huje"),
    repl: {
      html: noun("div diva divowi diva divem divie divie divy divów divom divy divami divach divy"),
      seo: noun("noindex noindeksu noindeksowi noindex noindeksem noindeksie noindeksie noindeksy noindeksów noindeksom noindeksy noindeksami noindeksach noindeksy"),
    },
  },
  {
    swear: noun("pizda pizdy pizdzie pizdę pizdą pizdzie pizdo pizdy pizd pizdom pizdy pizdami pizdach pizdy"),
    repl: {
      html: noun("ramka ramki ramce ramkę ramką ramce ramko ramki ramek ramkom ramki ramkami ramkach ramki"),
      seo: noun("fraza frazy frazie frazę frazą frazie frazo frazy fraz frazom frazy frazami frazach frazy"),
    },
  },
  {
    swear: noun("dupa dupy dupie dupę dupą dupie dupo dupy dup dupom dupy dupami dupach dupy"),
    repl: {
      html: noun("stopka stopki stopce stopkę stopką stopce stopko stopki stopek stopkom stopki stopkami stopkach stopki"),
      seo: noun("stopka stopki stopce stopkę stopką stopce stopko stopki stopek stopkom stopki stopkami stopkach stopki"),
    },
  },
  // Wyzwiska → komplementy (wspólne dla obu gier).
  {
    swear: noun("skurwysyn skurwysyna skurwysynowi skurwysyna skurwysynem skurwysynie skurwysynu skurwysyny skurwysynów skurwysynom skurwysynów skurwysynami skurwysynach skurwysyny"),
    repl: { html: GENIUSZ(), seo: GENIUSZ() },
  },
  {
    swear: noun("debil debila debilowi debila debilem debilu debilu debile debili debilom debili debilami debilach debile"),
    repl: { html: GENIUSZ(), seo: GENIUSZ() },
  },
  {
    swear: noun("kretyn kretyna kretynowi kretyna kretynem kretynie kretynie kretyni kretynów kretynom kretynów kretynami kretynach kretyni"),
    repl: { html: MISTRZ(), seo: MISTRZ() },
  },
  {
    swear: noun("idiota idioty idiocie idiotę idiotą idiocie idioto idioci idiotów idiotom idiotów idiotami idiotach idioci"),
    repl: { html: KOZAK(), seo: KOZAK() },
  },
  {
    swear: noun("frajer frajera frajerowi frajera frajerem frajerze frajerze frajerzy frajerów frajerom frajerów frajerami frajerach frajerzy"),
    repl: { html: SZEF(), seo: SZEF() },
  },
  {
    swear: noun("cwel cwela cwelowi cwela cwelem cwelu cwelu cwele cweli cwelom cweli cwelami cwelach cwele"),
    repl: { html: ZIOMEK(), seo: ZIOMEK() },
  },
  {
    swear: noun("gówno gówna gównu gówno gównem gównie gówno gówna gówien gównom gówna gównami gównach gówna"),
    // „spaghetti” i „lorem ipsum” są nieodmienne, więc pasują do każdego przypadku.
    repl: { html: noun(Array(14).fill("spaghetti").join(" ")), seo: noun(Array(14).fill("lorem ipsum").join(" ")) },
  },
];

function GENIUSZ(): Noun14 {
  return noun("geniusz geniusza geniuszowi geniusza geniuszem geniuszu geniuszu geniusze geniuszy geniuszom geniuszy geniuszami geniuszach geniusze");
}
function MISTRZ(): Noun14 {
  return noun("mistrz mistrza mistrzowi mistrza mistrzem mistrzu mistrzu mistrzowie mistrzów mistrzom mistrzów mistrzami mistrzach mistrzowie");
}
function KOZAK(): Noun14 {
  return noun("kozak kozaka kozakowi kozaka kozakiem kozaku kozaku kozacy kozaków kozakom kozaków kozakami kozakach kozacy");
}
function SZEF(): Noun14 {
  return noun("szef szefa szefowi szefa szefem szefie szefie szefowie szefów szefom szefów szefami szefach szefowie");
}
function ZIOMEK(): Noun14 {
  return noun("ziomek ziomka ziomkowi ziomka ziomkiem ziomku ziomku ziomki ziomków ziomkom ziomków ziomkami ziomkach ziomki");
}

/** Przymiotnik: m. ż. n. lm.(nm) lm.(m-os) D.lp.m. C.lp.m. N.lp.m. D.lp.ż./lm. N.lm. B.lp.ż. */
const adj = (stem: string) => ["y", "a", "e", "e", "i", "ego", "emu", "ym", "ej", "ych", "ymi", "ą"].map((e) => stem + e);
const adjK = (stem: string) => ["i", "a", "ie", "ie", "", "iego", "iemu", "im", "iej", "ich", "imi", "ą"].map((e) => stem + e);

/** Pary równoległych list form (czasowniki, przymiotniki, przysłówki, wyrażenia). */
const PAIRS: { swear: string[]; repl: Record<CensorTheme, string[]> }[] = [
  // pierdolić → parsować (osoby, rozkazy, czas przeszły)
  {
    swear: ["pierdolić", "pierdolę", "pierdolisz", "pierdoli", "pierdolimy", "pierdolicie", "pierdolą", "pierdol", "pierdolcie", "pierdolił", "pierdoliła", "pierdolili", "pierdoliłem", "pierdoliłam"],
    repl: {
      html: ["parsować", "parsuję", "parsujesz", "parsuje", "parsujemy", "parsujecie", "parsują", "parsuj", "parsujcie", "parsował", "parsowała", "parsowali", "parsowałem", "parsowałam"],
      seo: ["crawlować", "crawluję", "crawlujesz", "crawluje", "crawlujemy", "crawlujecie", "crawlują", "crawluj", "crawlujcie", "crawlował", "crawlowała", "crawlowali", "crawlowałem", "crawlowałam"],
    },
  },
  // pierdolony → parsowany
  { swear: adj("pierdolon"), repl: { html: adj("parsowan"), seo: adj("crawlowan") } },
  // spierdolić → zbugować („zepsuć”)
  {
    swear: ["spierdolić", "spierdolę", "spierdolisz", "spierdoli", "spierdolił", "spierdoliła", "spierdolili", "spierdoliłem", "spierdoliłam", "spierdoliłeś", "spierdoliłaś"],
    repl: {
      html: ["zbugować", "zbuguję", "zbugujesz", "zbuguje", "zbugował", "zbugowała", "zbugowali", "zbugowałem", "zbugowałam", "zbugowałeś", "zbugowałaś"],
      seo: ["zdeindeksować", "zdeindeksuję", "zdeindeksujesz", "zdeindeksuje", "zdeindeksował", "zdeindeksowała", "zdeindeksowali", "zdeindeksowałem", "zdeindeksowałam", "zdeindeksowałeś", "zdeindeksowałaś"],
    },
  },
  { swear: adj("spierdolon"), repl: { html: adj("zbugowan"), seo: adj("zdeindeksowan") } },
  { swear: adj("zjeban"), repl: { html: adj("zbugowan"), seo: adj("zdeindeksowan") } },
  { swear: adj("jeban"), repl: { html: adj("zbugowan"), seo: adj("zdeindeksowan") } },
  // spierdalaj / wypierdalaj → wyrażenia z gry (tryb rozkazujący)
  {
    swear: ["spierdalaj", "spierdalajcie", "wypierdalaj", "wypierdalajcie", "odpierdol", "odpierdolcie", "spadaj"],
    repl: {
      html: ["idź na 404", "idźcie na 404", "display: none", "display: none wszyscy", "zamknij tag", "zamknijcie tag", "spadaj"],
      seo: ["idź na 404", "idźcie na 404", "noindex się", "noindex wszyscy", "daj 301", "dajcie 301", "spadaj"],
    },
  },
  // jebać → debugować
  {
    swear: ["jebać", "jebię", "jebiesz", "jebie", "jebiemy", "jebiecie", "jebią", "jeb", "jebał", "jebała"],
    repl: {
      html: ["debugować", "debuguję", "debugujesz", "debuguje", "debugujemy", "debugujecie", "debugują", "debuguj", "debugował", "debugowała"],
      seo: ["indeksować", "indeksuję", "indeksujesz", "indeksuje", "indeksujemy", "indeksujecie", "indeksują", "indeksuj", "indeksował", "indeksowała"],
    },
  },
  // zajebisty → zaflexowany / topowy; zajebiście → pixel-perfect / na TOP 1
  { swear: adj("zajebist"), repl: { html: adj("zaflexowan"), seo: adj("topow") } },
  { swear: ["zajebiście"], repl: { html: ["pixel-perfect"], seo: ["na TOP 1"] } },
  // chujowy → divowy / spamowy; chujowo → divowo / spamowo
  { swear: adj("chujow"), repl: { html: adj("divow"), seo: adj("spamow") } },
  { swear: adj("hujow"), repl: { html: adj("divow"), seo: adj("spamow") } },
  { swear: ["chujowo", "hujowo"], repl: { html: ["divowo", "divowo"], seo: ["spamowo", "spamowo"] } },
  // zapierdalać → speedrunować
  {
    swear: ["zapierdalać", "zapierdalam", "zapierdalasz", "zapierdala", "zapierdalamy", "zapierdalacie", "zapierdalają", "zapierdalaj", "zapierdalał", "zapierdalała"],
    repl: {
      html: ["speedrunować", "speedrunuję", "speedrunujesz", "speedrunuje", "speedrunujemy", "speedrunujecie", "speedrunują", "speedrunuj", "speedrunował", "speedrunowała"],
      seo: ["speedrunować", "speedrunuję", "speedrunujesz", "speedrunuje", "speedrunujemy", "speedrunujecie", "speedrunują", "speedrunuj", "speedrunował", "speedrunowała"],
    },
  },
  // „kurwa mać” zostaje „kaskada mać” przez rzeczownik; samo „kurde” i „cholera” są w porządku.
  { swear: adjK("kurewsk"), repl: { html: adj("kaskadow"), seo: adj("kanibalizacyjn") } },
];

/** Rdzenie, po których słowo spoza słownika i tak zamieniamy (na „🥙”). Dobrane tak, by nie łapać zwykłych słów. */
const ROOTS = ["kurw", "kurew", "chuj", "huj", "pierdol", "pierdal", "jeb", "pizd", "skurw", "cwel", "zjeb"];

const DIACRITICS: Record<string, string> = { ą: "a", ć: "c", ę: "e", ł: "l", ń: "n", ó: "o", ś: "s", ź: "z", ż: "z" };
const LEET: Record<string, string> = { "@": "a", "4": "a", "0": "o", "1": "i", "3": "e", $: "s", "5": "s", "7": "t" };

/** Klucz dokładny: małe litery, cyfry i znaki jako litery, bez kropek i myślników, bez powtórzeń liter (z polskimi znakami). */
export function exactKey(word: string): string {
  return word
    .toLowerCase()
    .replace(/[@4013$57]/g, (c) => LEET[c])
    .replace(/[._-]/g, "")
    .replace(/(\p{L})\1+/gu, "$1");
}

/** Klucz luźny: jak dokładny, ale bez polskich znaków („kurwe” = „kurwę”). */
export function foldKey(word: string): string {
  return exactKey(word).replace(/[ąćęłńóśźż]/g, (c) => DIACRITICS[c]);
}

type Entry = { key: string; repl: Record<CensorTheme, string> };
const ENTRIES: Entry[] = [];
const EXACT = new Map<string, Entry>();
const FOLDED = new Map<string, Entry>();
function add(swear: string, repl: Record<CensorTheme, string>) {
  const e = { key: foldKey(swear), repl };
  // Pierwsza forma wygrywa (np. „kurwy” to D.lp. i M.lm.). Najpierw szukamy formy z polskimi znakami („kurwą”),
  // a dopiero potem bez nich, żeby „kurwą” i „kurwa” nie dały tej samej zamiany.
  if (!EXACT.has(exactKey(swear))) EXACT.set(exactKey(swear), e);
  if (!FOLDED.has(e.key)) FOLDED.set(e.key, e);
  ENTRIES.push(e);
}
for (const n of NOUNS) n.swear.forEach((f, i) => add(f, { html: n.repl.html[i], seo: n.repl.seo[i] }));
for (const p of PAIRS) p.swear.forEach((f, i) => add(f, { html: p.repl.html[i], seo: p.repl.seo[i] }));

/** Wielkość liter jak w oryginale: KURWA → KASKADA, Kurwa → Kaskada. */
function matchCase(original: string, repl: string): string {
  const letters = original.replace(/[^\p{L}]/gu, "");
  if (letters.length > 1 && letters === letters.toUpperCase()) return repl.toUpperCase();
  if (/^\p{Lu}/u.test(original)) return repl.charAt(0).toUpperCase() + repl.slice(1);
  return repl;
}

/**
 * Czat po ukraińsku i rosyjsku: mat i wyzwiska rozpoznawane po rdzeniach (bez słownika odmian, więc całe słowo → 🥙).
 * Klucz: małe litery, łacińskie „podróbki” liter (x, y, e, o, a, p, c) jako cyrylica, ё→е, bez powtórzeń i kropek.
 */
const LATIN_LOOKALIKE: Record<string, string> = { a: "а", c: "с", e: "е", o: "о", p: "р", x: "х", y: "у", k: "к", m: "м", t: "т", h: "н", b: "в", i: "і", "3": "з", "0": "о", "6": "б", "@": "а" };
export function cyrKey(word: string): string {
  const lower = word.toLowerCase().replace(/ё/g, "е");
  if (!/[а-яіїєґ]/.test(lower)) return "";
  return lower
    .replace(/[a-z0-9@]/g, (c) => LATIN_LOOKALIKE[c] ?? c)
    .replace(/[._-]/g, "")
    .replace(/(\p{L})\1+/gu, "$1");
}
const CYR_ROOTS = [
  /ху[йеяиюї]/, // хуй, хуево, хуйня, нахуя, похуй
  /п[иі]зд/,
  /(^|[ауеоияыієївзнд])еб(а|ан|ал|ат|ет|ну|л|ыв|уч|ош)/, // ебать, заебал, выебон, уебан, долбоеб
  /^еб/,
  /[йї]оба|їба|[йї]еб/,
  /бл[яь]д|бл[яь]т|^бля$/,
  /^сук(а|и|у|е|ой|ам|ами|ах)?$/,
  /^сучк/,
  /муда[кч]|мудил|мудл/,
  /п[иіе]д[оа]р|п[иі]др|педик/,
  /г[аo]ндон|гондон/,
  /шлюх|залуп|курв/,
  /дебил|дебіл|идиот|ідіот|придур|долбо|дол[б]ойоб/,
];

function lookup(token: string): Entry | "root" | null {
  const cyr = cyrKey(token);
  if (cyr) return CYR_ROOTS.some((r) => r.test(cyr)) ? "root" : null;
  const key = foldKey(token);
  const hit = EXACT.get(exactKey(token)) ?? FOLDED.get(key);
  if (hit) return hit;
  // Gwiazdka zamiast litery: „k*rwa”, „ch*j”.
  if (token.includes("*")) {
    const re = new RegExp(`^${key.split("*").map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\p{L}")}$`, "u");
    const wild = ENTRIES.find((e) => re.test(e.key));
    if (wild) return wild;
  }
  const bare = key.replace(/\*/g, "");
  return ROOTS.some((r) => bare.includes(r)) ? "root" : null;
}

export type CensorResult = { text: string; censored: boolean; count: number };

/** Słowo = litery i znaki, którymi ludzie obchodzą filtry (cyfry, @, $, *, kropka i myślnik w środku). */
const WORD = /[\p{L}@$*0-9]+(?:[._-]+[\p{L}@$*0-9]+)*/gu;

export function censor(text: string, theme: CensorTheme): CensorResult {
  let count = 0;
  const out = text.replace(WORD, (token) => {
    if (!/\p{L}/u.test(token)) return token; // same cyfry i znaki zostawiamy
    const hit = lookup(token);
    if (!hit) return token;
    count++;
    return hit === "root" ? "🥙" : matchCase(token, hit.repl[theme]);
  });
  return { text: out, censored: count > 0, count };
}

/** Nazwa (drużyny, nick) z przekleństwem: odrzucamy ją zamiast podmieniać, bo widać ją na rzutniku. */
export function isOffensive(text: string): boolean {
  return censor(text, "html").censored;
}
