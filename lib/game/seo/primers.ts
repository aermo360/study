/** Przypominajki gry SEO: 3–4 fakty z wykładu i przykład kodu (bez odpowiedzi do zadań). */
import type { Primer } from "../primers";

export const SEO_PRIMERS: Record<number, Primer> = {
  1: {
    facts: [
      "Pięć etapów: **odkrycie** (linki, mapa witryny), **pobranie**, **renderowanie**, **indeksowanie**, **ranking**.",
      "Treść w samym HTML robot widzi od razu. Treść dokładana JavaScriptem wymaga renderowania, a część botów AI w ogóle go nie uruchamia.",
      "Jedna strona pod pięcioma adresami (www, http, `?utm_source=fb`) to duplikat. Google wybiera wersję **kanoniczną** i to ona zbiera sygnały.",
      "Każda aktualizacja zamykała jakiś trik: Florida upychanie słów, Panda cienkie strony, Penguin kupione linki.",
    ],
    example: { lang: "html", code: `<link rel="canonical"\n  href="https://sklep.pl/rowery-dzieciece/20-cali">` },
  },
  2: {
    facts: [
      "Cztery intencje: **informacyjna** (jak dobrać rower), **nawigacyjna** (decathlon rowery), **komercyjna** (najlepszy rower 2026), **transakcyjna** (kross level cena).",
      "Wyniki Google mówią, jaką stronę zbudować: poradniki → poradnik, sklepy → kategoria, rankingi → porównanie, mapa → wizytówka.",
      "Słowo kluczowe ma cztery liczby: **wolumen**, **trudność**, **CPC**, **sezonowość** (Google Trends).",
      "Dwie strony walczą o to samo zapytanie? To **kanibalizacja**: połącz je i przekieruj (301).",
    ],
    example: { lang: "html", code: `<!-- jedna intencja = jedna strona -->\n<h1>Rower dla 6-latka: jak wybrać</h1>` },
  },
  3: {
    facts: [
      "**Title** ok. 50–60 znaków (ok. 600 px): słowo kluczowe na początku, marka na końcu. Google przepisuje nawet 61% tytułów.",
      "**Meta description** ok. 150–160 znaków. Nie zmienia pozycji, ale zmienia kliknięcia.",
      "Jeden `<h1>`, sekcje w `<h2>`, bez przeskakiwania poziomów. URL krótki, małymi literami, z myślnikami.",
      "Dane strukturalne w **JSON-LD** (`schema.org`), np. `Product` z ceną i oceną. FAQ i HowTo nie dają wyróżnień (HowTo od 2023, FAQ od 2026).",
    ],
    example: {
      lang: "html",
      code: `<title>Rower dziecięcy 20 cali dla 6–9 lat – Szprycha</title>\n<meta name="description"\n  content="Lekkie rowery 20 cali…">`,
    },
  },
  4: {
    facts: [
      "`robots.txt` Disallow = **nie pobieraj**; `noindex` = **nie pokazuj**. Strona zablokowana w robots.txt może wisieć w wynikach.",
      "**301** = przeniesione na stałe (przenosi sygnały), **302** = tymczasowo, **410** = usunięte, **soft 404** = pusta strona z kodem 200.",
      "`canonical` to **wskazówka**, nie rozkaz. Hreflang wskazuje wersje językowe i musi działać w obie strony.",
      "Core Web Vitals (75. percentyl, dane z Chrome): **LCP ≤ 2,5 s**, **INP ≤ 200 ms**, **CLS ≤ 0,1**.",
    ],
    example: { lang: "html", code: `<meta name="robots" content="noindex">` },
  },
  5: {
    facts: [
      "PageRank: strona jest ważna, gdy linkują do niej ważne strony. Losowy surfer w 15% przypadków skacze na losową stronę.",
      "Tekst linku (anchor) mówi, o czym jest cel: „regulacja przerzutki od 49 zł” > „kliknij tutaj”. `rel`: `sponsored`, `ugc`, `nofollow`.",
      "E-E-A-T: doświadczenie, wiedza, autorytet i najważniejsze **zaufanie**. Tematy YMYL (zdrowie, pieniądze) wymagają więcej.",
      "SEO lokalne: **trafność, odległość, rozpoznawalność**. Wizytówka Google, spójny **NAP**, opinie bez kupowania.",
    ],
    example: { lang: "html", code: `<a href="https://partner.pl" rel="sponsored">\n  Rowery partnera\n</a>` },
  },
  6: {
    facts: [
      "AI Overviews i AI Mode rozbijają pytanie na wiele zapytań (**query fan-out**) i cytują źródła. Najwięcej tracą proste definicje.",
      "Search Console: wyświetlenia, kliknięcia, **CTR = kliknięcia / wyświetlenia**, średnia pozycja (uwaga, potrafi kłamać).",
      "KPI na trzech poziomach: **widoczność**, **ruch**, **biznes**. Google nie używa danych z GA do rankingu.",
      "Boss sprawdza wszystko naraz: indeksowanie, on-page i dane strukturalne strony produktu.",
    ],
    example: { lang: "html", code: `<script type="application/ld+json">\n{ "@type": "Product", "name": "Rower 20" }\n</script>` },
  },
};
