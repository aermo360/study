/** Gra SEO, świat 4 · Kopalnia Techniczna (seo-wyklad S67–S79): robots.txt, noindex, statusy, canonical, hreflang, JS, CWV, sklepy. */
import type { Task } from "../../types";

const deck = "seo-wyklad";

const indexStarter = `<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8">
  <title>Rowery dziecięce 20 cali dla 6–9 lat – Szprycha</title>
  <meta name="robots" content="noindex, nofollow">
  <link rel="canonical" href="https://test.sklep.pl/rowery-dzieciece/20-cali?sort=cena">
</head>
<body>
  <h1>Rowery dziecięce 20 cali</h1>
  <p>12 modeli dla dzieci 6–9 lat. Sortuj: <a href="?sort=cena">cena</a>, <a href="?sort=nowosci">nowości</a>.</p>
</body>
</html>`;

const indexSolution = `<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8">
  <title>Rowery dziecięce 20 cali dla 6–9 lat – Szprycha</title>
  <link rel="canonical" href="https://sklep.pl/rowery-dzieciece/20-cali">
</head>
<body>
  <h1>Rowery dziecięce 20 cali</h1>
  <p>12 modeli dla dzieci 6–9 lat. Sortuj: <a href="?sort=cena">cena</a>, <a href="?sort=nowosci">nowości</a>.</p>
</body>
</html>`;

const hreflangStarter = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <title>Kinderfahrräder 20 Zoll für 6–9 Jahre – Szprycha</title>
  <link rel="canonical" href="https://sklep.pl/de/fahrraeder/">
  <link rel="alternate" hreflang="de" href="https://sklep.pl/rowery/">
</head>
<body>
  <h1>Kinderfahrräder 20 Zoll</h1>
  <p>Leichte Fahrräder für Kinder von 6 bis 9 Jahren. Versand nach Deutschland und Österreich.</p>
</body>
</html>`;

const hreflangSolution = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <title>Kinderfahrräder 20 Zoll für 6–9 Jahre – Szprycha</title>
  <link rel="canonical" href="https://sklep.pl/de/fahrraeder/">
  <link rel="alternate" hreflang="pl" href="https://sklep.pl/rowery/">
  <link rel="alternate" hreflang="de" href="https://sklep.pl/de/fahrraeder/">
  <link rel="alternate" hreflang="x-default" href="https://sklep.pl/en/bikes/">
</head>
<body>
  <h1>Kinderfahrräder 20 Zoll</h1>
  <p>Leichte Fahrräder für Kinder von 6 bis 9 Jahren. Versand nach Deutschland und Österreich.</p>
</body>
</html>`;

