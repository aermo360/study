/** Gra SEO, świat 6 · Boss: Wieża AI (seo-wyklad S89–S107): AI w wynikach, roboty AI i llms.txt, pomiar, audyt i mity, boss: strona produktu w trzech fazach. */
import type { Task } from "../../types";

const deck = "seo-wyklad";

export const seoWorld6: Task[] = [
  {
    id: "s6-quiz-fanout",
    world: 6,
    type: "quiz",
    difficulty: 2,
    minutes: 0.6,
    prompt: "Ktoś pyta tryb AI w Google: „jaki rower dla 7-latka do 1500 zł”. Co robi model, zanim odpowie?",
    options: [
      "Rozbija je na wiele zapytań i składa odpowiedź z kilku stron",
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
  {
    id: "s6-swipe-ai-ruch",
    world: 6,
    type: "swipe",
    difficulty: 2,
    minutes: 1.5,
    seconds: 48,
    prompt: "Fakt czy fejk? Kto traci ruch przez odpowiedzi AI w wynikach (AI Overviews, tryb AI). Przesuń w prawo, jeśli prawda, w lewo, jeśli fejk.",
    statements: [
      { text: "Definicje typu „co to jest przerzutka” tracą przez AI najwięcej ruchu.", fact: true, why: "Krótką odpowiedź AI podaje od razu w wynikach, więc mało kto klika dalej." },
      { text: "Kalkulator rozmiaru roweru należy do stron, które tracą najmniej.", fact: true, why: "Narzędzia, kalkulatory i konfiguratory trzeba użyć na stronie. Streszczenie ich nie zastąpi." },
      { text: "Zapytania lokalne, np. „serwis rowerowy nadodrze”, tracą najwięcej.", fact: false, why: "Zapytania zakupowe i lokalne tracą najmniej: człowiek i tak chce kupić albo dojechać." },
      { text: "Blog, który streszcza cudze testy rowerów, jest bezpieczny, bo ma dużo tekstu.", fact: false, why: "Teksty streszczające innych tracą najbardziej: takie streszczenie AI zrobi sama." },
      { text: "Marka, której ludzie szukają z nazwy, jest lepiej chroniona przed spadkiem ruchu.", fact: true, why: "Wyszukiwania marki z nazwy AI nie zastąpi. To obok treści, których nie da się streścić, najlepsza ochrona." },
      { text: "Serwis żyjący z banerów przy prostych pytaniach informacyjnych traci niewiele.", fact: false, why: "Strony żyjące z reklam display (banerów) przy ruchu informacyjnym są w grupie, która traci najbardziej." },
    ],
    explain:
      "Najwięcej tracą proste pytania informacyjne, definicje, streszczenia cudzych treści i strony z reklam display. Najmniej: zapytania zakupowe i lokalne, marki szukane z nazwy, narzędzia oraz własne dane i doświadczenie. Ahrefs (luty 2026): przy AI Overview pierwszy wynik ma średnio o 58% mniej kliknięć.",
    concepts: ["ai-overview", "zero-click"],
    slide: { deck, index: 91 },
    roasts: ["Blog ze streszczeniami streszczeń? AI streszcza szybciej i nie bierze wierszówki. 📉"],
  },
  {
    id: "s6-match-roboty",
    world: 6,
    type: "match",
    difficulty: 2,
    minutes: 1.5,
    prompt: "Skąd czaty AI wiedzą o Twojej marce i które roboty po nią przychodzą? Połącz pojęcie z opisem.",
    pairs: [
      { left: "Wiedza z treningu", right: "Sięga do daty odcięcia i nie da się jej szybko poprawić" },
      { left: "GPTBot", right: "Pobiera teksty do trenowania modeli OpenAI" },
      { left: "OAI-SearchBot", right: "Pobiera strony, które ChatGPT cytuje w wyszukiwaniu na żywo" },
      { left: "Google-Extended", right: "Zakaz trenowania Gemini bez wpływu na wyniki wyszukiwania Google" },
    ],
    explain:
      "Czat AI wie o marce z treningu (do daty odcięcia, po angielsku knowledge cutoff) albo z wyszukiwania na żywo, w którym cytuje strony. Robot treningowy (GPTBot) i wyszukujący (OAI-SearchBot) to różne roboty: blokada pierwszego chroni treść przed uczeniem modeli, blokada drugiego zabiera cytowania w ChatGPT.",
    concepts: ["roboty-ai", "robots-txt"],
    slide: { deck, index: 92 },
    roasts: ["GPTBot i OAI-SearchBot to nie bliźniaki. Jeden się uczy, drugi szuka. Jak na sesji. 📚"],
  },
  {
    id: "s6-quiz-llms",
    world: 6,
    type: "quiz",
    difficulty: 2,
    minutes: 1,
    prompt: "Szef na planowaniu: „Priorytet na pierwszy kwartał: plik `llms.txt`. Bez niego AI nas nie zobaczy”. Co odpowiadacie?",
    options: [
      "Odkładamy: roboty AI prawie go nie czytają, a Google go nie uwzględnia",
      "Zgoda: to dziś ważniejsze zadanie niż przypadkowy `noindex` na kategorii",
      "Zgoda: `llms.txt` zastąpi mapę witryny, więc sitemap można skasować",
      "Zgoda: bez `llms.txt` strona nie trafi do AI Overviews w Google",
    ],
    answer: 0,
    whyWrong: {
      1: "Przypadkowy `noindex` na ważnej stronie to „zrób od razu” (duży wpływ, mały nakład). `llms.txt` jest w ćwiartce „odłóż albo pomiń”.",
      2: "`llms.txt` to propozycja społeczności z 2024 roku, a nie standard. Mapa witryny dalej pomaga Google odkrywać adresy.",
      3: "AI Overviews korzystają z indeksu Google, a Google pisze wprost, że `llms.txt` nie wpływa na widoczność. Liczy się indeks i dobra odpowiedź.",
    },
    explain:
      "Ahrefs (maj 2026, logi 137 tys. witryn): 97% plików `llms.txt` nie dostało ani jednego zapytania od robotów AI, a Google pisze, że plik nie wpływa na widoczność. Zrobić go można w kilka minut, ale nie jako priorytet ani obietnicę dla klienta.",
    concepts: ["llms-txt", "priorytety"],
    slide: { deck, index: 94 },
    roasts: ["Kwartał na `llms.txt`? W 97% przypadków robot AI nawet nie zapukał. 🚪"],
  },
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
    roasts: ["Średnia 45 i panika na zebraniu? A ruch rośnie. Filtr frazy kosztuje jedno kliknięcie. 🤷"],
  },
  {
    id: "s6-order-audyt",
    world: 6,
    type: "order",
    difficulty: 1,
    minutes: 1.5,
    prompt: "Klient zamawia audyt SEO sklepu rowerowego. Ułóż kroki audytu w kolejności z wykładu, od pierwszego do ostatniego.",
    lines: [
      "Indeksowanie: raport stron w Search Console, co jest w indeksie, a czego brakuje",
      "Technika: kody odpowiedzi, przekierowania, duplikaty, szybkość, wersja na telefon",
      "Treść: intencje, tytuły i nagłówki, luki wobec konkurencji, kanibalizacja",
      "Autorytet: linki, wzmianki, profil firmy i opinie",
      "Plan: lista zadań uporządkowana według wpływu i nakładu pracy",
    ],
    explain:
      "Najpierw to, co blokuje wszystko inne: nie ma sensu pisać treści, gdy połowa sklepu ma `noindex`, ani zdobywać linków do stron z 404. Audyt kończy się listą zadań według wpływu i nakładu, a nie stustronicowym raportem.",
    concepts: ["audyt"],
    slide: { deck, index: 101 },
    roasts: ["Linki do strony z 404? Odważnie. Jak dach przed fundamentem. 🏚️"],
  },
  {
    id: "s6-swipe-mity",
    world: 6,
    type: "swipe",
    difficulty: 1,
    minutes: 1.5,
    seconds: 56,
    prompt: "Fakt czy fejk? Mity SEO, które wciąż krążą u klientów i w starych poradnikach. Przesuń w prawo, jeśli prawda, w lewo, jeśli fejk.",
    statements: [
      { text: "Fraza kluczowa musi stanowić 2–3% tekstu, inaczej Google jej nie zauważy.", fact: false, why: "Liczy się temat i pojęcia, nie gęstość. Kolejne powtórzenia frazy dają coraz mniej, a Google rozumie znaczenie." },
      { text: "Znacznik meta keywords pomaga w pozycji, jeśli wpisze się w nim dobre frazy.", fact: false, why: "Google nie bierze go pod uwagę. Można go skasować bez żalu." },
      { text: "Stara domena zawsze wygrywa z nową.", fact: false, why: "Wiek sam w sobie nie jest czynnikiem. Stare domeny wygrywają zwykle linkami i historią, a nie datą rejestracji." },
      { text: "Wysoki współczynnik odrzuceń w Google Analytics obniża pozycję strony.", fact: false, why: "Google nie używa danych z GA do rankingu: wiele stron go nie ma, a dane łatwo zmanipulować." },
      { text: "Google ignoruje znacznik meta keywords od 2009 roku.", fact: true, why: "Google ogłosił to wprost w 2009 roku na blogu dla webmasterów." },
      { text: "Długość tekstu wynika z potrzeby: Google nie liczy słów.", fact: true, why: "Na pytanie o godziny otwarcia wystarczy jedno zdanie, a poradnik doboru roweru potrzebuje tabeli i przykładów." },
      { text: "Starsza domena ma zwykle przewagę dzięki linkom i historii, a nie samej dacie.", fact: true, why: "Działają linki i reputacja zebrane przez lata. Sam wiek domeny nic nie daje." },
    ],
    explain:
      "Gęstość frazy, meta keywords, wiek domeny, długość tekstu i współczynnik odrzuceń z GA to mity. Gdy ktoś mówi „Google lubi X”, warto zapytać, z jakiego mechanizmu to wynika i skąd to wiadomo.",
    concepts: ["mity"],
    slide: { deck, index: 105 },
    roasts: ["Meta keywords w 2026? Retro jak dyskietka. Google przestał je czytać, zanim powstał TikTok. 💾"],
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
      "Finał. Czarny Kapelusz zepsuł kartę produktu sklepu Szprycha. Napraw ją w trzech fazach. **1. Indeksowanie:** usuń `noindex` i dodaj canonical wskazujący na `https://szprycha.pl/rowery-dzieciece/szprycha-mini-20`. **2. On-page:** title 40–60 znaków, zaczyna się od „Rower dziecięcy 20 cali”, kończy marką „Szprycha”; meta description 100–160 znaków; jeden `h1` z nazwą produktu (logo to nie `h1`); opisowy `alt` zdjęcia. **3. Dane strukturalne:** w JSON-LD `Product` dopisz `offers` typu `Offer` z ceną `1299` i walutą `PLN`.",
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
      { id: "i-noindex", kind: "absent", sel: 'meta:is([name="robots" i], [name="googlebot" i]):is([content*="noindex" i], [content="none" i], [content^="none," i], [content$=",none" i], [content$=", none" i])', fail: "Faza 1: w `<head>` nadal jest `noindex`. Z nim Google nie pokaże strony w wynikach, choćby była najlepsza na świecie." },
      { id: "i-canonical", kind: "attr", sel: 'head link[rel="canonical"]', attr: "href", pattern: "^https://szprycha\\.pl/rowery-dzieciece/szprycha-mini-20/?$", fail: "Faza 1: canonical: {actual}. Dodaj w `<head>` `<link rel=\"canonical\" href=\"https://szprycha.pl/rowery-dzieciece/szprycha-mini-20\">`." },
      // Faza 2: on-page
      { id: "o-title", kind: "text", sel: "title", pattern: "^rower dziecięcy 20 cali.*szprycha$", fail: "Faza 2: title to {actual}. Zacznij od frazy „Rower dziecięcy 20 cali”, a skończ marką „Szprycha”." },
      { id: "o-title-dlugosc", kind: "text", sel: "title", pattern: "^.{40,60}$", fail: "Faza 2: title {actual} ma złą długość. Ma mieć 40–60 znaków, czyli ok. 600 px w wynikach." },
      { id: "o-description", kind: "attr", sel: 'meta[name="description"]', attr: "content", pattern: "^.{100,160}$", fail: "Faza 2: meta description: {actual}. Dodaj `<meta name=\"description\" content=\"…\">` ze 100–160 znakami (najlepiej ok. 150–160)." },
      { id: "o-h1", kind: "count", sel: "h1", min: 1, max: 1, fail: "Faza 2: na stronie jest {actual} `<h1>`. Ma być jeden: nazwa produktu. Logo zrób zwykłym akapitem." },
      { id: "o-h1-produkt", kind: "text", sel: "h1", pattern: "mini 20", fail: "Faza 2: `<h1>` to {actual}. Nagłówek ma nazywać produkt: „Rower dziecięcy Szprycha Mini 20”." },
      { id: "o-alt", kind: "attr", sel: "img", attr: "alt", pattern: "^(?=.*rower)\\S+(?:\\s+\\S+){2,}$", fail: "Faza 2: zdjęcie ma `alt`: {actual}. Opisz, co na nim widać, np. „Niebieski rower dziecięcy…”." },
      // Faza 3: dane strukturalne
      { id: "d-json", kind: "jsonld", fail: "Faza 3: JSON-LD ma błąd składni i Google go pominie. Sprawdź przecinki między polami, cudzysłowy i nawiasy `{ }`." },
      { id: "d-product", kind: "jsonld", type: "Product", fail: "Faza 3: zniknął `\"@type\": \"Product\"`. JSON-LD ma opisywać produkt." },
      { id: "d-offer", kind: "jsonld", type: "Product", path: "offers.@type", pattern: "^(https?://schema\\.org/)?(Aggregate)?Offer$", fail: "Faza 3: brakuje `\"offers\": { \"@type\": \"Offer\", … }` w JSON-LD." },
      { id: "d-price", kind: "jsonld", type: "Product", path: "offers.price", pattern: "^1299([.]0+)?$", fail: "Faza 3: w `offers` brakuje ceny: `\"price\": \"1299\"`." },
      { id: "d-currency", kind: "jsonld", type: "Product", path: "offers.priceCurrency", pattern: "^PLN$", fail: "Faza 3: brakuje waluty: `\"priceCurrency\": \"PLN\"` (kod ISO, wielkimi literami)." },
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
    id: "s6-r-roboty",
    world: 6,
    rematch: true,
    type: "quiz",
    difficulty: 2,
    minutes: 0.5,
    prompt: "Sklep nie chce, żeby OpenAI trenowało modele na jego opisach, ale chce, żeby ChatGPT cytował go w wyszukiwaniu. Co wpisać w robots.txt?",
    options: [
      "Zablokować GPTBot, a OAI-SearchBot zostawić wpuszczonego",
      "Zablokować OAI-SearchBot, a GPTBot zostawić wpuszczonego",
      "Zablokować oba roboty OpenAI, tak będzie najbezpieczniej",
      "Zablokować Googlebota, bo ChatGPT korzysta też z Google",
    ],
    answer: 0,
    whyWrong: {
      1: "Odwrotnie: OAI-SearchBot zbiera strony do wyszukiwania w ChatGPT. Bez niego nie będzie cytowań, a treść i tak pójdzie do treningu.",
      2: "Blokada OAI-SearchBot zabiera cytowania w ChatGPT, a sklep właśnie ich chce.",
      3: "Blokada Googlebota wyrzuca sklep z wyników Google. To strzał w kolano, nie ochrona przed treningiem.",
    },
    explain: "GPTBot zbiera dane do treningu, OAI-SearchBot do wyszukiwania na żywo w ChatGPT. Większość firm blokuje najwyżej roboty treningowe, bo blokada wyszukujących oznacza brak cytowań.",
    concepts: ["roboty-ai"],
    slide: { deck, index: 92 },
  },
  {
    id: "s6-r-llms",
    world: 6,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Analiza logów 137 tys. witryn (Ahrefs, maj 2026). Jaka część plików `llms.txt` nie dostała **ani jednego** zapytania od robotów AI?",
    options: ["97%", "3%", "50%", "25%"],
    answer: 0,
    whyWrong: {
      1: "Odwrotnie: 3% plików dostało choć jedno zapytanie. Pozostałe 97% nie dostało żadnego.",
      2: "Dużo mniej optymistycznie: 97% plików bez jednej wizyty.",
      3: "Dużo gorzej: 97% plików bez jednej wizyty robota AI.",
    },
    explain: "97% plików `llms.txt` bez jednego zapytania, a Google pisze, że plik nie wpływa na widoczność. To propozycja społeczności z 2024 roku, a nie standard: przed inwestycją w modę trzeba pytać o dowody.",
    concepts: ["llms-txt"],
    slide: { deck, index: 94 },
  },
  {
    id: "s6-r-priorytety",
    world: 6,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Macierz wpływu i nakładu. Które zadanie z audytu robi się **od razu** (duży wpływ, mały nakład)?",
    options: [
      "Usunąć przypadkowy `noindex` z ważnej kategorii",
      "Wywalczyć 100 punktów w Lighthouse na każdej stronie",
      "Przenieść cały sklep na nowy, szybszy szablon",
      "Dopisać `alt` do 300 starych zdjęć na blogu",
    ],
    answer: 0,
    whyWrong: {
      1: "Perfekcyjny wynik Lighthouse to mały wpływ i duży nakład: odłożyć albo pominąć.",
      2: "Nowy szablon to duży wpływ, ale i duży nakład: planuje się go jako projekt.",
      3: "`alt` w starych zdjęciach to mały wpływ: robi się przy okazji.",
    },
    explain: "Szybkie zwycięstwa (quick wins) to duży wpływ i mały nakład: przypadkowy `noindex`, tytuły głównych stron, linki do stron z pozycji 8–15. Klient widzi wtedy, za co płaci i dlaczego w tej kolejności.",
    concepts: ["priorytety"],
    slide: { deck, index: 102 },
  },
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
  {
    id: "s6-r-audyt",
    world: 6,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Sklep chce zacząć od kampanii linkowej, ale w Search Console połowa kategorii jest wykluczona tagiem `noindex`. Od czego zaczyna się audyt?",
    options: [
      "Od indeksowania: najpierw zdjąć `noindex` z kategorii",
      "Od autorytetu: linki podciągną też wykluczone strony",
      "Od treści: nowe opisy kategorii wystarczą na wszystko",
      "Od planu: najpierw harmonogram prac na cały rok",
    ],
    answer: 0,
    whyWrong: {
      1: "Link do strony spoza indeksu nic nie da: Google jej nie pokaże, choćby miała tysiąc linków.",
      2: "Najlepszy opis nie pomoże stronie z `noindex`. Najpierw indeks, potem treść.",
      3: "Plan to ostatni krok audytu: powstaje z tego, co się znalazło, a nie przed sprawdzeniem.",
    },
    explain: "Audyt idzie od tego, co blokuje wszystko inne: indeksowanie, technika, treść, autorytet, a na końcu plan według wpływu i nakładu.",
    concepts: ["audyt"],
    slide: { deck, index: 101 },
  },
  {
    id: "s6-r-mity",
    world: 6,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Klient: „Poprzednia agencja kazała wpisać 40 fraz w meta keywords i pilnować 3% gęstości frazy”. Co odpowiadacie?",
    options: [
      "Meta keywords Google ignoruje od 2009, a liczy się temat, nie gęstość",
      "Słusznie, tylko fraz w meta keywords powinno być co najmniej sto",
      "Meta keywords zostawiamy, ale gęstość trzeba podnieść do 5%",
      "Gęstość jest dobra, ale meta keywords trzeba przenieść do stopki",
    ],
    answer: 0,
    whyWrong: {
      1: "Więcej fraz w znaczniku, którego Google nie czyta, to wciąż zero.",
      2: "Gęstość to mit: kolejne powtórzenia dają coraz mniej, a upychanie fraz może zaszkodzić.",
      3: "Lista fraz w stopce to upychanie słów kluczowych. Gęstość też nie jest wymogiem.",
    },
    explain: "Google ogłosił w 2009 roku, że ignoruje meta keywords. Gęstość frazy też nie jest wymogiem: Google rozumie temat i pojęcia, a nie liczy powtórzeń.",
    concepts: ["mity"],
    slide: { deck, index: 105 },
  },
];
