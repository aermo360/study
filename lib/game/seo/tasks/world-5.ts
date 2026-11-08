/** Gra SEO, świat 5 · Miasto Linków i Map (seo-wyklad S24–S36, S80–S88): PageRank, linki, jakość, SEO lokalne, AI i spam. */
import type { Task } from "../../types";

const deck = "seo-wyklad";

/** Makieta wizytówki Google: każdy kawałek profilu firmy osobno, z podpisem, co to za pole. */
const profileCss = `body { font-family: Arial, sans-serif; margin: 12px; font-size: 13px; color: rgb(32, 33, 36); }
.glowa { border: 1px solid rgb(218, 220, 224); border-radius: 12px; padding: 10px 12px; margin-bottom: 8px; }
.glowa h1 { font-size: 18px; margin: 0 0 2px; }
.glowa p { margin: 0; color: rgb(95, 99, 104); }
.siatka { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
.k { border: 1px solid rgb(218, 220, 224); border-radius: 10px; padding: 8px 10px; }
.k small { display: block; color: rgb(95, 99, 104); font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 4px; }
.k p { margin: 2px 0; }
.gwiazdki { color: rgb(251, 188, 4); }
.odp { margin-top: 4px; padding-left: 8px; border-left: 3px solid rgb(26, 115, 232); color: rgb(60, 64, 67); }
.zdjecia { display: flex; gap: 4px; margin-top: 4px; }
.zdjecia span { display: block; width: 44px; height: 32px; border-radius: 4px; background: rgb(203, 213, 225); }`;

const profileHtml = `<div class="glowa">
  <h1>Serwis Rowerowy Szprycha</h1>
  <p><span class="gwiazdki">★★★★☆</span> 4,6 · 87 opinii · Wrocław, Nadodrze</p>
</div>
<div class="siatka">
  <div class="k" data-hs="kategoria">
    <small>Kategoria</small>
    <p>Główna: <b>Sklep z zabawkami</b></p>
    <p>Dodatkowa: Serwis rowerowy</p>
  </div>
  <div class="k" data-hs="uslugi">
    <small>Usługi</small>
    <p>Regulacja przerzutki od 49 zł · Wymiana dętki · Przegląd przed sezonem</p>
  </div>
  <div class="k" data-hs="godziny">
    <small>Godziny</small>
    <p>pn–pt 9:00–18:00, sob 10:00–14:00</p>
    <p>Godziny świąteczne (24–26 grudnia): <i>nie podano</i></p>
  </div>
  <div class="k" data-hs="nap">
    <small>Adres i telefon</small>
    <p>Wizytówka: ul. Kolejowa 7, tel. 71 123 45 67</p>
    <p>Stopka strony www: ul. Kolejowa 5, tel. 71 765 43 21</p>
  </div>
  <div class="k" data-hs="zdjecia">
    <small>Zdjęcia</small>
    <p>32 zdjęcia warsztatu i mechaników, dodane przez właściciela</p>
    <div class="zdjecia"><span></span><span></span><span></span><span></span></div>
  </div>
  <div class="k" data-hs="post">
    <small>Wpis właściciela</small>
    <p>Wystaw nam 5 gwiazdek i pokaż ekran przy kasie: <b>−10% na przegląd!</b></p>
  </div>
  <div class="k" data-hs="odpowiedz">
    <small>Opinia ★★☆☆☆</small>
    <p>„Rower odebrałem dzień później, niż obiecali”.</p>
    <p class="odp">Właściciel: Przepraszamy, czekaliśmy na linkę. Następny przegląd robimy taniej.</p>
  </div>
</div>`;

