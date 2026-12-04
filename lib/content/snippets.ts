/**
 * Zadanie „Wyniki w Google dla 6 podstron”: uczeń pisze title i opis dla kilku podstron Szprychy
 * i od razu widzi podgląd wyniku. Ocena: fraza z przodu, marka, długość w pikselach, konkret, wezwanie, unikalność.
 */
import { META_PX, TITLE_PX } from "./analyze";
import type { ContentDoc } from "./model";
import { SNIPPET_PAGES, SNIPPET_RULES, get } from "./snippet-rules";
import { CLIENT_INFO, type ContentCheck, type ContentScenario } from "./scenarios";

const RULE_TEXT: Record<string, { why: string; fix: string; where: string }> = {
  kw: { why: "Fraza z przodu tytułu pokazuje Google i człowiekowi, że strona odpowiada dokładnie na to zapytanie; Google pogrubia ją w wyniku.", fix: "Zacznij tytuł od frazy podstrony. Odmiana („rowery”, „we Wrocławiu”) i jedno słowo wtrącone między słowa frazy są w porządku.", where: "snip-list" },
  brand: { why: "Marka na końcu tytułu buduje rozpoznawalność i odróżnia wynik od konkurencji.", fix: "Dodaj na końcu „| Szprycha”.", where: "snip-list" },
  fit: { why: "Za długi tytuł Google ucina „…”, a za krótki opis zastępuje przypadkowym fragmentem strony.", fix: `Tytuł do ${TITLE_PX} px (patrz licznik), opis co najmniej 100 znaków i do ${META_PX} px.`, where: "snip-list" },
  facts: { why: "Konkret (cena, czas, miejsce, liczba) wyróżnia wynik i odpowiada na pytanie, zanim ktoś kliknie.", fix: "Wstaw do opisu jeden z faktów podanych przy podstronie.", where: "snip-list" },
  cta: { why: "Opis nie podnosi pozycji, ale decyduje o kliknięciu. Wezwanie mówi, co zrobić dalej.", fix: "Zakończ opis wezwaniem: „Umów wizytę”, „Sprawdź cennik”, „Zobacz modele”…", where: "snip-list" },
  unique: { why: "Te same tytuły i opisy na wielu stronach mylą Google (która strona na co odpowiada?) i wyglądają w wynikach jak kopia.", fix: "Każda podstrona ma własny tytuł i własny opis.", where: "snip-list" },
};

function snippetChecks(): ContentCheck[] {
  return SNIPPET_RULES.map((r) => {
    const failing = (d: ContentDoc) => {
      const all = SNIPPET_PAGES.map((p) => get(d, p.id));
      return SNIPPET_PAGES.filter((p) => !r.test(get(d, p.id), p, all));
    };
    return {
      id: r.id,
      label: r.label,
      points: 10,
      why: RULE_TEXT[r.id].why,
      fix: RULE_TEXT[r.id].fix,
      where: RULE_TEXT[r.id].where,
      test: (d) => 1 - failing(d).length / SNIPPET_PAGES.length,
      detail: (d) => `Do poprawy: ${failing(d).map((p) => p.url).join(", ")}.`,
    };
  });
}

const START: ContentDoc = {
  snippets: {
    items: {
      home: { title: "Strona główna", meta: "" },
      cennik: { title: "Cennik", meta: "Zapraszamy do zapoznania się z naszą ofertą." },
      gravel: { title: "Sklep", meta: "Zapraszamy do zapoznania się z naszą ofertą." },
      ebike: { title: "Usługi", meta: "" },
      kontakt: { title: "Kontakt", meta: "Zapraszamy do zapoznania się z naszą ofertą." },
      zima: { title: "Rower na zimę – wszystko, co musisz wiedzieć o przygotowaniu roweru do zimy, krok po kroku, w domu", meta: "" },
    },
  },
};

