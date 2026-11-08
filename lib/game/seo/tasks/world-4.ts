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
    roasts: ["Zamknąłeś drzwi na klucz, a wizytówka nadal wisi na ulicy. Klasyk."],
  },
  {
    id: "s4-spot-robots",
    world: 4,
    type: "spot",
    difficulty: 2,
    minutes: 1.1,
    prompt:
      "Plan sklepu: zablokować koszyk i wewnętrzną wyszukiwarkę, nie oddawać treści do treningu OpenAI, ale **zostać** w Google i w wyszukiwarce ChatGPT. Kliknij **3 linie**, które psują ten plan.",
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
      { id: "noindex", kind: "absent", sel: 'meta[name="robots"][content*="noindex" i]', fail: "Nadal jest `noindex`: Google nie pokaże tej strony w wynikach." },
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
    prompt: "Tabela rozmiarów jest widoczna na komputerze, a na telefonie schowana. Co z tego wynika dla Google?",
    options: [
      "ukryta na telefonie treść liczy się słabiej, bo Google ocenia wersję mobilną",
      "nic, Google ocenia wersję na komputer",
      "strona dostanie karę za ukrywanie tekstu",
      "Google pokaże tabelę tylko użytkownikom komputerów",
    ],
    answer: 0,
    whyWrong: {
      1: "Od 2024 indeksowanie mobile-first dotyczy wszystkich stron. Liczy się wersja na telefon.",
      2: "Kary za to nie ma. Treść po prostu słabiej się liczy.",
      3: "Google nie ma osobnego indeksu dla komputerów. Ocenia wersję mobilną.",
    },
    explain: "Mobile-first: Google ocenia wersję na telefon. Ta sama treść, dane strukturalne i linki mają być w obu wersjach. Do tego HTTPS: kłódka i lekki sygnał od 2014.",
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
];
