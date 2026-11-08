/** Gra SEO, świat 3 · Kuchnia On-page (seo-wyklad S55–S66): title, opis, nagłówki, treść, linki wewnętrzne, URL, obrazy, JSON-LD. */
import type { Task } from "../../types";

const deck = "seo-wyklad";

const headStarter = `<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8">
  <title>Szprycha | rowery, rowery dziecięce, tanie rowery, rower 20 cali, rowery dla dzieci, rowery Wrocław</title>
  <meta name="description" content="Rowery.">
</head>
<body>
  <h1>Rower dziecięcy 20 cali</h1>
  <p>Lekkie rowery dla dzieci 6–9 lat (115–135 cm wzrostu). Darmowa dostawa od 299 zł, zwrot do 30 dni.</p>
</body>
</html>`;

const headSolution = `<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8">
  <title>Rower dziecięcy 20 cali dla 6–9 lat, dostawa 0 zł – Szprycha</title>
  <meta name="description" content="Lekkie rowery dziecięce 20 cali dla dzieci 6–9 lat (115–135 cm wzrostu). Darmowa dostawa od 299 zł, zwrot do 30 dni. Sprawdź, który rozmiar pasuje do dziecka.">
</head>
<body>
  <h1>Rower dziecięcy 20 cali</h1>
  <p>Lekkie rowery dla dzieci 6–9 lat (115–135 cm wzrostu). Darmowa dostawa od 299 zł, zwrot do 30 dni.</p>
</body>
</html>`;

/** Prostokąt-zdjęcie do makiety (bez plików z dysku). */
const photo = (fill: string) =>
  `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='70'%3E%3Crect width='120' height='70' rx='6' fill='${fill}'/%3E%3Ccircle cx='35' cy='50' r='13' fill='none' stroke='rgb(255,255,255)' stroke-width='4'/%3E%3Ccircle cx='85' cy='50' r='13' fill='none' stroke='rgb(255,255,255)' stroke-width='4'/%3E%3C/svg%3E`;

const auditCss = `body { font-family: Arial, sans-serif; margin: 12px; font-size: 14px; }
h1 { font-size: 20px; margin: 0 0 8px; }
.siatka { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
.k { border: 1px solid rgb(221, 221, 221); border-radius: 8px; padding: 8px; }
.k small { display: block; color: rgb(102, 102, 102); margin-bottom: 4px; }
.k p { margin: 4px 0; }
.k code { display: block; margin-top: 6px; font-size: 11px; background: rgb(245, 245, 245); padding: 4px; word-break: break-all; }
.adres { font-family: monospace; background: rgb(241, 243, 244); border-radius: 12px; padding: 4px 8px; font-size: 12px; }
.raport { font-size: 12px; }`;

const auditHtml = `<h1>Szprycha Mini 20: karta produktu do sprawdzenia</h1>
<div class="siatka">
  <div class="k" data-hs="adres">
    <small>Pasek adresu</small>
    <p class="adres">sklep.pl/index.php?id=4821&amp;cat=17</p>
    <code>https://sklep.pl/index.php?id=4821&amp;cat=17</code>
  </div>
  <div class="k" data-hs="zdjecie">
    <small>Zdjęcie główne (4,8 MB)</small>
    <img src="${photo("rgb(96,165,250)")}" alt="">
    <code>&lt;img src=&quot;IMG_0042.JPG&quot; alt=&quot;&quot;&gt;</code>
  </div>
  <div class="k" data-hs="tutaj">
    <small>Opis produktu</small>
    <p>Nie wiesz, jaki rozmiar? <a href="/poradnik/rozmiar-roweru">Kliknij tutaj</a>.</p>
    <code>&lt;a href=&quot;/poradnik/rozmiar-roweru&quot;&gt;Kliknij tutaj&lt;/a&gt;</code>
  </div>
  <div class="k" data-hs="sierota">
    <small>Raport crawlera: kask do roweru</small>
    <p class="raport">/kaski/kask-junior<br>linki wewnętrzne do strony: <strong>0</strong><br>tylko w sitemap.xml</p>
    <code>inlinks: 0 · depth: brak</code>
  </div>
  <div class="k" data-hs="okruszki">
    <small>Okruszki nad tytułem</small>
    <p><a href="/">Główna</a> › <a href="/rowery-dzieciece">Rowery dziecięce</a> › <a href="/rowery-dzieciece/20-cali">20 cali</a></p>
    <code>Główna → kategoria → 20 cali: 2 kliknięcia</code>
  </div>
  <div class="k" data-hs="galeria">
    <small>Galeria niżej na stronie (140 kB)</small>
    <img src="${photo("rgb(52,211,153)")}" alt="Zielony rower dziecięcy 20 cali z boku" width="120" height="70">
    <code>&lt;img src=&quot;rower-20-cali-zielony.webp&quot; alt=&quot;Zielony rower dziecięcy 20 cali z boku&quot; width=&quot;1200&quot; height=&quot;700&quot; loading=&quot;lazy&quot;&gt;</code>
  </div>
  <div class="k" data-hs="ozdobnik">
    <small>Falka pod nagłówkiem</small>
    <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='16'%3E%3Cpath d='M0 8 Q15 0 30 8 T60 8 T90 8 T120 8' fill='none' stroke='rgb(96,165,250)' stroke-width='3'/%3E%3C/svg%3E" alt="">
    <code>&lt;img src=&quot;falka.svg&quot; alt=&quot;&quot;&gt;</code>
  </div>
</div>`;

