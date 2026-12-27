/** Świat 6 · Dla ludzi i Google (deck html-w-3): drzewo DOM, head, semantyka, nagłówki, linki, obrazy, dostępność, XHTML. */
import type { Task } from "../types";

const deck = "html-w-3";

export const world6: Task[] = [
  {
    id: "w6-odbiorcy",
    world: 6,
    type: "quiz",
    difficulty: 1,
    minutes: 0.6,
    prompt: "Twoją stronę czytają trzej odbiorcy: człowiek, wyszukiwarka i czytnik ekranu. Kto z nich **widzi** jej wygląd?",
    options: ["tylko człowiek", "wszyscy trzej", "człowiek i wyszukiwarka", "człowiek i czytnik ekranu"],
    answer: 0,
    whyWrong: {
      1: "Czytnik ekranu czyta kod, a nie obraz na ekranie. Wyszukiwarka też opiera się na tekście i znacznikach.",
      2: "Wyszukiwarka to program. Google potrafi wczytać stronę jak przeglądarka, ale o czym ona jest, wnioskuje z tekstu i znaczników, a nie z urody.",
      3: "Czytnik ekranu zamienia kod na mowę dla osób niewidomych. Słyszy strukturę, a nie wygląd.",
    },
    explain: "Czytnik ekranu nie widzi wyglądu wcale, a wyszukiwarka rozumie stronę z tekstu i znaczników. Dla nich ważne jest to, jakich znaczników użyłeś.",
    concepts: ["semantyka"],
    slide: { deck, index: 3 },
    roasts: ["Google nie doceni Twojego gradientu. Sorry."],
  },
  {
    id: "w6-match-rodzina",
    world: 6,
    type: "match",
    difficulty: 2,
    minutes: 1.1,
    prompt:
      "Kod: `<main><article><h2>Bluza Mgła</h2><p>Cena: <strong>199 zł</strong></p></article></main>`. Połącz parę elementów z tym, kim jeden jest dla drugiego w drzewie.",
    pairs: [
      { left: "`article` dla `h2`", right: "rodzic" },
      { left: "`h2` dla `article`", right: "dziecko" },
      { left: "`h2` i `p`", right: "rodzeństwo" },
      { left: "`main` dla `strong`", right: "przodek" },
      { left: "`strong` dla `article`", right: "potomek" },
    ],
    explain:
      "Rodzic i dziecko to sąsiednie piętra drzewa, rodzeństwo ma wspólnego rodzica, a przodek i potomek mogą być dowolnie daleko w górę lub w dół. To drzewo nazywa się DOM (Document Object Model).",
    concepts: ["dom"],
    slide: { deck, index: 6 },
    live: {
      good: {
        html: "<main>\n  <article>\n    <h2>Bluza Mgła</h2>\n    <p>Cena: <strong>199 zł</strong></p>\n  </article>\n</main>",
      },
      goodLabel: "Ten kod w przeglądarce (drzewo zobaczysz w „Zbadaj”)",
    },
  },
  {
    id: "w6-cloze-head",
    world: 6,
    type: "cloze",
    difficulty: 2,
    minutes: 1,
    prompt: "Uzupełnij `head` sklepu z bluzami. Każda linijka ma inne zadanie.",
    code: `<head>
  <meta [[0]]="utf-8">
  <meta name="[[1]]" content="width=device-width, initial-scale=1">
  <title>Bluzy oversize — Kaptur</title>
  <meta name="[[2]]" content="Bluzy z bawełny organicznej, szyte w Łodzi. Darmowa dostawa od 200 zł.">
  <link rel="[[3]]" href="favicon.ico">
  <link rel="stylesheet" href="style.css">
</head>`,
    gaps: [
      { accept: ["charset"], options: ["charset", "lang", "encoding", "font"], why: "`charset` to kodowanie znaków. Bez niego „żółć” zamienia się w krzaczki." },
      { accept: ["viewport"], options: ["viewport", "mobile", "screen", "width"], why: "`viewport` to obszar okna. Ta linijka sprawia, że telefon nie pokazuje miniaturki strony z komputera." },
      { accept: ["description"], options: ["description", "keywords", "title", "summary"], why: "`description` to opis, który Google może pokazać pod tytułem w wynikach." },
      { accept: ["icon"], options: ["icon", "image", "logo", "stylesheet"], why: "`rel=\"icon\"` wskazuje favicon (favorite icon), czyli ikonkę na karcie przeglądarki." },
    ],
    explain:
      "Żadna z tych linijek nie wyświetla niczego na samej stronie. Działają „na zewnątrz”: na karcie przeglądarki, w Google i na telefonie.",
    concepts: ["head"],
    slide: { deck, index: 10 },
  },
  {
    id: "w6-sel-bez-alt",
    world: 6,
    type: "selector",
    difficulty: 2,
    minutes: 1.5,
    prompt:
      "Audyt galerii: trafiaj **wszystkie obrazy bez atrybutu `alt`**. Uwaga: ozdobnik z `alt=\"\"` ma atrybut (pusty, ale jest), więc jest OK.",
    html: `<h2>Nowości</h2>
<div class="galeria">
  <img src="bluza-czarna.jpg" alt="Czarna bluza z kapturem, przód" width="120" height="120">
  <img data-t src="bluza-zielona.jpg" width="120" height="120">
  <img src="fala.svg" alt="" width="120" height="24">
  <img data-t src="bluza-szara.jpg" width="120" height="120">
</div>
<p>Promocja tygodnia:</p>
<img data-t src="baner-minus-30.png" width="260" height="60">`,
    css: `img { background: rgb(229, 231, 235); margin: 4px; vertical-align: middle; }`,
    solution: "img:not([alt])",
    forbid: [":nth", "src", "height"],
    hints: [
      "Selektor atrybutu `[alt]` trafia elementy, które **mają** `alt`. Odwrotność daje `:not(...)`. Pamiętaj, że chodzi tylko o `img`.",
      "img:not([___])",
    ],
    explain:
      "`img:not([alt])` to obraz, który w ogóle nie ma atrybutu `alt`. Czytnik ekranu przeczyta wtedy nazwę pliku albo nic, a pusty `alt=\"\"` to świadoma decyzja: „to ozdobnik, pomiń”.",
    concepts: ["alt"],
    slide: { deck, index: 20 },
    roasts: ["„bluza-zielona.jpg” czytane na głos to nie jest opis produktu."],
  },
  {
    id: "w6-quiz-title",
    world: 6,
    type: "quiz",
    difficulty: 2,
    minutes: 0.6,
    prompt: "Piszesz `title` dla podstrony z bluzami damskimi w sklepie Kaptur. Który zadziała najlepiej w wynikach Google?",
    options: [
      "Bluzy damskie oversize — Kaptur",
      "Strona główna",
      "Kaptur | bluzy, bluza, bluzy damskie, tanie bluzy, bluzy sklep, bluzy oversize, bluzy z kapturem",
      "Produkty",
    ],
    answer: 0,
    whyWrong: {
      1: "Nie mówi nic o treści, a do tego to nawet nie jest strona główna. Klasyczny błąd.",
      2: "Ponad 60 znaków i upychanie słów kluczowych. Google utnie to wielokropkiem, a człowiek uzna za spam.",
      3: "Za ogólne: taki tytuł pasuje do każdego sklepu i każdej podstrony.",
    },
    explain:
      "`title` to Twoja reklama w wynikach wyszukiwania: konkretny, inny na każdej podstronie, do ok. 60 znaków. Opis (`meta description`) to do ok. 150 znaków zachęty pod nim.",
    concepts: ["head"],
    slide: { deck, index: 11 },
  },
  {
    id: "w6-hotspot-audyt",
    world: 6,
    type: "hotspot",
    difficulty: 2,
    minutes: 1.5,
    prompt:
      "Audyt dostępności karty produktu. Przy obrazkach podpisaliśmy ich `alt`, jak w narzędziu audytu. Kliknij **wszystkie problemy** (są 4), a potem „Sprawdź”.",
    page: {
      html: `<header class="top">
  <strong>Kaptur</strong>
  <span class="fala" data-hs="ozdobnik">〰〰〰 <code>alt=""</code></span>
</header>
<div class="produkt">
  <div class="foto" data-hs="foto">🖼 bluza-mgla.jpg<code>alt: brak</code></div>
  <div class="opis">
    <h2>Bluza „Mgła”</h2>
    <p class="cena">199 zł</p>
    <p class="szary" data-hs="szary">Zwrot do 30 dni. Wysyłka w 24 h.</p>
    <label for="rozmiar" data-hs="rozmiar">Rozmiar <select id="rozmiar"><option>M</option><option>L</option></select></label>
    <p><a href="#" data-hs="link">Kliknij tutaj</a>, aby zobaczyć tabelę rozmiarów.</p>
    <p><a href="#" data-hs="link-ok">Regulamin zwrotów i reklamacji</a></p>
    <div class="news" data-hs="pole"><input type="email" placeholder="Twój e-mail"> <button>Zapisz się</button></div>
  </div>
</div>`,
      css: `body { font-family: Arial, sans-serif; margin: 0; color: rgb(34, 34, 34); }
.top { display: flex; justify-content: space-between; align-items: center; padding: 12px 20px; border-bottom: 1px solid rgb(229, 229, 229); }
.fala { color: rgb(124, 58, 237); font-size: 13px; }
.produkt { display: flex; gap: 20px; padding: 20px; }
.foto { width: 220px; height: 220px; flex-shrink: 0; background: rgb(243, 244, 246); border-radius: 8px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; font-size: 14px; }
.opis h2 { margin: 0 0 6px; }
.cena { font-size: 22px; font-weight: 700; margin: 0 0 4px; }
.szary { color: rgb(204, 204, 204); font-size: 13px; margin: 0 0 10px; }
.news { margin-top: 8px; display: flex; gap: 8px; }
code { background: rgb(255, 255, 255); padding: 1px 4px; border-radius: 4px; font-size: 12px; }`,
    },
    spots: {
      foto: "Zdjęcie produktu bez `alt`. Czytnik ekranu powie nazwę pliku albo nic. Opisz, co widać: kolor i krój bluzy.",
      szary: "Jasnoszary `#cccccc` na białym ma kontrast ok. 1,6:1, a WCAG AA wymaga min. 4,5:1. A to ważna informacja o zwrotach!",
      link: "„Kliknij tutaj” nic nie mówi wyrwane z kontekstu. Lepiej: „Zobacz tabelę rozmiarów”.",
      pole: "Pole ma tylko `placeholder`, bez `label`. Podpowiedź znika po wpisaniu pierwszej litery, a czytnik może powiedzieć tylko „pole tekstowe”.",
    },
    decoys: {
      ozdobnik: "Fala to ozdobnik bez treści, więc pusty `alt=\"\"` jest poprawny: czytnik ją pominie.",
      rozmiar: "Pole wyboru ma etykietę `label` połączoną przez `for`, więc czytnik powie „Rozmiar”.",
      "link-ok": "Ten link mówi dokładnie, dokąd prowadzi. Wzorowo.",
    },
    explain:
      "Trzy z nich są wśród sześciu najczęstszych błędów dostępności w internecie: brak `alt`, słaby kontrast i pole bez etykiety. Czwarty to link, który nic nie mówi. Wszystkie naprawisz w minutę.",
    concepts: ["alt", "kontrast", "linki-opisowe", "dostepnosc"],
    slide: { deck, index: 27 },
    roasts: ["Ta karta produktu przegrałaby z kartką papieru w kategorii dostępność 💀"],
  },
  {
    id: "w6-rebus-nav",
    world: 6,
    type: "rebus",
    difficulty: 1,
    minutes: 0.5,
    emoji: "🧭 🔗🔗🔗",
    prompt: "Znacznik z nazwą dla menu z linkami. Wpisz samą nazwę.",
    accept: ["nav"],
    whyWrong: "To `nav` (navigation). `div class=\"menu\"` znaczy coś tylko dla człowieka, który pisał kod.",
    explain: "`<nav>` to nawigacja. Czytnik ekranu ogłasza ją jako punkt orientacyjny i pozwala przeskoczyć menu jednym klawiszem.",
    concepts: ["semantyka"],
    slide: { deck, index: 17 },
  },
  {
    id: "w6-swipe-dostepnosc",
    world: 6,
    type: "swipe",
    difficulty: 2,
    minutes: 1.5,
    seconds: 60,
    prompt: "Fakt czy fejk? Dostępność, klawiatura i prawo.",
    statements: [
      { text: "Klawisz **Tab** przenosi fokus do następnego linku, przycisku albo pola.", fact: true, why: "Tak się obsługuje stronę bez myszy. Shift+Tab cofa." },
      { text: "Ramkę fokusu można spokojnie usunąć w CSS, bo brzydko wygląda.", fact: false, why: "Dla kogoś na samej klawiaturze to jak zgaszenie kursora myszy." },
      { text: "**Enter** na linku z fokusem działa jak kliknięcie.", fact: true, why: "Dlatego linki i przyciski z właściwych znaczników działają z klawiatury za darmo." },
      { text: "`div` z doczepioną reakcją na kliknięcie działa z klawiatury tak samo jak `button`.", fact: false, why: "Nie dostaje fokusu i nie reaguje na Enter. `button` robi to sam." },
      { text: "Kolejność przechodzenia Tabem wynika z kolejności elementów w kodzie HTML.", fact: true, why: "Dlatego kolejność w kodzie powinna być logiczna, a nie tylko ładnie poustawiana CSS-em." },
      { text: "Strony urzędów i uczelni muszą być dostępne dopiero od 2025 roku.", fact: false, why: "Sektor publiczny ma ten obowiązek od 2019 roku. Od 28 czerwca 2025 doszły firmy." },
      { text: "Od 28 czerwca 2025 dostępne muszą być m.in. sklepy internetowe (poza mikroprzedsiębiorcami).", fact: true, why: "To Polski Akt o Dostępności. Standard to WCAG, poziom AA." },
      { text: "`placeholder` w polu wystarczy zamiast `label`.", fact: false, why: "Placeholder znika po wpisaniu pierwszej litery i nie jest etykietą. Pole potrzebuje `label`." },
    ],
    explain:
      "Strona musi działać bez myszy: Tab, widoczny fokus, Enter. A dla urzędów (od 2019) i wielu firm (od 28 czerwca 2025) dostępność to już nie dobra wola, tylko prawo.",
    concepts: ["dostepnosc"],
    slide: { deck, index: 26 },
  },
  {
    id: "w6-code-landmarki",
    world: 6,
    type: "code",
    variant: "fix",
    difficulty: 2,
    minutes: 3,
    edit: "html",
    prompt:
      "Strona sklepu to „zupa z divów”. Zamień pudełka na znaczniki z nazwą: `div.naglowek` → `header`, `div.menu` → `nav`, `div.tresc` → `main`, `div.stopka` → `footer`. Wygląd się nie zmieni, ale czytnik i Google wreszcie zrozumieją stronę.",
    starter: {
      html: `<div class="naglowek">
  <div class="logo">Kaptur</div>
  <div class="menu">
    <a href="#">Bluzy</a>
    <a href="#">Czapki</a>
    <a href="#">Kontakt</a>
  </div>
</div>
<div class="tresc">
  <h1>Bluzy z bawełny organicznej</h1>
  <p>Szyte w Łodzi, w małych seriach.</p>
</div>
<div class="stopka">
  <p>© 2026 Kaptur</p>
</div>`,
    },
    solution: {
      html: `<header>
  <div class="logo">Kaptur</div>
  <nav>
    <a href="#">Bluzy</a>
    <a href="#">Czapki</a>
    <a href="#">Kontakt</a>
  </nav>
</header>
<main>
  <h1>Bluzy z bawełny organicznej</h1>
  <p>Szyte w Łodzi, w małych seriach.</p>
</main>
<footer>
  <p>© 2026 Kaptur</p>
</footer>`,
    },
    rules: [
      { id: "header", kind: "exists", sel: "header", fail: "Nie widzę `<header>`. Nagłówek strony z logo i menu to `header`." },
      { id: "nav", kind: "count", sel: "nav a", min: 3, fail: "Linków w `<nav>`: {actual}, a menu ma trzy. Linki muszą być w środku `nav`." },
      { id: "main", kind: "count", sel: "main", min: 1, max: 1, fail: "Na stronie jest {actual} `<main>`. Główna treść to dokładnie jeden `main`." },
      { id: "h1-main", kind: "exists", sel: "main h1", fail: "Tytuł `h1` powinien być w środku `<main>`." },
      { id: "footer", kind: "exists", sel: "footer", fail: "Brakuje `<footer>`. Stopka to `footer`." },
      {
        id: "no-div",
        kind: "absent",
        sel: "div.naglowek, div.menu, div.tresc, div.stopka",
        fail: "Pudełek `div` ze startu zostało: {actual}. Zamień je na znaczniki z nazwą, a nie owijaj.",
      },
    ],
    hints: [
      "Potrzebujesz `header`, `nav`, `main` i `footer`. Zmieniasz nazwę znacznika otwierającego **i** zamykającego.",
      "<header>\n  <div class=\"logo\">Kaptur</div>\n  <___>\n    ...linki...\n  </___>\n</header>\n<___>\n  <h1>...</h1>\n</___>\n<footer>...</footer>",
    ],
    explain:
      "Klasa „menu” znaczy coś tylko dla autora kodu, a `nav` rozumie każdy program na świecie. Te znaczniki to punkty orientacyjne (landmarks): czytnik ekranu pozwala przeskoczyć prosto do `main`.",
    concepts: ["semantyka"],
    slide: { deck, index: 16 },
    roasts: ["Div, div, div, div. Brzmi jak bas na festiwalu, a nie jak strona."],
  },
  {
    id: "w6-spot-naglowki",
    world: 6,
    type: "spot",
    difficulty: 2,
    minutes: 1,
    prompt: "Spis treści strony festiwalu ma **3 błędy** w hierarchii nagłówków. Kliknij te linie.",
    lines: [
      "<h1>Festiwal Dźwięk 2026</h1>",
      "<h2>Program</h2>",
      "<h4>Piątek</h4>",
      "<h3>Sobota</h3>",
      "<h1>Bilety</h1>",
      "<h2>Dojazd</h2>",
      "<h5>Kup karnet, zanim zniknie!</h5>",
    ],
    bugs: {
      2: "Przeskok z `h2` od razu do `h4`. Podrozdział programu to `h3`, tak jak „Sobota”.",
      4: "Drugi `h1`. Tytuł strony jest jeden, „Bilety” to rozdział, czyli `h2`.",
      6: "To hasło reklamowe, a nie tytuł rozdziału. `h5` wybrany dla małego rozmiaru to błąd: rozmiar ustawia CSS.",
    },
    explain:
      "Nagłówki to spis treści: jeden `h1`, pod nim `h2`, pod nimi `h3`, bez przeskakiwania poziomów. Użytkownicy czytników najczęściej skaczą po stronie właśnie po nagłówkach.",
    concepts: ["naglowki-hierarchia"],
    slide: { deck, index: 18 },
  },
  {
    id: "w6-color-kontrast",
    world: 6,
    type: "color",
    mode: "code-to-swatch",
    difficulty: 2,
    minutes: 0.7,
    color: "#ffffff",
    prompt: "Tło to biel `#ffffff`. Który kolor **tekstu** ma kontrast co najmniej 4,5:1, czyli przechodzi WCAG AA?",
    options: ["#767676", "#999999", "#b0b0b0", "#66b2ff"],
    answer: 0,
    whyWrong: {
      1: "`#999999` ma na białym ok. 2,8:1. Wygląda „lekko”, ale na rzutniku i w słońcu znika.",
      2: "Jasnoszary `#b0b0b0` ma ok. 2,2:1, czyli ponad dwa razy za mało.",
      3: "Jasny błękit `#66b2ff` ma ok. 2,2:1. Ładny kolor na przycisk z ciemnym tekstem, ale nie na tekst na białym.",
    },
    explain:
      "`#767676` ma 4,5:1 i to najjaśniejszy szary, który jeszcze przechodzi na białym. WCAG (Web Content Accessibility Guidelines) na poziomie AA wymaga min. 4,5:1 dla zwykłego tekstu. Sprawdzisz to w „Zbadaj”, klikając kwadracik koloru.",
    concepts: ["kontrast"],
    slide: { deck, index: 25 },
    live: {
      good: { html: '<p style="color: #767676">Zwrot do 30 dni. Wysyłka w 24 h.</p>' },
      bad: { html: '<p style="color: #b0b0b0">Zwrot do 30 dni. Wysyłka w 24 h.</p>' },
      goodLabel: "`#767676`: 4,5:1, przechodzi",
      badLabel: "`#b0b0b0`: 2,2:1, nie przechodzi",
    },
  },
  {
    id: "w6-quiz-xhtml",
    world: 6,
    type: "quiz",
    difficulty: 2,
    minutes: 0.6,
    prompt: "Który zapis obrazka spełnia **wszystkie** zasady XHTML?",
    options: [
      '`<img src="logo.png" alt="Kaptur" />`',
      '`<IMG SRC="logo.png" ALT="Kaptur" />`',
      "`<img src=logo.png alt=Kaptur />`",
      '`<img src="logo.png" alt="Kaptur">`',
    ],
    answer: 0,
    whyWrong: {
      1: "XHTML wymaga małych liter w nazwach znaczników i atrybutów.",
      2: "Wartości atrybutów w XHTML zawsze są w cudzysłowach.",
      3: "W XHTML każdy znacznik musi być zamknięty, także `img`: na końcu `/>`. W zwykłym HTML ten zapis jest OK.",
    },
    explain:
      "XHTML (Extensible HyperText Markup Language) to HTML pisany według reguł XML: małe litery, cudzysłowy, wszystko zamknięte. HTML wybacza i zgaduje, XHTML nie. Dziś piszemy w HTML, ale z dyscypliną XHTML.",
    concepts: ["xhtml"],
    slide: { deck, index: 32 },
  },
  {
    id: "w6-code-obraz",
    world: 6,
    type: "code",
    variant: "fix",
    difficulty: 2,
    minutes: 2.5,
    edit: "html",
    prompt:
      "Zdjęcie bestsellera jest nisko na stronie. Dodaj mu cztery atrybuty: opis `alt` (co widać, min. 10 znaków), `width=\"600\"`, `height=\"400\"` i `loading=\"lazy\"`.",
    starter: {
      html: `<h2>Bestseller</h2>
<p>Bluza „Mgła”, 100% bawełny organicznej.</p>
<img src="bluza-mgla.jpg">`,
    },
    solution: {
      html: `<h2>Bestseller</h2>
<p>Bluza „Mgła”, 100% bawełny organicznej.</p>
<img src="bluza-mgla.jpg" alt="Szara bluza oversize z kapturem, widok z przodu" width="600" height="400" loading="lazy">`,
    },
    rules: [
      { id: "alt", kind: "attr", sel: "img", attr: "alt", pattern: "^(?!\\S*\\.(?:jpe?g|png|webp|gif|avif)$).{10,}", fail: "`alt` to {actual}. Opisz, co widać, np. kolor i krój bluzy (min. 10 znaków)." },
      { id: "width", kind: "attr", sel: "img", attr: "width", pattern: "^600$", fail: "`width`: {actual}. Podaj samą liczbę: `width=\"600\"`." },
      { id: "height", kind: "attr", sel: "img", attr: "height", pattern: "^400$", fail: "`height`: {actual}. Podaj samą liczbę: `height=\"400\"`." },
      { id: "lazy", kind: "attr", sel: "img", attr: "loading", pattern: "^lazy$", fail: "`loading`: {actual}. Ma być `loading=\"lazy\"`." },
    ],
    hints: [
      "Wszystkie cztery atrybuty dopisujesz w środku znacznika `<img ...>`, oddzielone spacjami.",
      '<img src="bluza-mgla.jpg" alt="___" width="___" height="___" loading="___">',
    ],
    explain:
      "`alt` opisuje obraz dla czytnika i Google. `width` i `height` rezerwują miejsce, więc strona nie skacze przy wczytywaniu, a `loading=\"lazy\"` pobiera obraz dopiero, gdy ktoś do niego przewinie.",
    concepts: ["alt", "obraz-wydajnosc"],
    slide: { deck, index: 20 },
    roasts: ["Strona skoczyła i kliknąłeś w reklamę? To przez brak `width` i `height`."],
  },
  {
    id: "w6-match-bledy",
    world: 6,
    type: "match",
    difficulty: 2,
    minutes: 1,
    prompt: "Błędy początkujących: połącz błąd z poprawką.",
    pairs: [
      { left: "menu jako `<div class=\"menu\">`", right: "`<nav>`" },
      { left: "pięć `<br>` pod rząd dla odstępu", right: "`margin` albo `padding` w CSS" },
      { left: "`<h4>`, bo ma pasujący rozmiar", right: "poziom według struktury, rozmiar w CSS" },
      { left: "hasło promocji wklejone jako obrazek", right: "tekst w HTML albo przynajmniej `alt` z treścią banera" },
      { left: "link „Kliknij tutaj”", right: "tekst mówiący, dokąd prowadzi link" },
    ],
    explain:
      "Wspólny mianownik: znacznik wybrany dla wyglądu, a nie znaczenia. Człowiek widzi ładną stronę, a Google i czytnik ekranu pustkę albo bałagan.",
    concepts: ["semantyka", "linki-opisowe"],
    slide: { deck, index: 35 },
  },
  {
    id: "w6-quiz-og",
    world: 6,
    type: "quiz",
    difficulty: 3,
    minutes: 0.6,
    prompt:
      "Wklejasz link do sklepu na Messengerze, a karta podglądu pokazuje przypadkową ikonkę koszyka. Którą linijkę dodasz do `head`?",
    options: [
      '`<meta property="og:image" content="https://kaptur.pl/img/bluza.jpg">`',
      '`<meta property="og:image" content="img/bluza.jpg">`',
      '`<link rel="icon" href="bluza.jpg">`',
      '`<img src="bluza.jpg" alt="Bluza">`',
    ],
    answer: 0,
    whyWrong: {
      1: "Dobry pomysł, zła ścieżka. Obraz pobiera obcy serwis, więc adres musi być pełny: z `https` i domeną.",
      2: "To favicon, czyli ikonka na karcie przeglądarki. Podglądu linku nie zmieni.",
      3: "`img` to obraz na stronie, w `body`. Komunikator buduje kartę ze znaczników Open Graph w `head`.",
    },
    explain:
      "Open Graph (stąd `og:`) to znaczniki `meta`, z których komunikatory budują kartę linku: `og:title`, `og:description` i `og:image`. Bez nich serwis zgaduje i zwykle zgaduje źle.",
    concepts: ["head"],
    slide: { deck, index: 12 },
  },

  // ---- Rewanże ------------------------------------------------------------------
  {
    id: "w6-r-rodzenstwo",
    world: 6,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "W kodzie `<nav><a>Bluzy</a><a>Czapki</a></nav>` kim są dla siebie te dwa linki?",
    options: ["rodzeństwem", "rodzicem i dzieckiem", "przodkiem i potomkiem", "nikim, bo nie są zagnieżdżone"],
    answer: 0,
    whyWrong: {
      1: "Żaden link nie leży w środku drugiego. Oba leżą w `nav`.",
      2: "Przodek musi być wyżej w drzewie. Te linki są na tym samym piętrze.",
      3: "Są zagnieżdżone w `nav`. Mają wspólnego rodzica, więc są rodzeństwem.",
    },
    explain: "Rodzeństwo (siblings) to elementy o wspólnym rodzicu. Tu rodzicem obu linków jest `nav`.",
    concepts: ["dom"],
    slide: { deck, index: 6 },
  },
  {
    id: "w6-r-title",
    world: 6,
    rematch: true,
    type: "rebus",
    difficulty: 1,
    minutes: 0.5,
    emoji: "🗂️ 🏷️ 🔎",
    prompt: "Napis na karcie przeglądarki i niebieski tytuł w wynikach Google. Jaki to znacznik?",
    accept: ["title"],
    whyWrong: "To `title` w `head`. `h1` to tytuł widoczny na samej stronie, a nie na karcie.",
    explain: "`<title>` to najważniejszy pojedynczy znacznik dla wyszukiwarki. Najlepiej do ok. 60 znaków, inny na każdej podstronie.",
    concepts: ["head"],
    slide: { deck, index: 11 },
  },
  {
    id: "w6-r-aside",
    world: 6,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Obok wpisu na blogu jest ramka „Ciekawostka: bawełna organiczna zużywa mniej wody”. Który znacznik pasuje?",
    options: ["`aside`", "`main`", "`header`", "`nav`"],
    answer: 0,
    whyWrong: {
      1: "`main` jest jeden i to główna treść. Ramka z boku nią nie jest.",
      2: "`header` to nagłówek strony albo sekcji: logo, tytuł, menu.",
      3: "`nav` to nawigacja, czyli linki do innych miejsc.",
    },
    explain: "`aside` to treść poboczna: ramka z ciekawostką, boczna kolumna. Pytasz „czym to jest?” i dobierasz znacznik do odpowiedzi.",
    concepts: ["semantyka"],
    slide: { deck, index: 17 },
  },
  {
    id: "w6-r-alt-ozdobnik",
    world: 6,
    rematch: true,
    type: "quiz",
    difficulty: 2,
    minutes: 0.5,
    prompt: "Na stronie jest falista linia, czysta dekoracja bez treści. Jaki `alt` jej dasz?",
    options: ['`alt=""`', "bez atrybutu `alt`", '`alt="fala"`', '`alt="obrazek dekoracyjny fala niebieska"`'],
    answer: 0,
    whyWrong: {
      1: "Bez `alt` czytnik może przeczytać nazwę pliku. Pusty `alt` mówi wprost: pomiń.",
      2: "Czytnik przeczyta „fala, grafika”. Słuchaczowi to nic nie daje.",
      3: "Jeszcze więcej szumu dla osoby niewidomej, a zero treści.",
    },
    explain: "Ozdobnik dostaje pusty `alt=\"\"`: atrybut jest, ale czytnik ekranu go pomija. Obraz z treścią dostaje opis tego, co widać.",
    concepts: ["alt"],
    slide: { deck, index: 20 },
  },
  {
    id: "w6-r-link-pdf",
    world: 6,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Link prowadzi do cennika hurtowego w PDF. Jaki tekst linku napiszesz?",
    options: ["„Pobierz cennik hurtowy (PDF, 300 kB)”", "„Kliknij tutaj”", "„Więcej”", "„kaptur.pl/cennik.pdf”"],
    answer: 0,
    whyWrong: {
      1: "Na liście linków w czytniku ekranu to brzmi jak dziesięć identycznych „kliknij tutaj”.",
      2: "Więcej czego? Link ma mieć sens przeczytany osobno.",
      3: "Sam adres to nie opis. Człowiek go nie przeczyta, a Google nie dowie się z niego wiele.",
    },
    explain: "Tekst linku (anchor text) mówi, dokąd prowadzi. Przy pliku warto podać format i wagę, żeby nikt się nie zdziwił pobieraniem.",
    concepts: ["linki-opisowe"],
    slide: { deck, index: 19 },
  },
  {
    id: "w6-r-kontrast",
    world: 6,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Ile co najmniej musi wynosić kontrast zwykłego tekstu z tłem według WCAG na poziomie AA?",
    options: ["4,5:1", "2:1", "21:1", "1:1"],
    answer: 0,
    whyWrong: {
      1: "2:1 to mniej więcej jasnoszary na białym. Ponad dwa razy za mało.",
      2: "21:1 to maksimum, czyli czarny na białym. Nie trzeba aż tyle.",
      3: "1:1 to brak różnicy: tekst w kolorze tła. Niewidzialny.",
    },
    explain: "Skala idzie od 1:1 (brak różnicy) do 21:1 (czarny na białym). WCAG AA wymaga min. 4,5:1 dla zwykłego tekstu.",
    concepts: ["kontrast"],
    slide: { deck, index: 25 },
  },
  {
    id: "w6-r-tab",
    world: 6,
    rematch: true,
    type: "rebus",
    difficulty: 1,
    minutes: 0.5,
    emoji: "⌨️ ➡️ 🔗",
    prompt: "Bez myszy: którym klawiszem przejdziesz do następnego linku? Wpisz nazwę klawisza.",
    accept: ["tab", "tabulator"],
    whyWrong: "To **Tab**. Enter klika element, który ma już fokus.",
    explain: "Tab przenosi fokus po linkach, przyciskach i polach w kolejności z kodu HTML. Przeglądarka rysuje wokół zaznaczonego elementu ramkę.",
    concepts: ["dostepnosc"],
    slide: { deck, index: 26 },
  },
  {
    id: "w6-r-label",
    world: 6,
    rematch: true,
    type: "cloze",
    difficulty: 2,
    minutes: 0.7,
    prompt: "Połącz etykietę z polem, żeby czytnik ekranu powiedział „E-mail”, a kliknięcie w napis ustawiało kursor w polu.",
    code: `<[[0]] for="email">E-mail</label>
<input [[1]]="email" type="email">`,
    gaps: [
      { accept: ["label"], options: ["label", "span", "p", "legend"], why: "Etykieta pola to `label`. Zamknięcie `</label>` też to podpowiada." },
      { accept: ["id"], options: ["id", "name", "for", "class"], why: "`for` w etykiecie wskazuje `id` pola. Muszą mieć tę samą wartość." },
    ],
    explain: "`<label for=\"email\">` łączy się z polem, które ma `id=\"email\"`. Bez tego czytnik mówi tylko „pole tekstowe”.",
    concepts: ["dostepnosc"],
    slide: { deck, index: 42 },
  },
  {
    id: "w6-r-naglowki",
    world: 6,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Pod `h1` jest od razu `h4`, „bo ładniej mały”. Jak to naprawić?",
    options: [
      "zmienić na `h2` i zmniejszyć napis w CSS",
      "zostawić, liczy się wygląd",
      "zmienić na `p` z `<b>`",
      "dodać drugi `h1` nad nim",
    ],
    answer: 0,
    whyWrong: {
      1: "Wygląd ocenia tylko człowiek. Czytnik i Google widzą dziurę w spisie treści.",
      2: "Wtedy to już w ogóle nie jest nagłówek: czytnik go nie znajdzie.",
      3: "Dwa `h1` to dwa tytuły strony. Problem robi się większy.",
    },
    explain: "Poziom nagłówka wybierasz według struktury, bez przeskakiwania poziomów. Rozmiar ustawiasz w CSS.",
    concepts: ["naglowki-hierarchia"],
    slide: { deck, index: 18 },
  },
  {
    id: "w6-r-xhtml",
    world: 6,
    rematch: true,
    type: "spot",
    difficulty: 2,
    minutes: 0.8,
    prompt: "Te linie przeglądarka wyświetli, ale **3** z nich łamią zasady XHTML. Które?",
    lines: [
      "<p>Nowa kolekcja</p>",
      "<BR />",
      '<img src="bluza.jpg" alt="Bluza" />',
      "<a href=kontakt.html>Kontakt</a>",
      "<p>Darmowa dostawa od 200 zł",
    ],
    bugs: {
      1: "Wielkie litery. XHTML wymaga `<br />` małymi.",
      3: "Wartość atrybutu bez cudzysłowu. Ma być `href=\"kontakt.html\"`.",
      4: "Akapit bez `</p>`. W XHTML każdy znacznik jest zamknięty.",
    },
    explain: "Zasady XHTML: małe litery, wartości w cudzysłowach, wszystko zamknięte (też `img` i `br` przez `/>`). HTML to wybaczy, XHTML nie.",
    concepts: ["xhtml"],
    slide: { deck, index: 31 },
  },
  {
    id: "w6-r-lazy",
    world: 6,
    rematch: true,
    type: "rebus",
    difficulty: 1,
    minutes: 0.5,
    emoji: "🦥 🖼️ ⬇️",
    prompt: "Wartość atrybutu `loading`, dzięki której obraz pobiera się dopiero, gdy ktoś do niego przewinie.",
    accept: ["lazy", 'loading="lazy"', "loading=lazy"],
    whyWrong: "To `lazy`, czyli leniwe wczytywanie: `loading=\"lazy\"`.",
    explain: "`loading=\"lazy\"` dajesz obrazom niżej na stronie. Tym widocznym od razu po wejściu nie, bo mają się wczytać natychmiast.",
    concepts: ["obraz-wydajnosc"],
    slide: { deck, index: 20 },
  },
  {
    id: "w6-r-wymiary",
    world: 6,
    rematch: true,
    type: "quiz",
    difficulty: 2,
    minutes: 0.5,
    prompt: "Po co `img` atrybuty `width` i `height`, skoro rozmiar i tak ustawiasz w CSS?",
    options: [
      "przeglądarka rezerwuje miejsce i strona nie skacze przy wczytywaniu",
      "bez nich obraz się nie wyświetli",
      "Google karze strony bez nich banem",
      "zmniejszają wagę pliku",
    ],
    answer: 0,
    whyWrong: {
      1: "Wyświetli się, tylko strona podskoczy, gdy się wczyta.",
      2: "Żadnego bana nie ma. Ale skaczący układ psuje wrażenia i ocenę szybkości strony.",
      3: "Waga zależy od samego pliku. Zdjęcie na stronę to 100–300 kB, nie 5 MB.",
    },
    explain: "Z `width` i `height` przeglądarka zna proporcje obrazu, zanim go pobierze, i z góry trzyma dla niego miejsce.",
    concepts: ["obraz-wydajnosc"],
    slide: { deck, index: 20 },
  },
];
