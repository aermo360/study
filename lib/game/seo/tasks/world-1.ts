/** Gra SEO, świat 1 · Wioska Robotów (seo-wyklad S1–S16): SEO a SEM, historia, pięć etapów, indeks, kanonikalizacja, ranking. */
import type { Task } from "../../types";

const deck = "seo-wyklad";

const adresyCss = `body { font-family: Arial, sans-serif; margin: 12px; font-size: 13px; color: rgb(32, 33, 36); }
h2 { font-size: 15px; margin: 0 0 4px; }
.glowny { background: rgb(232, 240, 254); border-radius: 6px; padding: 6px 10px; margin-bottom: 8px; }
.wiersz { display: grid; grid-template-columns: 310px 1fr; gap: 10px; border-bottom: 1px solid rgb(232, 234, 237); padding: 6px 4px; }
.wiersz code { font-size: 12px; color: rgb(26, 13, 171); }
.wiersz span { color: rgb(95, 99, 104); }
.naglowek { font-weight: bold; color: rgb(95, 99, 104); border-bottom: 2px solid rgb(218, 220, 224); }`;

const adresyHtml = `<h2>Search Console › Strony › pobrane adresy</h2>
<div class="glowny">Główny adres: <code>https://sklep.pl/rower-dzieciecy</code> · tytuł „Rower dziecięcy 20 cali – Szprycha”</div>
<div class="wiersz naglowek"><div>Adres</div><div>Tytuł strony</div></div>
<div class="wiersz" data-hs="www"><code>https://www.sklep.pl/rower-dzieciecy</code><span>Rower dziecięcy 20 cali – Szprycha</span></div>
<div class="wiersz" data-hs="kaski"><code>https://sklep.pl/kaski</code><span>Kaski rowerowe dla dzieci – Szprycha</span></div>
<div class="wiersz" data-hs="http"><code>http://sklep.pl/rower-dzieciecy</code><span>Rower dziecięcy 20 cali – Szprycha</span></div>
<div class="wiersz" data-hs="cale24"><code>https://sklep.pl/rower-dzieciecy-24-cale</code><span>Rower dziecięcy 24 cale – Szprycha</span></div>
<div class="wiersz" data-hs="utm"><code>https://sklep.pl/rower-dzieciecy?utm_source=fb</code><span>Rower dziecięcy 20 cali – Szprycha</span></div>
<div class="wiersz" data-hs="sciezka"><code>https://sklep.pl/rowery/dzieciece/rower-dzieciecy</code><span>Rower dziecięcy 20 cali – Szprycha</span></div>
<div class="wiersz" data-hs="kategoria"><code>https://sklep.pl/rowery/dzieciece</code><span>Rowery dziecięce: 16, 20 i 24 cale – Szprycha</span></div>`;

