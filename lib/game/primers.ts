/**
 * Przypominajka przed światem i ściąga w trakcie: 3–4 najważniejsze fakty i jeden przykład kodu.
 * Nie jest tajna (bez odpowiedzi do zadań), więc może trafić do przeglądarki od razu.
 */

export type Primer = { facts: string[]; example: { lang: "html" | "css"; code: string } };

/** Przypominajki gry HTML (paczki mają własne: PackMeta.primers). */
export const PRIMERS: Record<number, Primer> = {
  1: {
    facts: [
      "Strona to pliki: **HTML** (treść i struktura), **CSS** (wygląd), JavaScript (zachowanie).",
      "Element = znacznik otwierający + treść + zamykający: `<p>Tekst</p>`. Zamykasz w odwrotnej kolejności.",
      "Jeden `<h1>` na stronę, rozdziały w `<h2>`. Ważne: `<strong>`, akcent: `<em>`.",
      "Lista z kropkami `<ul>`, z numerami `<ol>`, punkt zawsze w `<li>`.",
    ],
    example: {
      lang: "html",
      code: `<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8">
  <title>O mnie</title>
</head>
<body>
  <h1>Cześć!</h1>
  <ul>
    <li>góry</li>
  </ul>
</body>
</html>`,
    },
  },
  2: {
    facts: [
      "Link: `<a href=\"adres\">tekst</a>`. Ścieżka względna (`hobby.html`, `img/foto.jpg`, `../index.html`) albo pełny adres `https://…`.",
      "Obraz: `<img src=\"…\" alt=\"opis\">`. `alt` czyta czytnik ekranu i Google. Ozdobnik: `alt=\"\"`.",
      "Tabela tylko do danych: `table` → `tr` (wiersz) → `th` (nagłówek) i `td` (komórka).",
      "Struktura: `header`, `nav`, `main`, `footer`. Komentarz: `<!-- -->`.",
    ],
    example: {
      lang: "html",
      code: `<nav>
  <a href="index.html">Start</a>
  <a href="hobby.html">Hobby</a>
</nav>
<img src="img/gory.jpg" alt="Szczyt Giewontu o świcie">`,
    },
  },
  3: {
    facts: [
      "Reguła: `selektor { właściwość: wartość; }`. Arkusz podpinasz w `head`: `<link rel=\"stylesheet\" href=\"style.css\">`.",
      "Selektory: `p` (znacznik), `.klasa`, `#id`, `nav a` (potomek), `h1, h2` (grupa), `a:hover`.",
      "Kolory: nazwa (`tomato`), hex (`#ff6347`), `rgb(255 99 71)`.",
      "Konflikt: wygrywa bardziej szczegółowy selektor, a przy remisie późniejsza reguła.",
    ],
    example: {
      lang: "css",
      code: `body {
  font-family: "Inter", sans-serif;
  line-height: 1.6;
}
.wazne { color: #e8542f; }
nav a:hover { text-decoration: underline; }`,
    },
  },
  4: {
    facts: [
      "Specyficzność: id > klasa > znacznik. Atrybut `style` w HTML bije wszystkie selektory.",
      "Pudełko od środka: treść, `padding`, `border`, `margin`. `box-sizing: border-box` wlicza padding i ramkę w szerokość.",
      "Blokowe (`div`, `p`) biorą całą szerokość, liniowe (`span`, `a`) płyną w tekście.",
      "Kontener: `max-width` + `margin: 0 auto`. Jednostki: `px`, `%`, `rem` (1rem = 16px).",
    ],
    example: {
      lang: "css",
      code: `* { box-sizing: border-box; }
.karta {
  padding: 1.5rem;
  border: 1px solid #ddd;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgb(0 0 0 / .15);
}`,
    },
  },
  5: {
    facts: [
      "`display: flex` dajesz **rodzicowi**. Ustawiają się jego bezpośrednie dzieci.",
      "`justify-content` rozkłada wzdłuż osi głównej, `align-items` w poprzek. `gap` to odstęp między dziećmi.",
      "Telefon: `<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">` i `img { max-width: 100%; }`.",
      "`@media (max-width: 600px) { … }` działa tylko na wąskich ekranach.",
    ],
    example: {
      lang: "css",
      code: `.menu {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
}
@media (max-width: 600px) {
  .menu { flex-direction: column; }
}`,
    },
  },
  6: {
    facts: [
      "Strona ma trzech odbiorców: człowieka, Google i czytnik ekranu.",
      "W `head`: `title`, `meta name=\"description\"`, `meta name=\"viewport\"`, `og:*` (podgląd linku).",
      "Landmarki: `header`, `nav`, `main` (jeden), `section`, `article`, `aside`, `footer`. Nagłówki bez przeskakiwania poziomów.",
      "Dostępność: opisowe linki (nie „kliknij tutaj”), kontrast min. 4,5:1, `label` przy polu, obsługa klawiaturą.",
    ],
    example: {
      lang: "html",
      code: `<header>…</header>
<nav aria-label="Główne">…</nav>
<main>
  <h1>Kawiarnia</h1>
  <a href="menu.html">Zobacz menu</a>
</main>
<footer>…</footer>`,
    },
  },
  7: {
    facts: [
      "Boss to jedna strona z „zupy divów”. Naprawiasz ją w trzech fazach: semantyka, wygląd, telefon.",
      "Faza 1: zamień `div` na `header`, `nav`, `main`, `footer`, popraw nagłówki i `alt`.",
      "Faza 2: `main` z `max-width` + `margin: 0 auto`, menu we flexie (linki zostają bezpośrednio w `nav`), klasa `karta` zostaje.",
      "Faza 3: `@media` na wąski ekran i obrazy `max-width: 100%`.",
    ],
    example: {
      lang: "css",
      code: `main { max-width: 960px; margin: 0 auto; }
nav { display: flex; gap: 1rem; }
@media (max-width: 600px) {
  nav { flex-direction: column; }
}`,
    },
  },
};
