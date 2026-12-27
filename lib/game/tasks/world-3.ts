/** Świat 3 · Pierwszy CSS (deck html-w-1): reguła i arkusz, kolory, kroje i tekst, selektory, kaskada, DevTools. */
import type { Task } from "../types";

const deck = "html-w-1";

export const world3: Task[] = [
  {
    id: "w3-match-anatomia",
    world: 3,
    type: "match",
    difficulty: 1,
    minutes: 1.2,
    prompt: "Anatomia reguły `h1 { color: green; }`. Połącz fragment z jego nazwą.",
    pairs: [
      { left: "`h1`", right: "selektor" },
      { left: "`color`", right: "właściwość" },
      { left: "`green`", right: "wartość" },
      { left: "`color: green;`", right: "deklaracja" },
      { left: "`h1 { color: green; }`", right: "cała reguła" },
    ],
    explain: "Selektor mówi, czego dotyczy reguła, a w klamrach są deklaracje: właściwość, dwukropek, wartość i średnik. Czytasz to: „każdy h1 ma kolor zielony”.",
    concepts: ["anatomia"],
    slide: { deck, index: 8 },
  },
  {
    id: "w3-quiz-link",
    world: 3,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Który wiersz w `head` podłączy plik `style.css` do strony?",
    options: [
      "`<link rel=\"stylesheet\" href=\"style.css\">`",
      "`<a href=\"style.css\">Style</a>`",
      "`<style src=\"style.css\">`",
      "`<css href=\"style.css\">`",
    ],
    answer: 0,
    whyWrong: {
      1: "`a` to klikalny link. Kliknięcie otworzy plik CSS jak tekst, a strona nie zmieni wyglądu.",
      2: "`style` nie ma atrybutu `src`. Arkusz z osobnego pliku dołącza `link`.",
      3: "Nie ma znacznika `css`. Przeglądarka po cichu go zignoruje.",
    },
    explain: "`<link>` dołącza zewnętrzny plik, `rel=\"stylesheet\"` (rel = relationship) mówi, że to arkusz stylów, a `href` to ścieżka, jak w linkach. Mimo nazwy `link` nie jest klikalny.",
    concepts: ["arkusz"],
    slide: { deck, index: 9 },
    roasts: ["Arkusz podpięty jak link do kliknięcia. Strona dalej w stylu 1996."],
  },
  {
    id: "w3-code-literowki",
    world: 3,
    type: "code",
    variant: "fix",
    difficulty: 2,
    minutes: 2.5,
    edit: "css",
    prompt: "Arkusz piekarni nie działa: są w nim dwie literówki w nazwach właściwości i zgubiony średnik. Napraw je (wartości zostają te same).",
    starter: {
      html: `<h1>Piekarnia Rogalik</h1>
<p>Chleb na zakwasie i rogale prosto z pieca.</p>`,
      css: `body {
  backgroud: rgb(246, 243, 238);
  color: rgb(31, 26, 23)
  font-family: Arial, sans-serif;
}
h1 {
  colour: rgb(31, 111, 92);
}`,
    },
    solution: {
      html: `<h1>Piekarnia Rogalik</h1>
<p>Chleb na zakwasie i rogale prosto z pieca.</p>`,
      css: `body {
  background: rgb(246, 243, 238);
  color: rgb(31, 26, 23);
  font-family: Arial, sans-serif;
}
h1 {
  color: rgb(31, 111, 92);
}`,
    },
    rules: [
      { id: "bg", kind: "style", sel: "body", prop: "background-color", equals: "rgb(246, 243, 238)", fail: "Tło strony ma kolor {actual}, a powinno być kremowe. Sprawdź pisownię `background`." },
      { id: "color", kind: "style", sel: "body", prop: "color", equals: "rgb(31, 26, 23)", fail: "Tekst ma kolor {actual}. Deklaracja `color` w `body` nie działa: czegoś brakuje na końcu linii." },
      { id: "font", kind: "style", sel: "body", prop: "font-family", equals: "Arial, sans-serif", fail: "Krój to {actual}, a powinien być Arial. Zgubiony średnik linię wyżej zjada też tę deklarację." },
      { id: "h1", kind: "style", sel: "h1", prop: "color", equals: "rgb(31, 111, 92)", fail: "Nagłówek ma kolor {actual}, a powinien być zielony. CSS mówi po amerykańsku: `color`, nie `colour`." },
    ],
    hints: [
      "Szukaj `backgroud`, `colour` i linii bez `;` na końcu.",
      "body {\n  background: ___;\n  color: rgb(31, 26, 23)___\n  font-family: Arial, sans-serif;\n}\nh1 {\n  ___: rgb(31, 111, 92);\n}",
    ],
    explain: "CSS nie zgłasza błędów: deklarację, której nie rozumie, po prostu pomija. Brak średnika skleja dwie linie w jedną nieczytelną, więc przepadają obie.",
    concepts: ["anatomia", "kolory", "kroje"],
    slide: { deck, index: 8 },
    roasts: ["`colour` to British English. CSS jest z Ameryki, sorry."],
  },
  {
    id: "w3-color-hex",
    world: 3,
    type: "color",
    mode: "swatch-to-code",
    difficulty: 2,
    minutes: 0.6,
    prompt: "Jaki kod ma ten kolor?",
    color: "#1e90ff",
    options: ["#1e90ff", "#ff901e", "#1e1e1e", "#90ff1e"],
    answer: 0,
    whyWrong: {
      1: "Pary zamienione: `ff` na początku to pełny czerwony, wyszedłby pomarańczowy.",
      2: "Wszystkie trzy pary są niskie (`1e` = 30), więc to prawie czarny.",
      3: "Najmocniejsza jest środkowa para, czyli zielony: wyszłaby limonka.",
    },
    explain: "Hex to `#` i trzy pary: czerwony, zielony, niebieski (RGB, red green blue). W `#1e90ff` niebieski jest na maksimum (`ff` = 255), zielony w połowie, czerwonego mało: wychodzi jasny błękit.",
    concepts: ["kolory"],
    slide: { deck, index: 12 },
    live: { good: { html: "<h1>Błękit</h1>", css: "h1 { color: #1e90ff; }" }, goodLabel: "`color: #1e90ff`" },
  },
  {
    id: "w3-swipe-tekst",
    world: 3,
    type: "swipe",
    difficulty: 2,
    minutes: 1.5,
    seconds: 70,
    prompt: "Fakt czy fejk? Tekst w CSS. W prawo, jeśli prawda, w lewo, jeśli fejk.",
    statements: [
      { text: "Przy `font-family: \"Inter\", sans-serif;` bez Intera przeglądarka weźmie jakiś krój bezszeryfowy.", fact: true, why: "`sans-serif` na końcu listy to zapas: rodzina ogólna, która jest na każdym komputerze." },
      { text: "`line-height: 1,6;` z przecinkiem działa tak samo jak `1.6`.", fact: false, why: "W CSS liczby dziesiętne pisze się z kropką. Z przecinkiem deklaracja przepada." },
      { text: "`text-align: center` w długich akapitach poprawia czytelność.", fact: false, why: "Wyśrodkowanie jest dobre w nagłówkach. W długim tekście oko gubi początek wiersza." },
      { text: "`text-decoration: none` zdejmuje podkreślenie z linku.", fact: true, why: "Typowy krok przy stylowaniu menu." },
      { text: "`text-transform: uppercase` zmienia litery w pliku HTML na wielkie.", fact: false, why: "Zmienia tylko wygląd. W HTML tekst zostaje taki, jaki był." },
      { text: "`font-weight: 700` to to samo co `bold`.", fact: true, why: "Grubość liczbowo: 400 to zwykły tekst, 700 to pogrubienie." },
      { text: "Link do Google Fonts wklejasz w `body`, przy tekście, który ma mieć ten krój.", fact: false, why: "Wszystkie `link` idą do `head`. Krój przypisujesz potem w CSS przez `font-family`." },
      { text: "`letter-spacing` to odstęp między wierszami.", fact: false, why: "To odstęp między literami. Odstęp między wierszami to `line-height`." },
      { text: "Typowy tekst na stronie ma 16–18 px.", fact: true, why: "Mniejszy męczy oczy, zwłaszcza na telefonie." },
    ],
    explain: "Krój z zapasem na końcu listy, liczby z kropką, interlinia 1.5–1.7 i wyśrodkowanie tylko w nagłówkach. `text-transform` i `text-decoration` zmieniają wygląd, a nie treść.",
    concepts: ["typografia", "kroje"],
    slide: { deck, index: 13 },
  },
  {
    id: "w3-snajper-menu",
    world: 3,
    type: "selector",
    difficulty: 2,
    minutes: 1.5,
    prompt: "Snajper 🎯: wybierz **tylko linki z menu**. Linki w tekście zostaw w spokoju.",
    html: `<header>
  <h1>Festiwal Dźwięki Lata</h1>
  <nav>
    <a data-t href="program.html">Program</a>
    <a data-t href="bilety.html">Bilety</a>
    <a data-t href="dojazd.html">Dojazd</a>
  </nav>
</header>
<main>
  <p>Bilety kupisz też <a href="bilety.html">przy wejściu</a>.</p>
  <p>Mapa jest w zakładce <a href="dojazd.html">Dojazd</a>.</p>
</main>`,
    solution: "nav a",
    hints: ["Spacja w selektorze znaczy „w środku”: najpierw rodzic, potem element w nim.", "___ a {\n  font-weight: 700;\n}"],
    explain: "`nav a` to selektor potomka: wybiera linki leżące wewnątrz `nav`. Sam `a` trafiłby też linki w akapitach.",
    concepts: ["potomek"],
    slide: { deck, index: 19 },
  },
  {
    id: "w3-duel-klasa",
    world: 3,
    type: "duel",
    difficulty: 2,
    minutes: 0.7,
    prompt: "Obie reguły ustawiają kolor przycisku „Kup bilet”. Która wygra?",
    html: `<nav>
  <a href="program.html">Program</a>
  <a class="przycisk" href="bilety.html">Kup bilet</a>
</nav>`,
    a: "nav a { color: white; }",
    b: ".przycisk { color: gold; }",
    answer: "b",
    whyWrong: "`nav a` ma dwa słowa, ale to dwa znaczniki. Liczy się rodzaj selektora, nie długość: klasa bije znaczniki.",
    explain: "Dokładność idzie od rodzaju: id mocniejsze od klasy, klasa od znacznika. Dlatego `.przycisk` wygrywa z `nav a`, choć wygląda skromniej.",
    concepts: ["kaskada"],
    slide: { deck, index: 21 },
    live: {
      good: {
        html: `<nav>
  <a href="program.html">Program</a>
  <a class="przycisk" href="bilety.html">Kup bilet</a>
</nav>`,
        css: "nav { background: rgb(31, 41, 55); padding: 8px; }\nnav a { color: white; }\n.przycisk { color: gold; }",
      },
      goodLabel: "„Kup bilet” jest złoty",
    },
  },
  {
    id: "w3-cloze-fonts",
    world: 3,
    type: "cloze",
    difficulty: 2,
    minutes: 1,
    prompt: "Podłącz krój Figtree z Google Fonts i własny arkusz. Uzupełnij luki.",
    code: `<head>
  <link href="https://fonts.googleapis.com/css2?family=Figtree&display=swap" rel="stylesheet">
  <link rel="[[0]]" href="[[1]]">
</head>

/* style.css */
body {
  font-family: "Figtree", [[2]];
}`,
    gaps: [
      { accept: ["stylesheet"], options: ["stylesheet", "style", "css", "font"], why: "`rel=\"stylesheet\"` mówi, że dołączany plik to arkusz stylów." },
      { accept: ["style.css"], options: ["style.css", "style.html", "C:\\strona\\style.css", "fonts.css"], why: "Ścieżka względna do Twojego arkusza, jak w linkach: `style.css` leży obok strony." },
      { accept: ["sans-serif"], options: ["sans-serif", "monospace", "bold", "16px"], why: "Figtree jest bezszeryfowy, więc zapasem jest `sans-serif`. `monospace` to krój jak w kodzie." },
    ],
    explain: "Najpierw link do kroju z Google Fonts, pod nim Twój `style.css`, który go używa. Na końcu `font-family` zawsze stoi rodzina ogólna na wypadek, gdyby krój się nie wczytał.",
    concepts: ["kroje", "arkusz"],
    slide: { deck, index: 14 },
  },
  {
    id: "w3-quiz-przekreslone",
    world: 3,
    type: "quiz",
    difficulty: 2,
    minutes: 0.5,
    prompt: "W „Zbadaj” → **Styles** deklaracja `color: gray` jest przekreślona. Co to znaczy?",
    options: [
      "przegrała z inną regułą, która ustawia ten sam kolor",
      "ma literówkę w nazwie właściwości",
      "została usunięta z pliku",
      "zadziała dopiero po odświeżeniu",
    ],
    answer: 0,
    whyWrong: {
      1: "Literówkę Chrome oznacza żółtym trójkątem ostrzeżenia, a nie samym przekreśleniem.",
      2: "Usuniętej deklaracji w ogóle by tam nie było. Przekreślona nadal jest w pliku.",
      3: "Odświeżenie niczego nie zmieni: wygrywa ta sama reguła co wcześniej.",
    },
    explain: "Zakładka Styles pokazuje wszystkie reguły dla klikniętego elementu. Przekreślona deklaracja przegrała w kaskadzie, a zwycięzca stoi wyżej na liście.",
    concepts: ["devtools"],
    slide: { deck, index: 22 },
  },
  {
    id: "w3-code-menu",
    world: 3,
    type: "code",
    variant: "mimic",
    difficulty: 3,
    minutes: 3,
    edit: "css",
    showTarget: true,
    prompt: "Odwzoruj menu z celu: linki fioletowe `rgb(124, 58, 237)`, pogrubione (`700`), bez podkreślenia, WIELKIMI literami, z odstępem `2px` między literami. Po najechaniu kolor `rgb(17, 24, 39)`. Link w akapicie ma zostać zwykły.",
    starter: {
      html: `<nav class="menu">
  <a href="index.html">Start</a>
  <a href="program.html">Program</a>
  <a href="bilety.html">Bilety</a>
</nav>
<p>Line-up ogłosimy w maju. <a href="newsletter.html">Zapisz się na newsletter</a>, żeby nie przegapić.</p>`,
      css: `body {
  font-family: Arial, sans-serif;
}`,
    },
    solution: {
      html: `<nav class="menu">
  <a href="index.html">Start</a>
  <a href="program.html">Program</a>
  <a href="bilety.html">Bilety</a>
</nav>
<p>Line-up ogłosimy w maju. <a href="newsletter.html">Zapisz się na newsletter</a>, żeby nie przegapić.</p>`,
      css: `body {
  font-family: Arial, sans-serif;
}
nav a {
  color: rgb(124, 58, 237);
  font-weight: 700;
  text-decoration: none;
  text-transform: uppercase;
  letter-spacing: 2px;
}
nav a:hover {
  color: rgb(17, 24, 39);
}`,
    },
    rules: [
      { id: "color", kind: "style", sel: "nav a", prop: "color", equals: "rgb(124, 58, 237)", fail: "Linki w menu mają kolor {actual}, a w celu są fioletowe `rgb(124, 58, 237)`." },
      { id: "weight", kind: "style", sel: "nav a", prop: "font-weight", equals: "700", fail: "Linki w menu mają grubość {actual}. Pogrubienie to `700`." },
      { id: "deco", kind: "style", sel: "nav a", prop: "text-decoration-line", equals: "none", fail: "Linki w menu są nadal podkreślone ({actual}). Zdejmij to przez `text-decoration`." },
      { id: "upper", kind: "style", sel: "nav a", prop: "text-transform", equals: "uppercase", fail: "Litery w menu: {actual}. Wielkie litery daje `text-transform: uppercase`." },
      { id: "spacing", kind: "style", sel: "nav a", prop: "letter-spacing", equals: "2px", fail: "Odstęp między literami to {actual}, a ma być `2px`." },
      { id: "hover", kind: "source", in: "css", pattern: "(?:\\ba[^\\s{},]*|&):hover\\b[^{}]*\\{(?:[^{}]*[;\\s])?color\\s*:\\s*(?:rgba?\\(\\s*17[\\s,]+24[\\s,]+39|#111827)", fail: "Brakuje reguły `nav a:hover` z kolorem `rgb(17, 24, 39)`: po najechaniu link ma zmienić kolor." },
      { id: "text-link", kind: "style", sel: "p a", prop: "text-transform", equals: "none", fail: "Link w akapicie też ma wielkie litery. Styluj tylko linki w `nav`, nie wszystkie `a`." },
    ],
    hints: [
      "Jedna reguła `nav a` z pięcioma deklaracjami i druga `nav a:hover` z kolorem.",
      "nav a {\n  color: ___;\n  font-weight: ___;\n  text-decoration: ___;\n  text-transform: ___;\n  letter-spacing: ___;\n}\nnav a:hover {\n  color: ___;\n}",
    ],
    explain: "`nav a` stylizuje tylko linki w menu, a `:hover` (z angielskiego: unosić się nad) działa, gdy kursor jest nad elementem. `letter-spacing` to odstęp między literami, `text-transform` zmienia wielkość liter.",
    concepts: ["typografia", "potomek", "hover"],
    slide: { deck, index: 32 },
    roasts: ["Menu z niebieskimi podkreślonymi linkami? Rok 2004 dzwoni, chce swoje menu z powrotem."],
  },
  {
    id: "w3-spot-arkusz",
    world: 3,
    type: "spot",
    difficulty: 2,
    minutes: 1.2,
    prompt: "W HTML są `<p class=\"cena\">`, `<p id=\"stopka\">` i nagłówki `h1`, `h2`. Ten arkusz ma **3 błędy**. Kliknij linie, w których są.",
    lines: [
      "h1, h2 {",
      "  color: teal;",
      "}",
      "cena {",
      "  font-weight: 700;",
      "}",
      "#stopka {",
      "  font-size: 12px",
      "  color: gray;",
      "}",
      ".promocja {",
      "  color: crimson:",
      "}",
    ],
    bugs: {
      3: "Klasa w CSS zaczyna się od kropki: `.cena`. Bez kropki przeglądarka szuka znacznika `<cena>`, którego nie ma.",
      7: "Brak średnika. Ta linia i następna zlewają się w jedną, więc nie działa ani rozmiar, ani kolor.",
      11: "Na końcu deklaracji jest dwukropek zamiast średnika. Wartość `crimson:` jest niepoprawna i przepada.",
    },
    explain: "Kropka przed klasą, krzyżyk przed id, sama nazwa dla znacznika. Każda deklaracja kończy się średnikiem, a przecinek w `h1, h2` łączy dwa selektory w jedną regułę.",
    concepts: ["selektory", "anatomia"],
    slide: { deck, index: 17 },
    roasts: ["Jeden zgubiony średnik i stopka ma wywalone na Twoje style."],
  },
  {
    id: "w3-numeric-interlinia",
    world: 3,
    type: "numeric",
    difficulty: 2,
    minutes: 0.8,
    prompt: "Akapit ma `font-size: 18px` i `line-height: 1.5`. Ile pikseli wysokości ma jeden wiersz tekstu?",
    answer: 27,
    unit: "px",
    whyWrong: {
      18: "18 px to rozmiar liter. `line-height` bez jednostki to mnożnik tej wartości.",
      19.5: "Dodałeś 1,5 px. Liczba bez jednostki to mnożnik: 18 × 1,5.",
      12: "Podzieliłeś zamiast pomnożyć. Interlinia 1.5 to półtora rozmiaru liter.",
    },
    fallbackWhy: "`line-height: 1.5` znaczy „półtora rozmiaru liter”: 18 × 1,5 = 27 px.",
    explain: "`line-height` bez jednostki to mnożnik rozmiaru liter. Wartości 1.5–1.7 dają tekst, który „oddycha”.",
    concepts: ["typografia"],
    slide: { deck, index: 13 },
    live: {
      good: { html: "<p>Chleb na zakwasie, rogale i drożdżówki prosto z pieca, codziennie od szóstej rano. Przyjdź wcześnie, bo znikają szybko.</p>", css: "p { font-size: 18px; line-height: 1.5; max-width: 360px; }" },
      goodLabel: "18 px × 1.5 = wiersze po 27 px",
    },
  },
  {
    id: "w3-snajper-promocja",
    world: 3,
    type: "selector",
    difficulty: 3,
    minutes: 1.5,
    prompt: "Snajper 🎯: wybierz **ceny w promocji**. Uwaga: baner na górze też ma klasę `promocja`, ale ceną nie jest.",
    html: `<h2>Bluzy</h2>
<p class="promocja">Tylko w ten weekend: -20% na wybrane modele!</p>
<ul>
  <li class="cena">Bluza Basic: 129 zł</li>
  <li class="cena promocja" data-t>Bluza Oversize: 119 zł</li>
  <li class="cena">Bluza z kapturem: 159 zł</li>
  <li class="cena promocja" data-t>Bluza Retro: 99 zł</li>
</ul>`,
    solution: ".cena.promocja",
    forbid: [":nth"],
    hints: ["Dwie klasy sklejone bez spacji (`.a.b`) znaczą: element ma obie naraz.", ".___.___ {\n  color: crimson;\n}"],
    explain: "Element może mieć kilka klas rozdzielonych spacją w `class`. W CSS `.cena.promocja` (bez spacji) wybiera tylko elementy, które mają obie. Ze spacją znaczyłoby „`.promocja` w środku `.cena`”.",
    concepts: ["selektory"],
    slide: { deck, index: 18 },
  },
  {
    id: "w3-duel-remis",
    world: 3,
    type: "duel",
    difficulty: 3,
    minutes: 0.7,
    prompt: "Cena ma dwie klasy. Obie reguły ustawiają jej kolor, a w pliku `.cena` stoi **niżej**. Która wygra?",
    html: "<p class=\"cena promocja\">Bluza Retro: 99 zł</p>",
    a: ".promocja { color: crimson; }",
    b: ".cena { color: black; }",
    answer: "b",
    whyWrong: "Klasa to klasa: żadna nie jest „ważniejsza” od innej ani od kolejności w atrybucie `class`. Przy remisie wygrywa reguła niżej w pliku.",
    explain: "Obie reguły to jedna klasa, czyli remis w dokładności. Wtedy decyduje kolejność w arkuszu: późniejsza reguła wygrywa.",
    concepts: ["kaskada", "selektory"],
    slide: { deck, index: 21 },
    roasts: ["Promocja przegrała z kolejnością. Marketing płacze w kącie."],
    live: {
      good: { html: "<p class=\"cena promocja\">Bluza Retro: 99 zł</p>", css: ".promocja { color: crimson; }\n.cena { color: black; }" },
      goodLabel: "Czarna: wygrała reguła niżej",
    },
  },

  // ---- Rewanże ------------------------------------------------------------------
  {
    id: "w3-r-deklaracja",
    world: 3,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Jak nazywa się fragment `font-size: 18px;`?",
    options: ["deklaracja", "selektor", "reguła", "atrybut"],
    answer: 0,
    whyWrong: {
      1: "Selektor stoi przed klamrą i mówi, czego dotyczy reguła, np. `p`.",
      2: "Reguła to całość: selektor i klamry z deklaracjami.",
      3: "Atrybut jest w HTML (`href`, `alt`). W CSS mamy właściwości.",
    },
    explain: "Deklaracja to właściwość, dwukropek, wartość i średnik. W jednej regule może być ich wiele.",
    concepts: ["anatomia"],
    slide: { deck, index: 8 },
  },
  {
    id: "w3-r-link",
    world: 3,
    rematch: true,
    type: "rebus",
    difficulty: 1,
    minutes: 0.5,
    emoji: "⛓️ 🎨 📄",
    prompt: "Znacznik w `head`, który dołącza do strony plik `style.css`. Jaki?",
    accept: ["link"],
    whyWrong: "To `link` z `rel=\"stylesheet\"`. Znacznik `a` to klikalny link, a nie arkusz.",
    explain: "`<link rel=\"stylesheet\" href=\"style.css\">` w `head` każdej podstrony: jeden arkusz obsługuje cały serwis.",
    concepts: ["arkusz"],
    slide: { deck, index: 9 },
  },
  {
    id: "w3-r-rgb",
    world: 3,
    rematch: true,
    type: "color",
    mode: "code-to-swatch",
    difficulty: 2,
    minutes: 0.6,
    prompt: "Który kolor to `rgb(255, 165, 0)`?",
    color: "rgb(255, 165, 0)",
    options: ["rgb(255, 165, 0)", "rgb(0, 165, 255)", "rgb(255, 0, 165)", "rgb(165, 255, 0)"],
    answer: 0,
    whyWrong: {
      1: "To błękit: czerwony 0, niebieski 255. Zamieniona pierwsza i ostatnia liczba.",
      2: "To róż: bez zielonego, z dużą dawką niebieskiego.",
      3: "To limonka: najmocniejszy jest zielony.",
    },
    explain: "`rgb()` to czerwony, zielony i niebieski od 0 do 255. Pełny czerwony plus trochę ponad pół zielonego, bez niebieskiego: pomarańczowy.",
    concepts: ["kolory"],
    slide: { deck, index: 12 },
  },
  {
    id: "w3-r-zapas",
    world: 3,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Po co na końcu `font-family: \"Figtree\", sans-serif;` stoi `sans-serif`?",
    options: [
      "to zapas: gdy Figtree się nie wczyta, będzie jakiś krój bezszeryfowy",
      "pogrubia tekst",
      "włącza pobieranie z Google Fonts",
      "to druga nazwa kroju Figtree",
    ],
    answer: 0,
    whyWrong: {
      1: "Grubość to `font-weight`.",
      2: "Krój z Google Fonts dołącza `link` w `head`, a nie wpis w `font-family`.",
      3: "To rodzina ogólna, a nie nazwa konkretnego kroju.",
    },
    explain: "Lista w `font-family` to kolejka: przeglądarka bierze pierwszy dostępny krój. Rodzina ogólna na końcu (`sans-serif`, `serif`, `monospace`) jest zawsze.",
    concepts: ["kroje"],
    slide: { deck, index: 14 },
  },
  {
    id: "w3-r-text",
    world: 3,
    rematch: true,
    type: "cloze",
    difficulty: 1,
    minutes: 0.7,
    prompt: "Dokończ nazwy właściwości: nagłówek na środku, link bez podkreślenia, baner wielkimi literami.",
    code: `h1 { text-[[0]]: center; }
nav a { text-[[1]]: none; }
.baner { text-[[2]]: uppercase; }`,
    gaps: [
      { accept: ["align"], options: ["align", "decoration", "transform", "center"], why: "`text-align` to wyrównanie: left, center, right." },
      { accept: ["decoration"], options: ["decoration", "align", "transform", "style"], why: "`text-decoration: none` zdejmuje podkreślenie." },
      { accept: ["transform"], options: ["transform", "decoration", "align", "case"], why: "`text-transform: uppercase` pokazuje litery jako wielkie." },
    ],
    explain: "Trzy właściwości z `text-`: `align` ustawia, `decoration` podkreśla albo nie, `transform` zmienia wielkość liter.",
    concepts: ["typografia"],
    slide: { deck, index: 32 },
  },
  {
    id: "w3-r-id",
    world: 3,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Element to `<section id=\"kontakt\">`. Który selektor go wybierze?",
    options: ["`#kontakt`", "`.kontakt`", "`kontakt`", "`id=kontakt`"],
    answer: 0,
    whyWrong: {
      1: "Kropka jest dla klas. Ten element ma id.",
      2: "Sama nazwa to selektor znacznika: szukałby `<kontakt>`.",
      3: "Tak się pisze w HTML. W CSS id zapisujesz z krzyżykiem.",
    },
    explain: "W CSS id piszesz z krzyżykiem (`#kontakt`), klasę z kropką (`.cena`), znacznik samą nazwą (`p`).",
    concepts: ["selektory"],
    slide: { deck, index: 17 },
  },
  {
    id: "w3-r-przecinek",
    world: 3,
    rematch: true,
    type: "quiz",
    difficulty: 2,
    minutes: 0.5,
    prompt: "Co wybierze selektor `h1 h2` (bez przecinka)?",
    options: [
      "`h2` leżące w środku `h1`, czyli na normalnej stronie nic",
      "wszystkie `h1` i wszystkie `h2`",
      "tylko `h1`",
      "`h1` i `h2` stojące obok siebie",
    ],
    answer: 0,
    whyWrong: {
      1: "Tak działa `h1, h2` z przecinkiem. Spacja znaczy „w środku”.",
      2: "Ostatni element selektora to ten, który dostaje styl: tu `h2`.",
      3: "Spacja nie znaczy „obok”, tylko „wewnątrz”.",
    },
    explain: "Przecinek to „i” (grupa), spacja to „w środku” (potomek). `nav a` ma sens, `h1 h2` prawie nigdy.",
    concepts: ["potomek"],
    slide: { deck, index: 19 },
  },
  {
    id: "w3-r-hover",
    world: 3,
    rematch: true,
    type: "quiz",
    difficulty: 2,
    minutes: 0.5,
    prompt: "Link w menu ma zmieniać kolor, gdy najedziesz na **niego** myszą. Który selektor?",
    options: ["`nav a:hover`", "`nav a.hover`", "`nav a hover`", "`nav:hover a`"],
    answer: 0,
    whyWrong: {
      1: "`.hover` to klasa o nazwie hover. Nikt jej linkom nie nadał.",
      2: "Ze spacją `hover` to szukany znacznik `<hover>` w środku linku. Nie istnieje.",
      3: "Ten zmieni kolor wszystkich linków naraz, gdy kursor jest gdziekolwiek nad menu.",
    },
    explain: "Dwukropek dokleja stan do elementu: `a:hover` to „link, nad którym jest kursor”. Bez spacji przed dwukropkiem.",
    concepts: ["hover"],
    slide: { deck, index: 32 },
  },
  {
    id: "w3-r-id-klasa",
    world: 3,
    rematch: true,
    type: "duel",
    difficulty: 2,
    minutes: 0.6,
    prompt: "Obie reguły ustawiają tło baneru, a w pliku `.promo` stoi **niżej**. Która wygra?",
    html: "<p id=\"baner\" class=\"promo\">Darmowa dostawa od 200 zł</p>",
    a: ".promo { background: pink; }",
    b: "#baner { background: gold; }",
    answer: "b",
    whyWrong: "Kolejność decyduje dopiero przy remisie. Id jest dokładniejsze niż klasa, więc wygrywa nawet z wyższej pozycji.",
    explain: "Kolejność dokładności: id, potem klasa, potem znacznik. Pozycja w pliku liczy się tylko między równymi.",
    concepts: ["kaskada"],
    slide: { deck, index: 21 },
  },
  {
    id: "w3-r-trojkat",
    world: 3,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "W zakładce Styles przy deklaracji `colr: red;` jest żółty trójkąt ostrzeżenia. O co chodzi?",
    options: ["przeglądarka nie zna takiej właściwości: to literówka", "kolor jest za jasny", "reguła przegrała z inną", "plik CSS się nie wczytał"],
    answer: 0,
    whyWrong: {
      1: "Kontrastu Styles w ten sposób nie ocenia. Trójkąt to nieznana właściwość lub wartość.",
      2: "Przegrana deklaracja jest przekreślona, bez trójkąta.",
      3: "Gdyby plik się nie wczytał, tej reguły w ogóle by tam nie było.",
    },
    explain: "Żółty trójkąt w Styles to „nie rozumiem tej deklaracji”: zwykle literówka. Przekreślenie to przegrana w kaskadzie.",
    concepts: ["devtools"],
    slide: { deck, index: 22 },
  },
];