const REFERENCE: ContentDoc = {
  snippets: {
    items: {
      home: { title: "Sklep rowerowy Wrocław – serwis i gravel | Szprycha", meta: "Serwis i sklep w jednym miejscu na Krzykach: rowery gravel i miejskie, przegląd od 99 zł. Od 2012 roku. Wpadnij albo umów wizytę online." },
      cennik: { title: "Przegląd roweru – cena od 99 zł, cennik 2026 | Szprycha", meta: "Przegląd od 99 zł, wymiana łańcucha 49 zł, naprawa w 48 h. Wycena przed naprawą, bez niespodzianek. Sprawdź pełny cennik i umów wizytę." },
      gravel: { title: "Rower gravel – 40 modeli od 3500 zł | Szprycha", meta: "40 rowerów gravel od 3500 zł, jazda próbna na miejscu i pierwszy przegląd gratis. Raty 0%. Zobacz modele i zarezerwuj jazdę próbną." },
      ebike: { title: "Naprawa roweru elektrycznego Wrocław | Szprycha", meta: "Diagnostyka silnika i baterii Bosch i Shimano Steps, wycena w 24 h, odbiór roweru z domu. Zadzwoń albo umów naprawę online." },
      kontakt: { title: "Serwis rowerowy Krzyki – kontakt i dojazd | Szprycha", meta: "Powstańców Śląskich 95, pon.–pt. 10–18, sob. 10–14. Parking od ul. Gajowickiej. Zadzwoń: 71 123 45 67 albo zarezerwuj termin online." },
      zima: { title: "Jak przygotować rower na zimę? 7 kroków | Szprycha", meta: "7 kroków na 30 minut od mechaników Szprychy: mycie, smar, opony, światła i przechowywanie. Pobierz listę do wydruku i przejdź ją z nami." },
    },
  },
};

export function snippetsTask(): ContentScenario {
  return {
    id: "seo-snippets",
    kind: "snippets",
    title: "Wyniki w Google dla 6 podstron",
    lead: "Title i opis dla strony głównej, cennika, sklepu, naprawy e-bike’ów, kontaktu i poradnika: każdy wynik ma przyciągać kliknięcie.",
    minutes: 20,
    maxPoints: 100,
    ready: true,
    client: CLIENT_INFO,
    brief: {
      paragraphs: [
        "Podstrony Szprychy mają w wynikach Google tytuły „Strona główna”, „Cennik”, „Sklep”, „Usługi” i „Kontakt”. Trzy mają ten sam opis „Zapraszamy do zapoznania się z naszą ofertą.”, dwie nie mają opisu wcale. Poradnik ma tytuł, którego połowę ucina Google.",
        "Napisz dla każdej podstrony title i opis. Przy każdej masz frazę i fakty z firmy, a obok podgląd wyniku w Google na żywo.",
      ],
      requirements: [
        "Fraza podstrony na początku tytułu, marka „Szprycha” na końcu.",
        `Tytuł do ${TITLE_PX} px, opis od 100 znaków i do ${META_PX} px.`,
        "W opisie konkret z faktów i wezwanie do działania.",
        "Każda podstrona ma inny tytuł i inny opis.",
      ],
      tips: ["Patrz na podgląd: jeśli widać „…”, tytuł jest za długi.", "Lista ✓ pod każdą podstroną liczy się na żywo."],
    },
    steps: [
      { title: "Fraza z przodu", detail: ["W każdym tytule zacznij od frazy podstrony."], hint: "Google pogrubia w wyniku słowa z zapytania.", checks: ["kw"], where: "snip-list" },
      { title: "Marka i długość", detail: ["Na końcu tytułu „| Szprycha”; pilnuj licznika pikseli."], hint: "Za długi tytuł kończy się „…”.", checks: ["brand", "fit"], where: "snip-list" },
      { title: "Konkret w opisie", detail: ["Wstaw cenę, czas, miejsce albo liczbę z faktów podstrony."], hint: "„Przegląd od 99 zł” mówi więcej niż „konkurencyjne ceny”.", checks: ["facts"], where: "snip-list" },
      { title: "Wezwanie do działania", detail: ["Zakończ opis tym, co ma zrobić człowiek: umów, sprawdź, zobacz, zadzwoń."], hint: "Jedno wezwanie wystarczy.", checks: ["cta"], where: "snip-list" },
      { title: "Każdy wynik inny i oddanie", detail: ["Sprawdź, czy żadna para stron nie ma tego samego tytułu ani opisu.", "„Sprawdź postęp” i „Oddaj do oceny”."], hint: "Kopiowany opis to sygnał, że strony są do siebie podobne.", checks: ["unique"], where: "publish" },
    ],
    snippetPages: SNIPPET_PAGES,
    start: JSON.parse(JSON.stringify(START)) as ContentDoc,
    reference: JSON.parse(JSON.stringify(REFERENCE)) as ContentDoc,
    checks: snippetChecks(),
  };
}
