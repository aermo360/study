/** Świat 5 · Flex i telefon (deck html-cw-6): flexbox, dwa wzorce układu, RWD, media queries, grid w pigułce, tryb ciemny. */
import type { Task } from "../types";

const deck = "html-cw-6";

export const world5: Task[] = [
  {
    id: "w5-quiz-rodzic",
    world: 5,
    type: "quiz",
    difficulty: 1,
    minutes: 0.6,
    prompt: "Menu sklepu z bluzami to `<nav class=\"menu\">` z trzema linkami w środku. Linki mają stanąć w rzędzie z odstępami. Gdzie wpiszesz `display: flex`?",
    options: ["`.menu`, czyli na rodzicu", "`.menu a`, czyli na każdym linku", "`body`", "`.menu a:first-child`, na pierwszym linku"],
    answer: 0,
    whyWrong: {
      1: "Flex na linku ustawia **jego** dzieci, czyli tekst w środku. Linki dalej stoją, jak stały.",
      2: "Flex na `body` ustawi w rzędzie dzieci `body`: nagłówek, `main` i stopkę. Linki zostaną bez zmian.",
      3: "Jeden link nie ustawi pozostałych. Układem rządzi rodzic.",
    },
    explain: "`display: flex` dajesz kontenerowi, a on układa swoje **bezpośrednie** dzieci. Tu kontenerem jest `nav`, a dziećmi linki.",
    concepts: ["flex-kontener"],
    slide: { deck, index: 8 },
    roasts: ["Klasyk: flex na dzieciach i zdziwienie, że nic się nie rusza."],
  },
  {
    id: "w5-sel-dzieci",
    world: 5,
    type: "selector",
    difficulty: 2,
    minutes: 1.5,
    prompt: "`.karty` ma `display: flex`. Wyceluj selektorem dokładnie w te elementy, które flex ustawi w rzędzie, czyli w **bezpośrednie dzieci** `.karty`. Nic więcej.",
    html: `<div class="karty">
  <article data-t>
    <h3>Espresso</h3>
    <p>Mocne i krótkie.</p>
  </article>
  <article data-t>
    <h3>Latte</h3>
    <p>Dużo mleka.</p>
  </article>
  <article data-t>
    <h3>Mocha</h3>
    <p>Z czekoladą. <span>Nowość</span></p>
  </article>
</div>
<article class="reklama">
  <h3>Karta lojalnościowa</h3>
</article>`,
    css: `body { font-family: sans-serif; }
.karty { display: flex; gap: 12px; }
.karty article { flex: 1; padding: 8px 12px; border: 2px solid teal; border-radius: 8px; }
.reklama { margin-top: 16px; padding: 8px 12px; background: #f6f3ee; }`,
    solution: ".karty > article",
    hints: [
      "Znak `>` znaczy „bezpośrednie dziecko”. Spacja znaczy „gdziekolwiek w środku”, więc złapie też wnuki.",
      ".karty ___ article",
    ],
    forbid: [":nth"],
    explain: "`.karty > article` trafia tylko w dzieci kontenera. Samo `article` złapie też reklamę, a `.karty *` dorzuci nagłówki i akapity, czyli wnuki, których flex nie ustawia.",
    concepts: ["flex-kontener"],
    slide: { deck, index: 8 },
    roasts: ["Wnuki nie są w rzędzie. Flex rządzi tylko własnymi dziećmi."],
  },
  {
    id: "w5-match-justify",
    world: 5,
    type: "match",
    difficulty: 2,
    minutes: 1.1,
    prompt: "Połącz wartość `justify-content` z tym, gdzie stoją elementy w rzędzie.",
    pairs: [
      { left: "`flex-start`", right: "wszystkie przy początku osi (tak jest domyślnie)" },
      { left: "`center`", right: "zbite razem na środku" },
      { left: "`space-between`", right: "skrajne przy brzegach, wolne miejsce tylko między nimi" },
      { left: "`space-around`", right: "każdy ma równy zapas z obu stron, przy brzegach wychodzi połowa odstępu" },
      { left: "`flex-end`", right: "wszystkie przy końcu osi" },
    ],
    explain: "`justify-content` rozkłada elementy wzdłuż osi głównej, czyli w rzędzie poziomo. Najczęściej przydaje się `space-between` (nagłówek) i `center`.",
    concepts: ["flex-justify"],
    slide: { deck, index: 10 },
    live: {
      good: {
        html: `<div class="rzad"><div>A</div><div>B</div><div>C</div></div>`,
        css: `.rzad { display: flex; justify-content: space-between; border: 2px dashed teal; }
.rzad div { padding: 12px 20px; background: gold; }`,
      },
      goodLabel: "`space-between`: A i C przy brzegach, B pośrodku",
    },
  },
  {
    id: "w5-cloze-hero",
    world: 5,
    type: "cloze",
    difficulty: 2,
    minutes: 1,
    prompt: "Sekcja powitalna festiwalu: nagłówek i zdanie **jedno pod drugim**, oba na środku w poziomie i w pionie. Uzupełnij luki.",
    code: `.hero {
  display: flex;
  flex-direction: [[0]];
  justify-content: [[1]];
  align-items: [[2]];
  min-height: 300px;
}`,
    gaps: [
      { accept: ["column"], options: ["column", "row", "vertical", "wrap"], why: "`column` obraca oś główną w pion, więc elementy stają jeden pod drugim." },
      { accept: ["center"], options: ["center", "middle", "space-between", "flex-end"], why: "Po `column` oś główna biegnie w pionie, więc `justify-content: center` centruje w pionie." },
      { accept: ["center"], options: ["center", "middle", "stretch", "flex-start"], why: "`align-items` działa w poprzek osi, czyli tu w poziomie. `middle` nie istnieje w CSS." },
    ],
    explain: "`justify-content` działa wzdłuż osi głównej, a `align-items` w poprzek. Po `flex-direction: column` osie zamieniają się miejscami, ale `center` w obu i tak daje środek.",
    concepts: ["flex-osie", "flex-justify", "flex-align"],
    slide: { deck, index: 30 },
  },
  {
    id: "w5-code-naglowek",
    world: 5,
    type: "code",
    variant: "flex",
    difficulty: 2,
    minutes: 2.5,
    edit: "css",
    showTarget: true,
    prompt: "Zrób nagłówek jak na celu: logo po lewej, menu po prawej, oba wyrównane w pionie do środka. Linki w menu w rzędzie, z odstępem `gap: 24px`.",
    starter: {
      html: `<header class="naglowek">
  <a class="logo" href="index.html">Bluzy z kodem</a>
  <nav class="menu">
    <a href="sklep.html">Sklep</a>
    <a href="o-nas.html">O nas</a>
    <a href="kontakt.html">Kontakt</a>
  </nav>
</header>`,
      css: `body {
  margin: 0;
  font-family: sans-serif;
}

.naglowek {
  padding: 16px 24px;
  border-bottom: 2px solid rgb(31, 111, 92);
}

.logo {
  font-size: 24px;
  font-weight: 700;
}`,
    },
    solution: {
      html: `<header class="naglowek">
  <a class="logo" href="index.html">Bluzy z kodem</a>
  <nav class="menu">
    <a href="sklep.html">Sklep</a>
    <a href="o-nas.html">O nas</a>
    <a href="kontakt.html">Kontakt</a>
  </nav>
</header>`,
      css: `body {
  margin: 0;
  font-family: sans-serif;
}

.naglowek {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 24px;
  border-bottom: 2px solid rgb(31, 111, 92);
}

.logo {
  font-size: 24px;
  font-weight: 700;
}

.menu {
  display: flex;
  gap: 24px;
}`,
    },
    rules: [
      { id: "flex", kind: "style", sel: ".naglowek", prop: "display", equals: "flex", fail: "Nagłówek ma `display: {actual}`. Logo i menu staną obok siebie dopiero przy `flex` na rodzicu." },
      { id: "row", kind: "layout", a: ".logo", b: ".menu", relation: "leftOf", fail: "Logo nie stoi na lewo od menu. Na razie są jedno pod drugim." },
      { id: "between", kind: "layout", a: ".logo", b: ".menu", relation: "edges", fail: "Logo ma stać przy lewym brzegu nagłówka, a menu przy prawym. Rozsuń logo i menu, np. przez `justify-content: space-between`." },
      { id: "center", kind: "style", sel: ".naglowek", prop: "align-items", equals: "center", fail: "`align-items` to {actual}. Wyrównanie w pionie do środka to `center`." },
      { id: "menu-flex", kind: "style", sel: ".menu", prop: "display", equals: "flex", fail: "Menu ma `display: {actual}`. Też jest kontenerem: daj mu `flex`." },
      { id: "gap", kind: "style", sel: ".menu", prop: "column-gap", equals: "24px", fail: "Odstęp między linkami to {actual}, a ma być `gap: 24px`." },
    ],
    hints: [
      "Dwa kontenery flex: `.naglowek` (logo i menu) i `.menu` (linki). Rozsuwa `justify-content`, w pionie wyrównuje `align-items`.",
      ".naglowek {\n  display: ___;\n  justify-content: ___;\n  align-items: ___;\n  ...\n}\n\n.menu {\n  display: flex;\n  gap: ___;\n}",
    ],
    explain: "`space-between` wypycha pierwsze dziecko do lewej, a ostatnie do prawej, a `align-items: center` wyrównuje je w pionie. Menu to drugi, mniejszy kontener flex z własnym `gap`.",
    concepts: ["flex-justify", "flex-align", "flex-kontener"],
    slide: { deck, index: 13 },
    roasts: ["Logo nad menu jak w 2003 roku. Czas na flex."],
  },
  {
    id: "w5-swipe-osie",
    world: 5,
    type: "swipe",
    difficulty: 2,
    minutes: 1.4,
    seconds: 60,
    prompt: "Fakt czy fejk? Przesuń w prawo, jeśli prawda, w lewo, jeśli fejk.",
    statements: [
      { text: "Domyślnie oś główna flexa biegnie poziomo, od lewej do prawej.", fact: true, why: "Domyślne `flex-direction` to `row`, czyli rząd." },
      { text: "Po `flex-direction: column` właściwość `justify-content` działa w pionie.", fact: true, why: "`justify-content` zawsze działa wzdłuż osi głównej, a ta po `column` biegnie w pionie." },
      { text: "`align-items` rozkłada elementy wzdłuż osi głównej.", fact: false, why: "`align-items` działa w poprzek osi. Wzdłuż osi działa `justify-content`." },
      { text: "`gap: 16px` dodaje odstęp także przed pierwszym i po ostatnim elemencie.", fact: false, why: "`gap` jest tylko między elementami. Odstęp od brzegów robi `padding` kontenera." },
      { text: "`flex: 1` na każdej karcie dzieli miejsce w rzędzie po równo.", fact: true, why: "Każda karta dostaje jedną równą część, niezależnie od długości tekstu." },
      { text: "Wnuki kontenera flex też ustawiają się w rzędzie.", fact: false, why: "Flex działa tylko na bezpośrednie dzieci. Wnuki ustawiasz, robiąc flex z dziecka." },
      { text: "Bez `flex-wrap: wrap` wszystkie dzieci flexa próbują zmieścić się w jednym rzędzie.", fact: true, why: "Domyślnie flex się nie zawija: elementy się kurczą. `flex-wrap: wrap` pozwala przeskoczyć do nowej linii." },
      { text: "`display: flex` trzeba dopisać każdemu dziecku, żeby stanęło w rzędzie.", fact: false, why: "Wystarczy jeden `display: flex` na rodzicu." },
    ],
    explain: "Rodzic z `display: flex` ustawia dzieci wzdłuż osi głównej. `justify-content` działa wzdłuż tej osi, `align-items` w poprzek, a `gap` tylko między elementami.",
    concepts: ["flex-osie", "flex-align", "flex-gap", "flex-kontener"],
    slide: { deck, index: 9 },
  },
  {
    id: "w5-num-flex1",
    world: 5,
    type: "numeric",
    difficulty: 2,
    minutes: 0.8,
    prompt: "Kontener `.karty` ma 640 px szerokości, `display: flex` i `gap: 20px`. W środku trzy karty z `flex: 1`, bez paddingu i ramek. Ile pikseli szerokości ma każda karta?",
    answer: 200,
    unit: "px",
    whyWrong: {
      213: "640 / 3 to około 213, ale zapomniałeś o odstępach. Między trzema kartami są dwa `gap`: 640 − 40 = 600.",
      207: "Odjęty jeden odstęp, a między trzema kartami są **dwa**.",
      193: "Odjęte trzy odstępy. `gap` jest tylko między kartami, więc przy trzech kartach są dwa.",
      187: "Doliczone odstępy przy brzegach. `gap` nie robi odstępu przy krawędziach kontenera.",
      220: "Odstępy trzeba odjąć od szerokości, a nie dodać do karty.",
    },
    fallbackWhy: "Najpierw odejmij odstępy: 640 − 2 × 20 = 600. Potem podziel po równo: 600 / 3 = 200 px.",
    explain: "`gap` zabiera miejsce tylko między kartami (2 × 20 px), a `flex: 1` dzieli resztę po równo: 600 / 3 = 200 px.",
    concepts: ["flex-gap"],
    slide: { deck, index: 15 },
    roasts: ["Trzy karty, dwie przerwy. Jak płotek: słupków jest zawsze o jeden więcej."],
  },
  {
    id: "w5-code-karty",
    world: 5,
    type: "code",
    variant: "flex",
    difficulty: 2,
    minutes: 2.5,
    edit: "css",
    showTarget: true,
    prompt: "Trzy karty mają stać **w rzędzie**, z odstępem `gap: 16px`, i mieć **równą szerokość**, choć środkowa ma dłuższy tekst. Użyj `flex: 1`.",
    starter: {
      html: `<div class="karty">
  <article class="karta k1">Espresso</article>
  <article class="karta k2">Flat white z podwójnym shotem</article>
  <article class="karta k3">Mocha</article>
</div>`,
      css: `* {
  box-sizing: border-box;
}

body {
  font-family: sans-serif;
}

.karta {
  padding: 16px;
  border: 2px solid rgb(31, 111, 92);
  border-radius: 12px;
}`,
    },
    solution: {
      html: `<div class="karty">
  <article class="karta k1">Espresso</article>
  <article class="karta k2">Flat white z podwójnym shotem</article>
  <article class="karta k3">Mocha</article>
</div>`,
      css: `* {
  box-sizing: border-box;
}

body {
  font-family: sans-serif;
}

.karty {
  display: flex;
  gap: 16px;
}

.karta {
  flex: 1;
  padding: 16px;
  border: 2px solid rgb(31, 111, 92);
  border-radius: 12px;
}`,
    },
    rules: [
      { id: "flex", kind: "style", sel: ".karty", prop: "display", equals: "flex", fail: "Kontener `.karty` ma `display: {actual}`. Flex dajesz rodzicowi kart." },
      { id: "row-1", kind: "layout", a: ".k1", b: ".k2", relation: "leftOf", fail: "Pierwsza karta nie stoi na lewo od drugiej. Na razie są jedna pod drugą." },
      { id: "row-2", kind: "layout", a: ".k2", b: ".k3", relation: "leftOf", fail: "Druga karta nie stoi na lewo od trzeciej." },
      { id: "gap", kind: "style", sel: ".karty", prop: "column-gap", equals: "16px", fail: "Odstęp między kartami to {actual}, a ma być `gap: 16px`." },
      { id: "grow", kind: "style", sel: ".karta", prop: "flex-grow", equals: "1", fail: "Karty mają `flex-grow: {actual}`. Dopisz im `flex: 1`." },
      { id: "equal", kind: "layout", a: ".k1", b: ".k2", relation: "sameWidth", fail: "Karty mają różną szerokość: dłuższy tekst rozpycha środkową. `flex: 1` dzieli miejsce po równo." },
    ],
    hints: [
      "Rodzic `.karty` dostaje `display: flex` i `gap`, a każda `.karta` dostaje `flex: 1`.",
      ".karty {\n  display: ___;\n  gap: ___;\n}\n\n.karta {\n  flex: ___;\n  ...\n}",
    ],
    explain: "Bez `flex: 1` każda karta jest tak szeroka jak jej tekst. `flex: 1` daje każdej tę samą część wolnego miejsca, więc długość tekstu przestaje mieć znaczenie.",
    concepts: ["flex-gap", "flex-kontener"],
    slide: { deck, index: 15 },
  },
  {
    id: "w5-quiz-obraz",
    world: 5,
    type: "quiz",
    difficulty: 1,
    minutes: 0.6,
    prompt: "Zdjęcie ma 1200 px szerokości i na telefonie wystaje poza ekran, a strona przewija się w bok. Która reguła to naprawi, nie powiększając małych obrazów?",
    options: ["`img { max-width: 100%; }`", "`img { width: 1200px; }`", "`img { width: 100vw; }`", "`body { width: 100%; }`"],
    answer: 0,
    whyWrong: {
      1: "To utrwala problem: obraz zawsze ma 1200 px, nawet na ekranie 375 px.",
      2: "Każdy obraz rozciągnie się na całe okno, a małe ikonki zrobią się rozmyte i ogromne.",
      3: "`body` ma już pełną szerokość. Obraz dalej wystaje ze swojego pudełka.",
    },
    explain: "`max-width: 100%` mówi: nie szerzej niż rodzic. Duży obraz się zmniejszy, a mały zostanie w swoim rozmiarze.",
    concepts: ["rwd"],
    slide: { deck, index: 21 },
  },
  {
    id: "w5-spot-media",
    world: 5,
    type: "spot",
    difficulty: 2,
    minutes: 1,
    prompt: "W tym arkuszu są **3 błędy**. Kliknij linie, w których są.",
    lines: [
      "img {",
      "  max-width: 100%;",
      "}",
      "@media (max-width 600px) {",
      "  .karty {",
      "    flex-direction: vertical;",
      "    gap: 8 px;",
      "  }",
      "}",
    ],
    bugs: {
      3: "Brakuje dwukropka w warunku: `(max-width: 600px)`. Bez niego przeglądarka pomija cały blok.",
      5: "Nie ma wartości `vertical`. Kolumna to `flex-direction: column`.",
      6: "Spacja między liczbą a jednostką psuje wartość. Ma być `8px`.",
    },
    explain: "Warunek media query ma postać `(właściwość: wartość)`, jak deklaracja w nawiasie. W środku piszesz zwykłe reguły, a te muszą mieć poprawne wartości.",
    concepts: ["media-query"],
    slide: { deck, index: 23 },
    roasts: ["Błąd w warunku i cały blok dla telefonu znika. Bez słowa."],
  },
  {
    id: "w5-code-telefon",
    world: 5,
    type: "code",
    variant: "responsive",
    difficulty: 3,
    minutes: 2.8,
    edit: "css",
    widths: [375, 900],
    prompt: "Na komputerze (900 px) kafle stoją obok siebie i tak ma zostać. Na telefonie (375 px) mają stanąć **jeden pod drugim**. Dopisz na końcu arkusza media query z progiem 600px.",
    starter: {
      html: `<section class="oferta">
  <div class="kafel k1">Bluza „404”, 149 zł</div>
  <div class="kafel k2">Koszulka „Hello, world”, 79 zł</div>
</section>`,
      css: `* {
  box-sizing: border-box;
}

body {
  font-family: sans-serif;
}

.oferta {
  display: flex;
  gap: 16px;
}

.kafel {
  flex: 1;
  padding: 24px;
  border-radius: 12px;
  background: rgb(246, 243, 238);
}`,
    },
    solution: {
      html: `<section class="oferta">
  <div class="kafel k1">Bluza „404”, 149 zł</div>
  <div class="kafel k2">Koszulka „Hello, world”, 79 zł</div>
</section>`,
      css: `* {
  box-sizing: border-box;
}

body {
  font-family: sans-serif;
}

.oferta {
  display: flex;
  gap: 16px;
}

.kafel {
  flex: 1;
  padding: 24px;
  border-radius: 12px;
  background: rgb(246, 243, 238);
}

@media (max-width: 600px) {
  .oferta {
    flex-direction: column;
  }
}`,
    },
    rules: [
      { id: "media", kind: "source", in: "css", pattern: "@media[^{]*width[^{]*\\b(?:600|599(?:\\.\\d+)?)px|@media[^{]*\\b(?:600|599(?:\\.\\d+)?)px[^{]*width", width: 900, fail: "Nie widzę media query z progiem 600px, np. `@media (max-width: 600px) { ... }`." },
      { id: "phone", kind: "layout", a: ".k1", b: ".k2", relation: "above", width: 375, fail: "Na telefonie (375 px) kafle nadal stoją obok siebie. W media query zmień kierunek osi na kolumnę." },
      { id: "desktop", kind: "layout", a: ".k1", b: ".k2", relation: "leftOf", width: 900, fail: "Na komputerze (900 px) kafle mają stać obok siebie. Reguła dla telefonu działa na każdej szerokości? Sprawdź warunek." },
    ],
    hints: [
      "`@media (max-width: 600px) { ... }` z regułą dla `.oferta`, która zmienia `flex-direction`.",
      "@media (max-width: ___) {\n  .oferta {\n    flex-direction: ___;\n  }\n}",
    ],
    explain: "Reguły w `@media (max-width: 600px)` działają tylko w oknie o szerokości do 600 px. Na telefonie oś główna obraca się w kolumnę, a na komputerze zostaje rząd.",
    concepts: ["media-query", "flex-osie"],
    slide: { deck, index: 22 },
    roasts: ["Dwa kafle po 160 px na telefonie. Kciuk płacze. 💀"],
  },
  {
    id: "w5-rebus-viewport",
    world: 5,
    type: "rebus",
    difficulty: 2,
    minutes: 0.5,
    emoji: "📱 🪟 📏",
    prompt: "`<meta name=\"___\" content=\"width=device-width, initial-scale=1\">`. Bez niej telefon udaje komputer i pomniejsza stronę. Jaka nazwa w luce?",
    accept: ["viewport"],
    whyWrong: "To `viewport`: obszar, w którym przeglądarka rysuje stronę. Cała linijka to `<meta name=\"viewport\" ...>` w `head`.",
    explain: "`width=device-width` każe użyć prawdziwej szerokości ekranu, a `initial-scale=1` wyłącza pomniejszanie na starcie.",
    concepts: ["rwd"],
    slide: { deck, index: 20 },
  },
  {
    id: "w5-cloze-grid",
    world: 5,
    type: "cloze",
    difficulty: 2,
    minutes: 1,
    prompt: "Galeria z portfolio: dziewięć zdjęć w **trzech równych kolumnach**, z odstępem 12px. Uzupełnij luki.",
    code: `.galeria {
  display: [[0]];
  grid-template-columns: repeat([[1]], 1fr);
  [[2]]: 12px;
}`,
    gaps: [
      { accept: ["grid"], options: ["grid", "flex", "block", "table"], why: "`grid-template-columns` działa tylko w kontenerze `display: grid`." },
      { accept: ["3"], options: ["3", "9", "1", "12"], why: "`repeat(3, 1fr)` to trzy kolumny po jednej równej części. Rzędy dobiorą się same." },
      { accept: ["gap"], options: ["gap", "margin", "padding", "space"], why: "`gap` działa w gridzie tak samo jak we flexie: odstęp tylko między komórkami." },
    ],
    explain: "Grid układa wiersze i kolumny naraz. `1fr` (fraction, część) to jedna równa część wolnego miejsca, więc `repeat(3, 1fr)` daje trzy równe kolumny.",
    concepts: ["grid"],
    slide: { deck, index: 32 },
    live: {
      good: {
        html: `<div class="galeria"><div>1</div><div>2</div><div>3</div><div>4</div><div>5</div><div>6</div></div>`,
        css: `.galeria { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.galeria div { padding: 16px; background: gold; }`,
      },
      goodLabel: "Sześć kafli samo układa się w dwa rzędy po trzy",
    },
  },
  {
    id: "w5-quiz-ciemny",
    world: 5,
    type: "quiz",
    difficulty: 2,
    minutes: 0.6,
    prompt: "Strona ma sama przejść na ciemne kolory, gdy telefon ma włączony tryb ciemny. Jaki warunek dopiszesz w arkuszu?",
    options: ["`@media (prefers-color-scheme: dark)`", "`@media (dark-mode: on)`", "`@media (max-width: dark)`", "`body:dark { ... }`"],
    answer: 0,
    whyWrong: {
      1: "Nie ma takiej cechy w media queries. Przeglądarka pominie cały blok.",
      2: "`max-width` przyjmuje długość, np. `600px`, a nie słowo `dark`.",
      3: "Nie ma pseudoklasy `:dark`. O trybie systemu mówi tylko media query.",
    },
    explain: "`prefers-color-scheme: dark` znaczy „użytkownik woli ciemny motyw”. Najprościej trzymać kolory w zmiennych w `:root` i w tym bloku zmieniać tylko zmienne.",
    concepts: ["tryb-ciemny"],
    slide: { deck, index: 37 },
  },

  // ---- Rewanże ------------------------------------------------------------------
  {
    id: "w5-r-wnuki",
    world: 5,
    rematch: true,
    type: "quiz",
    difficulty: 2,
    minutes: 0.5,
    prompt: "`ul.menu` ma `display: flex`. W każdym `li` jest link `a`. Co stanie w rzędzie?",
    options: ["elementy `li`", "linki `a`", "`ul` razem z linkami", "nic, flex nie działa na listach"],
    answer: 0,
    whyWrong: {
      1: "Linki to wnuki `ul`. Flex ustawia tylko bezpośrednie dzieci, czyli `li`.",
      2: "`ul` to kontener. Sam siebie nie ustawia, ustawia swoje dzieci.",
      3: "Flex działa na każdym elemencie, także na liście.",
    },
    explain: "Kontener flex układa tylko swoje **bezpośrednie** dzieci. Linki jadą razem z `li`, w których siedzą.",
    concepts: ["flex-kontener"],
    slide: { deck, index: 8 },
  },
  {
    id: "w5-r-center",
    world: 5,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Trzy przyciski w rzędzie mają stać zbite razem **na środku** paska. Co wpiszesz kontenerowi flex?",
    options: ["`justify-content: center;`", "`align-items: center;`", "`justify-content: space-around;`", "`text-align: middle;`"],
    answer: 0,
    whyWrong: {
      1: "`align-items` działa w poprzek osi, czyli w pionie. Przyciski zostaną po lewej.",
      2: "`space-around` rozrzuca je po całym pasku z zapasem wokół, a mają być zbite razem.",
      3: "Nie ma wartości `middle`. A `text-align` i tak nie rozkłada elementów flexa.",
    },
    explain: "Wzdłuż osi głównej (w rzędzie: poziomo) elementy rozkłada `justify-content`. `center` zbija je razem na środku.",
    concepts: ["flex-justify"],
    slide: { deck, index: 10 },
  },
  {
    id: "w5-r-align",
    world: 5,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "W nagłówku flex logo jest wyższe niż linki, a linki są przyklejone do góry. Co je wyrówna **w pionie** do środka?",
    options: ["`align-items: center;`", "`justify-content: center;`", "`vertical-align: center;`", "`gap: center;`"],
    answer: 0,
    whyWrong: {
      1: "W rzędzie `justify-content` działa poziomo. Zbiłbyś wszystko na środku paska.",
      2: "`vertical-align` działa w tekście i w tabelach, a nie w kontenerze flex.",
      3: "`gap` przyjmuje długość, np. `16px`. To odstęp, nie wyrównanie.",
    },
    explain: "`align-items` ustawia elementy w poprzek osi głównej. W rzędzie oznacza to pion.",
    concepts: ["flex-align"],
    slide: { deck, index: 10 },
  },
  {
    id: "w5-r-column",
    world: 5,
    rematch: true,
    type: "quiz",
    difficulty: 2,
    minutes: 0.5,
    prompt: "Kontener ma `flex-direction: column`. Która właściwość ustawi elementy **w poziomie** (np. na środku)?",
    options: ["`align-items`", "`justify-content`", "`flex-wrap`", "`gap`"],
    answer: 0,
    whyWrong: {
      1: "Po `column` oś główna biegnie w pionie, więc `justify-content` działa teraz w pionie.",
      2: "`flex-wrap` decyduje o zawijaniu do nowej linii, nie o wyrównaniu.",
      3: "`gap` to odstęp między elementami.",
    },
    explain: "`column` obraca oś główną w pion. `justify-content` idzie wtedy w pionie, a `align-items` w poprzek, czyli w poziomie.",
    concepts: ["flex-osie"],
    slide: { deck, index: 9 },
  },
  {
    id: "w5-r-gap",
    world: 5,
    rematch: true,
    type: "rebus",
    difficulty: 1,
    minutes: 0.5,
    emoji: "🧱 ↔️ 🧱 ↔️ 🧱",
    prompt: "Odstęp tylko **między** elementami flexa, bez marginesów przy brzegach. Jaka to właściwość?",
    accept: ["gap"],
    whyWrong: "To `gap`. `margin` dodałby odstęp także przy krawędziach kontenera.",
    explain: "`gap: 16px` na kontenerze robi równe przerwy między dziećmi. Działa we flexie i w gridzie.",
    concepts: ["flex-gap"],
    slide: { deck, index: 15 },
  },
  {
    id: "w5-r-wrap",
    world: 5,
    rematch: true,
    type: "quiz",
    difficulty: 2,
    minutes: 0.5,
    prompt: "Sześć kart we flexie na wąskim oknie robi się chudych jak patyczki. Co pozwoli im przeskoczyć do nowej linii?",
    options: ["`flex-wrap: wrap;`", "`flex-direction: row;`", "`justify-content: space-between;`", "`flex: 1;`"],
    answer: 0,
    whyWrong: {
      1: "`row` to domyślny kierunek. Karty zostaną w jednym rzędzie.",
      2: "Rozsunie karty, ale nadal w jednym rzędzie.",
      3: "`flex: 1` dzieli miejsce po równo, ale nie zawija rzędu.",
    },
    explain: "Domyślnie flex wciska wszystko w jeden rząd. `flex-wrap: wrap` pozwala zawinąć elementy do nowej linii, najlepiej razem z minimalną szerokością karty.",
    concepts: ["flex-gap"],
    slide: { deck, index: 16 },
  },
  {
    id: "w5-r-ctrl",
    world: 5,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Jak w Chrome zobaczyć swoją stronę w rozmiarze telefonu, bez telefonu w ręce?",
    options: ["F12, a potem ikona telefonu albo **Ctrl+Shift+M**", "Ctrl+P", "zmniejszyć czcionkę przez Ctrl i minus", "zapisać stronę jako `mobile.html`"],
    answer: 0,
    whyWrong: {
      1: "Ctrl+P to drukowanie.",
      2: "Pomniejszenie zmienia skalę, a nie szerokość ekranu telefonu. Media queries zareagują inaczej niż na telefonie.",
      3: "Nazwa pliku nic nie zmienia. Ta sama strona ma działać na każdym ekranie.",
    },
    explain: "Tryb urządzenia w narzędziach deweloperskich (Ctrl+Shift+M, na Macu Cmd+Shift+M) symuluje szerokość wybranego telefonu.",
    concepts: ["rwd"],
    slide: { deck, index: 25 },
  },
  {
    id: "w5-r-max-width",
    world: 5,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Reguły w `@media (max-width: 600px) { ... }` zadziałają w oknie o szerokości:",
    options: ["375 px", "800 px", "1200 px", "tylko na iPhonie"],
    answer: 0,
    whyWrong: {
      1: "800 to więcej niż 600. `max-width` znaczy „najwyżej”.",
      2: "1200 to monitor, za szeroki na ten warunek.",
      3: "Media query sprawdza szerokość okna, a nie markę telefonu.",
    },
    explain: "`max-width: 600px` to „okno ma najwyżej 600 px”. Telefon 375 px spełnia warunek, monitor nie.",
    concepts: ["media-query"],
    slide: { deck, index: 23 },
  },
  {
    id: "w5-r-mobile-first",
    world: 5,
    rematch: true,
    type: "quiz",
    difficulty: 2,
    minutes: 0.5,
    prompt: "Arkusz zaczyna od wersji na telefon (mobile first): jedna kolumna. Jakim warunkiem dodasz trzy kolumny na szerokim ekranie?",
    options: ["`@media (min-width: 900px)`", "`@media (max-width: 900px)`", "`@media (phone: false)`", "`@media (width: wide)`"],
    answer: 0,
    whyWrong: {
      1: "`max-width` łapie wąskie okna, czyli telefony. A wersja na telefon jest już w arkuszu.",
      2: "Nie ma takiej cechy. Media query sprawdza szerokość, nie rodzaj urządzenia.",
      3: "`width` przyjmuje długość, nie słowo `wide`.",
    },
    explain: "Mobile first: arkusz opisuje telefon, a `@media (min-width: …)` dokłada kolumny od podanej szerokości w górę.",
    concepts: ["media-query"],
    slide: { deck, index: 36 },
  },
  {
    id: "w5-r-flex-czy-grid",
    world: 5,
    rematch: true,
    type: "quiz",
    difficulty: 2,
    minutes: 0.5,
    prompt: "Galeria 12 zdjęć: równe kolumny **i** równe rzędy. Co wybierzesz?",
    options: ["grid: `grid-template-columns: repeat(4, 1fr)`", "flex z `justify-content: space-between`", "cztery osobne `div` z `float`", "tabelę `<table>`"],
    answer: 0,
    whyWrong: {
      1: "Flex układa jeden rząd albo jedną kolumnę. Rzędy galerii by się rozjeżdżały.",
      2: "`float` to stary sposób sprzed flexa i grida. Dużo kodu i dużo kłopotów.",
      3: "Tabela jest na dane w wierszach i kolumnach, nie do układu zdjęć.",
    },
    explain: "Grid układa wiersze i kolumny naraz. Flex wystarczy na jeden rząd: nawigację, pasek przycisków, hero.",
    concepts: ["grid"],
    slide: { deck, index: 33 },
  },
  {
    id: "w5-r-ciemny",
    world: 5,
    rematch: true,
    type: "cloze",
    difficulty: 2,
    minutes: 0.7,
    prompt: "Kolory w zmiennych, a w trybie ciemnym zmieniasz tylko zmienne. Uzupełnij luki.",
    code: `:root {
  --tlo: white;
  --tekst: #222;
}
@media (prefers-color-scheme: [[0]]) {
  :root {
    --tlo: #111;
    --tekst: #eee;
  }
}
body {
  background: [[1]](--tlo);
  color: var(--tekst);
}`,
    gaps: [
      { accept: ["dark"], options: ["dark", "night", "black", "on"], why: "Tryb ciemny to `prefers-color-scheme: dark`. Druga wartość to `light`." },
      { accept: ["var"], options: ["var", "get", "use", "$"], why: "Zmienną CSS odczytujesz funkcją `var(--nazwa)`." },
    ],
    explain: "Zmienne (`--nazwa`) definiujesz w `:root`, czyli na całą stronę, a czytasz przez `var()`. Media query podmienia tylko wartości zmiennych.",
    concepts: ["tryb-ciemny"],
    slide: { deck, index: 37 },
  },
];
