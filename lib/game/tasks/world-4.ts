/** Świat 4 · Pudełka (deck html-cw-5): specyficzność, box model, box-sizing, blokowe i liniowe, jednostki, karta, przycisk, kontener. */
import type { Task } from "../types";

const deck = "html-cw-5";

export const world4: Task[] = [
  {
    id: "w4-quiz-specyficznosc",
    world: 4,
    type: "quiz",
    difficulty: 1,
    minutes: 0.6,
    prompt: "Specyficzność zapisujemy jako trzy liczby: id-klasy-znaczniki. Który selektor ma **0-1-1**?",
    options: ["`a.bilet`", "`.bilet`", "`#kasa a`", "`nav a`"],
    answer: 0,
    whyWrong: {
      1: "Sama klasa, bez znacznika: 0-1-0.",
      2: "Tu jest id, więc pierwsza liczba to 1: `#kasa a` ma 1-0-1.",
      3: "Dwa znaczniki, zero klas: 0-0-2.",
    },
    explain: "Liczysz id (`#`), potem klasy (`.`, także pseudoklasy jak `:hover`), potem znaczniki. `a.bilet` to jedna klasa i jeden znacznik: 0-1-1.",
    concepts: ["specyficznosc"],
    slide: { deck, index: 6 },
    roasts: ["Liczenie do trzech, a jednak boli. Spokojnie, zaraz wejdzie."],
  },
  {
    id: "w4-duel-remis",
    world: 4,
    type: "duel",
    difficulty: 2,
    minutes: 0.7,
    prompt: "Jaki kolor dostanie nagłówek `h3` karty? **Lewa** reguła stoi w arkuszu wyżej, **prawa** niżej.",
    html: `<article class="karta">
  <h3 class="tytul">Bluza „Kod i kawa”</h3>
</article>`,
    a: ".karta h3 { color: tomato; }",
    b: "article .tytul { color: teal; }",
    answer: "b",
    whyWrong: "Policz obie: `.karta h3` to 0-1-1, `article .tytul` też 0-1-1. Remis, a przy remisie wygrywa reguła zapisana niżej, czyli prawa.",
    explain: "Gdy specyficzność jest równa, rozstrzyga kolejność: późniejsza reguła nadpisuje wcześniejszą. Stąd nazwa: kaskada.",
    concepts: ["specyficznosc"],
    slide: { deck, index: 8 },
    roasts: ["Remis to nie konflikt. CSS ma na to prostą zasadę: kto ostatni, ten lepszy."],
  },
  {
    id: "w4-match-warstwy",
    world: 4,
    type: "match",
    difficulty: 1,
    minutes: 1.2,
    prompt: "Połącz właściwość z tym, co robi z pudełkiem.",
    pairs: [
      { left: "`width`", right: "szerokość samej treści (przy domyślnym `content-box`)" },
      { left: "`padding`", right: "odstęp wewnętrzny, między treścią a ramką" },
      { left: "`border`", right: "ramka wokół paddingu" },
      { left: "`margin`", right: "odstęp zewnętrzny, odsuwa pudełko od sąsiadów" },
      { left: "`outline`", right: "obrys, który niczego nie przesuwa ani nie poszerza" },
    ],
    explain: "Od środka: treść, `padding`, `border`, `margin`. `outline` nie jest warstwą pudełka: rysuje się na wierzchu i nie zmienia rozmiarów, dlatego nadaje się do podglądu.",
    concepts: ["box-model", "podglad-pudelek"],
    slide: { deck, index: 13 },
    live: {
      good: {
        html: `<div class="obok">sąsiad</div>
<div class="pudelko">treść</div>`,
        css: `.obok { background: gold; }
.pudelko {
  padding: 20px;
  border: 6px solid teal;
  margin: 20px;
  background: lightblue;
}`,
      },
      goodLabel: "Niebieskie tło sięga do ramki (padding), a margin odsuwa od żółtego sąsiada",
    },
  },
  {
    id: "w4-code-pudelko",
    world: 4,
    type: "code",
    variant: "fix",
    difficulty: 2,
    minutes: 2.5,
    edit: "css",
    prompt: "Pudełko ma mieć **razem z paddingiem i ramką** dokładnie tyle co żółta miarka: 300 px. Teraz wystaje. Napraw to regułą `*` na górze arkusza, nie ruszając paddingu ani ramki. Na koniec odsuń pudełko od miarki: `margin-top: 40px`.",
    starter: {
      html: `<div class="miarka">300 px</div>
<div class="pudelko">Kawa z lokalnej palarni.</div>`,
      css: `/* Miarka ma dokładnie 300 px. Nie ruszaj jej. */
.miarka {
  width: 300px;
  background: rgb(244, 185, 66);
}

.pudelko {
  width: 300px;
  padding: 24px;
  border: 4px solid rgb(31, 111, 92);
}`,
    },
    solution: {
      html: `<div class="miarka">300 px</div>
<div class="pudelko">Kawa z lokalnej palarni.</div>`,
      css: `* {
  box-sizing: border-box;
}

/* Miarka ma dokładnie 300 px. Nie ruszaj jej. */
.miarka {
  width: 300px;
  background: rgb(244, 185, 66);
}

.pudelko {
  width: 300px;
  padding: 24px;
  border: 4px solid rgb(31, 111, 92);
  margin-top: 40px;
}`,
    },
    rules: [
      { id: "star", kind: "source", in: "css", pattern: "\\*\\s*(?:,[^{}]*)?\\{[^}]*box-sizing\\s*:\\s*border-box", fail: "Nie widzę reguły `* { box-sizing: border-box; }`. Ma być z gwiazdką, żeby działała na każde pudełko." },
      { id: "sizing", kind: "style", sel: ".pudelko", prop: "box-sizing", equals: "border-box", fail: "Pudełko ma `box-sizing: {actual}`. Przy `border-box` width liczy się razem z paddingiem i ramką." },
      { id: "width", kind: "layout", a: ".pudelko", b: ".miarka", relation: "sameWidth", fail: "Pudełko i miarka mają różną szerokość. Przy `content-box` pudełko ma 300 + 2 × 24 + 2 × 4 = 356 px." },
      { id: "padding", kind: "style", sel: ".pudelko", prop: "padding-left", equals: "24px", fail: "Padding zmienił się na {actual}. Ma zostać 24px: naprawiamy liczenie, nie treść." },
      { id: "border", kind: "style", sel: ".pudelko", prop: "border-left-width", equals: "4px", fail: "Ramka ma {actual}, a ma zostać 4px." },
      { id: "margin", kind: "style", sel: ".pudelko", prop: "margin-top", equals: "40px", fail: "Margines nad pudełkiem to {actual}, a powinno być 40px." },
    ],
    hints: [
      "`box-sizing: border-box` sprawia, że `width` oznacza całe pudełko razem z paddingiem i ramką.",
      "* {\n  box-sizing: ___;\n}\n\n.pudelko {\n  ...\n  margin-top: ___;\n}",
    ],
    explain: "Domyślnie (`content-box`) `width` to sama treść, więc pudełko ma 300 + 48 + 8 = 356 px. Z `border-box` padding i ramka mieszczą się w 300 px, a treść dostaje to, co zostanie.",
    concepts: ["box-sizing", "box-model"],
    slide: { deck, index: 14 },
    roasts: ["Pudełko na 300 px, które ma 356 px. Jak walizka „podręczna” na lotnisku."],
  },
  {
    id: "w4-num-content-box",
    world: 4,
    type: "numeric",
    difficulty: 2,
    minutes: 0.8,
    prompt: "Domyślny `box-sizing: content-box`. Pudełko ma `width: 250px; padding: 15px; border: 3px solid; margin: 10px;`. Ile pikseli szerokości zajmuje **razem z ramką, ale bez marginesu**?",
    answer: 286,
    unit: "px",
    whyWrong: {
      250: "To sama treść. Przy `content-box` padding i ramka są doliczane do `width`.",
      268: "Padding i ramka są z lewej **i** z prawej. Liczysz 2 × 15 i 2 × 3, a nie po razie.",
      271: "Padding jest po obu stronach: 2 × 15 = 30, nie 15.",
      280: "Zapomniana ramka. Ona też ma grubość: dolicz 2 × 3 px.",
      283: "Ramka jest z obu stron: 2 × 3 = 6, nie 3.",
      306: "Doliczony margines, a pytanie jest bez niego. Margines to odstęp od sąsiadów, nie część pudełka z ramką.",
    },
    fallbackWhy: "Licz od środka: 250 (treść) + 2 × 15 (padding) + 2 × 3 (ramka) = 286 px.",
    explain: "Przy `content-box` szerokość z ramką to `width` + padding z obu stron + ramka z obu stron: 250 + 30 + 6 = 286 px. Margines dochodzi dopiero na zewnątrz.",
    concepts: ["box-sizing", "box-model"],
    slide: { deck, index: 14 },
    roasts: ["Kalkulator w telefonie wolno mieć. Tylko pamiętaj, że pudełko ma dwa boki. 💀"],
  },
  {
    id: "w4-swipe-pudelka",
    world: 4,
    type: "swipe",
    difficulty: 2,
    minutes: 1.4,
    seconds: 60,
    prompt: "Fakt czy fejk? Przesuń w prawo, jeśli prawda, w lewo, jeśli fejk.",
    statements: [
      { text: "`div` i `p` zaczynają się od nowej linii i zajmują całą dostępną szerokość.", fact: true, why: "To elementy blokowe. Stoją jeden pod drugim." },
      { text: "`span` w środku akapitu przenosi tekst do nowej linii.", fact: false, why: "`span` jest liniowy: płynie w tekście i zajmuje tyle, ile ma treści." },
      { text: "Na zwykłym `span` czy `a` właściwość `width` nic nie zmienia.", fact: true, why: "Elementy liniowe ignorują `width` i `height`. Pomaga `display: inline-block`." },
      { text: "`display: inline-block` zostawia element w linii, ale pozwala mu dać szerokość i padding jak blokowi.", fact: true, why: "Dlatego tak robimy przyciski z linków." },
      { text: "Domyślnie `1rem` to 16px.", fact: true, why: "rem (root em) to wielokrotność rozmiaru tekstu całej strony, a ten domyślnie ma 16 px." },
      { text: "`width: 50%` to zawsze połowa szerokości okna.", fact: false, why: "Procent liczy się od rodzica. W karcie na 300 px to 150 px." },
      { text: "Kolor w atrybucie `style` przegrywa z selektorem `#id` w arkuszu.", fact: false, why: "Odwrotnie: `style` w znaczniku wygrywa z każdym selektorem z arkusza." },
      { text: "Zakładka **Computed** w narzędziach deweloperskich rysuje pudełko z liczbami marginesu, ramki i paddingu.", fact: true, why: "Zbadaj element → Computed. Tam widać, ile naprawdę ma każde pudełko." },
    ],
    explain: "Bloki stoją pod sobą, elementy liniowe płyną w tekście, a `inline-block` łączy jedno z drugim. `%` liczy się od rodzica, `rem` od rozmiaru tekstu strony.",
    concepts: ["blok-linia", "jednostki", "specyficznosc", "podglad-pudelek"],
    slide: { deck, index: 17 },
  },
  {
    id: "w4-duel-znaczniki",
    world: 4,
    type: "duel",
    difficulty: 2,
    minutes: 0.7,
    prompt: "Jaki kolor dostanie gwiazda festiwalu? **Prawa** reguła stoi w arkuszu niżej.",
    html: `<main>
  <ul class="lineup">
    <li class="gwiazda">Kwadratowe Koło</li>
  </ul>
</main>`,
    a: ".gwiazda { color: gold; }",
    b: "body main ul li { color: gray; }",
    answer: "a",
    whyWrong: "`body main ul li` to 0-0-4: cztery znaczniki, zero klas. `.gwiazda` to 0-1-0. Porównujesz od lewej, a jedna klasa wygrywa z każdą liczbą znaczników. Kolejność w pliku liczy się dopiero przy remisie.",
    explain: "Długość selektora nic nie daje. Liczy się, czy ma id, potem klasy, a dopiero na końcu znaczniki.",
    concepts: ["specyficznosc"],
    slide: { deck, index: 7 },
    roasts: ["Cztery znaczniki weszły na scenę. Jedna klasa i tak zgarnęła oklaski."],
  },
  {
    id: "w4-code-karta",
    world: 4,
    type: "code",
    variant: "mimic",
    difficulty: 3,
    minutes: 2.8,
    edit: "css",
    showTarget: true,
    prompt: "Odwzoruj kartę z celu. Karta ma `padding` 24px, ramkę 1px w kolorze `#ddd`, rogi zaokrąglone na 16px, delikatny cień (`rgb(0 0 0 / 0.15)`) i tło z gradientem od białego do kremowego `#f6f3ee`.",
    starter: {
      html: `<article class="karta">
  <h3>Bluza „Kod i kawa”</h3>
  <p>Ciepła, miękka, z kapturem.</p>
  <span class="cena">149 zł</span>
</article>`,
      css: `* {
  box-sizing: border-box;
}

body {
  font-family: sans-serif;
  padding: 16px;
}

.karta {
  width: 280px;
}

.cena {
  font-weight: 700;
}`,
    },
    solution: {
      html: `<article class="karta">
  <h3>Bluza „Kod i kawa”</h3>
  <p>Ciepła, miękka, z kapturem.</p>
  <span class="cena">149 zł</span>
</article>`,
      css: `* {
  box-sizing: border-box;
}

body {
  font-family: sans-serif;
  padding: 16px;
}

.karta {
  width: 280px;
  padding: 24px;
  border: 1px solid #ddd;
  border-radius: 16px;
  box-shadow: 0 4px 12px rgb(0 0 0 / 0.15);
  background: linear-gradient(white, #f6f3ee);
}

.cena {
  font-weight: 700;
}`,
    },
    rules: [
      { id: "padding", kind: "style", sel: ".karta", prop: "padding-top", equals: "24px", fail: "Padding karty to {actual}. Na celu treść jest odsunięta od ramki o 24px." },
      { id: "padding-x", kind: "style", sel: ".karta", prop: "padding-left", equals: "24px", fail: "Padding z boku to {actual}, a powinno być 24px." },
      { id: "border", kind: "style", sel: ".karta", prop: "border-left-width", equals: "1px", fail: "Ramka ma grubość {actual}. Na celu jest cienka: 1px." },
      { id: "border-color", kind: "style", sel: ".karta", prop: "border-top-color", equals: "rgb(221, 221, 221)", fail: "Ramka ma kolor {actual}, a ma być `#ddd`." },
      { id: "radius", kind: "style", sel: ".karta", prop: "border-top-left-radius", equals: "16px", fail: "Zaokrąglenie rogów to {actual}. Na celu: 16px." },
      { id: "shadow", kind: "style", sel: ".karta", prop: "box-shadow", not: "none", fail: "Karta nie ma cienia. Dodaj `box-shadow`." },
      { id: "gradient", kind: "style", sel: ".karta", prop: "background-image", not: "none", fail: "Tło karty jest jednolite. Na celu jest gradient: `linear-gradient(...)`." },
    ],
    hints: [
      "Potrzebujesz pięciu właściwości: `padding`, `border`, `border-radius`, `box-shadow` i `background` z `linear-gradient`.",
      ".karta {\n  width: 280px;\n  padding: ___;\n  border: 1px solid ___;\n  border-radius: ___;\n  box-shadow: 0 4px 12px rgb(0 0 0 / ___);\n  background: linear-gradient(___, ___);\n}",
    ],
    explain: "Karta to zwykłe pudełko: padding odsuwa treść, ramka i zaokrąglenie dają kształt, a cień ją unosi. W `rgb(0 0 0 / 0.15)` czwarta liczba to przezroczystość: 15% czerni.",
    concepts: ["karta"],
    slide: { deck, index: 19 },
    roasts: ["Bez cienia i zaokrągleń to nie karta, tylko arkusz kalkulacyjny."],
  },
  {
    id: "w4-cloze-jednostki",
    world: 4,
    type: "cloze",
    difficulty: 2,
    minutes: 1,
    prompt: "Dobierz jednostki. Komentarze mówią, co ma wyjść.",
    code: `.karta img {
  width: 100[[0]];   /* cała szerokość karty, jakakolwiek by była */
}
h2 {
  font-size: 2[[1]];   /* 2 × rozmiar tekstu strony, czyli 32px */
}
.karta {
  border: 1[[2]] solid #ddd;   /* zawsze cienka, stała kreska */
}`,
    gaps: [
      { accept: ["%"], options: ["%", "px", "rem", "em"], why: "`%` to część szerokości rodzica. `100%` dopasuje obraz do każdej karty." },
      { accept: ["rem"], options: ["rem", "px", "%", "pt"], why: "`rem` (root em) to wielokrotność rozmiaru tekstu strony. Domyślnie 16px, więc `2rem` = 32px. I urośnie, gdy ktoś powiększy tekst." },
      { accept: ["px"], options: ["px", "rem", "%", "em"], why: "Ramka ma być stała, więc piksele. Ramka w procentach nie istnieje." },
    ],
    explain: "Do ramek i cieni `px`, do szerokości `%`, do tekstu i odstępów `rem`. Te trzy wystarczą na cały projekt.",
    concepts: ["jednostki"],
    slide: { deck, index: 18 },
  },
  {
    id: "w4-hotspot-karta",
    world: 4,
    type: "hotspot",
    difficulty: 2,
    minutes: 1.4,
    prompt: "Audyt karty z kawiarni. Kliknij **3 elementy**, które psują wygląd karty, i wciśnij „Sprawdź”.",
    page: {
      html: `<article class="karta">
  <span class="nowosc" data-hs="nowosc">Nowość</span>
  <img data-hs="obraz" src="img/kawa.jpg" alt="Filiżanka kawy widziana z góry">
  <h3 data-hs="tytul">Flat white</h3>
  <p class="opis" data-hs="opis">Podwójne espresso i aksamitne mleko.</p>
  <p class="cena" data-hs="cena">14 zł</p>
  <a class="przycisk" data-hs="przycisk" href="menu.html">Zamów</a>
</article>`,
      css: `* { box-sizing: border-box; }
body { font-family: sans-serif; padding: 12px 24px; }
.karta {
  width: 240px;
  padding: 16px;
  border: 1px solid #ddd;
  border-radius: 16px;
  box-shadow: 0 4px 12px rgb(0 0 0 / 0.15);
}
.nowosc {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 999px;
  background: gold;
  font-size: 12px;
}
.karta img {
  width: 340px;
  height: 150px;
  object-fit: cover;
}
h3 { margin: 8px 0 4px; }
.opis {
  margin: 0;
  padding: 0;
  border: 2px solid #c8553d;
  background: #f6f3ee;
}
.cena { margin: 8px 0; font-weight: 700; }
.przycisk { color: teal; }`,
    },
    spots: {
      obraz: "Obraz ma stałe `width: 340px` w karcie na 240px, więc wystaje poza ramkę. Na karcie: `width: 100%`.",
      opis: "Opis ma ramkę i tło, ale `padding: 0`, więc tekst dotyka ramki. Wystarczy np. `padding: 8px`.",
      przycisk: "„Zamów” to goły, podkreślony link, a ma być przyciskiem: `display: inline-block`, `padding`, tło i `text-decoration: none`.",
    },
    decoys: {
      nowosc: "Plakietka jest w porządku: `inline-block`, padding i mocno zaokrąglone rogi.",
      tytul: "Nagłówek jest OK. Ma mały margines i stoi w karcie.",
      cena: "Cena jest pogrubiona i ma odstęp. Nic tu nie wystaje.",
    },
    explain: "Typowe grzechy karty: obraz bez `width: 100%`, ramka bez paddingu i link, który tylko udaje przycisk.",
    concepts: ["karta", "przycisk", "box-model"],
    slide: { deck, index: 21 },
    roasts: ["Kawa się wylała poza filiżankę. I poza kartę."],
  },
  {
    id: "w4-code-przycisk",
    world: 4,
    type: "code",
    variant: "fix",
    difficulty: 2,
    minutes: 2.5,
    edit: "css",
    prompt: "Link „Zapisz się” ma wyglądać i reagować jak przycisk: `display: inline-block`, `padding: 12px 24px`, bez podkreślenia. Po najechaniu myszą ma zmienić tło (reguła `.przycisk:hover`), płynnie dzięki `transition`.",
    starter: {
      html: `<article class="karta">
  <h3>Warsztaty z latte art</h3>
  <p>Sobota, 10:00. Zostały 4 miejsca.</p>
  <a class="przycisk" href="zapisy.html">Zapisz się</a>
</article>`,
      css: `body {
  font-family: sans-serif;
}

.karta {
  max-width: 320px;
  padding: 24px;
  border: 1px solid rgb(221, 221, 221);
  border-radius: 16px;
}

.przycisk {
  background: rgb(31, 111, 92);
  color: rgb(255, 255, 255);
}`,
    },
    solution: {
      html: `<article class="karta">
  <h3>Warsztaty z latte art</h3>
  <p>Sobota, 10:00. Zostały 4 miejsca.</p>
  <a class="przycisk" href="zapisy.html">Zapisz się</a>
</article>`,
      css: `body {
  font-family: sans-serif;
}

.karta {
  max-width: 320px;
  padding: 24px;
  border: 1px solid rgb(221, 221, 221);
  border-radius: 16px;
}

.przycisk {
  display: inline-block;
  padding: 12px 24px;
  border-radius: 8px;
  background: rgb(31, 111, 92);
  color: rgb(255, 255, 255);
  text-decoration: none;
  transition: background 0.2s;
}

.przycisk:hover {
  background: rgb(31, 58, 95);
}`,
    },
    rules: [
      { id: "display", kind: "style", sel: ".przycisk", prop: "display", equals: "inline-block", fail: "Przycisk ma `display: {actual}`. Liniowy link nie przyjmie porządnie paddingu: daj `inline-block`." },
      { id: "padding-y", kind: "style", sel: ".przycisk", prop: "padding-top", equals: "12px", fail: "Padding w pionie to {actual}, a ma być 12px." },
      { id: "padding-x", kind: "style", sel: ".przycisk", prop: "padding-left", equals: "24px", fail: "Padding w poziomie to {actual}, a ma być 24px." },
      { id: "underline", kind: "style", sel: ".przycisk", prop: "text-decoration-line", equals: "none", fail: "Link nadal jest podkreślony ({actual}). Dodaj `text-decoration: none`." },
      { id: "hover", kind: "source", in: "css", pattern: "(?:\\.przycisk[^\\s{},]*|&):hover\\b[^{}]*\\{[^{}]*background[\\w-]*\\s*:(?!\\s*(?:rgba?\\(\\s*31[\\s,]+111[\\s,]+92|#1f6f5c))", fail: "Brakuje reguły `.przycisk:hover` z innym tłem." },
      { id: "transition", kind: "style", sel: ".przycisk", prop: "transition-duration", not: "0s", fail: "Zmiana koloru jest skokowa. Dodaj w regule `.przycisk` płynne przejście z czasem, np. `transition: background 0.2s;`." },
    ],
    hints: [
      "Cztery rzeczy w `.przycisk` (`display`, `padding`, `text-decoration`, `transition`) i osobna reguła `.przycisk:hover`.",
      ".przycisk {\n  display: ___;\n  padding: 12px 24px;\n  text-decoration: ___;\n  transition: background 0.2s;\n  ...\n}\n\n.przycisk:___ {\n  background: ___;\n}",
    ],
    explain: "`inline-block` pozwala linkowi przyjąć padding jak blok i zostać w linii. `:hover` to styl po najechaniu myszą, a `transition` zamienia skok koloru w płynne przejście.",
    concepts: ["przycisk", "blok-linia"],
    slide: { deck, index: 23 },
    roasts: ["Podkreślony link udający przycisk. Jak garnitur do klapek."],
  },
  {
    id: "w4-spot-kontener",
    world: 4,
    type: "spot",
    difficulty: 2,
    minutes: 1.2,
    prompt: "W tym arkuszu są **3 błędy**. Kliknij linie, w których są.",
    lines: [
      "* { box-sizing: border-box; }",
      ".kontener {",
      "  max-width: 900px;",
      "  margin: auto 0;",
      "  padding: 0 16px;",
      "}",
      ".karta {",
      "  border-radius: 16;",
      "  box-shadow: 0 4px 12px rgb(0 0 0 / 0.15);",
      "  padding: 24 px;",
      "}",
    ],
    bugs: {
      3: "Odwrotna kolejność. Pierwsza wartość to góra i dół, druga lewo i prawo. Na środek: `margin: 0 auto`.",
      7: "Liczba bez jednostki. Przeglądarka odrzuci całą deklarację: `border-radius: 16px`.",
      9: "Spacja między liczbą a jednostką psuje wartość. Ma być `24px`, razem.",
    },
    explain: "Kontener to `max-width` i `margin: 0 auto`: wolne miejsce po bokach dzieli się po równo. Długości zawsze z jednostką, pisaną bez spacji (wyjątek to samo `0`).",
    concepts: ["kontener", "karta", "jednostki"],
    slide: { deck, index: 25 },
    roasts: ["Przeglądarka nie zgłasza błędu. Po cichu wyrzuca regułę i patrzy, jak się męczysz."],
  },
  {
    id: "w4-quiz-outline",
    world: 4,
    type: "quiz",
    difficulty: 1,
    minutes: 0.6,
    prompt: "Chcesz na chwilę zobaczyć obrys **każdego** pudełka na stronie, ale tak, żeby nic się nie przesunęło. Którą regułę dopiszesz?",
    options: ["`* { outline: 2px solid red; }`", "`* { border: 2px solid red; }`", "`body { outline: 2px solid red; }`", "`all { outline: 2px solid red; }`"],
    answer: 0,
    whyWrong: {
      1: "Ramka dolicza się do rozmiaru pudełka, więc układ się rozjedzie. `outline` niczego nie poszerza.",
      2: "Obrysujesz tylko `body`, czyli jedno pudełko. Na wszystkie działa `*`.",
      3: "Nie ma znacznika `all`. Selektor „wszystko” to gwiazdka `*`.",
    },
    explain: "`*` wybiera każdy element, a `outline` rysuje obrys na wierzchu, bez wpływu na wymiary. Po obejrzeniu regułę usuwasz.",
    concepts: ["podglad-pudelek"],
    slide: { deck, index: 12 },
    live: {
      good: {
        html: "<h1>Kawiarnia BREW</h1>\n<p>Kawa z <strong>lokalnej</strong> palarni.</p>",
        css: "* { outline: 2px solid tomato; }",
      },
      goodLabel: "Każdy element ma czerwony obrys, nawet `strong` w zdaniu",
    },
  },
  {
    id: "w4-rebus-padding",
    world: 4,
    type: "rebus",
    difficulty: 1,
    minutes: 0.5,
    emoji: "📦 🛋️ 📝",
    prompt: "Miękka poduszka w pudełku, między treścią a ramką. Jaka to właściwość?",
    accept: ["padding"],
    whyWrong: "To `padding`: odstęp wewnętrzny. `margin` jest na zewnątrz ramki i odsuwa pudełko od sąsiadów.",
    explain: "`padding` powiększa pudełko od środka, a tło sięga aż do ramki. `margin` jest zawsze przezroczysty.",
    concepts: ["box-model"],
    slide: { deck, index: 13 },
  },

  // ---- Rewanże ------------------------------------------------------------------
  {
    id: "w4-r-id",
    world: 4,
    rematch: true,
    type: "duel",
    difficulty: 2,
    minutes: 0.6,
    prompt: "Jaki kolor dostanie link „Jak dojechać”? **Lewa** reguła stoi w arkuszu niżej.",
    html: `<section id="kontakt">
  <a class="mapa link" href="mapa.html">Jak dojechać</a>
</section>`,
    a: "section a.mapa.link { color: navy; }",
    b: "#kontakt a { color: teal; }",
    answer: "b",
    whyWrong: "`section a.mapa.link` to 0-2-2, a `#kontakt a` to 1-0-1. Pierwsza liczba rozstrzyga: jedno id wygrywa z każdą liczbą klas.",
    explain: "Porównujesz od lewej jak numery wersji: najpierw id, potem klasy, potem znaczniki.",
    concepts: ["specyficznosc"],
    slide: { deck, index: 9 },
  },
  {
    id: "w4-r-inline",
    world: 4,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "W arkuszu `#cena { color: green; }`, a w HTML `<p id=\"cena\" style=\"color: red\">`. Jaki kolor ma cena?",
    options: ["czerwony", "zielony", "zależy od kolejności w pliku", "brązowy, kolory się mieszają"],
    answer: 0,
    whyWrong: {
      1: "Id jest mocne, ale styl wpisany w atrybut `style` bije każdy selektor z arkusza.",
      2: "Kolejność rozstrzyga tylko remis. Tu remisu nie ma: `style` w znaczniku wygrywa.",
      3: "CSS nie miesza kolorów. Wygrywa jedna deklaracja.",
    },
    explain: "Atrybut `style` jest silniejszy niż każdy selektor w arkuszu. Dlatego go unikamy: potem trudno go nadpisać.",
    concepts: ["specyficznosc"],
    slide: { deck, index: 10 },
  },
  {
    id: "w4-r-margin",
    world: 4,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Dwie karty stoją jedna pod drugą i się dotykają. Którą właściwością je od siebie odsuniesz?",
    options: ["`margin`", "`padding`", "`border`", "`outline`"],
    answer: 0,
    whyWrong: {
      1: "`padding` powiększa kartę od środka. Ramki nadal by się dotykały.",
      2: "Ramka to kreska wokół pudełka, nie odstęp.",
      3: "`outline` to tylko obrys na wierzchu. Niczego nie przesuwa.",
    },
    explain: "`margin` to odstęp zewnętrzny: odsuwa pudełko od sąsiadów. `padding` to odstęp wewnętrzny, między treścią a ramką.",
    concepts: ["box-model"],
    slide: { deck, index: 13 },
  },
  {
    id: "w4-r-border-box",
    world: 4,
    rematch: true,
    type: "numeric",
    difficulty: 2,
    minutes: 0.7,
    prompt: "`box-sizing: border-box; width: 300px; padding: 20px; border: 2px solid;`. Ile pikseli szerokości zostaje na samą **treść**?",
    answer: 256,
    unit: "px",
    whyWrong: {
      300: "Przy `border-box` 300 px to całe pudełko. Treść dostaje to, co zostanie po paddingu i ramce.",
      260: "Odjęty padding, ale nie ramka: jeszcze 2 × 2 px.",
      276: "Padding jest po obu stronach: 2 × 20 = 40.",
      258: "Ramka jest po obu stronach: 2 × 2 = 4.",
      344: "To wynik dla `content-box` (z doliczaniem). Tu jest `border-box`, więc odejmujesz.",
    },
    fallbackWhy: "300 − 2 × 20 (padding) − 2 × 2 (ramka) = 256 px.",
    explain: "Z `border-box` padding i ramka mieszczą się w `width`, więc treść dostaje 300 − 40 − 4 = 256 px.",
    concepts: ["box-sizing"],
    slide: { deck, index: 14 },
  },
  {
    id: "w4-r-computed",
    world: 4,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Gdzie w narzędziach deweloperskich zobaczysz rysunek pudełka z liczbami: margin, border, padding i wymiary treści?",
    options: ["Zbadaj element → zakładka **Computed**", "zakładka **Console**", "zakładka **Network**", "menu Widok → Powiększ"],
    answer: 0,
    whyWrong: {
      1: "Konsola pokazuje komunikaty i błędy JavaScriptu, nie wymiary.",
      2: "Network pokazuje, jakie pliki ściągnęła strona.",
      3: "Powiększenie zmienia skalę strony, ale nie pokaże żadnych liczb.",
    },
    explain: "W **Computed** widać wyliczone wartości stylów i rysunek pudełka. Najedź na warstwę, a przeglądarka podświetli ją na stronie.",
    concepts: ["podglad-pudelek"],
    slide: { deck, index: 15 },
  },
  {
    id: "w4-r-span",
    world: 4,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Który element domyślnie płynie w tekście i **nie** zaczyna nowej linii?",
    options: ["`strong`", "`div`", "`p`", "`article`"],
    answer: 0,
    whyWrong: {
      1: "`div` to blok: nowa linia i cała szerokość.",
      2: "Akapit to blok. Każdy `p` zaczyna się od nowej linii.",
      3: "`article` to blok, np. cała karta produktu.",
    },
    explain: "Liniowe są m.in. `span`, `a`, `strong`, `em`, `img`. Blokowe to m.in. `div`, `p`, `h1`, `ul`, `article`.",
    concepts: ["blok-linia"],
    slide: { deck, index: 17 },
  },
  {
    id: "w4-r-rem",
    world: 4,
    rematch: true,
    type: "numeric",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Rozmiar tekstu strony jest domyślny. Ile pikseli to `1.5rem`?",
    answer: 24,
    unit: "px",
    whyWrong: {
      1.5: "To wartość w rem, a pytanie jest o piksele. Pomnóż przez 16.",
      15: "1rem to domyślnie 16px, nie 10px.",
      16: "16px to 1rem. Tu jest półtora.",
    },
    fallbackWhy: "1rem = 16px, więc 1,5 × 16 = 24 px.",
    explain: "rem (root em) to wielokrotność rozmiaru tekstu strony. Domyślnie 16px, więc `1.5rem` = 24px.",
    concepts: ["jednostki"],
    slide: { deck, index: 18 },
  },
  {
    id: "w4-r-gradient",
    world: 4,
    rematch: true,
    type: "rebus",
    difficulty: 2,
    minutes: 0.5,
    emoji: "🟦 ➡️ 🟪",
    prompt: "Tło, które płynnie przechodzi z jednego koloru w drugi. Jaka funkcja CSS? Wpisz samą nazwę, bez nawiasów.",
    accept: ["linear-gradient"],
    whyWrong: "To `linear-gradient`, np. `background: linear-gradient(teal, navy);`.",
    explain: "`linear-gradient` wpisujesz w `background`. Bez kierunku idzie od góry do dołu.",
    concepts: ["karta"],
    slide: { deck, index: 20 },
  },
  {
    id: "w4-r-hover",
    world: 4,
    rematch: true,
    type: "cloze",
    difficulty: 1,
    minutes: 0.6,
    prompt: "Uzupełnij luki: przycisk bez podkreślenia, który zmienia kolor po najechaniu myszą.",
    code: `.przycisk {
  text-decoration: [[0]];
}
.przycisk:[[1]] {
  background: navy;
}`,
    gaps: [
      { accept: ["none"], options: ["none", "hidden", "0", "off"], why: "`text-decoration: none` usuwa podkreślenie linku." },
      { accept: ["hover"], options: ["hover", "mouse", "click", "over"], why: "`:hover` to pseudoklasa „kursor jest nad elementem”." },
    ],
    explain: "`:hover` działa, gdy kursor jest nad elementem. Podkreślenie linku zdejmujesz przez `text-decoration: none`.",
    concepts: ["przycisk"],
    slide: { deck, index: 23 },
  },
  {
    id: "w4-r-auto",
    world: 4,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Kontener ma `max-width: 900px`. Co dopisać, żeby na szerokim monitorze stał na środku okna?",
    options: ["`margin: 0 auto;`", "`text-align: center;`", "`padding: auto;`", "`align: center;`"],
    answer: 0,
    whyWrong: {
      1: "Wyśrodkuje tekst w środku kontenera, ale sam kontener zostanie przy lewej krawędzi.",
      2: "Padding nie przyjmuje `auto`. To nieprawidłowa wartość.",
      3: "Nie ma takiej właściwości w CSS.",
    },
    explain: "`auto` po bokach dzieli wolne miejsce po równo, a `0` to margines u góry i na dole.",
    concepts: ["kontener"],
    slide: { deck, index: 25 },
  },
];