export const seoWorld3: Task[] = [
  {
    id: "s3-quiz-title",
    world: 3,
    type: "quiz",
    difficulty: 1,
    minutes: 0.6,
    prompt: "Kategoria rowerów 20 cali w sklepie Szprycha. Który `<title>` ma największą szansę na kliknięcie i na to, że Google go **nie przepisze**?",
    options: [
      "Rower dziecięcy 20 cali dla 6–9 lat – darmowa dostawa – Szprycha",
      "Szprycha – Strona główna",
      "Rowery, rowery dziecięce, rower 20 cali, tani rower, rowery dla dzieci, rowery Wrocław",
      "Kategoria 17",
    ],
    answer: 0,
    whyWrong: {
      1: "Marka na początku i zero informacji o produkcie. Do tego za krótki: Google chętnie podmieni go na tekst z H1.",
      2: "Upychanie fraz i ok. 85 znaków. Utnie się po ok. 600 px, a takie tytuły Google przepisuje najczęściej.",
      3: "Nic nie mówi człowiekowi ani robotowi. Tytuł nieopisowy to pierwszy kandydat do przepisania.",
    },
    explain: "Dobry title: główna fraza na początku, doprecyzowanie, powód do kliknięcia, marka na końcu. Ok. 50–60 znaków, czyli ok. 600 px, bo dłuższy zostanie ucięty.",
    concepts: ["title"],
    slide: { deck, index: 56 },
    roasts: ["„Kategoria 17” brzmi jak sala w szpitalu, a nie jak sklep z rowerami."],
  },
  {
    id: "s3-swipe-mity",
    world: 3,
    type: "swipe",
    difficulty: 2,
    minutes: 1.5,
    seconds: 60,
    prompt: "Fakt czy fejk? W kuchni on-page krąży dużo przepisów z 2009 roku. Przesuń w prawo, jeśli prawda, w lewo, jeśli fejk.",
    statements: [
      { text: "Meta description nie zmienia pozycji, ale zmienia liczbę kliknięć.", fact: true, why: "Opis to zaproszenie do kliknięcia. Na ranking nie wpływa." },
      { text: "Google liczy słowa: tekst krótszy niż 1000 słów nie wejdzie do TOP 10.", fact: false, why: "Google nie liczy słów. Tekst ma wyczerpać temat: cennik krótko, przewodnik długo." },
      { text: "Zmiana daty na „aktualizacja 2026” bez zmiany treści to uczciwe odświeżenie.", fact: false, why: "Zmiana samej daty bez treści to oszustwo, a nie świeżość." },
      { text: "Świeżość ma znaczenie, gdy temat się zmienia: ceny, przepisy, „najlepsze 2026”.", fact: true, why: "Poradnik ponadczasowy aktualizujesz dopiero wtedy, gdy się zdezaktualizuje." },
      { text: "Information gain to potwierdzony przez Google czynnik rankingowy.", fact: false, why: "To patent Google, nie potwierdzony czynnik. Ale własne dane i testy i tak wyróżniają stronę." },
      { text: "Gdy Google przepisuje tytuł, najczęściej bierze tekst z H1.", fact: true, why: "Dlatego H1 też musi dobrze opisywać stronę." },
      { text: "W 2026 rozwijane FAQ w wynikach dostanie każdy sklep z danymi `FAQPage`.", fact: false, why: "Od 2023 FAQ pokazuje się tylko stronom rządowym i medycznym." },
      { text: "Opis strony warto pisać tak, żeby nie powtarzał tytułu słowo w słowo.", fact: true, why: "Opis ma dodać konkret: cenę, czas, liczbę, powód, by wybrać właśnie Was." },
    ],
    explain: "Opis wpływa na kliknięcia, nie na pozycję. Google nie liczy słów ani nie nagradza samej daty, a FAQ i HowTo w 2026 prawie nie dają wyróżnień.",
    concepts: ["meta-description", "tresc", "dane-strukturalne"],
    slide: { deck, index: 61 },
  },
  {
    id: "s3-code-head",
    world: 3,
    type: "code",
    variant: "fix",
    difficulty: 2,
    minutes: 2,
    edit: "html",
    prompt:
      "Napraw `<head>` kategorii. **Title**: fraza „Rower…” na początku, marka „Szprycha” na końcu, 40–65 znaków. **Meta description**: konkret o produkcie, 120–160 znaków.",
    starter: { html: headStarter },
    solution: { html: headSolution },
    rules: [
      { id: "title-len", kind: "text", sel: "head title", pattern: "^.{40,65}$", fail: "Tytuł {actual}… ma złą długość. Celuj w ok. 50–60 znaków (ok. 600 px)." },
      { id: "title-start", kind: "text", sel: "head title", pattern: "^rower", fail: "Tytuł zaczyna się od {actual}. Główna fraza („Rower…”) idzie na początek." },
      { id: "title-brand", kind: "text", sel: "head title", pattern: "szprycha$", fail: "Marka „Szprycha” ma stać na samym końcu tytułu." },
      { id: "desc", kind: "exists", sel: 'head meta[name="description"]', fail: "Nie widzę `<meta name=\"description\">` w `<head>`." },
      {
        id: "desc-len",
        kind: "attr",
        sel: 'meta[name="description"]',
        attr: "content",
        pattern: "^.{120,160}$",
        fail: "Opis to {actual}. Napisz ok. 150–160 znaków: wiek, wzrost, dostawa, zwrot.",
      },
    ],
    hints: [
      "Title: fraza, doprecyzowanie, powód, marka. Description: dwa zdania z konkretami (wiek, cm, dostawa).",
      '<title>Rower dziecięcy 20 cali ___ – Szprycha</title>\n<meta name="description" content="Lekkie rowery ___. Darmowa dostawa ___.">',
    ],
    explain:
      "Title to nagłówek Waszej reklamy w wynikach: fraza na początku, marka na końcu, ok. 600 px. Description nie zmienia pozycji, ale ok. 150–160 znaków konkretu zachęca do kliknięcia.",
    concepts: ["title", "meta-description"],
    slide: { deck, index: 56 },
    roasts: ["Ten tytuł ma więcej przecinków niż lista zakupów Janusza Pozycjonera."],
  },
  {
    id: "s3-spot-naglowki",
    world: 3,
    type: "spot",
    difficulty: 2,
    minutes: 1,
    prompt: "Spis treści poradnika ma **3 błędy**. Kliknij linie, w których są.",
    lines: [
      "<h1>Promocja! −20% na wszystko</h1>",
      "<h1>Jak dobrać rower do wzrostu dziecka</h1>",
      "  <h2>Tabela rozmiarów: wzrost i cale</h2>",
      "  <h2>Rower 16 cali: dla kogo</h2>",
      "  <h2>Rower 20 cali: dla kogo</h2>",
      "        <h4>Z przerzutkami czy bez</h4>",
      '  <p class="duzy-tekst">Rower 24 cale: dla kogo</p>',
      "  <h2>Najczęstsze błędy przy zakupie</h2>",
    ],
    bugs: {
      0: "„Promocja!” jako `<h1>` z szablonu to klasyczna pułapka. Na stronie są teraz dwa H1, a główny nie mówi, o czym jest strona.",
      5: "Przeskok z `<h2>` od razu do `<h4>`. Podsekcja sekcji „20 cali” to `<h3>`.",
      6: "Tytuł sekcji udaje nagłówek klasą CSS. Dla robota to zwykły akapit, więc sekcja znika ze spisu treści. Ma być `<h2>`.",
    },
    explain: "Nagłówki to spis treści: jeden H1, sekcje w H2, podsekcje w H3, bez przeskakiwania poziomów. Wygląd zmienia CSS, a nie poziom nagłówka.",
    concepts: ["naglowki"],
    slide: { deck, index: 59 },
  },
  {
    id: "s3-hotspot-produkt",
    world: 3,
    type: "hotspot",
    difficulty: 2,
    minutes: 1.3,
    prompt: "Audyt karty produktu. Pod każdym kawałkiem jest jego kod albo dane. Kliknij **wszystkie** kawałki z problemem, a potem „Sprawdź”.",
    page: { html: auditHtml, css: auditCss },
    spots: {
      adres: "`index.php?id=4821&cat=17` nic nie mówi człowiekowi. Dobry adres: `sklep.pl/rowery-dzieciece/20-cali`: krótki, małymi literami, z myślnikami.",
      zdjecie: "Zdjęcie produktu z pustym `alt`, nazwą `IMG_0042.JPG`, w 4,8 MB i bez wymiarów. Brakuje opisu, nazwy pliku z treścią, formatu WebP i `width`/`height`, przez co układ skacze.",
      tutaj: "„Kliknij tutaj” nie mówi, dokąd prowadzi link. Opisowy anchor: „tabela rozmiarów rowerów dziecięcych”.",
      sierota: "Strona bez żadnego linku wewnętrznego to strona sierota. Robot i autorytet nie mają jak do niej dojść, sama mapa witryny to za mało.",
    },
    decoys: {
      okruszki: "Okruszki to porządne linki wewnętrzne: produkt jest 2 kliknięcia od głównej, a limit to ok. 3.",
      galeria: "Opisowy alt, nazwa pliku z treścią, WebP, wymiary w kodzie i `loading=\"lazy\"` poniżej pierwszego ekranu. Wzorowo.",
      ozdobnik: "Falka to czysta ozdoba, więc pusty `alt=\"\"` jest poprawny: czytnik ekranu ją pominie.",
    },
    explain:
      "Adres krótki i czytelny, zdjęcia opisane i lekkie, z wymiarami w kodzie, linki z opisowym tekstem, a każda ważna strona najwyżej 3 kliknięcia od głównej. Zero stron sierot.",
    concepts: ["url", "obrazy", "linki-wewnetrzne"],
    slide: { deck, index: 64 },
  },
  {
    id: "s3-cloze-jsonld",
    world: 3,
    type: "cloze",
    difficulty: 2,
    minutes: 1,
    prompt: "Uzupełnij dane strukturalne produktu, żeby w wynikach mogły pojawić się cena i dostępność.",
    code: `<script type="[[0]]">
{
  "@context": "https://[[1]]",
  "@type": "[[2]]",
  "name": "Rower dziecięcy Szprycha Mini 20",
  "offers": {
    "@type": "Offer",
    "price": "1299",
    "priceCurrency": "[[3]]",
    "availability": "https://schema.org/InStock"
  },
  "aggregateRating": { "@type": "AggregateRating",
    "ratingValue": "4.7", "reviewCount": "38" }
}
</script>`,
    gaps: [
      {
        accept: ["application/ld+json"],
        options: ["application/ld+json", "text/javascript", "schema", "text/json"],
        why: "JSON-LD (JSON for Linked Data) siedzi w `<script type=\"application/ld+json\">`. To format, który zaleca Google.",
      },
      { accept: ["schema.org"], options: ["schema.org", "google.com", "json-ld.org", "w3.org"], why: "Słownik typów to `schema.org`, wspólne dzieło Google, Microsoftu, Yahoo i Yandexu z 2011 roku." },
      { accept: ["Product"], options: ["Product", "Offer", "FAQPage", "Article"], why: "Opisujesz cały produkt, więc `Product`. `Offer` to tylko oferta w środku: cena i dostępność." },
      { accept: ["PLN"], options: ["PLN", "zł", "1299", "InStock"], why: "Waluta w kodzie ISO: `PLN`. „zł” to zapis dla ludzi, a cena stoi w osobnym polu `price`." },
    ],
    explain: "Dane strukturalne opisują stronę dla maszyn. `Product` z `offers` (cena, waluta, dostępność) i `aggregateRating` może dać w wynikach cenę, dostępność i gwiazdki.",
    concepts: ["dane-strukturalne"],
    slide: { deck, index: 65 },
  },
  {
    id: "s3-duel-tresc",
    world: 3,
    type: "duel",
    difficulty: 2,
    minutes: 0.7,
    prompt: "Który początek poradnika lepiej trafia w intencję zapytania i daje **information gain**, czyli coś, czego nie ma w pierwszej dziesiątce?",
    html: `Zapytanie w Google:
jaki rower dla dziecka 120 cm`,
    a: "Wybór roweru dla dziecka to ważna decyzja. Rower powinien być dobrze dopasowany, bo wpływa to na komfort i bezpieczeństwo. W tym artykule omówimy…",
    b: "120 cm wzrostu → rower 20 cali. Sprawdziliśmy na 40 rowerach: dzieciom 115–135 cm 20 cali pasowało w 9 na 10 przymiarek. Tabela niżej.",
    answer: "b",
    whyWrong:
      "Lewy to wata: zero odpowiedzi i zero nowych informacji, takie zdanie ma każdy z dziesięciu wyników. Prawy odpowiada w pierwszym zdaniu i dokłada własny test.",
    explain: "Odpowiedź na początku, szczegóły niżej, a do tego coś własnego: dane, testy, zdjęcia, narzędzie. Information gain to patent Google, ale sama zasada dobrze opisuje, za co ludzie klikają.",
    concepts: ["tresc"],
    slide: { deck, index: 60 },
    roasts: ["„W tym artykule omówimy…” to najdłuższa droga do nikąd w historii internetu."],
  },

  // ---- Rewanże ------------------------------------------------------------------
  {
    id: "s3-r-61",
    world: 3,
    rematch: true,
    type: "numeric",
    difficulty: 1,
    minutes: 0.5,
    prompt: "W badaniu 81 tys. tytułów Google zmienił w wynikach na własne... ile procent?",
    answer: 61,
    unit: "%",
    whyWrong: {
      10: "Dużo więcej. Google przepisuje tytuły nagminnie, zwłaszcza za krótkie, za długie i upchane.",
      100: "Nie wszystkie. Dobry, opisowy tytuł zwykle zostaje.",
      50: "Blisko, ale badanie Zyppy z 2022 podaje 61%.",
    },
    fallbackWhy: "Według badania Zyppy (2022, 81 tys. tytułów) Google przepisuje 61% tytułów. Inne badania podają od 33% do 65%.",
    explain: "Google przepisuje 61% tytułów: najczęściej za krótkie, za długie, upchane frazami albo nieopisowe. Zamiennik bierze zwykle z H1.",
    concepts: ["title"],
    slide: { deck, index: 57 },
  },
  {
    id: "s3-r-description",
    world: 3,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Na co wpływa dobrze napisany **meta description**?",
    options: ["na decyzję o kliknięciu", "na pozycję w wynikach", "na szybkość strony", "na indeksowanie strony"],
    answer: 0,
    whyWrong: {
      1: "Opis nie jest czynnikiem rankingowym. Pozycji nie podbije.",
      2: "To jedna linijka w `<head>`. Na szybkość nie ma wpływu.",
      3: "Indeksowaniem rządzą `robots.txt`, `noindex` i linki, a nie opis.",
    },
    explain: "Meta description to zaproszenie do kliknięcia: konkret, cena, powód. Ok. 150–160 znaków, a Google i tak często bierze fragment z treści.",
    concepts: ["meta-description"],
    slide: { deck, index: 58 },
  },
  {
    id: "s3-r-h1",
    world: 3,
    rematch: true,
    type: "rebus",
    difficulty: 1,
    minutes: 0.5,
    emoji: "1️⃣ 👑 📰",
    prompt: "Jeden na stronę, najważniejszy nagłówek. Wpisz sam znacznik, bez nawiasów.",
    accept: ["h1"],
    whyWrong: "To `h1`. Sekcje to `h2`, podsekcje `h3`.",
    explain: "`<h1>` jest jeden i mówi, o czym jest cała strona. Gdy Google przepisuje title, często bierze właśnie jego tekst.",
    concepts: ["naglowki"],
    slide: { deck, index: 59 },
  },
  {
    id: "s3-r-swiezosc",
    world: 3,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Poradnik „Jak napompować dętkę” z 2021 roku jest nadal aktualny. Co zrobić ze świeżością?",
    options: [
      "nic, aktualizować dopiero, gdy coś się zdezaktualizuje",
      "co miesiąc zmieniać datę na bieżącą",
      "dopisać 2000 słów, żeby był dłuższy",
      "dodać „2026” do tytułu bez zmian w treści",
    ],
    answer: 0,
    whyWrong: {
      1: "Zmiana samej daty bez treści to oszustwo, a nie świeżość.",
      2: "Google nie liczy słów. Wata nie pomaga, tylko męczy czytelnika.",
      3: "To ta sama sztuczka co zmiana daty. Tytuł obiecuje coś, czego w treści nie ma.",
    },
    explain: "Świeżość liczy się przy tematach, które się zmieniają (ceny, przepisy, rankingi roku). Poradnik ponadczasowy aktualizujesz, gdy się zdezaktualizuje.",
    concepts: ["tresc"],
    slide: { deck, index: 61 },
  },
  {
    id: "s3-r-sierota",
    world: 3,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Co to jest **strona sierota**?",
    options: [
      "strona, do której nie prowadzi żaden link wewnętrzny",
      "strona bez zdjęć",
      "strona z kodem 404",
      "strona, która ma tylko jeden nagłówek",
    ],
    answer: 0,
    whyWrong: {
      1: "Zdjęcia nie mają tu nic do rzeczy. Chodzi o linki prowadzące do strony.",
      2: "404 to strona, której nie ma. Sierota istnieje, tylko nikt do niej nie linkuje.",
      3: "Jeden H1 to akurat dobra praktyka.",
    },
    explain: "Robot i autorytet chodzą po linkach. Ważne strony mają być najwyżej 3 kliknięcia od głównej i mieć linki w treści, nie tylko w menu.",
    concepts: ["linki-wewnetrzne"],
    slide: { deck, index: 62 },
  },
  {
    id: "s3-r-url",
    world: 3,
    rematch: true,
    type: "duel",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Który adres strony kategorii jest lepszy?",
    html: "Kategoria: rowery dziecięce 20 cali",
    a: "sklep.pl/rowery-dzieciece/20-cali",
    b: "sklep.pl/Rowery_Dziecięce/20Cali",
    answer: "a",
    whyWrong: "Prawy ma wielkie litery, podkreślnik i polskie znaki. W pasku adresu zmieni się w krzaczki z `%C4%99`, a wielkość liter rodzi duplikaty.",
    explain: "Dobry adres jest krótki, czytelny i stały: małe litery, myślniki, bez polskich znaków, z kategorią w ścieżce.",
    concepts: ["url"],
    slide: { deck, index: 63 },
  },
  {
    id: "s3-r-obraz",
    world: 3,
    rematch: true,
    type: "cloze",
    difficulty: 1,
    minutes: 0.6,
    prompt: "Zdjęcie w galerii, daleko pod pierwszym ekranem. Uzupełnij luki.",
    code: `<img src="rower-20-cali-niebieski.[[0]]"
     alt="Niebieski rower dziecięcy 20 cali"
     width="1200" height="700"
     loading="[[1]]">`,
    gaps: [
      { accept: ["webp"], options: ["webp", "bmp", "psd", "tiff"], why: "WebP (albo AVIF) waży kilka razy mniej niż JPG przy tej samej jakości." },
      { accept: ["lazy"], options: ["lazy", "eager", "slow", "later"], why: "`loading=\"lazy\"` wczytuje obraz dopiero, gdy użytkownik do niego przewinie." },
    ],
    explain: "Obraz dla wyszukiwarki: opisowy alt i nazwa pliku z treścią. Dla szybkości: WebP, wymiary w kodzie (układ nie skacze) i leniwe ładowanie poniżej pierwszego ekranu.",
    concepts: ["obrazy"],
    slide: { deck, index: 64 },
  },
  {
    id: "s3-r-faq",
    world: 3,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Sklep rowerowy chce w 2026 dostać wyróżnienie w wynikach. Które dane strukturalne mają realny sens?",
    options: ["`Product` z ceną i dostępnością", "`FAQPage` z pytaniami o dostawę", "`HowTo` z instrukcją montażu", "`meta keywords` z listą fraz"],
    answer: 0,
    whyWrong: {
      1: "Od 2023 rozwijane FAQ dostają tylko strony rządowe i medyczne.",
      2: "HowTo wycofano w 2023. Instrukcja może zostać, ale wyróżnienia nie da.",
      3: "To nie dane strukturalne, tylko relikt ignorowany przez Google od 2009.",
    },
    explain: "W 2026 działają m.in. Product (cena, dostępność, oceny), firma lokalna, okruszki, przepis, wydarzenie i oferta pracy. FAQ i HowTo praktycznie zniknęły.",
    concepts: ["dane-strukturalne"],
    slide: { deck, index: 66 },
  },
];