export const seoWorld5: Task[] = [
  {
    id: "s5-num-pagerank",
    world: 5,
    type: "numeric",
    difficulty: 2,
    minutes: 0.8,
    prompt:
      "Trzy strony z wykładu: **A** linkuje do B i C, **B** do C, **C** do A. Na starcie każda ma PageRank 0,33. Wzór: `PR = 0,15/3 + 0,85 × suma (PR strony linkującej / liczba jej linków)`. Ile wynosi **PR strony B po pierwszym kroku**? Podaj w setnych, np. 0,27.",
    answer: 0.19,
    unit: "PR",
    whyWrong: {
      0.33: "To wartość startowa. Po kroku B dostaje tylko połowę głosu A, bo A dzieli swój PageRank na dwa linki.",
      0.14: "Zgubiony skok losowego surfera: do każdej strony dochodzi jeszcze 0,15/3 = 0,05.",
      0.17: "To sama połowa PR strony A (0,33/2). Trzeba ją jeszcze pomnożyć przez 0,85 i dodać 0,05.",
      0.22: "Nie pomnożono przez 0,85. Głos z linków to 0,85 × 0,165 ≈ 0,14, a dopiero do tego 0,05.",
      0.2: "Prawie! To wynik zaokrąglony do dziesiątych. Podaj w setnych: 0,19.",
      0.48: "To wynik strony C, do której linkują i A, i B. Na B wskazuje tylko A.",
    },
    fallbackWhy: "Do B linkuje tylko A, a A ma dwa linki: 0,15/3 + 0,85 × (0,33 / 2) = 0,05 + 0,14 ≈ 0,19.",
    explain:
      "PageRank to prawdopodobieństwo, że losowo klikający internauta trafi na stronę. Każda strona dzieli swój PR na wszystkie linki, a 15% ruchu to losowe skoki, stąd 0,15/3 dla każdej z trzech stron.",
    concepts: ["pagerank"],
    slide: { deck, index: 26 },
    roasts: ["Losowy surfer w 15% przypadków skacze, gdzie chce. Tu w 100% zapomniano o skoku. 💀"],
  },
  {
    id: "s5-quiz-linki",
    world: 5,
    type: "quiz",
    difficulty: 1,
    minutes: 0.6,
    prompt: "Serwis rowerowy z Wrocławia. Który link **najbardziej** pomoże jego stronie?",
    options: [
      "Link w artykule lokalnego portalu o trasach rowerowych",
      "Wpis w 300 katalogach firm za 99 zł w pakiecie",
      "Link w stopce tysiąca stron zrobionych przez tę samą agencję",
      "Podpis z linkiem pod 50 komentarzami na forach",
    ],
    answer: 0,
    whyWrong: {
      1: "Katalogi hurtem to klasyczny link, który nic nie daje. Nikt ich nie czyta, a Google zwykle je ignoruje.",
      2: "Link ze stopki tysiąca stron nie jest niczyim poleceniem. To ten sam link powielony automatem.",
      3: "Linki z komentarzy i profili są tanie i masowe, a fora często oznaczają je jako `ugc`. Nikt tu nikogo nie poleca.",
    },
    explain:
      "Dobry link jest z tej samej branży albo regionu, ze strony, którą ludzie czytają, w naturalnym zdaniu i dany dobrowolnie. Liczy się jakość, nie liczba.",
    concepts: ["jakosc-linkow"],
    slide: { deck, index: 27 },
  },
  {
    id: "s5-code-linki",
    world: 5,
    type: "code",
    variant: "fix",
    difficulty: 2,
    minutes: 2,
    edit: "html",
    prompt:
      "Poradnik ma trzy złe linki. **1.** Link do `/serwis/przerzutki` ma mówić, dokąd prowadzi (nie „kliknij tutaj”, tylko np. „regulacja przerzutki od 49 zł”). **2.** Link w akapicie sponsorowanym dostaje `rel=\"sponsored\"`. **3.** Link z komentarza czytelnika dostaje `rel=\"ugc\"`. Żadnego linku nie usuwaj.",
    starter: {
      html: `<article>
  <h2>Jak przygotować rower na wiosnę</h2>
  <p>Zacznij od przerzutki. Jeśli nie chcesz robić tego samodzielnie, <a href="/serwis/przerzutki">kliknij tutaj</a>.</p>
  <p>Artykuł sponsorowany. Smar do łańcucha polecamy ze <a href="https://smary-partner.pl">sklepu partnera</a>.</p>
  <h3>Komentarze</h3>
  <p class="komentarz">Bartek: a ja dętki kupuję tu <a href="https://tanie-detki.pl">tanie dętki</a></p>
</article>`,
    },
    solution: {
      html: `<article>
  <h2>Jak przygotować rower na wiosnę</h2>
  <p>Zacznij od przerzutki. Jeśli nie chcesz robić tego samodzielnie, zamów <a href="/serwis/przerzutki">regulację przerzutki od 49 zł</a>.</p>
  <p>Artykuł sponsorowany. Smar do łańcucha polecamy ze <a href="https://smary-partner.pl" rel="sponsored">sklepu partnera</a>.</p>
  <h3>Komentarze</h3>
  <p class="komentarz">Bartek: a ja dętki kupuję tu <a href="https://tanie-detki.pl" rel="ugc">tanie dętki</a></p>
</article>`,
    },
    rules: [
      { id: "anchor", kind: "text", sel: 'a[href="/serwis/przerzutki"]', pattern: "przerzut", fail: "Tekst linku do serwisu to {actual}. Napisz, co jest po kliknięciu, np. „regulacja przerzutki od 49 zł”." },
      { id: "bez-tutaj", kind: "source", in: "html", pattern: "kliknij tutaj", negate: true, fail: "„Kliknij tutaj” nadal jest w kodzie. Taki anchor nie mówi ani Google, ani człowiekowi, dokąd prowadzi link." },
      { id: "sponsored", kind: "attr", sel: 'a[href*="smary-partner"]', attr: "rel", pattern: "\\bsponsored\\b", fail: "Link do partnera ma `rel`: {actual}. Link za pieniądze albo w zamian za coś to `rel=\"sponsored\"`." },
      { id: "ugc", kind: "attr", sel: ".komentarz a", attr: "rel", pattern: "\\bugc\\b", fail: "Link w komentarzu ma `rel`: {actual}. Link dodany przez użytkownika to `rel=\"ugc\"` (user-generated content)." },
      { id: "linki", kind: "count", sel: "a[href]", min: 3, fail: "Linków jest {actual}, a mają zostać trzy. Naprawiasz je, nie kasujesz." },
    ],
    hints: [
      "Tekst linku (anchor) opisuje cel. `rel=\"sponsored\"` to link płatny, `rel=\"ugc\"` to link od użytkownika.",
      '<a href="/serwis/przerzutki">regulacja ___</a>\n<a href="https://smary-partner.pl" rel="___">sklepu partnera</a>\n<a href="https://tanie-detki.pl" rel="___">tanie dętki</a>',
    ],
    explain:
      "Anchor text mówi robotowi i człowiekowi, czego się spodziewać po kliknięciu. `rel=\"sponsored\"` oznacza link za pieniądze, a `rel=\"ugc\"` (user-generated content) link dodany przez użytkowników: oba mówią Google „nie ufaj w pełni”.",
    concepts: ["anchor", "rel-linki"],
    slide: { deck, index: 29 },
    roasts: ["„Kliknij tutaj” to anchor z 2005 roku. Skansen SEO już dzwonił, chce go do kolekcji. 🏛️"],
  },
  {
    id: "s5-match-zrodla",
    world: 5,
    type: "match",
    difficulty: 1,
    minutes: 1.5,
    prompt: "Serwis rowerowy chce zdobywać linki uczciwie, bez kupowania. Połącz źródło dobrych linków z przykładem.",
    pairs: [
      { left: "Dane i badania", right: "Raport „Ile kosztuje serwis roweru w 10 miastach”, który cytują portale" },
      { left: "Narzędzia", right: "Kalkulator rozmiaru roweru, do którego od lat linkują blogi i fora" },
      { left: "Ekspert w mediach", right: "Komentarz mechanika dla dziennikarza przed sezonem rowerowym" },
      { left: "Lokalne relacje", right: "Współpraca z klubem kolarskim i sponsoring osiedlowych zawodów" },
    ],
    explain:
      "Linków się nie kupuje: daje się ludziom powód, żeby polecili stronę. Własne dane (digital PR), przydatne narzędzie, wiedza eksperta i lokalne relacje to treści warte linkowania (po angielsku linkable assets).",
    concepts: ["link-building"],
    slide: { deck, index: 81 },
    roasts: ["Pakiet 5000 katalogów nie załapał się na tę listę. Sprawdzone dwa razy. 📋"],
  },
  {
    id: "s5-swipe-jakosc",
    world: 5,
    type: "swipe",
    difficulty: 2,
    minutes: 1.3,
    seconds: 60,
    prompt: "Fakt czy fejk? Jakość, oceniający i treści z AI. Przesuń w prawo, jeśli prawda, w lewo, jeśli fejk.",
    statements: [
      { text: "Ok. 16 tys. oceniających jakość ręcznie obniża pozycje słabych stron.", fact: false, why: "Ich oceny nie zmieniają pozycji. Służą do sprawdzania, czy algorytmy działają dobrze." },
      { text: "W E-E-A-T najważniejsze jest zaufanie (Trust).", fact: true, why: "Doświadczenie, wiedza i autorytet nic nie dadzą, jeśli strona jest nieuczciwa albo niebezpieczna." },
      { text: "Experience w E-E-A-T to liczba lat, od kiedy działa firma.", fact: false, why: "Experience to doświadczenie z pierwszej ręki: autor używał produktu, był w miejscu, zrobił to sam." },
      { text: "Strona o kredytach i podatkach to temat YMYL.", fact: true, why: "YMYL (Your Money or Your Life) to tematy, w których błąd szkodzi: zdrowie, pieniądze, prawo, ryzykowne zakupy." },
      { text: "Świetny poradnik o rowerach dostanie wysoką ocenę Needs Met dla zapytania „serwis laptopów wrocław”.", fact: false, why: "Needs Met ocenia stronę dla konkretnego zapytania. Strona świetna, ale nie na temat, dostaje niską ocenę." },
      { text: "Page Quality ocenia samą stronę, bez żadnego zapytania.", fact: true, why: "Liczy się cel strony, E-E-A-T, reputacja i jakość głównej treści." },
      { text: "Tekst, przy którym pomagała AI, Google z definicji uznaje za spam.", fact: false, why: "Liczy się jakość, nie sposób powstania. Szkic z AI, fakty sprawdzone przez człowieka i podpisany autor to w porządku." },
      { text: "Setki stron „serwis rowerowy w [miasto]” dla miast, w których firma nie działa, to spam, nawet pisane ręcznie.", fact: true, why: "Spam to strony pod frazy bez realnej potrzeby. Ręcznie czy przez AI, bez różnicy." },
    ],
    explain:
      "E-E-A-T to Experience, Expertise, Authoritativeness, Trust (doświadczenie, wiedza, autorytet, zaufanie), a zaufanie jest najważniejsze. Oceniający sprawdzają algorytmy dwiema skalami: Page Quality (sama strona) i Needs Met (strona dla zapytania).",
    concepts: ["oceniajacy", "eeat", "ymyl", "tresci-ai"],
    slide: { deck, index: 33 },
  },
  {
    id: "s5-hotspot-wizytowka",
    world: 5,
    type: "hotspot",
    difficulty: 2,
    minutes: 1.5,
    prompt: "Audyt wizytówki Google serwisu rowerowego. Kliknij **wszystkie** kawałki profilu z problemem, a potem „Sprawdź”.",
    page: { html: profileHtml, css: profileCss },
    spots: {
      kategoria: "Kategoria główna „Sklep z zabawkami” nie pasuje do serwisu. Kategoria mówi Google, na jakie zapytania pokazać firmę: to czynnik trafności.",
      godziny: "Brak godzin świątecznych. Klient przyjdzie 24 grudnia pod zamknięte drzwi, a potem wystawi jedną gwiazdkę.",
      nap: "NAP (Name, Address, Phone: nazwa, adres, telefon) jest niespójny: inny numer domu i telefon w wizytówce i na stronie. Google i klienci nie wiedzą, któremu wierzyć.",
      post: "Nagroda za pozytywną ocenę jest zakazana. Takie opinie Google usuwa, a za manipulowanie opiniami grozi kara UOKiK.",
    },
    decoys: {
      uslugi: "Konkretne usługi z ceną to dobra praktyka: pomagają dopasować profil do zapytania typu „regulacja przerzutki wrocław”.",
      zdjecia: "Prawdziwe zdjęcia warsztatu i ludzi to dokładnie to, czego chce Google i klient. Lepsze niż zdjęcia ze stocka.",
      odpowiedz: "Odpowiedź na złą opinię, spokojna i z konkretem, to wzór. Na każdą opinię warto odpowiedzieć.",
    },
    explain:
      "W wynikach lokalnych liczą się trafność, odległość i rozpoznawalność. Profil firmy pomaga, gdy ma właściwą kategorię, pełne godziny, spójny NAP i uczciwe opinie: prosisz o nie, ale nie kupujesz i nie nagradzasz.",
    concepts: ["seo-lokalne", "opinie"],
    slide: { deck, index: 84 },
  },
  {
    id: "s5-quiz-aktualizacja",
    world: 5,
    type: "quiz",
    difficulty: 2,
    minutes: 1,
    prompt:
      "Ruch z Google spadł w marcu o 30%. W Search Console **nie ma** komunikatu o ręcznym działaniu, a Google ogłosił w tym czasie aktualizację główną. Technicznie wszystko działa. Co robicie?",
    options: [
      "Poprawiacie jakość stron i czekacie na kolejną aktualizację",
      "Wysyłacie prośbę o ponowne rozpatrzenie w Search Console",
      "Wysyłacie disavow na wszystkie linki z ostatniego roku",
      "Przenosicie serwis na nową domenę, żeby zacząć od zera",
    ],
    answer: 0,
    whyWrong: {
      1: "Prośbę o ponowne rozpatrzenie składa się po karze ręcznej. Kary nie ma, więc nie ma czego rozpatrywać.",
      2: "Aktualizacja główna to nowa ocena wszystkich stron, nie kara za linki. Disavow na wszystko może odciąć linki, które pomagały.",
      3: "Nowa domena zaczyna bez linków i historii, a słabe treści przeniesiecie razem z problemem. Tracicie dużo, nie naprawiacie nic.",
    },
    explain:
      "Aktualizacja główna (core update) to szeroka zmiana systemów rankingowych, kilka razy w roku (w 2026: marzec i maj, ok. 12 dni każda). Nie ma komunikatu dla strony, bo to nie kara: poprawia się jakość, a efekt widać zwykle przy kolejnej aktualizacji.",
    concepts: ["core-update", "kara-reczna"],
    slide: { deck, index: 88 },
    roasts: ["Prośba o ponowne rozpatrzenie bez kary? Jak odwołanie od mandatu, którego nikt nie wystawił. 🚓"],
  },
  {
    id: "s5-match-spam",
    world: 5,
    type: "match",
    difficulty: 2,
    minutes: 1.2,
    prompt: "Połącz pojęcie z sytuacją, która mu odpowiada.",
    pairs: [
      { left: "Masowe treści (scaled content abuse)", right: "800 stron z AI pod frazy „rower dla dziecka [miasto]”, nikt ich nie przeczytał przed publikacją" },
      { left: "Nadużycie reputacji (site reputation abuse)", right: "Kody rabatowe obcego sklepu na podstronie dużego portalu informacyjnego" },
      { left: "Wygasłe domeny (expired domain abuse)", right: "Kupiona domena dawnego klubu kolarskiego, a na niej nagle recenzje kasyn" },
      { left: "Kara ręczna", right: "Komunikat w Search Console o nienaturalnych linkach" },
      { left: "Aktualizacja główna (core update)", right: "Ogłoszona zmiana algorytmu: ruch spada, a w Search Console cisza" },
    ],
    explain:
      "Trzy polityki spamu z marca 2024 to masowe treści, nadużycie reputacji (pasożytnicze SEO) i wygasłe domeny. Kara ręczna przychodzi z komunikatem w Search Console, a aktualizacja główna nie: poprawiasz jakość i czekasz na kolejną.",
    concepts: ["polityki-spamu", "kara-reczna"],
    slide: { deck, index: 87 },
  },
  {
    id: "s5-quiz-disavow",
    world: 5,
    type: "quiz",
    difficulty: 2,
    minutes: 0.6,
    prompt:
      "Narzędzie SEO świeci na czerwono: 120 „toksycznych” linków z dziwnych katalogów. W Search Console **nie ma** żadnego komunikatu o karze. Co robisz?",
    options: [
      "Nic pilnego: obserwujesz i nie wysyłasz disavow",
      "Od razu wysyłasz plik disavow ze wszystkimi 120 linkami",
      "Kupujesz 120 dobrych linków, żeby wyrównać bilans",
      "Przenosisz stronę na nową domenę, zanim kara przyjdzie",
    ],
    answer: 0,
    whyWrong: {
      1: "„Toksyczność” to wskaźnik narzędzia, nie ocena Google. Disavow na zapas może odciąć też linki, które pomagały.",
      2: "Kupowanie linków to schemat linków. Z problemu, którego nie było, robisz prawdziwy.",
      3: "Przeprowadzka bez powodu to ryzyko utraty pozycji. Kary nie ma, więc nie ma przed czym uciekać.",
    },
    explain:
      "Słabe linki Google zwykle po prostu ignoruje. Plik disavow (lista linków, których ma nie brać pod uwagę) to narzędzie na karę ręczną albo atak, a kara zawsze przychodzi z komunikatem w Search Console.",
    concepts: ["disavow"],
    slide: { deck, index: 82 },
    roasts: ["Panika po kolorze w narzędziu? To nie Google, to tylko czerwona kropka. 🤷"],
  },

  // ---- Rewanże ------------------------------------------------------------------
  {
    id: "s5-r-pagerank",
    world: 5,
    rematch: true,
    type: "numeric",
    difficulty: 2,
    minutes: 0.7,
    prompt:
      "Ten sam układ: **A** → B i C, **B** → C, **C** → A, start po 0,33. Wzór: `0,15/3 + 0,85 × suma (PR linkującej / liczba jej linków)`. Ile wynosi **PR strony C po pierwszym kroku**? Podaj w setnych.",
    answer: 0.475,
    // 0,47 (liczone z 0,33) i 0,48 (z dokładną 1/3, jak na slajdzie) są oba poprawne, nic więcej.
    tolerance: 0.006,
    unit: "PR",
    whyWrong: {
      0.33: "To start. Na C głosują dwie strony naraz: połowa A i cała B.",
      0.19: "To wynik strony B. Policzony tylko głos A, a B ma jeden link, więc oddaje C cały swój PageRank.",
      0.55: "Nie pomnożono przez 0,85: 0,05 + 0,165 + 0,33 ≈ 0,55. Głos z linków to 0,85 × (0,165 + 0,33).",
      0.42: "Zgubiony skok losowego surfera: dolicz 0,15/3 = 0,05.",
    },
    fallbackWhy: "Na C linkują A (dzieli na 2) i B (jeden link): 0,05 + 0,85 × (0,33/2 + 0,33) ≈ 0,05 + 0,42 = 0,47, a z dokładną 1/3 wychodzi 0,48.",
    explain:
      "C zbiera głosy od dwóch stron, dlatego po kroku jest najwyżej. Na slajdzie wychodzi 0,48 (z dokładną 1/3), z zaokrąglonym 0,33 wychodzi 0,47: oba wyniki są dobre.",
    concepts: ["pagerank"],
    slide: { deck, index: 26 },
  },
  {
    id: "s5-r-schemat",
    world: 5,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Który link Google uzna za **schemat linków** (link scheme)?",
    options: [
      "Blog dostaje 200 zł za link do sklepu i nigdzie tego nie oznacza",
      "Dziennikarz cytuje Twoje badanie cen serwisu i linkuje źródło",
      "Forum rowerowe linkuje do Twojego kalkulatora rozmiaru roweru",
      "Lokalny portal opisuje Twój serwis w artykule o nowych firmach na Nadodrzu",
    ],
    answer: 0,
    whyWrong: {
      1: "To digital PR: własne dane, które media chętnie cytują. Wzorowy link.",
      2: "Narzędzie, do którego ludzie linkują sami, to link zdobyty uczciwie i na lata.",
      3: "Redakcja sama postanowiła Was opisać: to naturalny link lokalny.",
    },
    explain: "Kupowanie i sprzedawanie linków, masowe wymiany, farmy i linki z automatu to schematy linków. Płatny link jest w porządku tylko z `rel=\"sponsored\"`.",
    concepts: ["jakosc-linkow"],
    slide: { deck, index: 30 },
  },
  {
    id: "s5-r-disavow",
    world: 5,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Kiedy wysłanie pliku **disavow** ma sens?",
    options: [
      "Po karze ręcznej za linki, którą widzisz w Search Console",
      "Co miesiąc, profilaktycznie, jak mycie zębów",
      "Gdy narzędzie SEO pokazuje wysoki wskaźnik toksyczności",
      "Gdy konkurencja ma więcej linków niż Ty",
    ],
    answer: 0,
    whyWrong: {
      1: "Regularny disavow to mit. Słabe linki Google i tak zwykle ignoruje.",
      2: "Wskaźnik toksyczności to szacunek narzędzia, nie ocena Google.",
      3: "Liczba linków konkurencji nie ma nic do pliku disavow. On tylko wyłącza Twoje linki.",
    },
    explain: "Disavow to prośba „nie bierz tych linków pod uwagę”. Ma sens przy karze ręcznej (komunikat w Search Console) albo własnym spamie z przeszłości. Zwykła firma zwykle go nie potrzebuje.",
    concepts: ["disavow", "kara-reczna"],
    slide: { deck, index: 30 },
  },
  {
    id: "s5-r-cloze-linki",
    world: 5,
    rematch: true,
    type: "cloze",
    difficulty: 1,
    minutes: 0.6,
    prompt: "Uzupełnij dwa linki: pierwszy prowadzi do cennika hamulców, drugi czytelnik wkleił w komentarzu.",
    code: `<a href="/serwis/hamulce">[[0]]</a>

<p class="komentarz">
  Polecam: <a href="https://forum-rowerowe.pl" rel="[[1]]">forum</a>
</p>`,
    gaps: [
      { accept: ["regulacja hamulców od 39 zł"], options: ["regulacja hamulców od 39 zł", "kliknij tutaj, żeby dowiedzieć się więcej", "sprawdź szczegóły naszej oferty", "rowery dziecięce 20 cali w promocji"], why: "Anchor opisuje cel: co jest po kliknięciu i za ile. „Kliknij tutaj” i „sprawdź szczegóły” nic nie mówią, a „rowery dziecięce” opisują zupełnie inną stronę niż cennik hamulców." },
      { accept: ["ugc"], options: ["ugc", "sponsored", "nofollow", "canonical"], why: "Link dodany przez użytkownika to `ugc` (user-generated content). `sponsored` jest dla płatnych, `canonical` w ogóle nie jest do linków w treści." },
    ],
    explain: "Tekst linku mówi robotowi i człowiekowi, czego się spodziewać. Link od użytkownika oznaczasz `rel=\"ugc\"`, płatny `rel=\"sponsored\"`, a niepolecany `rel=\"nofollow\"`.",
    concepts: ["anchor", "rel-linki"],
    slide: { deck, index: 28 },
  },
  {
    id: "s5-r-zaufanie",
    world: 5,
    rematch: true,
    type: "rebus",
    difficulty: 1,
    minutes: 0.5,
    emoji: "🤝 🔒 ✅",
    prompt: "Która część E-E-A-T jest **najważniejsza**? Wpisz po polsku albo po angielsku.",
    accept: ["zaufanie", "trust", "wiarygodność", "wiarygodnosc", "trustworthiness"],
    whyWrong: "Najważniejsze jest zaufanie (Trust): czy strona jest uczciwa, dokładna i bezpieczna.",
    explain: "E-E-A-T to Experience, Expertise, Authoritativeness i Trust. Bez zaufania pozostałe trzy nic nie dają.",
    concepts: ["eeat"],
    slide: { deck, index: 33 },
  },
  {
    id: "s5-r-ymyl",
    world: 5,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Która z tych stron to temat **YMYL** i wymaga od Google najwięcej zaufania?",
    options: [
      "Dawkowanie leku przeciwgorączkowego dla dzieci",
      "Ranking memów z kotami 2026",
      "Przepis na naleśniki z serem",
      "Lista ciekawostek o Wrocławiu",
    ],
    answer: 0,
    whyWrong: {
      1: "Memy nikomu nie zaszkodzą, nawet słabe.",
      2: "Zły przepis to najwyżej zakalec. Zdrowiu ani portfelowi nie grozi.",
      3: "Ciekawostki o mieście to rozrywka, nie temat, w którym błąd szkodzi.",
    },
    explain: "YMYL (Your Money or Your Life) to zdrowie i bezpieczeństwo, pieniądze, prawo i ryzykowne zakupy. Tu Google oczekuje eksperta, źródeł i aktualności.",
    concepts: ["ymyl"],
    slide: { deck, index: 34 },
  },
  {
    id: "s5-r-needs-met",
    world: 5,
    rematch: true,
    type: "quiz",
    difficulty: 2,
    minutes: 0.5,
    prompt: "Oceniający dostaje zapytanie „serwis rowerowy wrocław” i świetny, rzetelny poradnik o pieczeniu chleba. Jaką ocenę **Needs Met** wystawi?",
    options: [
      "Niską: strona nie odpowiada na to zapytanie",
      "Wysoką: treść jest świetna",
      "Żadną: Needs Met ocenia tylko autora",
      "Wysoką, jeśli strona ma dużo linków",
    ],
    answer: 0,
    whyWrong: {
      1: "Jakość samej strony to Page Quality. Needs Met pyta, czy strona spełnia potrzebę z zapytania.",
      2: "Autora i reputację ocenia się w Page Quality. Needs Met to dopasowanie do zapytania.",
      3: "Oceniający nie liczą linków. Patrzą, czy człowiek z tym zapytaniem dostał to, czego szukał.",
    },
    explain: "Needs Met to ocena strony dla konkretnego zapytania, na telefonie. Strona świetna, ale nie na temat, dostaje niską ocenę. Oceny oceniających nie zmieniają rankingu, tylko sprawdzają algorytmy.",
    concepts: ["oceniajacy"],
    slide: { deck, index: 35 },
  },
  {
    id: "s5-r-ai",
    world: 5,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Które użycie AI przy treściach jest **w porządku** według Google?",
    options: [
      "AI robi szkic, ekspert sprawdza fakty i dopisuje własne doświadczenie, autor jest podpisany",
      "AI w jedną noc generuje 500 stron pod frazy z narzędzia",
      "AI przepisuje artykuły konkurencji „własnymi słowami”",
      "Kupujesz starą domenę i AI wypełnia ją tekstami o czymś zupełnie innym",
    ],
    answer: 0,
    whyWrong: {
      1: "To masowe treści (scaled content abuse): ilość zamiast wartości.",
      2: "Przepisywanie cudzych treści to spam, nawet bez AI.",
      3: "To nadużycie wygasłej domeny (expired domain abuse), jedna z trzech polityk spamu z 2024.",
    },
    explain: "Google ocenia jakość, nie sposób powstania. AI może pomagać w szkicu i korekcie, ale człowiek sprawdza fakty i odpowiada za treść.",
    concepts: ["tresci-ai", "polityki-spamu"],
    slide: { deck, index: 86 },
  },
  {
    id: "s5-r-opinie",
    world: 5,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Jak uczciwie zdobywać opinie w wizytówce Google?",
    options: [
      "Prosić każdego klienta o opinię i odpowiadać na wszystkie, także złe",
      "Dawać 10% rabatu za opinię na 5 gwiazdek",
      "Kupić pakiet 100 opinii od agencji",
      "Usuwać złe opinie i prosić znajomych o dobre",
    ],
    answer: 0,
    whyWrong: {
      1: "Nagroda za pozytywną ocenę jest zakazana. Takie opinie znikają.",
      2: "Kupione opinie to fałszywe opinie: usunięcie przez Google i kara UOKiK.",
      3: "Złej opinii nie da się tak po prostu usunąć, a fałszywe od znajomych to też manipulacja.",
    },
    explain: "W SEO lokalnym liczą się trafność, odległość i rozpoznawalność, a opinie budują tę ostatnią. Prosisz, nie kupujesz, odpowiadasz na każdą i nie nagradzasz za oceny.",
    concepts: ["opinie", "seo-lokalne"],
    slide: { deck, index: 84 },
  },
  {
    id: "s5-r-zrodla",
    world: 5,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Serwis chce linków, które będą przychodzić latami, bez płacenia za każdy z osobna. Co najlepiej zbudować?",
    options: [
      "Darmowy kalkulator rozmiaru roweru dla rodziców",
      "Pakiet wpisów w 300 katalogach firm z całej Polski",
      "Wymianę linków z pięćdziesięcioma innymi serwisami",
      "Artykuł sponsorowany na portalu, bez żadnego oznaczenia",
    ],
    answer: 0,
    whyWrong: {
      1: "Katalogi hurtem to linki, których nikt nie czyta, a Google zwykle je ignoruje.",
      2: "Masowe wymiany linków to schemat linków. Nikt tu nikogo naprawdę nie poleca.",
      3: "Artykuł sponsorowany jest dozwolony jako reklama, ale z oznaczeniem i `rel=\"sponsored\"`. Bez tego to schemat linków.",
    },
    explain: "Narzędzie, z którego ludzie korzystają, zdobywa linki samo i latami. To treść warta linkowania (linkable asset), obok własnych danych, komentarzy eksperta i lokalnych relacji.",
    concepts: ["link-building"],
    slide: { deck, index: 81 },
  },
  {
    id: "s5-r-kara",
    world: 5,
    rematch: true,
    type: "quiz",
    difficulty: 2,
    minutes: 0.5,
    prompt: "Ruch spadł, a w Search Console jest komunikat o **ręcznym działaniu** za nienaturalne linki prowadzące do witryny. Co po kolei?",
    options: [
      "Usunąć złe linki albo zgłosić je w disavow, potem złożyć prośbę o ponowne rozpatrzenie",
      "Nic nie robić i spokojnie czekać na kolejną aktualizację główną Google",
      "Najpierw złożyć prośbę o ponowne rozpatrzenie, a linki posprzątać kiedyś później",
      "Dopisać 50 nowych artykułów na blogu, a kara z czasem zniknie sama",
    ],
    answer: 0,
    whyWrong: {
      1: "Czekanie na aktualizację to recepta na core update. Kara ręczna nie minie sama, bo dotyczy konkretnego naruszenia.",
      2: "Prośba bez naprawy zostanie odrzucona. Najpierw usuwa się problem, potem prosi o ponowne rozpatrzenie.",
      3: "Nowe treści nie usuwają nienaturalnych linków. Kara zostaje, dopóki naruszenie nie zniknie.",
    },
    explain: "Kara ręczna to konkretne naruszenie z komunikatem w Search Console. Naprawia się je (tu: usunięcie linków albo disavow), a potem składa prośbę o ponowne rozpatrzenie (reconsideration request). Aktualizacja główna nie ma komunikatu i nie ma prośby.",
    concepts: ["kara-reczna", "core-update"],
    slide: { deck, index: 88 },
  },
];
