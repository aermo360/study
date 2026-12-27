/** Świat 2 · Linki i obrazy (deck html-cw-2): atrybuty, linki i ścieżki, obrazy i alt, tabele, struktura strony, walidator. */
import type { Task } from "../types";

const deck = "html-cw-2";

/** Makieta do audytu: każdy kawałek strony z kodem pod spodem (cudzysłowy jako &quot;, żeby podgląd nie przepisał adresów). */
const auditCss = `body { font-family: Arial, sans-serif; margin: 12px; font-size: 14px; }
h1 { font-size: 20px; margin: 0 0 8px; }
.siatka { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
.k { border: 1px solid rgb(221, 221, 221); border-radius: 8px; padding: 8px; }
.k small { display: block; color: rgb(102, 102, 102); margin-bottom: 4px; }
.k code { display: block; margin-top: 6px; font-size: 11px; background: rgb(245, 245, 245); padding: 4px; word-break: break-all; }
.k table { border-collapse: collapse; }
.k td, .k th { border: 1px solid rgb(221, 221, 221); padding: 2px 6px; }`;

const auditHtml = `<h1>Piekarnia Rogalik: kawałki strony do sprawdzenia</h1>
<div class="siatka">
  <div class="k" data-hs="bez-alt">
    <small>Kawa dnia</small>
    <img src="img/kawa.jpg" width="120">
    <code>&lt;img src=&quot;img/kawa.jpg&quot; width=&quot;120&quot;&gt;</code>
  </div>
  <div class="k" data-hs="dysk">
    <small>Sernik</small>
    <img src="C:\\Users\\Ola\\Pulpit\\sernik.jpg" alt="Sernik z wiśniami" width="120">
    <code>&lt;img src=&quot;C:\\Users\\Ola\\Pulpit\\sernik.jpg&quot; alt=&quot;Sernik z wiśniami&quot;&gt;</code>
  </div>
  <div class="k" data-hs="galeria">
    <small>Galeria</small>
    <table><tr><td><img src="img/gory.jpg" alt="Góry o wschodzie słońca" width="60"></td><td><img src="img/morze.jpg" alt="Żaglówka na morzu" width="60"></td></tr></table>
    <code>&lt;table&gt;&lt;tr&gt;&lt;td&gt;&lt;img …&gt;&lt;/td&gt;&lt;td&gt;&lt;img …&gt;&lt;/td&gt;&lt;/tr&gt;&lt;/table&gt;</code>
  </div>
  <div class="k" data-hs="tutaj">
    <small>Zamówienia</small>
    <p>Tort na urodziny? <a href="zamowienia.html">Kliknij tutaj</a>.</p>
    <code>&lt;a href=&quot;zamowienia.html&quot;&gt;Kliknij tutaj&lt;/a&gt;</code>
  </div>
  <div class="k" data-hs="dobry-alt">
    <small>Wypiek tygodnia</small>
    <img src="img/rogalik.jpg" alt="Złoty rogalik na jasnym tle" width="120">
    <code>&lt;img src=&quot;img/rogalik.jpg&quot; alt=&quot;Złoty rogalik na jasnym tle&quot;&gt;</code>
  </div>
  <div class="k" data-hs="ozdobnik">
    <small>Szlaczek pod nagłówkiem</small>
    <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='16'%3E%3Cpath d='M0 8 Q15 0 30 8 T60 8 T90 8 T120 8' fill='none' stroke='%23c58b4e' stroke-width='3'/%3E%3C/svg%3E" alt="">
    <code>&lt;img src=&quot;img/szlaczek.svg&quot; alt=&quot;&quot;&gt;</code>
  </div>
  <div class="k" data-hs="cennik">
    <small>Cennik</small>
    <table><caption>Ceny</caption><tr><th>Wypiek</th><th>Cena</th></tr><tr><td>Rogalik</td><td>6 zł</td></tr><tr><td>Sernik</td><td>14 zł</td></tr></table>
    <code>&lt;table&gt; z &lt;caption&gt;, &lt;th&gt; i &lt;td&gt;</code>
  </div>
</div>`;

