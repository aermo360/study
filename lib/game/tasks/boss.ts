/** Boss · Zupa z divów (deck html-w-3): jedna strona festiwalu do naprawy w trzech fazach. */
import type { Task } from "../types";

const deck = "html-w-3";

export const boss: Task[] = [
  {
    id: "boss-zupa-z-divow",
    world: 7,
    boss: true,
    type: "code",
    variant: "fix",
    difficulty: 3,
    minutes: 10,
    edit: "both",
    widths: [375, 900],
    prompt:
      "Finał. Strona Festiwalu Dźwięk to zupa z divów: same `div`, `span`, `<b>` i `<br>`, obrazek bez `alt`, a na telefonie wszystko się rozjeżdża. Napraw ją w trzech fazach. **1. Semantyka:** `header` z `h1` i `nav`, dokładnie jeden `main`, `footer`, „Program” i „Bilety” jako `h2`, dni jako `h3` zamiast `<b>`, bez `<br>`, `alt` na zdjęciu i link, który mówi, dokąd prowadzi. **2. Wygląd:** `main` z `max-width: 960px`, menu we flexie, karty (zostaw im klasę `karta`) z `padding`. **3. Telefon:** przy 375 px linki menu jeden pod drugim, przy 900 px obok siebie, a zdjęcie nie wystaje (`max-width: 100%`). Menu zostaw jako linki bezpośrednio w `nav`.",
    starter: {
      html: `<div class="top">
  <div class="logo">Festiwal Dźwięk 2026</div>
  <div class="menu">
    <a href="#program">Program</a>
    <a href="#bilety">Bilety</a>
    <a href="#dojazd">Dojazd</a>
  </div>
</div>
<div class="tresc">
  <img src="scena.jpg" width="1200" height="600">
  <br><br>
  <div class="big">Program</div>
  <div class="karta">
    <b>Piątek</b><br>
    <span>Koncerty od 18:00 na dwóch scenach.</span>
  </div>
  <div class="karta">
    <b>Sobota</b><br>
    <span>Warsztaty DJ-skie i koncert finałowy.</span>
  </div>
  <br>
  <div class="big">Bilety</div>
  <span>Karnet na dwa dni: 249 zł. <a href="#">Kliknij tutaj</a>, żeby kupić.</span>
</div>
<div class="dol">
  <span>© 2026 Festiwal Dźwięk · Łódź</span>
</div>`,
      css: `body { font-family: Arial, sans-serif; margin: 0; }
.logo { font-size: 32px; font-weight: bold; padding: 16px; }
.menu a { margin-right: 10px; }
.big { font-size: 24px; font-weight: bold; }
.karta { border: 1px solid rgb(204, 204, 204); }
.dol { font-size: 12px; color: rgb(187, 187, 187); }`,
    },
    solution: {
      html: `<header>
  <h1>Festiwal Dźwięk 2026</h1>
  <nav>
    <a href="#program">Program</a>
    <a href="#bilety">Bilety</a>
    <a href="#dojazd">Dojazd</a>
  </nav>
</header>
<main>
  <img src="scena.jpg" alt="Główna scena festiwalu nocą, tłum pod kolorowymi światłami" width="1200" height="600">
  <section id="program">
    <h2>Program</h2>
    <article class="karta">
      <h3>Piątek</h3>
      <p>Koncerty od 18:00 na dwóch scenach.</p>
    </article>
    <article class="karta">
      <h3>Sobota</h3>
      <p>Warsztaty DJ-skie i koncert finałowy.</p>
    </article>
  </section>
  <section id="bilety">
    <h2>Bilety</h2>
    <p>Karnet na dwa dni: 249 zł. <a href="#">Kup karnet na dwa dni</a></p>
  </section>
</main>
<footer>
  <p>© 2026 Festiwal Dźwięk · Łódź</p>
</footer>`,
      css: `* { box-sizing: border-box; }
body { font-family: Arial, sans-serif; margin: 0; color: rgb(34, 34, 34); }
header { padding: 16px; background: rgb(17, 24, 39); color: rgb(255, 255, 255); }
header h1 { margin: 0 0 8px; font-size: 28px; }
nav { display: flex; gap: 16px; }
nav a { color: rgb(255, 255, 255); }
main { max-width: 960px; margin: 0 auto; padding: 16px; }
img { max-width: 100%; height: auto; }
.karta { padding: 16px; margin-bottom: 16px; border: 1px solid rgb(221, 221, 221); border-radius: 12px; }
.karta h3 { margin: 0 0 8px; }
footer { padding: 16px; font-size: 14px; color: rgb(85, 85, 85); }
@media (max-width: 600px) {
  nav { flex-direction: column; gap: 8px; }
}`,
    },
    rules: [
      // Faza 1: semantyka
      { id: "s-header", kind: "exists", sel: "header:has(h1):has(nav)", fail: "Faza 1: brakuje `<header>`, w którym są `h1` z nazwą festiwalu i `nav` z menu." },
      { id: "s-nav", kind: "count", sel: "nav a", min: 3, filled: true, fail: "Faza 1: linków w `<nav>`: {actual}, a menu ma trzy." },
      { id: "s-main", kind: "count", sel: "main", min: 1, max: 1, fail: "Faza 1: jest {actual} `<main>`. Główna treść to dokładnie jeden `main`." },
      { id: "s-footer", kind: "count", sel: "footer", min: 1, filled: true, fail: "Faza 1: stopka z tekstem to `<footer>`, a nie `div class=\"dol\"`." },
      { id: "s-h1", kind: "count", sel: "h1", min: 1, max: 1, fail: "Faza 1: na stronie jest {actual} `<h1>`. Nazwa festiwalu to jedyny `h1`." },
      { id: "s-h2", kind: "count", sel: "main h2", min: 2, filled: true, fail: "Faza 1: w `main` jest {actual} `<h2>`. „Program” i „Bilety” to rozdziały, czyli dwa `h2`." },
      { id: "s-h3", kind: "count", sel: "main h3", min: 2, filled: true, fail: "Faza 1: w `main` jest {actual} `<h3>`. Piątek i sobota to dwa `h3`." },
      { id: "s-alt", kind: "attr", sel: "img", attr: "alt", pattern: "^(?!\\S*\\.(?:jpe?g|png|webp|gif|avif)$).+", fail: "Faza 1: zdjęcie ma `alt`: {actual}. Opisz, co na nim widać." },
      { id: "s-bez-b-br", kind: "absent", sel: "b, br", fail: "Faza 1: znaczników `<b>`/`<br>` zostało: {actual}. Dni to nagłówki `h3`, a odstępy robi CSS." },
      { id: "s-link", kind: "source", in: "html", pattern: "kliknij tutaj|>\\s*(?:kliknij|tutaj|tu)\\s*</a", negate: true, fail: "Faza 1: link „Kliknij tutaj” albo „tutaj” nic nie mówi. Napisz, dokąd prowadzi, np. „Kup karnet”." },
      // Faza 2: wygląd
      { id: "w-kontener", kind: "style", sel: "main", prop: "max-width", equals: "960px", fail: "Faza 2: `max-width` na `main`: {actual}. Ma być `960px`." },
      { id: "w-menu-flex", kind: "style", sel: "nav", prop: "display", equals: "flex", width: 900, fail: "Faza 2: `display` menu: {actual}. Ma być `flex`." },
      { id: "w-karta", kind: "style", sel: ".karta", prop: "padding-top", not: "0px", fail: "Faza 2: karta programu nie ma `padding` (jest {actual}). Tekst klei się do ramki." },
      // Faza 3: telefon
      { id: "t-menu-kolumna", kind: "layout", a: "nav a", b: "nav a + a, nav li + li a", relation: "above", width: 375, fail: "Faza 3: przy 375 px linki menu nadal stoją obok siebie. Daj `flex-direction: column` w `@media`." },
      { id: "t-menu-rzad", kind: "layout", a: "nav a", b: "nav a + a, nav li + li a", relation: "leftOf", width: 900, fail: "Faza 3: przy 900 px linki menu mają stać obok siebie. Kolumna tylko na telefonie." },
      { id: "t-img", kind: "style", sel: "img", prop: "max-width", equals: "100%", width: 375, fail: "Faza 3: zdjęcie ma `max-width: {actual}` i wystaje poza ekran. Daj `max-width: 100%`." },
    ],
    hints: [
      "HTML: `header`, `h1`, `nav`, `main`, `section`, `article class=\"karta\"`, `h2`, `h3`, `footer`, `alt`. CSS: `max-width`, `display: flex`, `padding`, `@media (max-width: 600px)` z `flex-direction: column`, `img { max-width: 100%; }`.",
      "<header>\n  <h1>___</h1>\n  <nav>...3 linki...</nav>\n</header>\n<main>\n  <img src=\"scena.jpg\" alt=\"___\" ...>\n  <section>\n    <h2>Program</h2>\n    <article class=\"karta\">\n      <h3>Piątek</h3>\n      <p>...</p>\n    </article>\n  </section>\n</main>\n<footer>...</footer>\n\n/* CSS */\nmain { max-width: ___; margin: 0 auto; }\nnav { display: ___; }\n.karta { padding: ___; }\nimg { max-width: ___; }\n@media (max-width: 600px) {\n  nav { flex-direction: ___; }\n}",
    ],
    explain:
      "Najpierw znaczenie (znaczniki z nazwą, jeden `h1`, `alt`, opisowy link), potem wygląd (kontener, flex, odstępy), na końcu telefon (`@media` i obraz, który nie wystaje). Tak wygląda porządna strona dla człowieka, Google i czytnika ekranu.",
    concepts: ["boss", "semantyka", "naglowki-hierarchia", "alt", "linki-opisowe", "flex", "responsywnosc"],
    slide: { deck, index: 35 },
    roasts: ["Zupa z divów była zimna, ale Ty podałeś danie główne 🍲"],
  },
];