export const seoWorld4: Task[] = [
  {
    id: "s4-duel-noindex",
    world: 4,
    type: "duel",
    difficulty: 2,
    minutes: 0.7,
    prompt: "Strona z promocją dla pracowników ma **zniknąć z wyników Google**. Linkuje do niej forum. Które polecenie zadziała?",
    html: `Adres: sklep.pl/promocja-pracownicza
Linki do strony: forum, 3 blogi
Cel: nie pokazywać jej w wynikach`,
    a: "# robots.txt\nUser-agent: *\nDisallow: /promocja-pracownicza",
    b: '<!-- w <head> strony -->\n<meta name="robots" content="noindex">',
    answer: "b",
    whyWrong:
      "Disallow znaczy „nie pobieraj”, a nie „nie pokazuj”. Robot nie wejdzie, więc nie przeczyta treści, ale adres z linków z forum i tak może wisieć w wynikach.",
    explain: "`noindex` to „nie pokazuj w wynikach”. Robot musi wejść na stronę, żeby go przeczytać, więc tej strony **nie** blokujesz w robots.txt. Disallow służy do oszczędzania budżetu robota.",
    concepts: ["robots-noindex"],
    slide: { deck, index: 68 },
    roasts: ["Drzwi zamknięte na klucz, a wizytówka nadal wisi na ulicy. Klasyk."],
  },
  {
    id: "s4-spot-robots",
    world: 4,
    type: "spot",
    difficulty: 2,
    minutes: 1.1,
    prompt:
      "Plan sklepu: zablokować koszyk i wewnętrzną wyszukiwarkę, **ukryć promocje z wyników**, nie oddawać treści do treningu OpenAI, ale zostać w Google i w wyszukiwarce ChatGPT. Kliknij **3 linie**, które psują ten plan.",
    lines: [
      "User-agent: *",
      "Disallow: /koszyk/",
      "Disallow: /szukaj?",
      "Disallow: /rowery/",
      "Noindex: /promocje/",
      "User-agent: GPTBot",
      "Disallow: /",
      "User-agent: OAI-SearchBot",
      "Disallow: /",
      "Sitemap: https://sklep.pl/sitemap.xml",
    ],
    bugs: {
      3: "`/rowery/` to kategorie z produktami, czyli strony, które mają zarabiać. Ta linia zabrania wszystkim robotom ich pobierać.",
      4: "W robots.txt nie ma polecenia `Noindex` (Google przestał je czytać w 2019). „Nie pokazuj” to `<meta name=\"robots\" content=\"noindex\">` na stronie.",
      8: "OAI-SearchBot obsługuje wyszukiwarkę ChatGPT. Blokada odcina sklep od wyników w ChatGPT, a plan był odwrotny.",
    },
    explain:
      "Każdy bot ma własną sekcję `User-agent`. GPTBot zbiera dane do treningu OpenAI, OAI-SearchBot obsługuje wyszukiwarkę ChatGPT, a Google-Extended blokuje trening Gemini bez wpływu na wyszukiwarkę. Na końcu adres mapy witryny.",
    concepts: ["robots-txt"],
    slide: { deck, index: 69 },
  },
  {
    id: "s4-match-statusy",
    world: 4,
    type: "match",
    difficulty: 2,
    minutes: 1.2,
    prompt: "Połącz kod odpowiedzi serwera z tym, co oznacza dla Google.",
    pairs: [
      { left: "`200`", right: "strona działa, może być w indeksie" },
      { left: "`301`", right: "przeniesiona na stałe, sygnały idą na nowy adres" },
      { left: "`302`", right: "przeniesiona tymczasowo, stary adres zwykle zostaje" },
      { left: "`410`", right: "usunięta na zawsze, wypada z indeksu" },
      { left: "`503`", right: "błąd serwera, robot zwalnia pobieranie" },
      { left: "soft 404", right: "pusta strona udająca, że działa (kod 200)" },
    ],
    explain: "2xx działa, 3xx przekierowuje (301 na stałe, 302 tymczasowo), 4xx nie ma strony, 5xx to awaria serwera. Soft 404 to pusta strona z kodem 200: Google i tak traktuje ją jak 404.",
    concepts: ["statusy"],
    slide: { deck, index: 70 },
  },
  {
    id: "s4-order-migracja",
    world: 4,
    type: "order",
    difficulty: 1,
    minutes: 1.3,
    prompt: "Sklep przechodzi na nową platformę i zmieniają się adresy wszystkich produktów. Ułóż kroki migracji **od pierwszego do ostatniego**.",
    lines: [
      "Zebrać wszystkie stare adresy, zwłaszcza te z ruchem i linkami (Search Console, analityka, mapa witryny)",
      "Rozpisać dla każdego starego adresu jego nowy odpowiednik",
      "Wdrożyć przekierowania 301 jeden do jednego",
      "Przeklikać nową stronę: łańcuchy przekierowań, pętle, błędy 404, przypadkowy noindex",
      "Przez kilka miesięcy patrzeć na indeksowanie i ruch w Search Console",
    ],
    explain:
      "Spis, mapa stary → nowy, 301 jeden do jednego, sprawdzenie po wdrożeniu i obserwacja. Bez spisu nie wiadomo, co przekierować, a bez mapy przekierowania lądują na stronie głównej, co Google traktuje jak soft 404.",
    concepts: ["migracja"],
    slide: { deck, index: 71 },
    roasts: ["Migracja bez spisu adresów to przeprowadzka bez listy kartonów: połowa rzeczy zostaje u starego właściciela."],
  },
  {
    id: "s4-code-indeks",
    world: 4,
    type: "code",
    variant: "fix",
    difficulty: 2,
    minutes: 2,
    edit: "html",
    prompt:
      "Kategoria przyszła z wersji testowej i od miesiąca nie ma jej w Google. Usuń blokadę indeksowania i ustaw **jeden** canonical na czysty adres `https://sklep.pl/rowery-dzieciece/20-cali` (bez sortowania i bez `test.`).",
    starter: { html: indexStarter },
    solution: { html: indexSolution },
    rules: [
      { id: "noindex", kind: "absent", sel: 'meta:is([name="robots" i], [name="googlebot" i]):is([content*="noindex" i], [content="none" i], [content^="none," i], [content$=",none" i], [content$=", none" i])', fail: "Nadal jest `noindex`: Google nie pokaże tej strony w wynikach." },
      { id: "canonical", kind: "count", sel: 'link[rel="canonical"]', min: 1, max: 1, fail: "Liczba canonical: {actual}. Ma być dokładnie jeden." },
      {
        id: "canonical-href",
        kind: "attr",
        sel: 'link[rel="canonical"]',
        attr: "href",
        pattern: "^https://sklep\\.pl/rowery-dzieciece/20-cali/?$",
        fail: "Canonical wskazuje na {actual}. Ma wskazywać produkcyjny adres bez parametrów.",
      },
    ],
    hints: [
      "Usuń całą linię `<meta name=\"robots\">` i popraw `href` w `<link rel=\"canonical\">`.",
      '<link rel="canonical"\n      href="https://sklep.pl/___">',
    ],
    explain:
      "`noindex` z wersji testowej to częsta przyczyna znikania z Google po wdrożeniu. Canonical wskazuje wersję, która ma zbierać sygnały: czysty adres produkcyjny bez parametrów. Pamiętaj, to wskazówka, nie rozkaz.",
    concepts: ["robots-noindex", "canonical"],
    slide: { deck, index: 72 },
    roasts: ["Strona w Google nie istnieje, a szef pyta, czemu sprzedaż spadła. Zgadnij, kto zostawił `noindex`."],
  },
  {
    id: "s4-swipe-technika",
    world: 4,
    type: "swipe",
    difficulty: 2,
    minutes: 1.5,
    seconds: 60,
    prompt: "Fakt czy fejk? Plotki z głębi kopalni. Przesuń w prawo, jeśli prawda, w lewo, jeśli fejk.",
    statements: [
      { text: "Przy migracji każdy stary adres powinien mieć 301 na swój nowy odpowiednik, jeden do jednego.", fact: true, why: "Najpierw spis starych adresów i mapa stary → nowy, potem 301 i sprawdzenie łańcuchów i pętli." },
      { text: "Przy migracji najprościej przekierować wszystkie stare adresy na stronę główną.", fact: false, why: "Strona główna to nie odpowiednik produktu. Google uzna takie przekierowania za soft 404." },
      { text: "Hreflang musi działać w obie strony: wersja polska wskazuje niemiecką, a niemiecka polską.", fact: true, why: "Na każdej wersji językowej są wszystkie linie hreflang, łącznie z `x-default`." },
      { text: "Przy CSR (renderowaniu w przeglądarce) roboty AI zawsze widzą całą treść.", fact: false, why: "Część botów AI nie uruchamia JavaScriptu. Przy CSR widzą pustą stronę." },
      { text: "SSG, czyli strony statyczne generowane przy publikacji, to dla robota najlepsza opcja.", fact: true, why: "HTML jest gotowy od razu i szybki. SSR też jest dobry." },
      { text: "Google ocenia wersję strony na telefon, także gdy większość klientów kupuje na komputerze.", fact: true, why: "Mobile-first od 2024 dotyczy wszystkich stron." },
      { text: "HTTPS to najsilniejszy czynnik rankingowy.", fact: false, why: "To lekki sygnał od 2014. Ale bez niego Chrome pokazuje „Niezabezpieczona”, a certyfikat Let's Encrypt jest darmowy." },
      { text: "Wynik Lighthouse 100/100 to warunek dobrego rankingu.", fact: false, why: "Lighthouse służy do diagnozy. Google bierze dane prawdziwych użytkowników z CrUX." },
    ],
    explain: "Migracja to 301 jeden do jednego, hreflang w obie strony, HTML od serwera (SSR, SSG) zamiast składania w przeglądarce. Google ocenia wersję mobilną, a HTTPS to lekki, ale obowiązkowy standard.",
    concepts: ["migracja", "hreflang", "renderowanie", "mobile-https"],
    slide: { deck, index: 74 },
  },
  {
    id: "s4-code-hreflang",
    world: 4,
    type: "code",
    variant: "fix",
    difficulty: 2,
    minutes: 2.5,
    edit: "html",
    prompt:
      "To niemiecka wersja kategorii: `https://sklep.pl/de/fahrraeder/`. Hreflang ma tu jedną linię i to błędną. Uzupełnij komplet: wersja **polska** `https://sklep.pl/rowery/`, **niemiecka** (ta strona) i **x-default** dla reszty świata: `https://sklep.pl/en/bikes/`.",
    starter: { html: hreflangStarter },
    solution: { html: hreflangSolution },
    rules: [
      {
        id: "komplet",
        kind: "count",
        sel: 'link[rel="alternate"][hreflang]',
        min: 3,
        fail: "Linii hreflang: {actual}. Na każdej wersji językowej stoją wszystkie trzy: `pl`, `de` i `x-default`.",
      },
      {
        id: "pl",
        kind: "attr",
        sel: 'link[rel="alternate"]:is([hreflang="pl" i], [hreflang="pl-pl" i])',
        attr: "href",
        pattern: "^https://sklep\\.pl/rowery/?$",
        fail: "Wersja polska: {actual}. Ma wskazywać `https://sklep.pl/rowery/`.",
      },
      {
        id: "de",
        kind: "attr",
        sel: 'link[rel="alternate"]:is([hreflang="de" i], [hreflang="de-de" i])',
        attr: "href",
        pattern: "^https://sklep\\.pl/de/fahrraeder/?$",
        fail: "Wersja niemiecka wskazuje na {actual}. To ta strona: `https://sklep.pl/de/fahrraeder/`, więc wskazuje samą siebie.",
      },
      {
        id: "x-default",
        kind: "attr",
        sel: 'link[rel="alternate"][hreflang="x-default" i]',
        attr: "href",
        pattern: "^https://sklep\\.pl/en/bikes/?$",
        fail: "Wersja domyślna (`x-default`): {actual}. Ma wskazywać `https://sklep.pl/en/bikes/`.",
      },
    ],
    hints: [
      "Trzy linie `<link rel=\"alternate\" hreflang=\"…\" href=\"…\">`: `pl`, `de` i `x-default`. Niemiecka wskazuje samą siebie, a nie polską stronę.",
      '<link rel="alternate" hreflang="pl" href="https://sklep.pl/___/">\n<link rel="alternate" hreflang="de" href="https://sklep.pl/de/___/">\n<link rel="alternate" hreflang="___" href="https://sklep.pl/en/bikes/">',
    ],
    explain:
      "Na każdej wersji językowej stoi pełny komplet hreflang, łącznie ze wskazaniem na samą siebie i z `x-default`. Polska wskazuje niemiecką, a niemiecka polską: bez linków zwrotnych Google ignoruje wskazania.",
    concepts: ["hreflang"],
    slide: { deck, index: 73 },
    roasts: ["Niemiecka strona, która twierdzi, że jest polska. Google też nie wie, co o tym myśleć."],
  },
  {
    id: "s4-cloze-cwv",
    world: 4,
    type: "cloze",
    difficulty: 2,
    minutes: 1,
    prompt: "Uzupełnij ściągę z Core Web Vitals: progi „dobrze” i to, jak Google je liczy.",
    code: `LCP  największy element na ekranie   dobrze ≤ [[0]]
INP  reakcja na kliknięcie i dotyk    dobrze ≤ [[1]]
CLS  skakanie układu przy ładowaniu   dobrze ≤ [[2]]

Liczone z [[3]]. percentyla wizyt
z danych prawdziwych użytkowników Chrome (CrUX), [[4]] dni`,
    gaps: [
      { accept: ["2,5 s"], options: ["2,5 s", "0,5 s", "10 s", "200 ms"], why: "LCP (Largest Contentful Paint): największy element ma się pojawić w 2,5 s." },
      { accept: ["200 ms"], options: ["200 ms", "2 s", "20 ms", "0,1"], why: "INP (Interaction to Next Paint): reakcja w 200 ms. INP zastąpił FID w marcu 2024." },
      { accept: ["0,1"], options: ["0,1", "1", "10%", "200 ms"], why: "CLS (Cumulative Layout Shift) to liczba bez jednostki. Dobrze: najwyżej 0,1." },
      { accept: ["75"], options: ["75", "50", "90", "100"], why: "Liczy się 75. percentyl: co najmniej 3 na 4 wizyty muszą mieścić się w progu." },
      { accept: ["28"], options: ["28", "7", "1", "365"], why: "CrUX (Chrome User Experience Report) zbiera dane z ostatnich 28 dni." },
    ],
    explain: "Core Web Vitals to trzy pomiary wygody: LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1. Google bierze je z CrUX, z 28 dni i 75. percentyla, a nie z jednego testu w Lighthouse.",
    concepts: ["core-web-vitals"],
    slide: { deck, index: 75 },
  },
  {
    id: "s4-num-filtry",
    world: 4,
    type: "numeric",
    difficulty: 1,
    minutes: 1.2,
    prompt:
      "Kategoria „Rowery dziecięce” ma filtry: **5 kolorów**, **4 rozmiary** i **3 sposoby sortowania**. Każda pełna kombinacja to osobny adres, np. `?kolor=niebieski&rozmiar=20&sort=cena`. Ile takich adresów powstaje z jednej kategorii?",
    answer: 60,
    unit: "adresów",
    whyWrong: {
      12: "Dodane zamiast pomnożone. Każdy kolor łączy się z każdym rozmiarem i z każdym sortowaniem: 5 × 4 × 3.",
      20: "To tylko kolory × rozmiary. Każdą z tych par da się jeszcze posortować na 3 sposoby.",
      15: "5 × 3 pomija rozmiary. Mnożysz wszystkie trzy filtry.",
    },
    fallbackWhy: "5 kolorów × 4 rozmiary × 3 sortowania = 60 adresów. I to tylko jedna kategoria i tylko pełne kombinacje.",
    explain:
      "Filtry mnożą adresy: 5 × 4 × 3 = 60 wersji jednej kategorii, a z kombinacjami częściowymi jeszcze więcej. Dlatego indeksuje się tylko filtry, których ludzie szukają, a resztę blokuje albo daje im canonical, żeby nie zjadały budżetu robota.",
    concepts: ["sklep"],
    slide: { deck, index: 78 },
    roasts: ["Trzy filtry, a robot ma więcej adresów do obejścia niż kurier w grudniu."],
  },
  {
    id: "s4-quiz-sklep",
    world: 4,
    type: "quiz",
    difficulty: 2,
    minutes: 0.6,
    prompt: "Rower Szprycha Mini 20 wycofano z produkcji **na zawsze**. Jest następca: Mini 20 Pro. Co zrobić ze starą stroną produktu?",
    options: [
      "301 na stronę Mini 20 Pro",
      "302 na stronę główną",
      "zostawić pustą stronę „Brak produktu” z kodem 200",
      "dopisać `Disallow: /mini-20` w robots.txt",
    ],
    answer: 0,
    whyWrong: {
      1: "302 to „tymczasowo”, a strona główna to nie odpowiednik produktu. Google potraktuje to jak soft 404.",
      2: "Pusta strona z kodem 200 to soft 404. Sygnały i linki przepadają, a robot marnuje czas.",
      3: "Disallow tylko zabrania pobierania. Stary adres może dalej wisieć w wynikach, a linki nie przejdą na następcę.",
    },
    explain: "Produkt wycofany na zawsze: 301 na następcę albo 410, gdy następcy nie ma. Chwilowy brak w magazynie to co innego: stronę zostawiasz z informacją i alternatywą.",
    concepts: ["sklep", "statusy"],
    slide: { deck, index: 78 },
  },

  // ---- Rewanże ------------------------------------------------------------------
  {
    id: "s4-r-noindex",
    world: 4,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Strona jest zablokowana w robots.txt (`Disallow`). Czy może pojawić się w wynikach Google?",
    options: ["tak, jeśli prowadzą do niej linki", "nie, nigdy", "tylko w Google Grafika", "tylko po zgłoszeniu w Search Console"],
    answer: 0,
    whyWrong: {
      1: "Disallow to „nie pobieraj”, a nie „nie pokazuj”. Adres znany z linków może wisieć w wynikach, nawet bez opisu.",
      2: "Grafika nie ma tu znaczenia. Chodzi o zwykłe wyniki.",
      3: "Do tego nie trzeba nic zgłaszać. Wystarczą linki z innych stron.",
    },
    explain: "Żeby ukryć stronę, użyj `noindex` i pozwól robotowi wejść. Disallow oszczędza budżet robota, ale strony z wyników nie usuwa.",
    concepts: ["robots-noindex"],
    slide: { deck, index: 68 },
  },
  {
    id: "s4-r-gptbot",
    world: 4,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Który bot zablokujesz w robots.txt, żeby nie oddawać treści do **treningu** modeli OpenAI?",
    options: ["`GPTBot`", "`OAI-SearchBot`", "`Googlebot`", "`Google-Extended`"],
    answer: 0,
    whyWrong: {
      1: "OAI-SearchBot obsługuje wyszukiwarkę ChatGPT. Jego blokada wyrzuci Cię z wyników w ChatGPT.",
      2: "Googlebot to wyszukiwarka Google. Blokada = zniknięcie z Google.",
      3: "Google-Extended dotyczy treningu Gemini, nie OpenAI.",
    },
    explain: "`User-agent: GPTBot` + `Disallow: /` blokuje zbieranie danych do treningu OpenAI, a wyszukiwarka ChatGPT (OAI-SearchBot) nadal może Cię pokazywać.",
    concepts: ["robots-txt"],
    slide: { deck, index: 69 },
  },
  {
    id: "s4-r-301",
    world: 4,
    rematch: true,
    type: "rebus",
    difficulty: 1,
    minutes: 0.5,
    emoji: "🏠 ➡️ 🏡 ♾️",
    prompt: "Przeprowadzka na stałe: stary adres → nowy, sygnały idą za Tobą. Jaki to kod odpowiedzi? Wpisz liczbę.",
    accept: ["301"],
    whyWrong: "To `301`. `302` to przeprowadzka tymczasowa: stary adres zwykle zostaje w indeksie.",
    explain: "Przy migracji każdy stary adres dostaje 301 na swój nowy odpowiednik, jeden do jednego, bez łańcuchów i pętli.",
    concepts: ["statusy", "migracja"],
    slide: { deck, index: 71 },
  },
  {
    id: "s4-r-canonical",
    world: 4,
    rematch: true,
    type: "cloze",
    difficulty: 1,
    minutes: 0.6,
    prompt: "Uzupełnij `<head>` polskiej wersji strony: adres kanoniczny i wersja domyślna dla reszty świata.",
    code: `<link rel="[[0]]" href="https://sklep.pl/rowery/" />
<link rel="alternate" hreflang="pl" href="https://sklep.pl/rowery/" />
<link rel="alternate" hreflang="de" href="https://sklep.pl/de/fahrraeder/" />
<link rel="alternate" hreflang="[[1]]" href="https://sklep.pl/en/bikes/" />`,
    gaps: [
      { accept: ["canonical"], options: ["canonical", "alternate", "noindex", "original"], why: "`rel=\"canonical\"` wskazuje wersję, która ma zbierać sygnały. Na sobie samej to dobra praktyka." },
      { accept: ["x-default"], options: ["x-default", "en", "world", "*"], why: "`x-default` to wersja dla wszystkich, którym nie pasuje żaden z podanych języków." },
    ],
    explain: "Canonical to wskazówka, nie rozkaz: Google zignoruje go, gdy cel ma inną treść, błąd albo noindex. Hreflang wypisujesz w całości na każdej wersji językowej.",
    concepts: ["canonical", "hreflang"],
    slide: { deck, index: 73 },
  },
  {
    id: "s4-r-75",
    world: 4,
    rematch: true,
    type: "numeric",
    difficulty: 1,
    minutes: 0.6,
    prompt: "Sklep ma 100 wizyt z telefonu. Ile z nich **co najmniej** musi mieć LCP ≤ 2,5 s, żeby strona zaliczyła próg „dobrze” liczony z 75. percentyla?",
    answer: 75,
    unit: "wizyt",
    whyWrong: {
      100: "Nie każda. Wystarczy, że 3 na 4 wizyty mieszczą się w progu.",
      50: "50 to mediana, czyli 50. percentyl. Google bierze 75.",
      25: "Odwrotnie: 25 wizyt może być wolniejszych, ale 75 musi się zmieścić.",
    },
    fallbackWhy: "75. percentyl ze 100 wizyt: co najmniej 75 musi mieć LCP ≤ 2,5 s.",
    explain: "Core Web Vitals liczy się z 75. percentyla z 28 dni danych CrUX. Kilka wolnych wizyt nie psuje wyniku, ale co czwarta to już granica.",
    concepts: ["core-web-vitals"],
    slide: { deck, index: 76 },
  },
  {
    id: "s4-r-csr",
    world: 4,
    rematch: true,
    type: "duel",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Co dostaje robot AI, który **nie uruchamia JavaScriptu**? Który HTML pokaże mu treść?",
    html: "Strona: Rower dziecięcy 20 cali, 1299 zł",
    a: '<body>\n  <div id="app"></div>\n  <script src="app.js"></script>\n</body>',
    b: "<body>\n  <h1>Rower dziecięcy 20 cali</h1>\n  <p>Cena: 1299 zł</p>\n</body>",
    answer: "b",
    whyWrong: "Lewy to CSR (client-side rendering): treść dokłada dopiero skrypt w przeglądarce. Robot bez JavaScriptu widzi pusty `div`.",
    explain: "Przy SSR i SSG serwer wysyła gotowy HTML, więc treść jest od razu. Przy CSR robot musi wyrenderować stronę, a część botów AI w ogóle tego nie robi.",
    concepts: ["renderowanie"],
    slide: { deck, index: 74 },
  },
  {
    id: "s4-r-mobile",
    world: 4,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Tabela rozmiarów jest na stronie na komputerze, a z wersji na telefon **usunięto ją z kodu**. Co z tego wynika dla Google?",
    options: [
      "Google jej nie uwzględni, bo ocenia wersję na telefon",
      "nic, Google ocenia wersję na komputer",
      "strona dostanie karę za różnice między wersjami",
      "Google pokaże tabelę tylko użytkownikom komputerów",
    ],
    answer: 0,
    whyWrong: {
      1: "Od 2024 indeksowanie mobile-first dotyczy wszystkich stron. Liczy się wersja na telefon.",
      2: "Kary za to nie ma. Tabeli po prostu nie ma w wersji, którą Google czyta.",
      3: "Google nie ma osobnego indeksu dla komputerów. Ocenia wersję mobilną.",
    },
    explain: "Mobile-first: Google ocenia wersję na telefon. Treść zwinięta w akordeonie albo zakładce liczy się normalnie, bo jest w kodzie; treść usunięta z wersji mobilnej przepada. Ta sama treść, dane strukturalne i linki mają być w obu wersjach. Do tego HTTPS: kłódka i lekki sygnał od 2014.",
    concepts: ["mobile-https"],
    slide: { deck, index: 77 },
  },
  {
    id: "s4-r-filtry",
    world: 4,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Filtry w sklepie tworzą tysiące adresów typu `?kolor=niebieski&rozmiar=20&sort=cena`. Co z nimi zrobić?",
    options: [
      "indeksować tylko filtry, których ludzie szukają, resztę blokować",
      "indeksować wszystkie, im więcej stron, tym lepiej",
      "dać 301 z każdego filtra na stronę główną",
      "usunąć filtry ze sklepu",
    ],
    answer: 0,
    whyWrong: {
      1: "Tysiące prawie identycznych stron to duplikaty i zmarnowany budżet robota.",
      2: "Filtr to nie stara strona do przeniesienia. Klient straciłby możliwość filtrowania.",
      3: "Filtry są dla klientów bardzo przydatne. Problemem jest tylko ich indeksowanie.",
    },
    explain: "Filtr z popytem (np. „rower 20 cali niebieski”) może mieć własną stronę. Resztę blokujesz, a warianty produktu łączysz w jedną stronę albo canonical.",
    concepts: ["sklep"],
    slide: { deck, index: 78 },
  },
  {
    id: "s4-r-migracja",
    world: 4,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Tydzień po migracji ruch z Google spadł o połowę. Wszystkie stare adresy produktów mają 301 na stronę główną. Co zrobić?",
    options: [
      "dać 301 z każdego starego adresu na jego nowy odpowiednik",
      "zamienić 301 na 302, żeby Google poczekał na zmiany",
      "zgłosić stronę główną do indeksowania w Search Console",
      "dopisać stare adresy produktów do robots.txt jako Disallow",
    ],
    answer: 0,
    whyWrong: {
      1: "302 to „tymczasowo”. Sygnały dalej nie trafią do nowych produktów, a strona główna to wciąż nie odpowiednik.",
      2: "Zgłoszenie niczego nie naprawi. Masowe przekierowania na główną Google traktuje jak soft 404.",
      3: "Disallow zabroni robotowi pobierać stare adresy, więc nie zobaczy przekierowań i sygnały w ogóle nie przejdą.",
    },
    explain: "Przekierowanie wszystkiego na stronę główną Google traktuje jak soft 404 i sygnały przepadają. Każdy stary adres dostaje 301 na swój nowy odpowiednik, jeden do jednego.",
    concepts: ["migracja"],
    slide: { deck, index: 71 },
  },
  {
    id: "s4-r-hreflang",
    world: 4,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Polska strona ma hreflang wskazujący wersję niemiecką, ale niemiecka **nie** wskazuje polskiej. Co zrobi Google?",
    options: [
      "zignoruje wskazanie, bo brak linku zwrotnego",
      "pokaże w Niemczech tylko wersję polską",
      "usunie z indeksu wersję niemiecką",
      "da karę za niepełny zestaw tłumaczeń",
    ],
    answer: 0,
    whyWrong: {
      1: "Hreflang niczego nie przełącza na siłę. Wskazanie bez pary po prostu się nie liczy.",
      2: "Nic nie wypada z indeksu. Obie wersje zostają, tylko bez powiązania.",
      3: "Za błędy hreflang nie ma kar. Wskazania bez pary Google pomija.",
    },
    explain: "Hreflang działa w obie strony (linki zwrotne): jeśli polska wskazuje niemiecką, niemiecka musi wskazywać polską. Na każdej wersji stoi cały komplet, łącznie z nią samą i z `x-default`.",
    concepts: ["hreflang"],
    slide: { deck, index: 73 },
  },
  {
    id: "s4-r-faseta",
    world: 4,
    rematch: true,
    type: "numeric",
    difficulty: 1,
    minutes: 0.6,
    prompt: "Sklep ma 2000 produktów, a filtry koloru, rozmiaru i ceny tworzą 400 000 adresów. Ile adresów z filtrów przypada **średnio na jeden produkt**?",
    answer: 200,
    unit: "adresów",
    whyWrong: {
      20: "O jedno zero za mało: 400 000 / 2000 = 200.",
      2000: "To liczba produktów. Podziel adresy przez produkty: 400 000 / 2000.",
    },
    fallbackWhy: "400 000 / 2000 = 200 adresów filtrów na każdy produkt. Robot marnuje na nie czas, a nowe produkty czekają tygodniami.",
    explain: "Filtry tworzą wielokrotnie więcej adresów niż produktów. Robot zjada na nie budżet indeksowania, dlatego indeksuje się tylko filtry z popytem, a resztę blokuje.",
    concepts: ["sklep"],
    slide: { deck, index: 11 },
  },
];