export const world2: Task[] = [
  {
    id: "w2-atrybut",
    world: 2,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "W kodzie `<a href=\"cennik.html\">Cennik</a>` który fragment jest **atrybutem**?",
    options: ["`href=\"cennik.html\"`", "`Cennik`", "`a`", "`</a>`"],
    answer: 0,
    whyWrong: {
      1: "„Cennik” to treść linku: tekst, który widzi i klika użytkownik.",
      2: "`a` to nazwa znacznika (anchor, kotwica). Atrybut dopisuje się dopiero po niej.",
      3: "`</a>` to znacznik zamykający. Atrybuty siedzą tylko w otwierającym.",
    },
    explain: "Atrybut to para nazwa=\"wartość\" w znaczniku otwierającym. `href` (hypertext reference) mówi linkowi, dokąd prowadzi, a wartość piszemy w cudzysłowie.",
    concepts: ["atrybut"],
    slide: { deck, index: 5 },
    live: { good: { html: "<p>Sprawdź nasz <a href=\"cennik.html\">Cennik</a>.</p>" }, goodLabel: "Link z atrybutem `href`" },
  },
  {
    id: "w2-match-sciezki",
    world: 2,
    type: "match",
    difficulty: 2,
    minutes: 1.2,
    prompt: "Piszesz link w pliku `index.html`. Obok leżą `galeria.html` i folder `img/`. Połącz adres z tym, dokąd prowadzi.",
    pairs: [
      { left: "`galeria.html`", right: "plik w tym samym folderze" },
      { left: "`img/logo.png`", right: "plik w podfolderze img" },
      { left: "`../index.html`", right: "plik w folderze piętro wyżej" },
      { left: "`https://unsplash.com`", right: "cudzy serwis w internecie" },
      { left: "`C:\\Users\\Ola\\galeria.html`", right: "działa tylko na jednym komputerze" },
    ],
    explain: "Ścieżka względna liczy się od pliku, w którym piszesz: ukośnik wchodzi do folderu, a `..` wychodzi piętro wyżej. Pełny adres z `https://` jest tylko dla cudzych stron, a ścieżka z dysku `C:` psuje się po przeniesieniu strony.",
    concepts: ["sciezki"],
    slide: { deck, index: 7 },
  },
  {
    id: "w2-code-linki",
    world: 2,
    type: "code",
    variant: "fix",
    difficulty: 2,
    minutes: 2.5,
    edit: "html",
    prompt: "Zrób z „moje hobby” link do pliku `hobby.html` (leży obok), a z „MDN” link do `https://developer.mozilla.org/pl/`, który otwiera się **w nowej karcie**.",
    starter: {
      html: `<h1>Ola Nowak</h1>
<p>Zobacz moje hobby.</p>
<p>Uczę się z MDN.</p>`,
    },
    solution: {
      html: `<h1>Ola Nowak</h1>
<p>Zobacz <a href="hobby.html">moje hobby</a>.</p>
<p>Uczę się z <a href="https://developer.mozilla.org/pl/" target="_blank">MDN</a>.</p>`,
    },
    rules: [
      { id: "hobby", kind: "source", in: "html", pattern: "<a\\s[^>]*href\\s*=\\s*[\"']?(?:\\./)?hobby\\.html[\"'\\s>]", fail: "Nie widzę linku z `href=\"hobby.html\"`. Plik leży obok, więc wystarczy sama nazwa." },
      { id: "hobby-text", kind: "text", sel: "a[href$=\"hobby.html\"]", pattern: "hobby", fail: "Klikalne ma być „moje hobby”, a link do hobby ma: {actual}." },
      { id: "mdn", kind: "text", sel: "a[href^=\"https://developer.mozilla.org\"]", pattern: "mdn", fail: "Klikalne ma być słowo „MDN”. Link musi mieć pełny adres z `https://`, bo prowadzi do cudzej strony." },
      { id: "blank", kind: "attr", sel: "a[href^=\"https://\"]", attr: "target", pattern: "^_blank$", fail: "Link do MDN nie otwiera nowej karty (`target`: {actual}). Nowa karta to `target=\"_blank\"`." },
    ],
    hints: [
      "Dwa znaczniki `<a>`: jeden ze ścieżką względną `hobby.html`, drugi z pełnym adresem i atrybutem `target`.",
      "<p>Zobacz <a href=\"___\">moje hobby</a>.</p>\n<p>Uczę się z <a href=\"https://___\" target=\"___\">MDN</a>.</p>",
    ],
    explain: "Do własnych plików wystarczy ścieżka względna, do cudzych stron potrzebny jest pełny adres z `https://`. `target=\"_blank\"` otwiera nową kartę: używaj go oszczędnie, zwykle przy linkach na zewnątrz.",
    concepts: ["linki", "sciezki"],
    slide: { deck, index: 6 },
    roasts: ["Tekst, który wygląda jak link, ale nim nie jest. Klasyczny clickbait bez kliku."],
  },
  {
    id: "w2-swipe-obrazy",
    world: 2,
    type: "swipe",
    difficulty: 2,
    minutes: 1.5,
    seconds: 70,
    prompt: "Fakt czy fejk? Obrazy na stronie. W prawo, jeśli prawda, w lewo, jeśli fejk.",
    statements: [
      { text: "Zdjęcie z wakacji najlepiej zapisać jako PNG, bo to najlepsza jakość.", fact: false, why: "PNG przy zdjęciach waży kilka razy więcej niż JPG. Zdjęcia: JPG albo WebP." },
      { text: "Logo w SVG jest ostre w każdym powiększeniu.", fact: true, why: "SVG (Scalable Vector Graphics) zapisuje kształty, a nie punkty, więc się nie rozmywa." },
      { text: "`<img>` nie ma znacznika zamykającego.", fact: true, why: "Obraz nie ma treści, wszystko mówią atrybuty `src`, `alt` i `width`." },
      { text: "Zdjęcie prosto z telefonu (5 MB) można wrzucić bez zmian, przecież jest 5G.", fact: false, why: "Na stronę wystarczy 100–300 kB. Ciężkie zdjęcia długo się ładują i zjadają pakiet danych." },
      { text: "Dobry alt zaczyna się od „Zdjęcie przedstawia…”.", fact: false, why: "Czytnik ekranu i tak mówi, że to obraz. Od razu opisz, co widać." },
      { text: "Gdy obraz się nie wczyta, przeglądarka pokaże tekst z `alt`.", fact: true, why: "Dlatego alt to „tekst zastępczy” (alternative)." },
      { text: "Zdjęcie z wyszukiwarki grafiki można wziąć na stronę, skoro jest publiczne.", fact: false, why: "Każde zdjęcie ma autora i licencję. Bezpiecznie: własne albo z banków typu Unsplash i Pexels." },
      { text: "PNG może mieć przezroczyste tło, a JPG nie.", fact: true, why: "Dlatego grafiki z przezroczystym tłem i zrzuty ekranu zapisuje się w PNG." },
    ],
    explain: "Zdjęcia w JPG albo WebP, przezroczyste grafiki w PNG, logo i ikony w SVG. Plik na stronę ma ważyć setki kilobajtów, a nie megabajty, i zawsze mieć `alt`.",
    concepts: ["obrazy", "alt"],
    slide: { deck, index: 12 },
  },
  {
    id: "w2-quiz-alt",
    world: 2,
    type: "quiz",
    difficulty: 2,
    minutes: 0.5,
    prompt: "To zdjęcie otwiera wpis „Rejs po Bałtyku” na blogu. Który `alt` jest najlepszy?",
    preview: { html: "<img src=\"img/morze.jpg\" width=\"300\">" },
    options: [
      "`alt=\"Żaglówka z czerwonym kadłubem na morzu, nad nią mewy\"`",
      "`alt=\"morze.jpg\"`",
      "`alt=\"Zdjęcie przedstawia obrazek\"`",
      "`alt=\"\"`",
    ],
    answer: 0,
    whyWrong: {
      1: "Nazwa pliku nic nie mówi osobie, która obrazu nie widzi.",
      2: "Wstęp bez treści. Czytnik ekranu i tak zapowie, że to obraz.",
      3: "Pusty alt jest dla ozdobników. To zdjęcie niesie treść wpisu, więc czytnik nie może go pominąć.",
    },
    explain: "Alt opisuje krótko, co widać, tak jakbyś mówił komuś przez telefon. Pusty `alt=\"\"` daje się tylko obrazom czysto ozdobnym.",
    concepts: ["alt"],
    slide: { deck, index: 11 },
    roasts: ["Osoba z czytnikiem ekranu właśnie usłyszała „morze kropka dżej pe gie”. Wow."],
  },
  {
    id: "w2-numeric-wysokosc",
    world: 2,
    type: "numeric",
    difficulty: 2,
    minutes: 0.8,
    prompt: "Plik `morze.jpg` ma 1200 px szerokości i 800 px wysokości. W kodzie jest `<img src=\"img/morze.jpg\" alt=\"…\" width=\"300\">`. Ile pikseli **wysokości** pokaże przeglądarka?",
    answer: 200,
    unit: "px",
    whyWrong: {
      800: "800 to wysokość pliku. Skoro szerokość zmalała, wysokość też maleje.",
      300: "Zdjęcie nie jest kwadratem. Proporcje zostają takie jak w pliku: 3 do 2.",
      450: "Proporcje odwrócone. Szerokość zmalała 4 razy (1200 → 300), więc wysokość też: 800 ÷ 4.",
    },
    fallbackWhy: "Szerokość zmalała 4 razy (1200 → 300), więc wysokość też: 800 ÷ 4 = 200 px.",
    explain: "Gdy podasz samo `width`, przeglądarka dobiera wysokość z zachowaniem proporcji. Podanie obu wymiarów na oko łatwo kończy się rozciągniętym zdjęciem.",
    concepts: ["obrazy"],
    slide: { deck, index: 10 },
    live: { good: { html: "<img src=\"img/morze.jpg\" alt=\"Żaglówka na morzu\" width=\"300\">" }, goodLabel: "`width=\"300\"`, wysokość sama: 200 px" },
  },
  {
    id: "w2-hotspot-piekarnia",
    world: 2,
    type: "hotspot",
    difficulty: 2,
    minutes: 1.5,
    prompt: "Audyt strony piekarni. Pod każdym kawałkiem jest jego kod. Kliknij **wszystkie** kawałki z problemem, a potem „Sprawdź”.",
    page: { html: auditHtml, css: auditCss },
    spots: {
      "bez-alt": "Obraz bez `alt`. Czytnik ekranu powie najwyżej nazwę pliku, Google nie wie, co na nim jest, a walidator zgłosi błąd.",
      dysk: "Ścieżka z dysku `C:` działa tylko na komputerze Oli. U wszystkich innych (i na serwerze) widać tylko alt.",
      galeria: "Galeria w tabeli to tabela do układu. Na telefonie się nie zwęzi, a czytnik zapowie „wiersz 1, kolumna 2”. Układ to zadanie dla CSS.",
      tutaj: "„Kliknij tutaj” nie mówi, dokąd prowadzi link. Lepiej: „Zamów tort”.",
    },
    decoys: {
      "dobry-alt": "Obraz z konkretnym opisem w alt i ścieżką względną. Wszystko gra.",
      ozdobnik: "Szlaczek to czysta ozdoba, więc pusty `alt=\"\"` jest poprawny: czytnik ekranu go pominie.",
      cennik: "Cennik ma wiersze i kolumny, więc tabela pasuje. Do tego `th` i `caption`.",
    },
    explain: "Każdy obraz z treścią ma opisowy alt, ozdobnik dostaje pusty. Ścieżki są względne, tabele tylko do danych, a tekst linku mówi, dokąd prowadzi.",
    concepts: ["alt", "sciezki", "tabele"],
    slide: { deck, index: 11 },
  },
  {
    id: "w2-code-tabela",
    world: 2,
    type: "code",
    variant: "mimic",
    difficulty: 2,
    minutes: 2.5,
    edit: "html",
    showTarget: true,
    prompt: "Program festiwalu leży w trzech akapitach. Zrób z niego tabelę jak w celu: podpis „Program koncertów”, wiersz nagłówków (dzień, godzina, wykonawca) i trzy wiersze koncertów.",
    starter: {
      html: `<h1>Festiwal Dźwięki Lata</h1>
<p>Piątek 18:00 Pastelowe Kable</p>
<p>Sobota 20:00 DJ Kalafior</p>
<p>Niedziela 19:00 Chór Bez Nut</p>`,
      css: "table { border-collapse: collapse; }\nth, td { border: 1px solid rgb(200, 200, 200); padding: 4px 10px; }",
    },
    solution: {
      html: `<h1>Festiwal Dźwięki Lata</h1>
<table>
  <caption>Program koncertów</caption>
  <tr>
    <th>Dzień</th>
    <th>Godzina</th>
    <th>Wykonawca</th>
  </tr>
  <tr>
    <td>Piątek</td>
    <td>18:00</td>
    <td>Pastelowe Kable</td>
  </tr>
  <tr>
    <td>Sobota</td>
    <td>20:00</td>
    <td>DJ Kalafior</td>
  </tr>
  <tr>
    <td>Niedziela</td>
    <td>19:00</td>
    <td>Chór Bez Nut</td>
  </tr>
</table>`,
      css: "table { border-collapse: collapse; }\nth, td { border: 1px solid rgb(200, 200, 200); padding: 4px 10px; }",
    },
    rules: [
      { id: "table", kind: "exists", sel: "table", fail: "Nie widzę `<table>`." },
      { id: "caption", kind: "text", sel: "table caption", pattern: "program", fail: "Brakuje podpisu `<caption>` z tekstem „Program koncertów” zaraz po `<table>`." },
      { id: "th", kind: "count", sel: 'th:not([scope="row" i])', min: 3, max: 3, filled: true, fail: "Komórek nagłówka `th` z tekstem jest {actual}, a kolumny są trzy: dzień, godzina, wykonawca." },
      { id: "rows", kind: "count", sel: "table tr", min: 4, max: 4, fail: "Tabela ma {actual} wierszy `tr`. Potrzebny jest wiersz nagłówków i trzy wiersze koncertów." },
      { id: "td", kind: "count", sel: 'td, th[scope="row" i]', min: 9, max: 9, filled: true, fail: "Wypełnionych komórek z danymi `td` jest {actual}, a powinno być 9 (3 koncerty × 3 kolumny)." },
      { id: "no-p", kind: "absent", sel: "body > p", fail: "Koncerty nadal leżą w akapitach `<p>`. Przenieś je do tabeli." },
    ],
    hints: [
      "Tabelę piszesz wiersz po wierszu: `tr` to wiersz, `th` nagłówek kolumny, `td` komórka z danymi, `caption` podpis.",
      "<table>\n  <caption>___</caption>\n  <tr>\n    <th>Dzień</th>\n    <th>___</th>\n    <th>___</th>\n  </tr>\n  <tr>\n    <td>Piątek</td>\n    <td>___</td>\n    <td>___</td>\n  </tr>\n  ...\n</table>",
    ],
    explain: "`tr` to table row (wiersz), `th` to table header (nagłówek), `td` to table data (komórka). Kolumny powstają same, jeśli każdy wiersz ma tyle samo komórek.",
    concepts: ["tabele"],
    slide: { deck, index: 16 },
    roasts: ["Program w akapitach? DJ Kalafior zasługuje na więcej."],
  },
  {
    id: "w2-rebus-nav",
    world: 2,
    type: "rebus",
    difficulty: 1,
    minutes: 0.5,
    emoji: "🧭 🔗🔗🔗",
    prompt: "Pudełko na menu strony. Jaki to znacznik? Wpisz samą nazwę.",
    accept: ["nav"],
    whyWrong: "To `nav` (navigation, nawigacja). `div` też by zadziałał, ale nic nie mówi o treści.",
    explain: "`<nav>` mówi przeglądarce, czytnikowi ekranu i Google: „tu jest menu”. Czytnik ma nawet skrót, żeby do niego skoczyć.",
    concepts: ["struktura"],
    slide: { deck, index: 21 },
  },
  {
    id: "w2-spot-walidator",
    world: 2,
    type: "spot",
    difficulty: 2,
    minutes: 1.2,
    prompt: "Walidator W3C wypisałby tu **3 błędy**. Kliknij linie, w których są.",
    lines: [
      "<!-- Menu: to samo na każdej podstronie -->",
      "<nav>",
      "  <a href=\"index.html\">Start</a>",
      "  <a href=\"psy.html\">Psy do adopcji</a>",
      "</nav>",
      "<!- Godziny otwarcia ->",
      "<table>",
      "  <th>Dzień</th><th>Godziny</th>",
      "  <tr><td>Sobota</td><td>10–14</td></tr>",
      "</table>",
      "<img src=\"img/burek.jpg\" width=\"300\">",
    ],
    bugs: {
      5: "Komentarz otwiera się `<!--` i zamyka `-->`, zawsze dwoma myślnikami. Z jednym walidator zgłasza błąd.",
      7: "Komórki `th` też muszą siedzieć w wierszu `<tr>`. Przeglądarka dopisze go po swojemu, walidator nie odpuści.",
      10: "Obraz bez `alt`. Walidator zgłosi: an img element must have an alt attribute.",
    },
    explain: "Walidator sprawdza zapis: niedomknięte znaczniki, elementy w złym miejscu, brak `alt`. Przeglądarka takie błędy po cichu „naprawia”, więc bez walidatora ich nie zobaczysz.",
    concepts: ["walidator", "komentarze"],
    slide: { deck, index: 24 },
    roasts: ["Burek nie ma opisu. Burek jest smutny. 🐶"],
  },
  {
    id: "w2-order-struktura",
    world: 2,
    type: "order",
    difficulty: 1,
    minutes: 1.2,
    prompt: "Ułóż stronę pracowni ceramiki: nagłówek, główna treść, stopka.",
    lines: [
      "<body>",
      "  <header>",
      "    <h1>Pracownia Glina</h1>",
      "  </header>",
      "  <main>",
      "    <h2>Warsztaty</h2>",
      "    <p>Toczenie na kole w piątki.</p>",
      "  </main>",
      "  <footer>",
      "    <p>Pracownia Glina, 2026</p>",
      "  </footer>",
      "</body>",
    ],
    explain: "Na górze `header` (nagłówek strony), w środku `main` (główna treść, jeden na stronę), na dole `footer` (stopka). Wszystkie leżą w `body`.",
    concepts: ["struktura"],
    slide: { deck, index: 20 },
  },
  {
    id: "w2-quiz-section",
    world: 2,
    type: "quiz",
    difficulty: 2,
    minutes: 0.5,
    prompt: "W `<main>` są dwie części, każda z własnym `h2`: „Warsztaty” i „Cennik”. Czym najlepiej opakować każdą z nich?",
    options: ["`<section>`", "`<div>`", "`<footer>`", "`<head>`"],
    answer: 0,
    whyWrong: {
      1: "`div` zadziała, ale nic nie mówi. Po div sięgasz, gdy żaden znacznik z nazwą nie pasuje.",
      2: "`footer` to stopka, a nie część głównej treści.",
      3: "`head` to niewidoczna metryczka dokumentu. Treść w nim nie ma prawa się znaleźć.",
    },
    explain: "`section` to część treści z własnym nagłówkiem. Najpierw szukasz znacznika z nazwą (semantycznego), dopiero potem bierzesz `div`.",
    concepts: ["struktura"],
    slide: { deck, index: 22 },
  },
  {
    id: "w2-code-kontakt",
    world: 2,
    type: "code",
    variant: "fix",
    difficulty: 3,
    minutes: 2.5,
    edit: "html",
    prompt: "Dokończ linki: stopka dostaje `id=\"kontakt\"`, link „Kontakt” w menu ma do niej przewijać, adres e-mail ma otwierać pocztę, a numer ma się wybierać na telefonie.",
    starter: {
      html: `<header>
  <h1>Pracownia Glina</h1>
  <nav>
    <a href="index.html">Start</a>
    <a href="warsztaty.html">Warsztaty</a>
    <a href="">Kontakt</a>
  </nav>
</header>
<main>
  <h2>Warsztaty dla początkujących</h2>
  <p>Toczenie na kole w małych grupach.</p>
</main>
<footer>
  <h2>Kontakt</h2>
  <p>Napisz: <a href="">hej@glina.pl</a></p>
  <p>Zadzwoń: <a href="">500 600 700</a></p>
</footer>`,
    },
    solution: {
      html: `<header>
  <h1>Pracownia Glina</h1>
  <nav>
    <a href="index.html">Start</a>
    <a href="warsztaty.html">Warsztaty</a>
    <a href="#kontakt">Kontakt</a>
  </nav>
</header>
<main>
  <h2>Warsztaty dla początkujących</h2>
  <p>Toczenie na kole w małych grupach.</p>
</main>
<footer id="kontakt">
  <h2>Kontakt</h2>
  <p>Napisz: <a href="mailto:hej@glina.pl">hej@glina.pl</a></p>
  <p>Zadzwoń: <a href="tel:+48500600700">500 600 700</a></p>
</footer>`,
    },
    rules: [
      { id: "id", kind: "exists", sel: "footer#kontakt", fail: "Stopka nie ma `id=\"kontakt\"`, więc kotwica nie ma dokąd przewinąć." },
      { id: "anchor", kind: "exists", sel: "nav a[href=\"#kontakt\"]", fail: "Link „Kontakt” w menu musi mieć `href=\"#kontakt\"`: krzyżyk i nazwa z id." },
      { id: "mail", kind: "exists", sel: "a[href^=\"mailto:\"]", fail: "Adres e-mail nie otwiera poczty: `href` musi zaczynać się od `mailto:`." },
      { id: "tel", kind: "exists", sel: "a[href^=\"tel:\"]", fail: "Numer nie jest linkiem do telefonu: `href` zaczyna się od `tel:`." },
    ],
    hints: [
      "Cztery zmiany: `id` na `footer`, `#kontakt` w menu, `mailto:` przed adresem, `tel:` przed numerem.",
      "<a href=\"#___\">Kontakt</a>\n...\n<footer id=\"___\">\n  <p>Napisz: <a href=\"mailto:___\">hej@glina.pl</a></p>\n  <p>Zadzwoń: <a href=\"tel:___\">500 600 700</a></p>\n</footer>",
    ],
    explain: "Link `#kontakt` przewija do elementu z `id=\"kontakt\"` na tej samej stronie. `mailto:` otwiera program pocztowy, a `tel:` na telefonie wybiera numer.",
    concepts: ["kotwice", "linki"],
    slide: { deck, index: 30 },
    roasts: ["Pusty `href` to link, który prowadzi donikąd. Jak rozmowa na ghostingu."],
  },
  {
    id: "w2-cloze-obraz-link",
    world: 2,
    type: "cloze",
    difficulty: 2,
    minutes: 0.9,
    prompt: "Zdjęcie gór ma być linkiem do galerii. Uzupełnij atrybuty.",
    code: `<a [[0]]="galeria.html">
  <img [[1]]="img/gory.jpg"
       [[2]]="Góry o wschodzie słońca, na dwóch szczytach śnieg"
       width="300">
</a>`,
    gaps: [
      { accept: ["href"], options: ["href", "src", "link", "alt"], why: "Link prowadzi tam, gdzie wskazuje `href`. `src` jest dla obrazów." },
      { accept: ["src"], options: ["src", "scr", "href", "file"], why: "`src` (source) to ścieżka do pliku obrazu. Uważaj na literówkę `scr`: obrazu wtedy nie ma." },
      { accept: ["alt"], options: ["alt", "title", "text", "name"], why: "Opis obrazu to `alt`. Gdy obraz jest linkiem, alt mówi czytnikowi ekranu, co jest klikane." },
    ],
    explain: "Obraz może być linkiem: `img` wstawiasz w środek `a`, w miejsce tekstu. `href` ma link, `src` i `alt` ma obraz.",
    concepts: ["obrazy", "linki", "atrybut"],
    slide: { deck, index: 14 },
    live: {
      good: { html: "<a href=\"galeria.html\">\n  <img src=\"img/gory.jpg\" alt=\"Góry o wschodzie słońca, na dwóch szczytach śnieg\" width=\"300\">\n</a>" },
      goodLabel: "Obraz w środku linku",
    },
  },

  // ---- Rewanże ------------------------------------------------------------------
  {
    id: "w2-r-href",
    world: 2,
    rematch: true,
    type: "rebus",
    difficulty: 1,
    minutes: 0.5,
    emoji: "🔗 👉 🏠",
    prompt: "Atrybut linku, w którym wpisujesz adres. Jaki?",
    accept: ["href"],
    whyWrong: "To `href` (hypertext reference). `src` to adres pliku obrazu, a nie linku.",
    explain: "`<a href=\"adres\">tekst</a>`: atrybut `href` mówi, dokąd przeglądarka przejdzie po kliknięciu.",
    concepts: ["atrybut", "linki"],
    slide: { deck, index: 5 },
  },
  {
    id: "w2-r-wyzej",
    world: 2,
    rematch: true,
    type: "quiz",
    difficulty: 2,
    minutes: 0.5,
    prompt: "Piszesz w pliku `blog/wpis.html`. Link ma prowadzić do `index.html`, który leży folder **wyżej**. Który `href`?",
    options: ["`../index.html`", "`index.html`", "`blog/index.html`", "`C:\\strona\\index.html`"],
    answer: 0,
    whyWrong: {
      1: "Sama nazwa szuka pliku w tym samym folderze, czyli w `blog/`. Tam go nie ma.",
      2: "To byłby folder `blog` w folderze `blog`. Idziesz w dół zamiast w górę.",
      3: "Ścieżka z dysku działa tylko na jednym komputerze.",
    },
    explain: "Dwie kropki `..` znaczą „wyjdź folder wyżej”. Ścieżka względna zawsze liczy się od pliku, w którym piszesz.",
    concepts: ["sciezki"],
    slide: { deck, index: 7 },
  },
  {
    id: "w2-r-svg",
    world: 2,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Logo kawiarni ma być ostre i na telefonie, i na wielkim monitorze. Jaki format?",
    options: ["SVG", "JPG", "PNG", "WebP"],
    answer: 0,
    whyWrong: {
      1: "JPG jest do zdjęć. Przy powiększeniu logo się rozmyje, a tła nie da się zrobić przezroczystym.",
      2: "PNG jest z pikseli: ostry tylko w swoim rozmiarze, po powiększeniu robi się schodkowy.",
      3: "WebP jest lekki, ale też zapisuje piksele, więc przy powiększeniu traci ostrość.",
    },
    explain: "SVG (Scalable Vector Graphics) zapisuje kształty, a nie punkty, więc jest ostry w każdym rozmiarze. Idealny do logo i ikon.",
    concepts: ["obrazy"],
    slide: { deck, index: 12 },
  },
  {
    id: "w2-r-alt-pusty",
    world: 2,
    rematch: true,
    type: "quiz",
    difficulty: 2,
    minutes: 0.5,
    prompt: "Pod nagłówkiem jest ozdobny szlaczek, który nic nie znaczy. Jaki alt mu dasz?",
    options: ["`alt=\"\"`", "`alt=\"szlaczek\"`", "żadnego, pominę atrybut", "`alt=\"Obrazek\"`"],
    answer: 0,
    whyWrong: {
      1: "Czytnik ekranu przeczyta „szlaczek”, czyli coś, co nikomu nic nie daje.",
      2: "Brak atrybutu to błąd w walidatorze, a czytnik może odczytać nazwę pliku.",
      3: "„Obrazek” to szum: czytnik i tak wie, że to obraz.",
    },
    explain: "Pusty `alt=\"\"` mówi czytnikowi ekranu: pomiń, to tylko ozdoba. Atrybut jest, tylko bez treści.",
    concepts: ["alt"],
    slide: { deck, index: 11 },
  },
  {
    id: "w2-r-tr",
    world: 2,
    rematch: true,
    type: "spot",
    difficulty: 1,
    minutes: 0.8,
    prompt: "W tym cenniku jedna linia jest błędna. Która?",
    lines: [
      "<table>",
      "  <caption>Cennik</caption>",
      "  <tr><th>Kawa</th><th>Cena</th></tr>",
      "  <td>Espresso</td><td>9 zł</td>",
      "  <tr><td>Latte</td><td>12 zł</td></tr>",
      "</table>",
    ],
    bugs: { 3: "Komórki `td` leżą luzem w tabeli. Każdy wiersz musi być w `<tr>`." },
    explain: "Tabela to wiersze `tr`, a w nich komórki `th` lub `td`. Komórka bez wiersza to błąd w walidatorze.",
    concepts: ["tabele"],
    slide: { deck, index: 16 },
  },
  {
    id: "w2-r-footer",
    world: 2,
    rematch: true,
    type: "rebus",
    difficulty: 1,
    minutes: 0.5,
    emoji: "⬇️ 🦶 ©️ 2026",
    prompt: "Dół strony z podpisem i rokiem. Jaki znacznik?",
    accept: ["footer"],
    whyWrong: "To `footer`, czyli stopka. `bottom` ani `foot` nie istnieją w HTML.",
    explain: "`<footer>` to stopka strony: podpis, kontakt, rok. Na górze jest `header`, w środku `main`.",
    concepts: ["struktura"],
    slide: { deck, index: 20 },
  },
  {
    id: "w2-r-walidator",
    world: 2,
    rematch: true,
    type: "quiz",
    difficulty: 2,
    minutes: 0.5,
    prompt: "Link prowadzi do `kontakt.htm`, a plik nazywa się `kontakt.html`. Co powie walidator W3C?",
    options: ["nic, to poprawny HTML, tylko zły adres", "błąd: zła ścieżka", "ostrzeżenie o rozszerzeniu", "sam poprawi adres"],
    answer: 0,
    whyWrong: {
      1: "Walidator nie zagląda do Twojego folderu. Nie wie, jakie pliki w nim leżą.",
      2: "`.htm` to poprawny zapis adresu, więc nie ma się do czego przyczepić.",
      3: "Walidator tylko wypisuje błędy. Niczego nie poprawia.",
    },
    explain: "Walidator sprawdza składnię, czyli poprawność zapisu, a nie sens. Linki trzeba po prostu przeklikać.",
    concepts: ["walidator"],
    slide: { deck, index: 25 },
  },
  {
    id: "w2-r-komentarz",
    world: 2,
    rematch: true,
    type: "cloze",
    difficulty: 1,
    minutes: 0.6,
    prompt: "Zrób z tej linii komentarz, którego przeglądarka nie pokaże.",
    code: "[[0]] Stopka: wspólna dla wszystkich podstron [[1]]",
    gaps: [
      { accept: ["<!--"], options: ["<!--", "<!-", "//", "/*"], why: "Komentarz HTML zaczyna się od `<!--`: wykrzyknik i dwa myślniki." },
      { accept: ["-->"], options: ["-->", "->", "*/", "//"], why: "Kończy się na `-->`: dwa myślniki i nawias." },
    ],
    explain: "Komentarz `<!-- … -->` to notatka dla ludzi. Na stronie go nie widać, ale w „Zbadaj” każdy go przeczyta, więc żadnych haseł.",
    concepts: ["komentarze"],
    slide: { deck, index: 23 },
  },
  {
    id: "w2-r-kotwica",
    world: 2,
    rematch: true,
    type: "quiz",
    difficulty: 2,
    minutes: 0.5,
    prompt: "Link `<a href=\"#cennik\">Cennik</a>` ma przewinąć stronę do tabeli z cenami. Co musi mieć ta tabela?",
    options: ["`id=\"cennik\"`", "`class=\"cennik\"`", "`href=\"cennik\"`", "`alt=\"cennik\"`"],
    answer: 0,
    whyWrong: {
      1: "Kotwica szuka `id`, nie klasy. Klasa może być na wielu elementach, a cel musi być jeden.",
      2: "`href` mają linki. Cel kotwicy niczego nie linkuje.",
      3: "`alt` mają obrazy. Do przewijania nic nie wnosi.",
    },
    explain: "Krzyżyk w `href` znaczy „element na tej stronie o takim id”. Id jest unikalne, więc przeglądarka wie, dokąd przewinąć.",
    concepts: ["kotwice"],
    slide: { deck, index: 30 },
  },
  {
    id: "w2-r-mailto",
    world: 2,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Który `href` otworzy program pocztowy z wpisanym adresem odbiorcy?",
    options: ["`mailto:bilety@festiwal.pl`", "`bilety@festiwal.pl`", "`email:bilety@festiwal.pl`", "`tel:bilety@festiwal.pl`"],
    answer: 0,
    whyWrong: {
      1: "Bez `mailto:` przeglądarka uzna to za nazwę pliku obok i pokaże „nie znaleziono”.",
      2: "Nie ma takiego początku adresu. Poprawny to `mailto:` („napisz do”).",
      3: "`tel:` jest do numerów telefonu, a nie adresów e-mail.",
    },
    explain: "`mailto:` (z angielskiego „mail to”, napisz do) otwiera pocztę z wpisanym odbiorcą, a `tel:` wybiera numer na telefonie.",
    concepts: ["linki"],
    slide: { deck, index: 30 },
  },
];