export const seoWorld1: Task[] = [
  {
    id: "s1-quiz-sem",
    world: 1,
    type: "quiz",
    difficulty: 1,
    minutes: 0.6,
    prompt: "Sklep rowerowy wyłącza cały budżet reklam w Google. Co dzieje się z ruchem z **reklam (SEM)**, a co z ruchem z **SEO**?",
    options: [
      "Ruch z reklam znika od razu, ruch z SEO zostaje",
      "Znikają oba, bo Google karze sklepy, które przestały płacić",
      "Ruch z SEO znika, a z reklam trzyma się jeszcze miesiącami",
      "Nic się nie zmienia, bo SEO i SEM to dwie nazwy tego samego",
    ],
    answer: 0,
    whyWrong: {
      1: "Bezpłatne wyniki nie zależą od budżetu reklam. Google nie karze ani nie nagradza pozycji za kupowanie reklam.",
      2: "Odwrotnie. Reklama działa, dopóki płacisz za każde kliknięcie. SEO buduje się miesiącami, ale potem trwa.",
      3: "SEO to bezpłatne wyniki, a SEM w Polsce to zwykle płatne reklamy. Inny mechanizm i inne miejsce na stronie wyników.",
    },
    explain:
      "SEO (Search Engine Optimization) to praca nad bezpłatnymi wynikami: efekt po miesiącach, ale trwa latami. SEM (Search Engine Marketing) to reklamy z opłatą za kliknięcie (CPC, cost per click): ruch od pierwszego dnia, który kończy się razem z budżetem.",
    concepts: ["seo-sem"],
    slide: { deck, index: 4 },
    roasts: ["Spokojnie, nawet dyrektor marketingu czasem myli SEO z SEM. Raz."],
  },
  {
    id: "s1-order-algorytmy",
    world: 1,
    type: "order",
    difficulty: 2,
    minutes: 1.3,
    prompt: "Od rozumienia języka do odpowiedzi AI. Ułóż zmiany w Google **od najstarszej do najnowszej**.",
    lines: [
      "RankBrain: uczenie maszynowe pomaga rozumieć nowe, nieznane zapytania",
      "BERT: model językowy rozumie kontekst i małe słowa, jak „do” czy „bez”",
      "Mobile-first i Page Experience: liczy się wersja na telefon i wygoda strony",
      "Helpful Content: cios w treści pisane pod wyszukiwarkę, a nie dla ludzi",
      "Polityki spamu i AI Overviews: koniec masowych treści, odpowiedzi AI nad wynikami",
      "Tryb AI w Polsce: rozmowa z wyszukiwarką zamiast listy linków",
    ],
    explain:
      "RankBrain (2015), BERT (2019), Mobile-first i Page Experience (2021), Helpful Content (2022), polityki spamu i AI Overviews (2024), tryb AI w Polsce (2025). Kierunek jest jeden: od dopasowania słów do rozumienia pytania i podawania gotowej odpowiedzi.",
    concepts: ["historia"],
    slide: { deck, index: 7 },
    roasts: ["Tryb AI przed RankBrainem? Ktoś tu ma wehikuł czasu i zero historii przeglądania."],
  },
  {
    id: "s1-match-triki",
    world: 1,
    type: "match",
    difficulty: 2,
    minutes: 1.1,
    prompt: "Każda duża aktualizacja Google zamknęła jakiś trik. Połącz trik z tym, co go zabiło.",
    pairs: [
      { left: "Słowo kluczowe powtórzone 40 razy w tekście", right: "Florida (2003)" },
      { left: "Tysiące cienkich, kopiowanych podstron", right: "Panda (2011)" },
      { left: "Linki kupione hurtem z farm", right: "Penguin (2012)" },
      { left: "Strona, która działa tylko na komputerze", right: "Mobile-first" },
      { left: "Setki tekstów z AI, których nikt nie sprawdził", right: "Polityki spamu (2024)" },
    ],
    explain:
      "Florida uderzyła w upychanie słów kluczowych, Panda w farmy treści i cienkie strony, Penguin w kupione linki, Mobile-first w strony tylko na komputer, a polityki spamu z 2024 roku w masowe teksty z AI. Trik działa krótko, a strona zbudowana na nim traci ruch z dnia na dzień.",
    concepts: ["historia"],
    slide: { deck, index: 8 },
  },
  {
    id: "s1-order-etapy",
    world: 1,
    type: "order",
    difficulty: 1,
    minutes: 1,
    prompt: "Ułóż drogę strony od robota do wyniku w Google. Nazw etapów tu nie ma: rozpoznaj każdy po opisie.",
    lines: [
      "Robot dowiaduje się, że adres istnieje: z linku albo z mapy witryny",
      "Googlebot wysyła zapytanie do serwera i ściąga kod HTML",
      "Google wykonuje JavaScript i widzi stronę tak jak przeglądarka",
      "Google analizuje treść i zapisuje stronę w swojej bazie stron",
      "Na konkretne zapytanie Google wybiera pasujące strony i układa je w kolejności",
    ],
    explain:
      "Odkrycie, pobranie, renderowanie, indeksowanie, ranking. Każdy etap zależy od poprzedniego: strona, której robot nie znalazł albo nie zaindeksował, w ogóle nie walczy o pozycję. Dlatego połowa problemów SEO siedzi w pierwszych etapach, a nie w rankingu.",
    concepts: ["etapy"],
    slide: { deck, index: 10 },
  },
  {
    id: "s1-swipe-budzet",
    world: 1,
    type: "swipe",
    difficulty: 2,
    minutes: 1.3,
    seconds: 48,
    prompt: "Skąd robot wie o stronie i ile stron pobierze? W prawo, jeśli prawda, w lewo, jeśli fejk.",
    statements: [
      {
        text: "Firma z 50 podstronami musi walczyć o budżet indeksowania.",
        fact: false,
        why: "Budżet indeksowania to problem dużych sklepów z tysiącami adresów. 50 podstron robot pobierze bez trudu.",
      },
      { text: "Gdy serwer odpowiada wolno, robot przychodzi rzadziej.", fact: true, why: "Robot nie chce przeciążyć serwera, więc zwalnia. Wolny serwer = mniej pobranych stron." },
      {
        text: "Tysiące adresów z `?sort=` i filtrami zjadają budżet indeksowania.",
        fact: true,
        why: "Każda kombinacja sortowania i filtrów to osobny adres. Robot traci czas na kopie zamiast na nowe produkty.",
      },
      {
        text: "Przekierowanie ze starego adresu to też droga, którą robot odkrywa stronę.",
        fact: true,
        why: "Drogi odkrycia: linki, mapa witryny, zgłoszenie w Search Console i przekierowania ze starych adresów.",
      },
      {
        text: "Zgłoszenie adresu w Search Console gwarantuje, że strona trafi do indeksu.",
        fact: false,
        why: "Zgłoszenie przyspiesza odkrycie, ale o indeksowaniu decyduje Google, np. po ocenie jakości i duplikatów.",
      },
      {
        text: "Robot pobiera całą witrynę naraz, gdy tylko ją znajdzie.",
        fact: false,
        why: "Robot nie pobiera wszystkiego naraz. Rozkłada pracę w czasie i częściej wraca tam, gdzie coś się zmienia.",
      },
    ],
    explain:
      "Robot odkrywa adresy z linków, mapy witryny, zgłoszeń w Search Console i przekierowań. Budżet indeksowania (crawl budget) to liczba adresów, które robot pobierze w danym czasie: zjadają go wolny serwer i tysiące zbędnych adresów, ale martwią się nim duże sklepy, nie małe firmy.",
    concepts: ["budzet-indeksowania", "odkrycie"],
    slide: { deck, index: 11 },
    roasts: ["Wizytówka fryzjera z pięcioma podstronami boi się o crawl budget. Bro, robot zwiedzi ją szybciej niż kolejkę do kasy."],
  },
  {
    id: "s1-quiz-js",
    world: 1,
    type: "quiz",
    difficulty: 2,
    minutes: 0.6,
    prompt:
      "Opisy rowerów w sklepie dopisuje JavaScript dopiero w przeglądarce. W kodzie HTML jest tylko pusty `<div id=\"opis\"></div>`. Co zobaczy robot AI, który **nie uruchamia** JavaScriptu?",
    options: [
      "Pusty `div`: opisu dla niego nie ma",
      "Pełny opis, bo roboty widzą to samo co ludzie",
      "Opis, ale dopiero po kilku dniach",
      "Kod skryptu zamieniony na zwykły tekst",
    ],
    answer: 0,
    whyWrong: {
      1: "Człowiek ogląda stronę po wykonaniu skryptów. Robot bez JavaScriptu dostaje tylko surowy HTML.",
      2: "Opóźnienie dotyczy Google, który renderuje strony w kolejce. Robot, który w ogóle nie uruchamia JS, nie zobaczy opisu nigdy.",
      3: "Robot nie zgaduje, co skrypt by wypisał. Bez wykonania kodu tekstu po prostu nie ma.",
    },
    explain:
      "Treść w samym HTML robot widzi od razu. Treść dopisywaną JavaScriptem Google musi wyrenderować (czasem z opóźnieniem), a część robotów AI nie robi tego wcale. Błąd w skrypcie to dla robota pusta strona.",
    concepts: ["renderowanie"],
    slide: { deck, index: 12 },
  },
  {
    id: "s1-cloze-indeks",
    world: 1,
    type: "cloze",
    difficulty: 2,
    minutes: 1,
    prompt: "Indeks odwrócony to skorowidz: przy każdym słowie lista stron, na których występuje. Uzupełnij luki.",
    code: `rower      → A, B, C
dziecięcy  → A, B
wzrost     → B
promocja   → A

„rower dziecięcy wzrost” → strona [[0]]
„rower promocja”         → strona [[1]]

indeks trzyma:  [[2]]
o nowym adresie robot dowie się z linków albo z pliku [[3]]`,
    gaps: [
      { accept: ["B"], options: ["B", "A", "C", "A i B"], why: "Tylko przy B są wszystkie trzy słowa: rower, dziecięcy i wzrost." },
      { accept: ["A"], options: ["A", "B", "C", "A, B i C"], why: "„promocja” jest tylko przy A, a „rower” też jest przy A." },
      {
        accept: ["słowo → strony"],
        options: ["słowo → strony", "strona → słowa", "strony po kolei", "adres → kod"],
        why: "„Odwrócony”, bo zamiast „strona → słowa” trzyma „słowo → strony”. Dlatego odpowiada w ułamku sekundy.",
      },
      {
        accept: ["sitemap.xml"],
        options: ["sitemap.xml", "robots.txt", "index.html", "style.css"],
        why: "Mapa witryny (`sitemap.xml`) to plik z listą adresów. `robots.txt` mówi, czego nie pobierać.",
      },
    ],
    explain:
      "Google nie czyta stron przy każdym zapytaniu, tylko ma gotowy skorowidz: przy słowie zapisane, gdzie ono występuje. Żeby strona tam trafiła, robot musi ją najpierw odkryć: z linków, z mapy witryny albo ze zgłoszenia w Search Console.",
    concepts: ["odwrocony-indeks", "odkrycie"],
    slide: { deck, index: 13 },
  },
  {
    id: "s1-code-canonical",
    world: 1,
    type: "code",
    variant: "fix",
    difficulty: 2,
    minutes: 2.2,
    edit: "html",
    prompt:
      "Ta strona otwiera się pod pięcioma adresami (lista w komentarzu). Dodaj w `<head>` znacznik `canonical` z adresem, który ma być główny: `https`, bez `www`, bez parametrów i z krótką ścieżką.",
    starter: {
      html: `<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8">
  <title>Rower dziecięcy 20 cali – Szprycha</title>
  <!-- Ta strona otwiera się pod pięcioma adresami:
    https://sklep.pl/rower-dzieciecy
    https://www.sklep.pl/rower-dzieciecy
    http://sklep.pl/rower-dzieciecy
    https://sklep.pl/rower-dzieciecy?utm_source=fb
    https://sklep.pl/rowery/dzieciece/rower-dzieciecy
  -->
</head>
<body>
  <h1>Rower dziecięcy 20 cali</h1>
  <p>Lekki rower dla dzieci w wieku 6–9 lat.</p>
</body>
</html>`,
    },
    solution: {
      html: `<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8">
  <title>Rower dziecięcy 20 cali – Szprycha</title>
  <link rel="canonical" href="https://sklep.pl/rower-dzieciecy">
</head>
<body>
  <h1>Rower dziecięcy 20 cali</h1>
  <p>Lekki rower dla dzieci w wieku 6–9 lat.</p>
</body>
</html>`,
    },
    rules: [
      { id: "link", kind: "exists", sel: 'link[rel="canonical"]', fail: "Nie widzę `<link rel=\"canonical\">`." },
      { id: "head", kind: "exists", sel: 'head link[rel="canonical"]', fail: "`canonical` musi stać w `<head>`, a nie w `<body>`." },
      { id: "one", kind: "count", sel: 'link[rel="canonical"]', min: 1, max: 1, fail: "Znaczników `canonical` jest {actual}. Główny adres może być tylko jeden." },
      { id: "https", kind: "attr", sel: 'link[rel="canonical"]', attr: "href", pattern: "^https://", fail: "Adres w `href`: {actual}. Ma zaczynać się od `https://`, nie `http://`." },
      { id: "no-www", kind: "attr", sel: 'link[rel="canonical"]', attr: "href", pattern: "^[a-z]+://sklep\\.pl/", fail: "Adres: {actual}. Sklep działa bez `www`: `https://sklep.pl/…`." },
      { id: "no-utm", kind: "attr", sel: 'link[rel="canonical"]', attr: "href", pattern: "^[^?#]*$", fail: "W adresie jest parametr: {actual}. `?utm_source=fb` to dopisek dla analityki, a nie część adresu strony." },
      { id: "path", kind: "attr", sel: 'link[rel="canonical"]', attr: "href", pattern: "sklep\\.pl/rower-dzieciecy/?([?#].*)?$", fail: "Ścieżka: {actual}. Wybierz krótką `/rower-dzieciecy`, bez `/rowery/dzieciece/`." },
    ],
    hints: [
      "W `<head>` dodaj `<link>` z `rel=\"canonical\"` i pełnym adresem w `href`. Wybierz pierwszy adres z listy.",
      '<link rel="canonical" href="https://___/___">',
    ],
    explain:
      "Ta sama treść pod pięcioma adresami to dla Google pięć duplikatów. `<link rel=\"canonical\">` podpowiada, który adres jest główny (kanoniczny): to on pojawia się w wynikach i zbiera sygnały, np. linki.",
    concepts: ["kanonikalizacja"],
    slide: { deck, index: 14 },
    roasts: ["Pięć adresów, jedna strona. Googlebot właśnie dostał zawrotów głowy."],
  },
  {
    id: "s1-hotspot-duplikaty",
    world: 1,
    type: "hotspot",
    difficulty: 2,
    minutes: 1.5,
    prompt:
      "Robot pobrał siedem adresów sklepu. Kliknij **wszystkie duplikaty** strony `https://sklep.pl/rower-dzieciecy`, czyli adresy z tą samą treścią, a potem „Sprawdź”.",
    page: { html: adresyHtml, css: adresyCss },
    spots: {
      www: "Wersja z `www` pokazuje tę samą stronę. Sklep działa bez `www`, więc to duplikat.",
      http: "`http` to ta sama strona bez szyfrowania. Główny adres ma być `https`.",
      utm: "`?utm_source=fb` to dopisek dla analityki z linku na Facebooku. Treść jest identyczna, więc to duplikat.",
      sciezka: "Ten sam produkt pod dłuższą ścieżką z kategorii. Ta sama treść, inny adres: duplikat.",
    },
    decoys: {
      kaski: "Kaski to inna strona z inną treścią. Nie każdy adres sklepu jest duplikatem.",
      cale24: "Rower 24 cale to inny produkt z innym tytułem i opisem. Podobny adres to jeszcze nie duplikat.",
      kategoria: "Kategoria rowerów dziecięcych to osobna strona: lista modeli, a nie opis jednego roweru.",
    },
    explain:
      "Duplikat to ta sama treść pod innym adresem: z `www`, z `http`, z parametrem albo inną ścieżką. Google wybiera z nich jedną wersję kanoniczną i to ona zbiera sygnały. Podobny adres z inną treścią (rower 24 cale, kategoria) to osobna strona.",
    concepts: ["kanonikalizacja"],
    slide: { deck, index: 14 },
    roasts: ["Rower 24 cale jako klon roweru 20 cali? To jak uznać starszego brata za bliźniaka."],
  },
  {
    id: "s1-swipe-wyciek",
    world: 1,
    type: "swipe",
    difficulty: 2,
    minutes: 1.5,
    seconds: 60,
    prompt: "Proces Google w USA i wyciek dokumentów. W prawo, jeśli to **potwierdzony fakt**, w lewo, jeśli to tylko interpretacja albo mit.",
    statements: [
      { text: "Google używa sygnałów z zachowania użytkowników.", fact: true, why: "Potwierdzone w procesie antymonopolowym w USA." },
      { text: "System Navboost uczy się z kliknięć w wynikach.", fact: true, why: "Navboost liczy kliknięcia z wielu miesięcy i na tej podstawie wzmacnia albo osłabia wyniki." },
      { text: "Klikając swój wynik 100 razy dziennie, podbijesz pozycję.", fact: false, why: "Google filtruje ruch botów, a Navboost liczy dane z długiego okresu. Sztuczne klikanie nie działa." },
      { text: "Każdy powrót użytkownika do wyników to kara dla strony.", fact: false, why: "To interpretacja, nie fakt. Ktoś mógł dostać odpowiedź i po prostu szukać dalej." },
      { text: "Istnieje ocena jakości całej witryny, a nie tylko jednej strony.", fact: true, why: "Potwierdzone: ocena ogólnej jakości witryny istnieje." },
      { text: "Z wycieku znamy wagi sygnałów rankingowych.", fact: false, why: "Wyciek opisuje atrybuty, ale nie ich wagi. Listy „200 czynników” to zgadywanki." },
      { text: "Ranking to jeden algorytm z jedną formułą.", fact: false, why: "To wiele systemów: PageRank, BERT, RankBrain, treści pomocne, świeżość, doświadczenie na stronie, SpamBrain." },
      { text: "Google trzyma dane o autorach i encjach.", fact: true, why: "Potwierdzone: w dokumentach są atrybuty o autorach i encjach." },
    ],
    explain:
      "Proces i wyciek z 2024 roku potwierdziły sygnały z zachowania użytkowników, Navboost, ocenę całej witryny i dane o autorach. Nie potwierdziły kar za powrót do wyników, sensu sztucznego klikania ani wag sygnałów. A ranking to wiele systemów naraz.",
    concepts: ["wyciek", "systemy-rankingowe"],
    slide: { deck, index: 16 },
  },

  // ---- Rewanże ------------------------------------------------------------------
  {
    id: "s1-r-sem",
    world: 1,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Które zdanie opisuje **SEO**, a nie reklamy w wyszukiwarce?",
    options: ["Efekt po miesiącach, ale trwa latami", "Płacisz za każde kliknięcie", "Ruch od pierwszego dnia kampanii", "Wyłączasz budżet i ruch znika"],
    answer: 0,
    whyWrong: {
      1: "To SEM: opłata za kliknięcie (CPC, cost per click). W SEO płacisz za pracę, nie za kliknięcia.",
      2: "To SEM. Reklama działa od razu, SEO potrzebuje miesięcy.",
      3: "To SEM. Bezpłatne wyniki nie znikają po wyłączeniu budżetu.",
    },
    explain: "SEO to praca nad bezpłatnymi wynikami. W Polsce to w praktyce SEO pod Google, które ma ok. 89% wyszukiwań (Bing ok. 8%).",
    concepts: ["seo-sem"],
    slide: { deck, index: 4 },
  },
  {
    id: "s1-r-penguin",
    world: 1,
    rematch: true,
    type: "rebus",
    difficulty: 1,
    minutes: 0.5,
    emoji: "🐧 🔗💸 ❌",
    prompt: "Jaka aktualizacja Google z 2012 roku? Wpisz jej nazwę.",
    accept: ["penguin", "pingwin"],
    whyWrong: "To **Penguin** (2012): cios w kupione i sztuczne linki. Panda (2011) uderzyła w cienkie strony.",
    explain: "Penguin odciął zysk z kupowania i wymiany linków. Dziś sztuczne linki wyłapuje też SpamBrain, a działa treść, do której ludzie chcą linkować.",
    concepts: ["historia"],
    slide: { deck, index: 6 },
  },
  {
    id: "s1-r-etapy",
    world: 1,
    rematch: true,
    type: "cloze",
    difficulty: 1,
    minutes: 0.6,
    prompt: "Uzupełnij brakujące etapy drogi strony do wyników.",
    code: "Odkrycie → [[0]] → Renderowanie → [[1]] → Ranking",
    gaps: [
      { accept: ["Pobranie"], options: ["Pobranie", "Indeksowanie", "Ranking", "Reklama"], why: "Po odkryciu adresu Googlebot pobiera kod strony." },
      { accept: ["Indeksowanie"], options: ["Indeksowanie", "Pobranie", "Odkrycie", "Kliknięcie"], why: "Wyrenderowaną treść Google zapisuje w indeksie. Dopiero stamtąd strona trafia do rankingu." },
    ],
    explain: "Pięć etapów: odkrycie, pobranie, renderowanie, indeksowanie, ranking. Jeśli strona odpadnie wcześnie, żadna optymalizacja treści jej nie pomoże.",
    concepts: ["etapy"],
    slide: { deck, index: 10 },
  },
  {
    id: "s1-r-js",
    world: 1,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Skrypt, który dopisuje treść strony, wywala błąd. Co widzi robot?",
    options: ["Pustą stronę bez treści", "Pełną treść, bo Google sam naprawia skrypty", "Treść z wczoraj, zapisaną na zapas", "Treść, ale tylko w wersji na komputer"],
    answer: 0,
    whyWrong: {
      1: "Google wykonuje skrypt, ale go nie naprawia. Błąd = brak treści.",
      2: "Robot widzi to, co dostał teraz. Stara wersja w indeksie z czasem zostanie zastąpiona pustą.",
      3: "Wersja urządzenia nie ma znaczenia. Skrypt pada tak samo na telefonie i na komputerze.",
    },
    explain: "Treść dopisywana JavaScriptem istnieje dla robota tylko wtedy, gdy skrypt zadziała. Bezpieczniej, gdy serwer wysyła gotowy HTML (SSR, server-side rendering).",
    concepts: ["renderowanie"],
    slide: { deck, index: 12 },
  },
  {
    id: "s1-r-indeks",
    world: 1,
    rematch: true,
    type: "numeric",
    difficulty: 2,
    minutes: 0.7,
    prompt: "Indeks: `rower` → A, B, C; `dziecięcy` → A, B; `wzrost` → B, D. Na ilu stronach są **wszystkie trzy** słowa z zapytania „rower dziecięcy wzrost”?",
    answer: 1,
    unit: "str.",
    whyWrong: {
      2: "„rower” i „dziecięcy” mają A i B, ale „wzrost” jest tylko przy B i D. Część wspólna to samo B.",
      3: "Trzy strony mają samo słowo „rower”. Zapytanie szuka stron z wszystkimi słowami naraz.",
      4: "To wszystkie strony z dowolnym słowem. Potrzebujesz części wspólnej list.",
    },
    fallbackWhy: "Część wspólna trzech list: (A, B, C) ∩ (A, B) ∩ (B, D) = B. Jedna strona.",
    explain: "Indeks odwrócony trzyma przy słowie listę stron, więc odpowiedź na zapytanie to część wspólna kilku list. Dlatego Google odpowiada w ułamku sekundy.",
    concepts: ["odwrocony-indeks"],
    slide: { deck, index: 13 },
  },
  {
    id: "s1-r-sitemap",
    world: 1,
    rematch: true,
    type: "rebus",
    difficulty: 1,
    minutes: 0.5,
    emoji: "🗺️ 📄 🔗🔗🔗",
    prompt: "Plik z listą adresów witryny, który podsuwasz robotowi. Jak się nazywa? (po polsku, po angielsku albo nazwa pliku)",
    accept: ["sitemap", "sitemap.xml", "mapa witryny", "mapa strony"],
    whyWrong: "To **mapa witryny** (`sitemap.xml`). `robots.txt` mówi, czego nie pobierać, a nie co odkryć.",
    explain: "Robot odkrywa strony z linków, z mapy witryny, ze zgłoszeń w Search Console i z przekierowań. Strona bez żadnego linku (sierota) jest dla niego mało ważna.",
    concepts: ["odkrycie"],
    slide: { deck, index: 11 },
  },
  {
    id: "s1-r-budzet",
    world: 1,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Kto najbardziej musi pilnować **budżetu indeksowania**?",
    options: [
      "Sklep z 200 tys. adresów z filtrów i sortowania",
      "Salon fryzjerski z ośmioma podstronami usług",
      "Blog podróżniczy z czterdziestoma wpisami",
      "Kancelaria z jedną stroną i formularzem",
    ],
    answer: 0,
    whyWrong: {
      1: "Osiem podstron robot pobierze w chwilę. Budżet to problem dużych serwisów.",
      2: "Czterdzieści wpisów to mało. Robot przejdzie je bez trudu, jeśli są podlinkowane.",
      3: "Jedna strona nie wyczerpie żadnego budżetu. Tu ważniejsze, czy robot w ogóle ją odkryje.",
    },
    explain:
      "Budżet indeksowania (crawl budget) to liczba adresów, które robot pobierze w danym czasie. Zjadają go tysiące zbędnych adresów z filtrów i sortowania oraz wolny serwer. Małej firmy to nie dotyczy.",
    concepts: ["budzet-indeksowania"],
    slide: { deck, index: 11 },
  },
  {
    id: "s1-r-wyciek",
    world: 1,
    rematch: true,
    type: "quiz",
    difficulty: 2,
    minutes: 0.5,
    prompt: "Kolega z agencji: „Z wycieku wiemy, że kliknięcia się liczą. Postawmy bota, który klika nasz wynik”. Co odpowiesz?",
    options: [
      "Nie zadziała: Google odsiewa boty i liczy kliknięcia z miesięcy",
      "Zadziała, bo wyciek potwierdził, że kliknięcia się liczą",
      "Zadziała, ale tylko w wynikach w wersji na telefon",
      "Zadziała, jeśli bot klika wyłącznie w godzinach pracy",
    ],
    answer: 0,
    whyWrong: {
      1: "Wyciek potwierdził, że kliknięcia są sygnałem, a nie że da się je podrobić. To interpretacja, nie fakt.",
      2: "Urządzenie nic nie zmienia. Ruch botów jest odfiltrowany wszędzie.",
      3: "Pora kliknięć nic nie zmieni. Google odsiewa ruch botów o każdej godzinie, a Navboost patrzy na wiele miesięcy.",
    },
    explain: "Navboost uczy się z prawdziwych kliknięć w długim okresie. Sztuczne klikanie Google odsiewa, więc jedyny sposób na kliknięcia to wynik, który ludzie chcą kliknąć.",
    concepts: ["wyciek"],
    slide: { deck, index: 16 },
  },
  {
    id: "s1-r-spambrain",
    world: 1,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Który system rankingowy Google wykrywa spam i sztuczne linki?",
    options: ["SpamBrain", "RankBrain", "BERT", "System świeżości"],
    answer: 0,
    whyWrong: {
      1: "RankBrain łączy słowa z pojęciami i pomaga przy nowych zapytaniach.",
      2: "BERT rozumie znaczenie zapytania i strony, np. małe słowa „z” i „do”.",
      3: "Świeżość daje przewagę nowym treściom, gdy temat tego wymaga.",
    },
    explain: "Ranking to wiele systemów naraz, każdy ocenia co innego. SpamBrain to system oparty na uczeniu maszynowym, który wyłapuje spam i schematy linków.",
    concepts: ["systemy-rankingowe"],
    slide: { deck, index: 15 },
  },
  {
    id: "s1-r-canonical",
    world: 1,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Sklep działa pod `https://sklep.pl` (bez www). Który adres wpiszesz w `canonical` strony z kaskami?",
    options: ["`https://sklep.pl/kaski`", "`https://sklep.pl/kaski?utm_source=newsletter`", "`http://sklep.pl/kaski`", "`https://www.sklep.pl/kaski`"],
    answer: 0,
    whyWrong: {
      1: "Parametr UTM to dopisek dla analityki. Każdy newsletter dałby wtedy inny „główny” adres.",
      2: "`http` to wersja bez szyfrowania. Główny adres ma być `https`.",
      3: "Sklep działa bez `www`, więc wersja z `www` to duplikat.",
    },
    explain: "Adres kanoniczny to czysta, główna wersja: właściwy protokół i domena, bez parametrów. To on pojawia się w wynikach i zbiera sygnały.",
    concepts: ["kanonikalizacja"],
    slide: { deck, index: 14 },
  },
];
