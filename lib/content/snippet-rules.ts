/** Podstrony i reguły zadania z wynikami w Google: wspólne dla oceny i podglądu na żywo (bez wzorca). */
import { META_PX, TITLE_PX, pixelWidth } from "./analyze";
import type { ContentDoc, SnippetPage } from "./model";

export type Snip = { title: string; meta: string };

export const SNIPPET_PAGES: SnippetPage[] = [
  { id: "home", url: "/", topic: "Strona główna: serwis i sklep rowerowy", keyword: "sklep rowerowy wrocław", facts: ["serwis i sklep w jednym miejscu", "Krzyki, ul. Powstańców Śląskich 95", "rowery gravel i miejskie", "od 2012 roku"] },
  { id: "cennik", url: "/cennik", topic: "Cennik serwisu", keyword: "przegląd roweru cena", facts: ["przegląd od 99 zł", "wymiana łańcucha 49 zł", "wycena przed naprawą", "naprawa w 48 h"] },
  { id: "gravel", url: "/sklep/rowery-gravel", topic: "Sklep: rowery gravel", keyword: "rower gravel", facts: ["40 modeli od 3500 zł", "jazda próbna", "pierwszy przegląd gratis", "raty 0%"] },
  { id: "ebike", url: "/naprawa-rowerow-elektrycznych", topic: "Naprawa rowerów elektrycznych", keyword: "naprawa roweru elektrycznego wrocław", facts: ["diagnostyka silnika i baterii", "Bosch, Shimano Steps", "wycena w 24 h", "odbiór z domu"] },
  { id: "kontakt", url: "/kontakt", topic: "Kontakt i dojazd", keyword: "serwis rowerowy krzyki", facts: ["pon.–pt. 10–18, sob. 10–14", "parking od ul. Gajowickiej", "tel. 71 123 45 67", "rezerwacja online"] },
  { id: "zima", url: "/blog/rower-na-zime", topic: "Poradnik na blogu", keyword: "jak przygotować rower na zimę", facts: ["7 kroków", "30 minut", "porady mechaników", "lista do wydruku"] },
];

/** Konkrety z faktów (liczby i nazwy), których szukamy w opisie. */
const FACT_TOKENS: Record<string, string[]> = {
  home: ["serwis i sklep", "krzyk", "gravel", "2012", "powstańców"],
  cennik: ["99", "49", "48", "wycen"],
  gravel: ["40", "3500", "jazd", "gratis", "raty", "0%"],
  ebike: ["bosch", "shimano", "24", "odbiór", "silnik", "bateri"],
  kontakt: ["10–18", "10-18", "gajowick", "parking", "71 123 45 67", "online", "sob"],
  zima: ["7 krok", "30 minut", "mechanik", "list"],
};

/** Czasowniki w trybie rozkazującym (po `norm`, bez polskich znaków); całe słowo, opcjonalnie z „-cie”, żeby „sprawdzony” nie liczył się jak „sprawdź”. */
const CTA_RE = /(^|[^a-z])(umow|umawiaj|zadzwon|dzwon|sprawdz|zamow|kup|zobacz|przyjedz|przyjdz|wpadnij|zarezerwuj|rezerwuj|pobierz|przeczytaj|odbierz|porownaj|wybierz|przetestuj|dowiedz|odwiedz|skorzystaj|poznaj|zapytaj|napisz|zapisz|kliknij|wyslij|zostaw|zamien|przywiez)(cie)?([^a-z]|$)/;

/** Słowa bez interpunkcji (po `norm`). */
const words = (t: string) => norm(t).replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);
/** Rdzeń słowa: polska odmiana zmienia końcówkę („rower” → „rowery”, „Wrocław” → „Wrocławiu”). */
const stem = (w: string) => w.slice(0, Math.max(3, Math.min(5, w.length - 1)));

/**
 * Fraza na początku tytułu: słowa frazy po kolei (z odmianą, bez krótkich słów jak „na”, „do”),
 * między nimi najwyżej jedno inne słowo, a pierwsze słowo frazy w pierwszych 12 znakach tytułu.
 */
export function keywordUpFront(title: string, keyword: string): boolean {
  const tw = words(title);
  const kw = words(keyword).filter((w) => w.length > 2);
  if (!kw.length) return false;
  const starts: number[] = [];
  let pos = 0;
  for (const w of tw) {
    starts.push(pos);
    pos += w.length + 1;
  }
  for (let i = 0; i < tw.length && starts[i] <= 12; i++) {
    if (!tw[i].startsWith(stem(kw[0]))) continue;
    let at = i;
    let ok = true;
    for (const k of kw.slice(1)) {
      const next = [at + 1, at + 2].find((j) => j < tw.length && tw[j].startsWith(stem(k)));
      if (next === undefined) {
        ok = false;
        break;
      }
      at = next;
    }
    if (ok) return true;
  }
  return false;
}

export const norm = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ł/g, "l")
    .replace(/\s+/g, " ")
    .trim();

export const get = (d: ContentDoc, id: string): Snip => d.snippets?.items?.[id] ?? { title: "", meta: "" };

/** Jedna reguła dla jednej podstrony; wspólna dla oceny i podglądu na żywo. */
export const SNIPPET_RULES: { id: string; label: string; test: (s: Snip, p: SnippetPage, all: Snip[]) => boolean }[] = [
  { id: "kw", label: "Fraza na początku tytułu", test: (s, p) => keywordUpFront(s.title, p.keyword) },
  { id: "brand", label: "Marka w tytule", test: (s) => /szprych/i.test(s.title) },
  { id: "fit", label: "Długość: tytuł do 580 px, opis od 100 znaków do 920 px", test: (s) => !!s.title && pixelWidth(s.title) <= TITLE_PX && s.meta.length >= 100 && pixelWidth(s.meta, 14) <= META_PX },
  { id: "facts", label: "Konkret w opisie (cena, czas, miejsce)", test: (s, p) => (FACT_TOKENS[p.id] ?? []).some((t) => norm(s.meta).includes(norm(t))) },
  { id: "cta", label: "Wezwanie do działania w opisie", test: (s) => CTA_RE.test(norm(s.meta)) },
  { id: "unique", label: "Tytuł i opis inne niż na reszcie stron", test: (s, _p, all) => !!s.title && !!s.meta && all.filter((x) => norm(x.title) === norm(s.title)).length === 1 && all.filter((x) => norm(x.meta) === norm(s.meta)).length === 1 },
];

