/** Gra SEO, świat 6 · Boss: Wieża AI (seo-wyklad S89–S107): AI w wynikach, pomiar i boss, strona produktu w trzech fazach. */
import type { Task } from "../../types";

const deck = "seo-wyklad";

export const seoWorld6: Task[] = [
  {
    id: "s6-num-srednia",
    world: 6,
    type: "numeric",
    difficulty: 2,
    minutes: 0.8,
    prompt:
      "Search Console: fraza A jest na pozycji **2** i ma **100** wyświetleń, fraza B na pozycji **50** i ma **900** wyświetleń. Średnia pozycja to średnia ważona wyświetleniami. Ile wyjdzie dla całej witryny? Zaokrąglij do całości.",
    answer: 45,
    // 45,2 to dokładny wynik, 45 to zaokrąglenie ze slajdu: oba przyjmujemy.
    tolerance: 0.25,
    unit: "pozycja",
    whyWrong: {
      26: "To zwykła średnia z dwóch liczb, (2 + 50) / 2. Search Console waży pozycje wyświetleniami, a B ma ich 9 razy więcej.",
      2: "Na pozycji 2 jest fraza, z której idzie prawie cały ruch. Średnia liczy jednak wszystkie wyświetlenia.",
      50: "Fraza B ma większość wyświetleń, ale A też się liczy: (2 · 100 + 50 · 900) / 1000.",
      45200: "Zapomniane dzielenie przez łączną liczbę wyświetleń, czyli 1000.",
    },
    fallbackWhy: "Średnia ważona: (2 · 100 + 50 · 900) / (100 + 900) = 45 200 / 1000 ≈ 45.",
    explain:
      "Średnia pozycja wychodzi 45, choć ruch idzie prawie w całości z frazy A na pozycji 2. Dlatego zawsze filtruj frazę albo stronę, a spadek średniej może nawet oznaczać wzrost widoczności (doszły nowe, dalekie frazy).",
    concepts: ["srednia-pozycja"],
    slide: { deck, index: 98 },
    roasts: ["Średnia 45 i panika na zebraniu? A ruch rośnie. Sześć… siedem powodów, żeby filtrować. 🤷"],
  },
  {
    id: "s6-quiz-fanout",
    world: 6,
    type: "quiz",
    difficulty: 2,
    minutes: 0.6,
    prompt: "Ktoś pyta tryb AI w Google: „jaki rower dla 7-latka do 1500 zł”. Co robi model, zanim odpowie?",
    options: [
      "Rozbija pytanie na wiele zapytań naraz (rozmiary, ceny, opinie) i składa odpowiedź z fragmentów stron",
      "Bierze pierwszy wynik organiczny i streszcza tylko jego",
      "Odpowiada wyłącznie z wiedzy z treningu, bez żadnego wyszukiwania",
      "Czyta pliki `llms.txt` sklepów rowerowych i wybiera najlepszy",
    ],
    answer: 0,
    whyWrong: {
      1: "AI Overviews i tryb AI cytują wiele źródeł naraz. Źródłem może być strona, która nie jest pierwsza dla głównego pytania.",
      2: "Wiedza z treningu jest zamrożona na dacie odcięcia. Tryb AI szuka na żywo w indeksie Google.",
      3: "97% plików `llms.txt` nie dostało ani jednego zapytania od robotów AI, a Google mówi, że nie wpływa on na widoczność.",
    },
    explain:
      "To query fan-out: rozbicie jednego pytania na wiele podzapytań wysyłanych równolegle. Źródłem odpowiedzi może zostać strona, która dobrze odpowiada choćby na jedno z nich, np. tabela rozmiarów.",
    concepts: ["query-fan-out"],
    slide: { deck, index: 90 },
  },

  // ---- Boss ----------------------------------------------------------------------
  {
    id: "s6-boss-czarny-kapelusz",
    world: 6,
    boss: true,
    type: "code",
    variant: "fix",
    difficulty: 3,
    minutes: 6,
    edit: "html",
    prompt:
      "Finał. Czarny Kapelusz zepsuł kartę produktu sklepu Szprycha. Napraw ją w trzech fazach. **1. Indeksowanie:** usuń `noindex` i dodaj canonical wskazujący na `https://szprycha.pl/rowery-dzieciece/szprycha-mini-20`. **2. On-page:** title 40–60 znaków (celuj w ok. 50–60), zaczyna się od „Rower dziecięcy 20 cali”, kończy marką „Szprycha”; meta description 100–160 znaków (celuj w ok. 150–160); jeden `h1` z nazwą produktu (logo to nie `h1`); opisowy `alt` zdjęcia. **3. Dane strukturalne:** w JSON-LD `Product` dopisz `offers` typu `Offer` z ceną `1299` i walutą `PLN`. Meta keywords możesz zostawić: Google ignoruje je od 2009 roku.",
    starter: {
      html: `<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8">
  <meta name="robots" content="noindex, nofollow">
  <meta name="keywords" content="rower, rowery, tani rower, rower dziecko, rower 20, rower cali">
  <title>Strona główna</title>
</head>
<body>
  <h1>Szprycha</h1>
  <h1>Rower dziecięcy Szprycha Mini 20</h1>
  <img src="rower-20-cali-niebieski.webp" width="320" height="240">
  <p>Lekki rower 20 cali dla dzieci o wzroście 115–135 cm (6–9 lat). Aluminiowa rama 9,8 kg, 7 biegów.</p>
  <p>Cena: 1299 zł. Dostępny od ręki, darmowa dostawa.</p>
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": "Rower dziecięcy Szprycha Mini 20"
  }
  </script>
</body>
</html>`,
    },
    solution: {
      html: `<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8">
  <title>Rower dziecięcy 20 cali Mini dla 6–9 lat – Szprycha</title>
  <meta name="description" content="Lekki rower dziecięcy 20 cali dla dzieci 115–135 cm (6–9 lat). Aluminiowa rama 9,8 kg, 7 biegów. 1299 zł, darmowa dostawa i zwrot do 30 dni.">
  <link rel="canonical" href="https://szprycha.pl/rowery-dzieciece/szprycha-mini-20">
</head>
<body>
  <p class="logo">Szprycha</p>
  <h1>Rower dziecięcy Szprycha Mini 20</h1>
  <img src="rower-20-cali-niebieski.webp" alt="Niebieski rower dziecięcy Szprycha Mini 20 z koszykiem, widok z boku" width="320" height="240">
  <p>Lekki rower 20 cali dla dzieci o wzroście 115–135 cm (6–9 lat). Aluminiowa rama 9,8 kg, 7 biegów.</p>
  <p>Cena: 1299 zł. Dostępny od ręki, darmowa dostawa.</p>
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": "Rower dziecięcy Szprycha Mini 20",
    "offers": {
      "@type": "Offer",
      "price": "1299",
      "priceCurrency": "PLN",
      "availability": "https://schema.org/InStock"
    }
  }
  </script>
</body>
</html>`,
    },
    rules: [
      // Faza 1: indeksowanie
      { id: "i-noindex", kind: "absent", sel: 'meta[name="robots"][content*="noindex" i]', fail: "Faza 1: w `<head>` nadal jest `noindex`. Z nim Google nie pokaże strony w wynikach, choćby była najlepsza na świecie." },
      { id: "i-canonical", kind: "attr", sel: 'link[rel="canonical"]', attr: "href", pattern: "^https://szprycha\\.pl/rowery-dzieciece/szprycha-mini-20/?$", fail: "Faza 1: canonical: {actual}. Dodaj w `<head>` `<link rel=\"canonical\" href=\"https://szprycha.pl/rowery-dzieciece/szprycha-mini-20\">`." },
      // Faza 2: on-page
      { id: "o-title", kind: "text", sel: "title", pattern: "^rower dziecięcy 20 cali.*szprycha$", fail: "Faza 2: title to {actual}. Zacznij od frazy „Rower dziecięcy 20 cali”, a skończ marką „Szprycha”." },
      { id: "o-title-dlugosc", kind: "text", sel: "title", pattern: "^.{40,60}$", fail: "Faza 2: title {actual} ma złą długość. Ma mieć 40–60 znaków, czyli ok. 600 px w wynikach." },
      { id: "o-description", kind: "attr", sel: 'meta[name="description"]', attr: "content", pattern: "^.{100,160}$", fail: "Faza 2: meta description: {actual}. Dodaj `<meta name=\"description\" content=\"…\">` ze 100–160 znakami (najlepiej ok. 150–160)." },
      { id: "o-h1", kind: "count", sel: "h1", min: 1, max: 1, fail: "Faza 2: na stronie jest {actual} `<h1>`. Ma być jeden: nazwa produktu. Logo zrób zwykłym akapitem." },
      { id: "o-h1-produkt", kind: "text", sel: "h1", pattern: "mini 20", fail: "Faza 2: `<h1>` to {actual}. Nagłówek ma nazywać produkt: „Rower dziecięcy Szprycha Mini 20”." },
      { id: "o-alt", kind: "attr", sel: "img", attr: "alt", pattern: "rower", fail: "Faza 2: zdjęcie ma `alt`: {actual}. Opisz, co na nim widać, np. „Niebieski rower dziecięcy…”." },
      // Faza 3: dane strukturalne
      { id: "d-product", kind: "source", in: "html", pattern: '"@type"\\s*:\\s*"Product"', fail: "Faza 3: zniknął `\"@type\": \"Product\"`. JSON-LD ma opisywać produkt." },
      { id: "d-offer", kind: "source", in: "html", pattern: '"offers"\\s*:\\s*\\{[^}]*"@type"\\s*:\\s*"Offer"', fail: "Faza 3: brakuje `\"offers\": { \"@type\": \"Offer\", … }` w JSON-LD." },
      { id: "d-price", kind: "source", in: "html", pattern: '"price"\\s*:\\s*"?1299', fail: "Faza 3: w `offers` brakuje ceny: `\"price\": \"1299\"`." },
      { id: "d-currency", kind: "source", in: "html", pattern: '"priceCurrency"\\s*:\\s*"PLN"', flags: "", fail: "Faza 3: brakuje waluty: `\"priceCurrency\": \"PLN\"` (kod ISO, wielkimi literami)." },
    ],
    hints: [
      "Faza 1: skasuj `<meta name=\"robots\" …>`, dodaj `<link rel=\"canonical\" …>`. Faza 2: `<title>`, `<meta name=\"description\">`, jeden `h1`, `alt`. Faza 3: `\"offers\"` w JSON-LD.",
      '<head>\n  <title>Rower dziecięcy 20 cali ___ – Szprycha</title>\n  <meta name="description" content="___">\n  <link rel="canonical" href="https://szprycha.pl/rowery-dzieciece/szprycha-mini-20">\n</head>\n...\n<img src="..." alt="___">\n...\n"offers": {\n  "@type": "Offer",\n  "price": "___",\n  "priceCurrency": "___"\n}',
    ],
    explain:
      "Najpierw indeks (bez `noindex`, z canonical), potem pozycja i kliknięcie (title z frazą na początku, opis do kliknięcia, jeden `h1`, `alt`), na końcu dane strukturalne: JSON-LD (JavaScript Object Notation for Linked Data) z `Product` i `Offer` daje szansę na cenę w wynikach.",
    concepts: ["boss", "noindex", "canonical", "title", "meta-description", "h1", "alt", "json-ld"],
    slide: { deck, index: 101 },
    roasts: ["Czarny Kapelusz prawie wygrał. Prawie robi wielką różnicę w SERP-ie. 🎩"],
  },

  // ---- Rewanże ------------------------------------------------------------------
  {
    id: "s6-r-srednia",
    world: 6,
    rematch: true,
    type: "numeric",
    difficulty: 2,
    minutes: 0.7,
    prompt: "Fraza A: pozycja **1**, **200** wyświetleń. Fraza B: pozycja **31**, **800** wyświetleń. Ile wynosi średnia pozycja witryny (ważona wyświetleniami)?",
    answer: 25,
    unit: "pozycja",
    whyWrong: {
      16: "To zwykła średnia (1 + 31) / 2. Search Console waży pozycje wyświetleniami.",
      1: "Na pozycji 1 jest fraza z ruchem, ale średnia liczy wszystkie wyświetlenia.",
      31: "B ma większość wyświetleń, ale A też wchodzi do średniej.",
      25000: "Brakuje dzielenia przez łączną liczbę wyświetleń (1000).",
    },
    fallbackWhy: "(1 · 200 + 31 · 800) / 1000 = (200 + 24 800) / 1000 = 25.",
    explain: "Średnia pozycja to średnia z wielu różnych sytuacji. Witryna ma „25”, choć jedna fraza jest na 1. miejscu. Filtruj frazę albo stronę i patrz na trend.",
    concepts: ["srednia-pozycja"],
    slide: { deck, index: 98 },
  },
  {
    id: "s6-r-ctr",
    world: 6,
    rematch: true,
    type: "numeric",
    difficulty: 1,
    minutes: 0.6,
    prompt: "Strona ma w Search Console **4000** wyświetleń i **120** kliknięć. Ile wynosi CTR w procentach?",
    answer: 3,
    unit: "%",
    whyWrong: {
      0.03: "To ułamek. W procentach pomnóż przez 100: 3%.",
      33.3: "Odwrotnie: CTR to kliknięcia podzielone przez wyświetlenia, nie wyświetlenia przez kliknięcia.",
      33.33: "Odwrotnie: CTR to kliknięcia podzielone przez wyświetlenia, nie wyświetlenia przez kliknięcia.",
      30: "Pomyłka o rząd wielkości: 120 / 4000 = 0,03, czyli 3%.",
    },
    fallbackWhy: "CTR = kliknięcia / wyświetlenia = 120 / 4000 = 0,03, czyli 3%.",
    explain: "CTR (click-through rate) to odsetek kliknięć: kliknięcia / wyświetlenia. Zależy od pozycji i od układu strony wyników, np. AI Overview nad wynikami.",
    concepts: ["ctr"],
    slide: { deck, index: 97 },
  },
  {
    id: "s6-r-fanout",
    world: 6,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Twoja strona ma akapit: „Rower 20 cali pasuje dla wzrostu 115–135 cm”. Dlaczego AI może ją zacytować w odpowiedzi na szerokie pytanie o rower dla 7-latka?",
    options: [
      "Bo model rozbija pytanie na podzapytania, a jedno z nich dotyczy rozmiaru",
      "Bo strona ma plik `llms.txt`",
      "Bo AI cytuje zawsze tylko pierwszy wynik organiczny",
      "Bo akapit jest długi i ma dużo słów kluczowych",
    ],
    answer: 0,
    whyWrong: {
      1: "`llms.txt` nie wpływa na widoczność w Google, a 97% takich plików nikt z robotów AI nie odwiedził.",
      2: "Odpowiedź AI składa się z wielu źródeł. Pierwszy wynik nie ma monopolu.",
      3: "Liczy się konkret i jasna odpowiedź w pierwszym zdaniu, nie długość ani gęstość fraz.",
    },
    explain: "Query fan-out rozbija pytanie na wiele zapytań. Konkretna liczba w jasnym zdaniu łatwo daje się wyciąć i zacytować: to sedno GEO (optymalizacji pod odpowiedzi AI).",
    concepts: ["query-fan-out"],
    slide: { deck, index: 93 },
  },
  {
    id: "s6-r-kpi",
    world: 6,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "KPI SEO mierzymy na trzech poziomach: widoczność, ruch, biznes. Który wskaźnik to poziom **biznes**?",
    options: ["Telefony z wizytówki Google", "Wyświetlenia w Search Console", "Liczba fraz w top 10", "CTR"],
    answer: 0,
    whyWrong: {
      1: "Wyświetlenia mówią, czy nas widać. To poziom widoczności.",
      2: "Frazy w top 10 to widoczność, nie pieniądze.",
      3: "CTR to poziom ruchu: czy ludzie klikają.",
    },
    explain: "Widoczność: wyświetlenia, frazy w top 10, obecność w AI. Ruch: kliknięcia, sesje, CTR. Biznes: konwersje, przychód, leady, telefony z wizytówki.",
    concepts: ["kpi"],
    slide: { deck, index: 100 },
  },
];
