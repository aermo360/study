/** Świat 1 · Szkielet (deck html-cw-1): jak działa strona, szkielet dokumentu, nagłówki, wyróżnienia, listy. */
import type { Task } from "../types";

const deck = "html-cw-1";

export const world1: Task[] = [
  {
    id: "w1-warstwy",
    world: 1,
    type: "quiz",
    difficulty: 1,
    minutes: 0.6,
    prompt: "Strona to trzy rodzaje plików. Który odpowiada za **treść i strukturę**: nagłówki, akapity, listy?",
    options: ["HTML", "CSS", "JavaScript", "PNG"],
    answer: 0,
    whyWrong: {
      1: "CSS to wygląd: kolory, czcionki, odstępy. Treści w nim nie ma.",
      2: "JavaScript to zachowanie: co się dzieje po kliknięciu. Na tych zajęciach go nie piszemy.",
      3: "PNG to obraz. Może być na stronie, ale strony nie buduje.",
    },
    explain: "HTML (HyperText Markup Language) mówi, **czym** jest każdy kawałek treści. CSS mówi, jak to wygląda, a JavaScript, jak się zachowuje.",
    concepts: ["warstwy"],
    slide: { deck, index: 15 },
    roasts: ["Bez paniki, to pierwsze pytanie. Rozgrzewka."],
  },
  {
    id: "w1-swipe-start",
    world: 1,
    type: "swipe",
    difficulty: 2,
    minutes: 1.5,
    seconds: 60,
    prompt: "Fakt czy fejk? Przesuń w prawo, jeśli prawda, w lewo, jeśli fejk.",
    statements: [
      { text: "Przeglądarka pyta serwer o pliki, a potem sama składa z nich stronę.", fact: true, why: "Serwer tylko wysyła pliki. Składa je przeglądarka." },
      { text: "Zmiana tekstu w „Zbadaj” zmienia stronę dla wszystkich.", fact: false, why: "Zmieniasz tylko kopię u siebie. Po odświeżeniu znika." },
      { text: "Strona główna w folderze to zwykle plik `index.html`.", fact: true, why: "Serwer szuka właśnie `index.html`, gdy w adresie nie ma nazwy pliku." },
      { text: "Nazwa `Moja Strona.html` jest OK dla serwera.", fact: false, why: "Spacje i wielkie litery robią problemy. Bezpiecznie: `moja-strona.html`." },
      { text: "Plik zapisany jako `.txt` przeglądarka i tak pokaże jako stronę.", fact: false, why: "Pokaże goły tekst ze znacznikami. Rozszerzenie musi być `.html`." },
      { text: "F12 otwiera narzędzia deweloperskie w Chrome.", fact: true, why: "Albo prawy przycisk myszy i „Zbadaj”." },
      { text: "Bez CSS strona nadal ma nagłówki, listy i linki.", fact: true, why: "Treść i struktura są w HTML. Bez CSS wygląda surowo, ale działa." },
      { text: "Kod HTML trzeba skompilować, zanim przeglądarka go pokaże.", fact: false, why: "HTML otwiera się od razu. Wystarczy zapisać plik i odświeżyć." },
    ],
    explain: "Przeglądarka dostaje pliki od serwera i sama składa z nich stronę. Wszystko, co zmienisz w „Zbadaj”, dzieje się tylko u Ciebie.",
    concepts: ["strona", "devtools", "pliki"],
    slide: { deck, index: 14 },
  },
  {
    id: "w1-match-tagi",
    world: 1,
    type: "match",
    difficulty: 1,
    minutes: 1.2,
    prompt: "Połącz znacznik z tym, do czego służy.",
    pairs: [
      { left: "`<h1>`", right: "najważniejszy nagłówek strony" },
      { left: "`<p>`", right: "akapit tekstu" },
      { left: "`<ul>`", right: "lista z kropkami" },
      { left: "`<ol>`", right: "lista numerowana" },
      { left: "`<li>`", right: "jeden punkt listy" },
    ],
    explain: "`ul` to unordered list (bez kolejności), `ol` to ordered list (z numerami), a `li` to list item, czyli punkt w jednej i drugiej.",
    concepts: ["naglowki", "listy"],
    slide: { deck, index: 32 },
  },
  {
    id: "w1-code-przepis",
    world: 1,
    type: "code",
    variant: "fix",
    difficulty: 2,
    minutes: 2.5,
    edit: "html",
    prompt: "Przepis wygląda jak jedna długa ściana tekstu. Zrób z „Naleśniki” nagłówek `<h1>`, a ze składników listę punktowaną `<ul>` z trzema `<li>`.",
    starter: {
      html: `Naleśniki
Składniki:
mąka
mleko
jajka`,
    },
    solution: {
      html: `<h1>Naleśniki</h1>
<p>Składniki:</p>
<ul>
  <li>mąka</li>
  <li>mleko</li>
  <li>jajka</li>
</ul>`,
    },
    rules: [
      { id: "h1", kind: "text", sel: "h1", pattern: "naleśnik", fail: "Brakuje `<h1>` z tekstem „Naleśniki”." },
      { id: "ul", kind: "exists", sel: "ul", fail: "Nie widzę listy `<ul>`." },
      { id: "li", kind: "count", sel: "ul > li", min: 3, filled: true, fail: "W `<ul>` jest {actual} punktów `<li>` z tekstem, a składniki są trzy." },
    ],
    hints: [
      "Potrzebujesz `<h1>`, `<ul>` i `<li>`. Każdy składnik to osobne `<li>`.",
      "<h1>Naleśniki</h1>\n<ul>\n  <li>___</li>\n  <li>___</li>\n  <li>___</li>\n</ul>",
    ],
    explain: "Przeglądarka ignoruje Entery w kodzie, dlatego bez znaczników wszystko zlewa się w jedną linię. Znaczniki mówią, co jest nagłówkiem, a co listą.",
    concepts: ["naglowki", "listy"],
    slide: { deck, index: 32 },
    roasts: ["Przepis w jednej linijce? Babcia by tego nie przeczytała."],
  },
  {
    id: "w1-order-szkielet",
    world: 1,
    type: "order",
    difficulty: 2,
    minutes: 1.3,
    prompt: "Ułóż szkielet dokumentu HTML w dobrej kolejności.",
    lines: [
      "<!DOCTYPE html>",
      '<html lang="pl">',
      "<head>",
      "  <title>Moja strona</title>",
      "</head>",
      "<body>",
      "  <h1>Cześć, świecie</h1>",
      "</body>",
      "</html>",
    ],
    explain: "Najpierw `<!DOCTYPE html>`, potem `<html>`, w nim głowa (`head`, informacje o stronie) i ciało (`body`, to, co widać). Zamykasz w odwrotnej kolejności.",
    concepts: ["szkielet"],
    slide: { deck, index: 26 },
    live: {
      good: {
        html: `<!DOCTYPE html>
<html lang="pl">
<head>
  <title>Moja strona</title>
</head>
<body>
  <h1>Cześć, świecie</h1>
</body>
</html>`,
      },
      goodLabel: "Tak to wygląda w przeglądarce",
    },
  },
  {
    id: "w1-rebus-ol",
    world: 1,
    type: "rebus",
    difficulty: 1,
    minutes: 0.5,
    emoji: "1️⃣ 2️⃣ 3️⃣ 📋",
    prompt: "Jaki znacznik zgaduję? Wpisz samą nazwę, bez nawiasów.",
    accept: ["ol"],
    whyWrong: "Lista z numerami to `ol` (ordered list). `ul` to lista z kropkami.",
    explain: "`<ol>` numeruje punkty sama: nie wpisujesz „1.”, „2.” ręcznie.",
    concepts: ["listy"],
    slide: { deck, index: 32 },
  },
  {
    id: "w1-quiz-strong",
    world: 1,
    type: "quiz",
    difficulty: 1,
    minutes: 0.6,
    prompt: "Ostrzeżenie „Nie dotykać kabla!” ma być **ważne** także dla czytnika ekranu. Którego znacznika użyjesz?",
    options: ["`<strong>`", "`<b>`", "`<h6>`", "`<big>`"],
    answer: 0,
    whyWrong: {
      1: "`<b>` tylko pogrubia. Czytnik ekranu nie dowie się, że to ważne.",
      2: "`<h6>` to nagłówek szóstego poziomu, a nie wyróżnienie w zdaniu.",
      3: "`<big>` jest przestarzały i dawno wyleciał z HTML.",
    },
    explain: "`<strong>` znaczy „to jest ważne”. Pogrubienie to tylko domyślny wygląd. Do akcentu w zdaniu jest `<em>`, pokazywany kursywą.",
    concepts: ["wyroznienia"],
    slide: { deck, index: 31 },
    live: {
      good: { html: "<p><strong>Nie dotykać kabla!</strong> Grozi porażeniem.</p>" },
      goodLabel: "`strong`: ważne dla wszystkich",
    },
  },
  {
    id: "w1-code-zagniezdzanie",
    world: 1,
    type: "code",
    variant: "fix",
    difficulty: 2,
    minutes: 2.5,
    edit: "html",
    prompt: "Owoce mają być **podlistą** punktu „Owoce”. Przenieś listę z jabłkiem i gruszką do środka pierwszego `<li>`.",
    starter: {
      html: `<ul>
  <li>Owoce</li>
  <li>Warzywa</li>
</ul>
<ul>
  <li>jabłko</li>
  <li>gruszka</li>
</ul>`,
    },
    solution: {
      html: `<ul>
  <li>Owoce
    <ul>
      <li>jabłko</li>
      <li>gruszka</li>
    </ul>
  </li>
  <li>Warzywa</li>
</ul>`,
    },
    rules: [
      { id: "nested", kind: "exists", sel: "ul > li > ul", fail: "Nie ma listy w liście: wewnętrzne `<ul>` musi być w środku `<li>`." },
      { id: "two", kind: "count", sel: "ul > li > ul > li", min: 2, fail: "Podlista ma {actual} punktów, a powinna mieć jabłko i gruszkę." },
      { id: "one-top", kind: "count", sel: "body > ul", max: 1, fail: "Na górze są nadal {actual} osobne listy. Ma zostać jedna." },
    ],
    hints: [
      "Wewnętrzne `<ul>` wstawiasz **przed** `</li>` punktu „Owoce”.",
      "<li>Owoce\n  <ul>\n    <li>___</li>\n    <li>___</li>\n  </ul>\n</li>",
    ],
    explain: "Lista w liście siedzi w środku `<li>`. Zamykasz w odwrotnej kolejności: najpierw wewnętrzne `</ul>`, potem `</li>`.",
    concepts: ["zagniezdzanie", "listy"],
    slide: { deck, index: 33 },
  },
  {
    id: "w1-spot-zamkniecia",
    world: 1,
    type: "spot",
    difficulty: 2,
    minutes: 1.3,
    prompt: "W tym kodzie są **3 błędy**. Kliknij linie, w których są.",
    lines: [
      "<body>",
      "  <h1>Moje hobby</h2>",
      "  <p>Lubię <strong>góry</strong> i rower.</p>",
      "  <p>To jest <strong><em>bardzo</strong></em> ważne.</p>",
      "  <ul>",
      "    <li>Tatry</li>",
      "    <li>Bieszczady</li>",
      "  </ol>",
      "</body>",
    ],
    bugs: {
      1: "Otwierasz `<h1>`, a zamykasz `</h2>`. Para musi się zgadzać.",
      3: "Zamykasz w złej kolejności. Ostatnio otwarte (`em`) zamykasz pierwsze: `</em></strong>`.",
      7: "Lista otwarta jako `<ul>` musi się zamknąć `</ul>`, a nie `</ol>`.",
    },
    explain: "Każdy otwarty znacznik zamykasz tym samym znacznikiem, a zagnieżdżone zamykasz od środka na zewnątrz.",
    concepts: ["zagniezdzanie", "element"],
    slide: { deck, index: 33 },
    roasts: ["💀 przeglądarka próbuje to naprawić po swojemu i zwykle zgaduje źle."],
  },
  {
    id: "w1-cloze-head",
    world: 1,
    type: "cloze",
    difficulty: 2,
    minutes: 1,
    prompt: "Uzupełnij luki w szkielecie.",
    code: `<!DOCTYPE html>
<html lang="[[0]]">
<head>
  <meta [[1]]="utf-8">
  <title>O mnie</title>
</head>
<[[2]]>
  <h1>Cześć!</h1>
</body>
</html>`,
    gaps: [
      { accept: ["pl"], options: ["pl", "utf-8", "polski.html", "html"], why: "`lang=\"pl\"` mówi, w jakim języku jest strona. Czytnik ekranu dobiera wtedy wymowę." },
      { accept: ["charset"], options: ["charset", "lang", "name", "font"], why: "`charset=\"utf-8\"` to kodowanie znaków. Bez niego „ąęś” zamieniają się w krzaczki." },
      { accept: ["body"], options: ["body", "head", "main", "html"], why: "Widoczna treść strony jest w `<body>`." },
    ],
    explain: "`lang` to język, `charset` to kodowanie (polskie litery), a `body` to wszystko, co widać na stronie.",
    concepts: ["szkielet"],
    slide: { deck, index: 27 },
  },
  {
    id: "w1-quiz-index",
    world: 1,
    type: "quiz",
    difficulty: 1,
    minutes: 0.6,
    prompt: "Jak nazwać plik strony głównej w folderze projektu?",
    options: ["`index.html`", "`Strona Główna.html`", "`index.txt`", "`główna.html`"],
    answer: 0,
    whyWrong: {
      1: "Spacja i wielkie litery to proszenie się o kłopoty na serwerze. A serwer i tak szuka `index.html`.",
      2: "`.txt` to zwykły tekst. Przeglądarka pokaże znaczniki zamiast strony.",
      3: "Polskie litery w nazwach plików psują adresy. I serwer nadal szuka `index.html`.",
    },
    explain: "Serwer, gdy w adresie nie ma nazwy pliku, otwiera `index.html`. Nazwy plików piszemy małymi literami, bez spacji i polskich znaków.",
    concepts: ["pliki"],
    slide: { deck, index: 22 },
  },
  {
    id: "w1-code-kawiarnia",
    world: 1,
    type: "code",
    variant: "fix",
    difficulty: 3,
    minutes: 3.5,
    edit: "html",
    prompt: "Strona kawiarni ma 4 problemy: brak tytułu karty, dwa `<h1>`, pogrubienie przez `<b>` i menu z samych akapitów. Napraw wszystkie.",
    starter: {
      html: `<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8">
</head>
<body>
  <h1>Kawiarnia Pod Kotem</h1>
  <h1>Menu</h1>
  <p>Najlepsza kawa w mieście. <b>Otwarte codziennie!</b></p>
  <p>Kawa</p>
  <p>Herbata</p>
  <p>Ciasto</p>
</body>
</html>`,
    },
    solution: {
      html: `<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8">
  <title>Kawiarnia Pod Kotem</title>
</head>
<body>
  <h1>Kawiarnia Pod Kotem</h1>
  <p>Najlepsza kawa w mieście. <strong>Otwarte codziennie!</strong></p>
  <h2>Menu</h2>
  <ul>
    <li>Kawa</li>
    <li>Herbata</li>
    <li>Ciasto</li>
  </ul>
</body>
</html>`,
    },
    rules: [
      { id: "title", kind: "text", sel: "head title", pattern: "\\S", fail: "Karta przeglądarki nie ma tytułu. Dodaj `<title>` w `<head>`." },
      { id: "one-h1", kind: "count", sel: "h1", min: 1, max: 1, fail: "Na stronie jest {actual} `<h1>`. Ma być dokładnie jeden." },
      { id: "h2", kind: "text", sel: "h2", pattern: "menu", fail: "„Menu” to podrozdział: zrób z niego `<h2>`." },
      { id: "no-b", kind: "absent", sel: "b", fail: "Nadal jest `<b>`. Ważna informacja to `<strong>`." },
      { id: "strong", kind: "count", sel: "strong", min: 1, filled: true, fail: "Brakuje `<strong>` wokół „Otwarte codziennie!”." },
      { id: "menu-list", kind: "count", sel: "ul > li", min: 3, filled: true, fail: "Menu ma {actual} punktów listy z tekstem. Kawa, herbata i ciasto to trzy `<li>`." },
    ],
    hints: [
      "Cztery zmiany: `<title>` w `head`, drugie `<h1>` → `<h2>`, `<b>` → `<strong>`, akapity menu → `<ul>` z `<li>`.",
      "<head>\n  ...\n  <title>___</title>\n</head>\n...\n<h2>Menu</h2>\n<ul>\n  <li>Kawa</li>\n  ...\n</ul>",
    ],
    explain: "Jeden `<h1>` na stronę, podrozdziały jako `<h2>`, ważne rzeczy w `<strong>`, a wyliczenia jako lista. Tytuł karty i wyników Google bierze się z `<title>`.",
    concepts: ["szkielet", "naglowki", "wyroznienia", "listy"],
    slide: { deck, index: 30 },
    roasts: ["Kot z kawiarni patrzy na ten kod z rozczarowaniem."],
  },
  {
    id: "w1-match-anatomia",
    world: 1,
    type: "match",
    difficulty: 2,
    minutes: 1.2,
    prompt: "Anatomia elementu: połącz fragment kodu z jego nazwą.",
    pairs: [
      { left: "`<p>`", right: "znacznik otwierający" },
      { left: "`</p>`", right: "znacznik zamykający" },
      { left: "`<p>Tekst</p>`", right: "cały element" },
      { left: "`Tekst`", right: "treść elementu" },
      { left: "`<br>`", right: "znacznik bez zamknięcia" },
    ],
    explain: "Element to znacznik otwierający, treść i znacznik zamykający razem. Niektóre znaczniki, jak `<br>` czy `<img>`, nie mają treści, więc nie mają też zamknięcia.",
    concepts: ["element"],
    slide: { deck, index: 25 },
  },
  {
    id: "w1-quiz-hr",
    world: 1,
    type: "quiz",
    difficulty: 1,
    minutes: 0.6,
    prompt: "Który znacznik rysuje **poziomą linię** oddzielającą dwie części tekstu?",
    options: ["`<hr>`", "`<br>`", "`<line>`", "`<u>`"],
    answer: 0,
    whyWrong: {
      1: "`<br>` to przejście do nowej linii, bez żadnej kreski.",
      2: "Nie ma takiego znacznika w HTML. Przeglądarka go po cichu zignoruje.",
      3: "`<u>` podkreśla tekst. Podkreślenia ludzie biorą za linki, więc lepiej go unikać.",
    },
    explain: "`<hr>` (horizontal rule) to pozioma linia, a `<br>` (break) to nowa linia. Oba nie mają znacznika zamykającego.",
    concepts: ["br-hr"],
    slide: { deck, index: 31 },
    live: { good: { html: "<p>Pierwszy wątek.</p>\n<hr>\n<p>Drugi wątek.</p>" }, goodLabel: "`<hr>` między akapitami" },
  },

  // ---- Rewanże ------------------------------------------------------------------
  {
    id: "w1-r-css",
    world: 1,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Który plik odpowiada za **wygląd**: kolory, czcionki, odstępy?",
    options: ["CSS", "HTML", "JavaScript", "index.html"],
    answer: 0,
    whyWrong: {
      1: "HTML to treść i struktura. Wygląd to CSS.",
      2: "JavaScript to zachowanie, np. reakcja na kliknięcie.",
      3: "`index.html` to plik HTML strony głównej. Wygląd siedzi w osobnym `style.css`.",
    },
    explain: "CSS (Cascading Style Sheets) to arkusz stylów. Ta sama treść z innym CSS wygląda zupełnie inaczej.",
    concepts: ["warstwy"],
    slide: { deck, index: 16 },
  },
  {
    id: "w1-r-nazwa",
    world: 1,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Która nazwa pliku jest bezpieczna na serwerze?",
    options: ["`o-mnie.html`", "`O mnie.html`", "`ó-mnie.html`", "`o mnie.HTML`"],
    answer: 0,
    whyWrong: {
      1: "Spacja zamienia się w adresie w `%20`, a wielka litera na serwerze to inny plik niż mała.",
      2: "Polska litera w nazwie pliku psuje adres.",
      3: "Spacja i wielkie `.HTML`. Dwa problemy w jednej nazwie.",
    },
    explain: "Małe litery, bez spacji i polskich znaków, słowa łączone myślnikiem.",
    concepts: ["pliki"],
    slide: { deck, index: 22 },
  },
  {
    id: "w1-r-body",
    world: 1,
    rematch: true,
    type: "rebus",
    difficulty: 1,
    minutes: 0.5,
    emoji: "🧍 👀",
    prompt: "Ciało dokumentu, czyli wszystko, co widać. Jaki to znacznik?",
    accept: ["body"],
    whyWrong: "To `body`. `head` to głowa: informacje o stronie, których nie widać na stronie.",
    explain: "`<body>` to ciało, czyli widoczna treść. `<head>` to głowa: tytuł karty, kodowanie, podpięty CSS.",
    concepts: ["szkielet"],
    slide: { deck, index: 27 },
  },
  {
    id: "w1-r-h2",
    world: 1,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Strona ma tytuł i trzy rozdziały. Jak oznaczysz tytuły rozdziałów?",
    options: ["`<h2>`", "trzy razy `<h1>`", "`<p><strong>`", "`<h5>`, bo są mniejsze"],
    answer: 0,
    whyWrong: {
      1: "`<h1>` jest jeden na stronę: to jej główny tytuł.",
      2: "Wygląda jak nagłówek, ale dla Google i czytnika ekranu to zwykły akapit.",
      3: "Poziom wybierasz według ważności, nie rozmiaru. Rozmiar zmienisz w CSS.",
    },
    explain: "Nagłówki to spis treści: `h1` tytuł, `h2` rozdziały, `h3` podrozdziały. Bez przeskakiwania poziomów.",
    concepts: ["naglowki"],
    slide: { deck, index: 30 },
  },
  {
    id: "w1-r-strong",
    world: 1,
    rematch: true,
    type: "cloze",
    difficulty: 1,
    minutes: 0.6,
    prompt: "Uzupełnij lukę, żeby ostrzeżenie było ważne, a nie tylko grube.",
    code: "<p>Uwaga: <[[0]]>nie dotykać kabla</strong>.</p>",
    gaps: [{ accept: ["strong"], options: ["strong", "b", "em", "h1"], why: "Zamknięcie to `</strong>`, więc otwarcie też `<strong>`. I to ono znaczy „ważne”." }],
    explain: "`<strong>` to wyróżnienie ważności, a `<em>` to akcent. Oba mają znaczenie, a nie tylko wygląd.",
    concepts: ["wyroznienia"],
    slide: { deck, index: 31 },
  },
  {
    id: "w1-r-ol",
    world: 1,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Instrukcja montażu szafki: krok 1, krok 2, krok 3. Która lista?",
    options: ["`<ol>`", "`<ul>`", "`<li>`", "`<list>`"],
    answer: 0,
    whyWrong: {
      1: "`<ul>` daje kropki. Tu kolejność ma znaczenie, więc numery: `<ol>`.",
      2: "`<li>` to pojedynczy punkt, a nie cała lista.",
      3: "Nie ma takiego znacznika w HTML.",
    },
    explain: "Kolejność ważna → `<ol>`, kolejność obojętna → `<ul>`. Punkty zawsze w `<li>`.",
    concepts: ["listy"],
    slide: { deck, index: 32 },
  },
  {
    id: "w1-r-spot",
    world: 1,
    rematch: true,
    type: "spot",
    difficulty: 1,
    minutes: 0.8,
    prompt: "Jedna linia jest zamknięta w złej kolejności. Która?",
    lines: ["<p>To jest <em>ważne</em>.</p>", "<p><strong>Hej</strong></p>", "<p><em>Uwaga</p></em>", "<ul><li>Raz</li></ul>"],
    bugs: { 2: "Najpierw otwierasz `p`, potem `em`, więc najpierw zamykasz `em`: `</em></p>`." },
    explain: "Zagnieżdżone znaczniki zamykasz od środka: ostatni otwarty, pierwszy zamknięty.",
    concepts: ["zagniezdzanie"],
    slide: { deck, index: 33 },
  },
  {
    id: "w1-r-element",
    world: 1,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Co w HTML nazywamy **elementem**?",
    options: [
      "znacznik otwierający, treść i znacznik zamykający razem",
      "sam znacznik w nawiasach ostrych",
      "każdy plik w folderze projektu",
      "tekst bez znaczników",
    ],
    answer: 0,
    whyWrong: {
      1: "Sam `<p>` to znacznik (tag). Element to całość: `<p>Tekst</p>`.",
      2: "Plik to plik. Element jest w środku pliku HTML.",
      3: "Tekst to treść elementu, ale nie cały element.",
    },
    explain: "`<p>` to znacznik, `Tekst` to treść, a `<p>Tekst</p>` to element.",
    concepts: ["element"],
    slide: { deck, index: 25 },
  },
  {
    id: "w1-r-devtools",
    world: 1,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Zmieniłeś w „Zbadaj” nagłówek na stronie uczelni na „Wolne do piątku”. Kto to zobaczy?",
    options: ["tylko Ty, do odświeżenia strony", "wszyscy studenci", "tylko administrator strony", "nikt, zmiana się nie uda"],
    answer: 0,
    whyWrong: {
      1: "Zmieniasz kopię strony w swojej przeglądarce, a nie plik na serwerze.",
      2: "Administrator nic nie zobaczy, bo na serwerze nic się nie zmieniło.",
      3: "Uda się, ale tylko u Ciebie i tylko do odświeżenia.",
    },
    explain: "Narzędzia deweloperskie (F12, „Zbadaj”) edytują stronę wczytaną u Ciebie. Świetne do testów, bez wpływu na serwer.",
    concepts: ["devtools"],
    slide: { deck, index: 19 },
  },
  {
    id: "w1-r-przegladarka",
    world: 1,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Kto składa pliki HTML i CSS w stronę, którą widzisz?",
    options: ["przeglądarka", "serwer", "edytor kodu", "Google"],
    answer: 0,
    whyWrong: {
      1: "Serwer tylko wysyła pliki. Nie wie nawet, jak strona wygląda.",
      2: "W edytorze piszesz kod. Stronę pokazuje przeglądarka.",
      3: "Google wyszukuje strony, ale ich nie wyświetla.",
    },
    explain: "Przeglądarka pyta serwer o pliki, dostaje HTML, CSS i obrazy, a potem sama rysuje z nich stronę.",
    concepts: ["strona"],
    slide: { deck, index: 14 },
  },
  {
    id: "w1-r-hr",
    world: 1,
    rematch: true,
    type: "rebus",
    difficulty: 1,
    minutes: 0.5,
    emoji: "➖➖➖➖",
    prompt: "Pozioma linia między wątkami. Jaki znacznik?",
    accept: ["hr"],
    whyWrong: "To `hr` (horizontal rule). `br` to tylko nowa linia.",
    explain: "`<hr>` rysuje poziomą linię i nie ma zamknięcia.",
    concepts: ["br-hr"],
    slide: { deck, index: 31 },
  },
];
