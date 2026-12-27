/** Gra SEO, świat 2 · Bagna Intencji (seo-wyklad S17–S52): trafność, strona wyników, intencja, słowa kluczowe, kanibalizacja. */
import type { Task } from "../../types";

const deck = "seo-wyklad";

const serpCss = `body { font-family: Arial, sans-serif; margin: 12px; font-size: 13px; color: rgb(32, 33, 36); }
.szukaj { border: 1px solid rgb(218, 220, 224); border-radius: 20px; padding: 6px 14px; margin-bottom: 10px; }
.k { border: 1px solid rgb(221, 221, 221); border-radius: 8px; padding: 8px 10px; margin-bottom: 8px; max-width: 520px; }
.k small { display: block; color: rgb(95, 99, 104); margin-bottom: 3px; }
.k .t { display: block; color: rgb(26, 13, 171); font-size: 15px; }
.k p { margin: 3px 0 0; }
.produkty { display: flex; gap: 6px; }
.produkty span { border: 1px solid rgb(232, 234, 237); border-radius: 6px; padding: 4px 6px; font-size: 12px; }`;

const serpHtml = `<div class="szukaj">🔍 rower dziecięcy 20 cali</div>
<div class="k" data-hs="reklama">
  <small>Sponsorowane · www.roweromania.pl</small>
  <span class="t">Rowery 20 cali do −30% | RoweroMania</span>
  <p>Darmowa dostawa od 199 zł. Sprawdź nowe modele!</p>
</div>
<div class="k" data-hs="aio">
  <small>✨ Przegląd od AI</small>
  <p>Rower 20 cali pasuje dzieciom o wzroście ok. 115–135 cm, czyli zwykle w wieku 6–9 lat. Źródła: szprycha.pl, poradnik-rowerowy.pl</p>
</div>
<div class="k" data-hs="zakupy">
  <small>Sponsorowane · Produkty</small>
  <div class="produkty"><span>Kross Mini 20<br>1 299 zł</span><span>Romet Jolly 20<br>899 zł</span><span>Btwin 500<br>1 099 zł</span></div>
</div>
<div class="k" data-hs="organiczny">
  <small>szprycha.pl › rowery-dzieciece › 20-cali</small>
  <span class="t">Rower dziecięcy 20 cali dla 6–9 lat – Szprycha</span>
  <p>Lekkie rowery 20 cali z aluminiową ramą. Dobierz rozmiar do wzrostu dziecka.</p>
</div>
<div class="k" data-hs="pytania">
  <small>Podobne pytania</small>
  <p>▸ Dla jakiego wzrostu jest rower 20 cali?<br>▸ Od ilu lat rower 20 cali?</p>
</div>
<div class="k" data-hs="wideo">
  <small>Filmy</small>
  <p>▶ Jak dobrać rower dla dziecka? · YouTube · 6:12</p>
</div>`;

export const seoWorld2: Task[] = [
  {
    id: "s2-swipe-trafnosc",
    world: 2,
    type: "swipe",
    difficulty: 2,
    minutes: 1.5,
    seconds: 60,
    prompt: "Jak Google rozumie słowa i zapytania? W prawo, jeśli prawda, w lewo, jeśli fejk.",
    statements: [
      { text: "W zapytaniu „jak wyregulować przerzutkę shimano tourney” słowo „jak” mówi o temacie najmniej.", fact: true, why: "„Jak” jest prawie na każdej stronie. Rzadkie „shimano tourney” mówi najwięcej: to idea TF-IDF i BM25." },
      { text: "Dla Google „jaguar” to zawsze sześć liter, bez względu na to, czy chodzi o kota, czy o auto.", fact: false, why: "Things, not strings: Knowledge Graph rozróżnia encje, czyli kota, markę aut i drużynę." },
      { text: "Od BERT Google rozumie, że w „wiza z Brazylii do USA” liczy się kierunek podróży.", fact: true, why: "BERT czyta małe słowa „z” i „do” w kontekście całego zdania." },
      { text: "Strona serwisu rowerowego może wyskoczyć na „koło bije na boki”, choć tych słów nie ma w tekście.", fact: true, why: "Mapa znaczeń (embeddingi): podobne znaczenia leżą blisko siebie nawet bez wspólnych słów." },
      { text: "Najlepiej napisać osobną podstronę pod każdą odmianę frazy.", fact: false, why: "Pisz pod temat: jedna mocna strona na jedną potrzebę, z odpowiedzią i pytaniami pokrewnymi." },
      { text: "Ok. 15% zapytań wpisywanych każdego dnia to zapytania, których nikt wcześniej nie wpisał.", fact: true, why: "Google podaje tę liczbę od lat. Długi ogon jest naprawdę długi." },
      { text: "Frazy z długiego ogona nie mają sensu, bo każda ma mały wolumen.", fact: false, why: "Każda jest rzadka, ale razem to większość ruchu. Mają jasną intencję i lepiej sprzedają." },
      { text: "Wplatanie w zdania „rower dziecięcy Wrocław tanio” pomaga w rankingu.", fact: false, why: "Wycięte frazy czyta się źle i nie pomagają. Pisz pełnymi zdaniami, tak jak pyta klient." },
    ],
    explain:
      "Google waży słowa (rzadkie mówią więcej), rozpoznaje encje, czyli rzeczy z właściwościami, rozumie małe słowa (BERT) i znaczenie całego tekstu. Dlatego piszesz pod temat i potrzebę, a nie pod jedną frazę.",
    concepts: ["trafnosc", "encje", "long-tail"],
    slide: { deck, index: 18 },
  },
  {
    id: "s2-cloze-zapytanie",
    world: 2,
    type: "cloze",
    difficulty: 1,
    minutes: 1.2,
    prompt: "Zanim Google czegoś poszuka, rozbiera zapytanie na części. Co mówi mu każdy kawałek?",
    code: `zapytanie: tani rower dla dziecka 6 lat wrocław

tani               → [[0]]
rower              → [[1]]
dla dziecka 6 lat  → [[2]]
wrocław            → [[3]]`,
    gaps: [
      {
        accept: ["oczekiwanie ceny"],
        options: ["oczekiwanie ceny", "rodzaj produktu", "dla kogo i jaki rozmiar", "miejsce, czyli wyniki lokalne"],
        why: "„Tani” to oczekiwanie ceny: Google chętniej pokaże promocje, porównywarki i tańsze modele.",
      },
      {
        accept: ["rodzaj produktu"],
        options: ["rodzaj produktu", "oczekiwanie ceny", "dla kogo i jaki rozmiar", "miejsce, czyli wyniki lokalne"],
        why: "„Rower” to sam produkt, czyli rdzeń zapytania. Reszta słów go zawęża.",
      },
      {
        accept: ["dla kogo i jaki rozmiar"],
        options: ["dla kogo i jaki rozmiar", "rodzaj produktu", "oczekiwanie ceny", "miejsce, czyli wyniki lokalne"],
        why: "„Dla dziecka 6 lat” mówi, dla kogo, a pośrednio o rozmiarze: wiek dziecka podpowiada rozmiar koła.",
      },
      {
        accept: ["miejsce, czyli wyniki lokalne"],
        options: ["miejsce, czyli wyniki lokalne", "dla kogo i jaki rozmiar", "rodzaj produktu", "oczekiwanie ceny"],
        why: "Nazwa miasta to intencja lokalna: Google pokaże mapę z firmami i sklepy we Wrocławiu.",
      },
    ],
    explain:
      "Google rozbiera zapytanie na części: produkt, cenę, odbiorcę z rozmiarem i miejsce. Do tego dokłada kontekst, którego w zapytaniu nie ma: miejsce, urządzenie, język, porę roku i poprzednie wyszukiwanie.",
    concepts: ["anatomia-zapytania"],
    slide: { deck, index: 19 },
    roasts: ["„Wrocław” jako rodzaj produktu? Rower marki Wrocław, edycja limitowana z krasnalem."],
  },
  {
    id: "s2-duel-temat",
    world: 2,
    type: "duel",
    difficulty: 2,
    minutes: 0.8,
    prompt: "Sklep chce wygrać zapytania o rower dla sześciolatka. Który plan treści jest lepszy?",
    html: `Zapytania o tę samą potrzebę:
rower dla 6-latka · rower dla sześciolatka
rowerek 6 lat · jaki rower dla 6 latka`,
    a: "Plan A: 4 podstrony, po jednej na każdą odmianę frazy. Fraza w tytule, w nagłówku i w każdym akapicie.",
    b: "Plan B: jedna strona. Odpowiedź w pierwszym zdaniu, tabela rozmiarów do wzrostu i odpowiedzi na kolejne pytania.",
    answer: "b",
    whyWrong:
      "Cztery podstrony na odmiany jednej frazy to cztery słabe strony, które walczą ze sobą o te same wyniki. Google i tak rozumie, że to jedna potrzeba, więc wygrywa jedna mocna strona.",
    explain:
      "Pisz pod temat, a nie pod frazę: jedna mocna strona na jedną potrzebę, z odpowiedzią, konkretami (tabela, liczby, zdjęcia) i odpowiedziami na pytania, które padną za chwilę. Odmiany frazy Google łączy sam.",
    concepts: ["trafnosc"],
    slide: { deck, index: 23 },
    roasts: ["Cztery podstrony o tym samym to nie strategia, to kanibal z abonamentem."],
  },
  {
    id: "s2-hotspot-serp",
    world: 2,
    type: "hotspot",
    difficulty: 2,
    minutes: 1.5,
    prompt: "Strona wyników dla „rower dziecięcy 20 cali”. Kliknij **wszystkie** miejsca, które sklep zdobywa **bez płacenia za kliknięcie**, a potem „Sprawdź”.",
    page: { html: serpHtml, css: serpCss },
    spots: {
      aio: "AI Overview cytuje źródła bez opłaty. Na cytat pracuje treść, którą da się zacytować: konkretne liczby i odpowiedź w pierwszym zdaniu.",
      organiczny: "Klasyczny wynik organiczny: tytuł, adres i opis. Zdobywa go strona, a nie budżet.",
      pytania: "„Podobne pytania” (People Also Ask) biorą odpowiedzi ze stron. Wygrywa jasna odpowiedź pod nagłówkiem-pytaniem.",
      wideo: "Wynik wideo zdobywa dobry film na kanale YouTube. Bez opłaty za kliknięcie.",
    },
    decoys: {
      reklama: "Etykieta „Sponsorowane” oznacza reklamę Google Ads. Za każde kliknięcie płacisz (CPC).",
      zakupy: "„Sponsorowane · Produkty” to reklamy produktowe z Merchant Center. Też płacisz za kliknięcie.",
    },
    explain:
      "SERP (Search Engine Results Page, strona wyników) to mozaika elementów i każdy rządzi się innymi zasadami. Reklamy kupujesz, a na AI Overview, wynik organiczny, „Podobne pytania” i wideo pracujesz treścią.",
    concepts: ["serp"],
    slide: { deck, index: 38 },
  },
  {
    id: "s2-numeric-aio",
    world: 2,
    type: "numeric",
    difficulty: 2,
    minutes: 0.8,
    prompt: "Pierwszy wynik na frazę informacyjną dostaje **1000 kliknięć** miesięcznie. Nad nim pojawia się AI Overview i kliknięć jest o **58%** mniej. Ile zostaje?",
    answer: 420,
    unit: "kliknięć",
    whyWrong: {
      580: "580 to kliknięcia, które **zniknęły**. Zostaje 1000 − 580 = 420.",
      42: "Zgubione zero: 42% z 1000 to 420, a nie 42.",
      58: "58 to procent spadku, a nie liczba kliknięć.",
      1000: "AI Overview zabiera część kliknięć. Spadek o 58% to dużo mniej niż 1000.",
    },
    fallbackWhy: "1000 × (1 − 0,58) = 420 kliknięć.",
    explain:
      "Ahrefs (300 tys. fraz, luty 2026): z AI Overview nad wynikami pierwszy wynik ma o 58% niższy CTR (click-through rate, odsetek kliknięć). Część wyszukiwań kończy się bez kliknięcia (zero-click), więc liczą się też wyświetlenia, cytowania w AI i marka.",
    concepts: ["ai-overview", "zero-click"],
    slide: { deck, index: 39 },
  },
  {
    id: "s2-quiz-intencja",
    world: 2,
    type: "quiz",
    difficulty: 1,
    minutes: 0.6,
    prompt: "Ktoś wpisuje „**najlepszy rower miejski 2026**”. Jaka to intencja?",
    options: ["Komercyjna", "Informacyjna", "Nawigacyjna", "Transakcyjna"],
    answer: 0,
    whyWrong: {
      1: "Informacyjna to „chcę się dowiedzieć”, np. „jak dobrać rozmiar roweru”. Tu ktoś już wybiera między modelami.",
      2: "Nawigacyjna to trafienie w konkretne miejsce, np. „decathlon rowery”. Tu nie ma żadnej marki.",
      3: "Transakcyjna to „kupuję teraz”, np. „kross level 2.0 cena”. Tu człowiek jeszcze porównuje.",
    },
    explain:
      "„Najlepszy”, „ranking”, „opinie” i „vs” to sygnały intencji **komercyjnej**: człowiek porównuje przed zakupem. Google pokazuje wtedy rankingi, recenzje i porównania.",
    concepts: ["intencja"],
    slide: { deck, index: 43 },
    roasts: ["Słowo „najlepszy” to jeszcze nie przycisk „Kup teraz”."],
  },
  {
    id: "s2-match-serp-strona",
    world: 2,
    type: "match",
    difficulty: 2,
    minutes: 1.2,
    prompt: "Wpisujesz frazę i patrzysz, co jest w pierwszej dziesiątce. Połącz to, co widzisz, z typem strony, którą trzeba zbudować.",
    pairs: [
      { left: "Same poradniki i wideo", right: "poradnik krok po kroku ze zdjęciami" },
      { left: "Sklepy i strony kategorii", right: "kategoria z filtrami" },
      { left: "Rankingi „top 10”", right: "zestawienie z kryteriami" },
      { left: "Mapa z trzema firmami", right: "wizytówka Google i strona lokalna" },
      { left: "Strony producentów", right: "karta produktu" },
    ],
    explain:
      "Obecne wyniki to najlepsza wskazówka, jakiej strony ludzie chcą. Nie walcz z intencją: jeśli w pierwszej dziesiątce są same poradniki, karta produktu tam nie wejdzie, choćby była idealnie zoptymalizowana.",
    concepts: ["analiza-serp"],
    slide: { deck, index: 45 },
  },
  {
    id: "s2-code-klaster",
    world: 2,
    type: "code",
    variant: "fix",
    difficulty: 2,
    minutes: 2.5,
    edit: "html",
    prompt:
      "To strona filar „Rowery dziecięce: jak wybrać”. Zamień listę na linki do trzech stron szczegółowych klastra (adresy w komentarzu). Każdy link ma mówić, dokąd prowadzi: **bez** „kliknij tutaj” i bez `href=\"#\"`.",
    starter: {
      html: `<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8">
  <title>Rowery dziecięce: jak wybrać – Szprycha</title>
</head>
<body>
  <h1>Rowery dziecięce: jak wybrać</h1>
  <p>Przewodnik po całym temacie. Szczegóły znajdziesz w poradnikach:</p>
  <!-- Strony szczegółowe klastra:
    /poradnik/rozmiar-roweru     Rozmiar roweru do wzrostu dziecka
    /poradnik/rowerek-biegowy    Rowerek biegowy czy boczne kółka
    /poradnik/kask-dla-dziecka   Kask dla dziecka: jak dobrać
  -->
  <ul>
    <li>Rozmiar roweru do wzrostu dziecka</li>
    <li>Rowerek biegowy czy boczne kółka? <a href="#">Kliknij tutaj</a></li>
    <li>Kask dla dziecka: jak dobrać</li>
  </ul>
</body>
</html>`,
    },
    solution: {
      html: `<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8">
  <title>Rowery dziecięce: jak wybrać – Szprycha</title>
</head>
<body>
  <h1>Rowery dziecięce: jak wybrać</h1>
  <p>Przewodnik po całym temacie. Szczegóły znajdziesz w poradnikach:</p>
  <ul>
    <li><a href="/poradnik/rozmiar-roweru">Rozmiar roweru do wzrostu dziecka</a></li>
    <li><a href="/poradnik/rowerek-biegowy">Rowerek biegowy czy boczne kółka</a></li>
    <li><a href="/poradnik/kask-dla-dziecka">Kask dla dziecka: jak dobrać</a></li>
  </ul>
</body>
</html>`,
    },
    rules: [
      {
        id: "rozmiar",
        kind: "text",
        sel: 'a[href$="/poradnik/rozmiar-roweru"], a[href$="/poradnik/rozmiar-roweru/"]',
        pattern: "rozmiar",
        fail: "Link do `/poradnik/rozmiar-roweru`: {actual}. Potrzebny link z tekstem o rozmiarze roweru.",
      },
      {
        id: "biegowy",
        kind: "text",
        sel: 'a[href$="/poradnik/rowerek-biegowy"], a[href$="/poradnik/rowerek-biegowy/"]',
        pattern: "biegow",
        fail: "Link do `/poradnik/rowerek-biegowy`: {actual}. Tekst linku ma mówić, że chodzi o rowerek biegowy.",
      },
      {
        id: "kask",
        kind: "text",
        sel: 'a[href$="/poradnik/kask-dla-dziecka"], a[href$="/poradnik/kask-dla-dziecka/"]',
        pattern: "kask",
        fail: "Link do `/poradnik/kask-dla-dziecka`: {actual}. Potrzebny link z tekstem o kasku.",
      },
      { id: "hash", kind: "absent", sel: 'a[href="#"]', fail: "Linków `href=\"#\"` jest {actual}. Taki link prowadzi donikąd: wpisz adres strony szczegółowej." },
      { id: "tutaj", kind: "source", in: "html", pattern: "kliknij tutaj", negate: true, fail: "Na stronie wciąż jest „kliknij tutaj”. Ten tekst nie mówi ani robotowi, ani człowiekowi, dokąd prowadzi link." },
    ],
    hints: [
      "Owiń każdy punkt listy w `<a href=\"…\">` z adresem z komentarza. Tekstem linku niech będzie sam tytuł poradnika.",
      '<li><a href="/poradnik/___">Rozmiar roweru do wzrostu dziecka</a></li>',
    ],
    explain:
      "Klaster tematyczny to filar i strony szczegółowe połączone linkami: filar linkuje do każdej strony szczegółowej, a każda z nich z powrotem do filaru. Opisowy tekst linku mówi robotowi i człowiekowi, o czym jest strona docelowa.",
    concepts: ["klastry"],
    slide: { deck, index: 50 },
    roasts: ["Filar bez linków to kolumna w szczerym polu: stoi dumnie i nic nie podtrzymuje."],
  },
  {
    id: "s2-numeric-ogon",
    world: 2,
    type: "numeric",
    difficulty: 2,
    minutes: 1.5,
    prompt:
      "Głowa: „rowery”, 60 000 wyszukiwań miesięcznie, sklep na pozycji 30 z CTR 0,2%, czyli 120 kliknięć. Długi ogon: **300 fraz** po **40 wyszukiwań** miesięcznie, każda na pozycji 1 z CTR **10%**. Ile kliknięć miesięcznie daje długi ogon?",
    answer: 1200,
    unit: "kliknięć",
    whyWrong: {
      120: "120 to kliknięcia z głowy (60 000 × 0,2%). Długi ogon: 300 × 40 × 10% = 1200.",
      12000: "12 000 to wszystkie wyszukiwania fraz z ogona (300 × 40). Klika tylko 10% z nich.",
      4: "4 kliknięcia daje jedna fraza (40 × 10%). Fraz jest 300.",
      30: "300 × 10% = 30: zabrakło 40 wyszukiwań każdej frazy.",
      1320: "To suma głowy i ogona. Pytanie dotyczy samego ogona.",
    },
    fallbackWhy: "300 fraz × 40 wyszukiwań = 12 000 wyszukiwań. 10% z nich to 1200 kliknięć, dziesięć razy więcej niż z „rowerów” na pozycji 30.",
    explain:
      "Każda fraza z długiego ogona jest rzadka, ale razem dają większość ruchu. Do tego mają jasną intencję, małą konkurencję i łatwiej o sprzedaż, więc mała firma wygrywa tam, gdzie na „rower” nie ma szans.",
    concepts: ["long-tail"],
    slide: { deck, index: 46 },
    roasts: ["Pozycja 30 na „rowery” to jak koncert na stadionie, tylko z miejscem na parkingu."],
  },
  {
    id: "s2-quiz-liczby",
    world: 2,
    type: "quiz",
    difficulty: 2,
    minutes: 0.6,
    prompt: "Przy frazie są cztery liczby: wolumen, trudność, CPC i sezonowość. Co zwykle oznacza **wysoki CPC**?",
    options: [
      "Że fraza ma dużą wartość biznesową",
      "Że frazę wpisuje dużo osób w miesiącu",
      "Że trudno wejść do pierwszej dziesiątki bezpłatnych wyników",
      "Że ludzie szukają jej głównie wiosną",
    ],
    answer: 0,
    whyWrong: {
      1: "To wolumen: średnia miesięczna liczba wyszukiwań, zawsze szacunek.",
      2: "To trudność: wskaźnik narzędzia liczony z linków do stron, które już są wysoko.",
      3: "To sezonowość. Sprawdzisz ją w Google Trends (skala 0–100).",
    },
    explain:
      "CPC (cost per click) to koszt kliknięcia w reklamę. Skoro firmy płacą za nie dużo, fraza ma wartość biznesową. Wolumen i CPC z Planera słów kluczowych w Google Ads to szacunki, często w przedziałach.",
    concepts: ["liczby-fraz"],
    slide: { deck, index: 47 },
  },
  {
    id: "s2-cloze-kanibalizacja",
    world: 2,
    type: "cloze",
    difficulty: 2,
    minutes: 1.1,
    prompt: "Search Console, fraza „rower dla 6-latka”. Dwie podstrony sklepu skaczą na zmianę. Uzupełnij diagnozę i plan.",
    code: `fraza: rower dla 6-latka
  /blog/jaki-rower-dla-6-latka   poz. 14 → 31 → 12
  /rowery-dzieciece/16-cali      poz. 29 → 11 → 27

diagnoza:  [[0]]
naprawa:   połącz treść w jedną stronę,
           drugą przekieruj kodem [[1]]
zasada:    jedna intencja = jedna [[2]]
potem:     strona [[3]] „Rowery dziecięce: jak wybrać”
           linkuje do stron szczegółowych, a one do niej`,
    gaps: [
      {
        accept: ["kanibalizacja"],
        options: ["kanibalizacja", "duplikat techniczny", "kara ręczna", "noindex"],
        why: "Dwie własne strony walczą o tę samą frazę, Google skacze między nimi i żadna nie jest silna. To kanibalizacja.",
      },
      {
        accept: ["301"],
        options: ["301", "302", "404", "200"],
        why: "301 to przekierowanie na stałe: przenosi sygnały na stronę, która zostaje. 302 jest tymczasowe. Drugie wyjście: zamiast łączyć, rozdziel intencje: poradnik odpowiada na pytanie i linkuje do kategorii.",
      },
      {
        accept: ["podstrona"],
        options: ["podstrona", "fraza", "domena", "kategoria"],
        why: "Frazy o tej samej intencji („rower dla 6-latka”, „jaki rower dla sześciolatka”) obsługuje jedna podstrona.",
      },
      {
        accept: ["filar"],
        options: ["filar", "sierota", "kanibal", "reklama"],
        why: "Strona filar (pillar page) to szeroki przewodnik. Linkuje do stron szczegółowych, a one do niej: to klaster tematyczny.",
      },
    ],
    explain:
      "Kanibalizacja to kilka własnych podstron walczących o tę samą frazę. Łączysz je i przekierowujesz (301), a temat porządkujesz w klaster: filar plus strony szczegółowe, każda na osobną potrzebę.",
    concepts: ["kanibalizacja", "klastry"],
    slide: { deck, index: 49 },
    roasts: ["Dwie strony, jedna fraza, zero zwycięzców. Kanibal najedzony."],
  },

  // ---- Rewanże ------------------------------------------------------------------
  {
    id: "s2-r-bert",
    world: 2,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Zapytanie: „wiza **z** Brazylii **do** USA”. Czego szuka ten człowiek?",
    options: [
      "Wizy dla Brazylijczyka, który jedzie do USA",
      "Wizy dla Amerykanina, który jedzie do Brazylii",
      "Czegokolwiek o wizach, Brazylii i USA: kolejność nie gra roli",
      "Tanich lotów z USA do Brazylii",
    ],
    answer: 0,
    whyWrong: {
      1: "Tak czytał to Google przed BERT: zgubił kierunek, bo pomijał „z” i „do”.",
      2: "Małe słowa zmieniają sens. „Z” i „do” mówią, skąd i dokąd.",
      3: "Nikt tu nie pyta o loty, a kierunek jest odwrotny.",
    },
    explain: "BERT (Bidirectional Encoder Representations from Transformers) czyta słowo razem z tym, co stoi przed nim i po nim. Dlatego rozumie „z”, „do”, „bez” i „dla”.",
    concepts: ["trafnosc"],
    slide: { deck, index: 22 },
  },
  {
    id: "s2-r-kontekst",
    world: 2,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Dwie osoby wpisują to samo: „serwis rowerowy”. Jedna jest we Wrocławiu, druga w Gdańsku. Dlaczego widzą inne wyniki?",
    options: [
      "Google dokłada kontekst, którego nie ma w zapytaniu, np. miejsce",
      "Google losuje kolejność wyników przy każdym wyszukiwaniu",
      "Każde miasto ma osobny indeks z innymi stronami",
      "Wyniki zależą od tego, kto szybciej kliknie pierwszy wynik",
    ],
    answer: 0,
    whyWrong: {
      1: "Wyniki nie są losowe. Różnią się, bo różni się kontekst wyszukiwania.",
      2: "Indeks jest wspólny. Google wybiera z niego strony, biorąc pod uwagę miejsce osoby, która szuka.",
      3: "Kolejność nie zależy od wyścigu na kliknięcia. „Serwis” to usługa lokalna, więc liczy się, gdzie jesteś.",
    },
    explain:
      "Google rozbiera zapytanie na części (produkt, cena, odbiorca, miejsce) i dokłada kontekst: miejsce, urządzenie, język, porę roku i poprzednie wyszukiwanie. Przy usługach lokalnych miejsce zmienia wyniki najbardziej.",
    concepts: ["anatomia-zapytania"],
    slide: { deck, index: 19 },
  },
  {
    id: "s2-r-jaguar",
    world: 2,
    rematch: true,
    type: "rebus",
    difficulty: 1,
    minutes: 0.5,
    emoji: "🐆 🚗 🏈",
    prompt: "Jedno słowo, trzy różne rzeczy (encje). Jakie to słowo?",
    accept: ["jaguar"],
    whyWrong: "To **jaguar**: kot, marka aut i drużyna. Knowledge Graph trzyma je jako trzy osobne encje.",
    explain: "Things, not strings: Google rozumie rzeczy (encje) z właściwościami i powiązaniami, a nie tylko ciągi liter. O tym, który jaguar, decyduje kontekst.",
    concepts: ["encje"],
    slide: { deck, index: 20 },
  },
  {
    id: "s2-r-ogon",
    world: 2,
    rematch: true,
    type: "numeric",
    difficulty: 1,
    minutes: 0.6,
    prompt: "Jaki procent zapytań wpisywanych każdego dnia w Google to zapytania **zupełnie nowe**?",
    answer: 15,
    unit: "%",
    whyWrong: {
      58: "58% to spadek kliknięć przy AI Overview. Nowych zapytań jest ok. 15%.",
      89: "89% to udział Google w wyszukiwaniach w Polsce. Nowych zapytań jest ok. 15%.",
      1: "Dużo więcej: ok. 15% każdego dnia.",
      50: "Mniej: ok. 15%.",
    },
    fallbackWhy: "Google podaje, że ok. 15% codziennych zapytań nikt wcześniej nie wpisał.",
    explain: "Długi ogon (long tail) to miliony rzadkich zapytań, które razem dają większość ruchu. Mała firma rzadko wygra „rower”, ale może być pierwsza na setkach konkretnych fraz.",
    concepts: ["long-tail"],
    slide: { deck, index: 46 },
  },
  {
    id: "s2-r-serp",
    world: 2,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Serwis rowerowy chce trafić do **mapy z trzema firmami** w wynikach. Nad czym pracuje?",
    options: ["Nad wizytówką Google (profilem firmy)", "Nad kanałem YouTube", "Nad Merchant Center", "Nad tagiem meta keywords"],
    answer: 0,
    whyWrong: {
      1: "YouTube daje miejsce w wynikach wideo, a nie na mapie.",
      2: "Merchant Center to produkty i zakupy, a nie mapa firm.",
      3: "Meta keywords Google ignoruje od 2009 roku.",
    },
    explain: "Każdy element SERP to osobna praca: na mapę pracuje profil firmy w Google, na wideo YouTube, na produkty Merchant Center, a na wynik organiczny strona.",
    concepts: ["serp"],
    slide: { deck, index: 38 },
  },
  {
    id: "s2-r-zero-click",
    world: 2,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Które zapytanie najczęściej kończy się **bez kliknięcia** w żadną stronę?",
    options: ["kurs euro dzisiaj", "kross level 2.0 cena", "najlepszy rower miejski 2026", "kalkulator rozmiaru roweru"],
    answer: 0,
    whyWrong: {
      1: "Tu ktoś chce kupić, więc kliknie w sklep.",
      2: "Porównanie wymaga czytania rankingów i recenzji. Kliknięć jest sporo.",
      3: "Narzędzia tracą najmniej: z kalkulatora nie da się zrobić jednego zdania odpowiedzi.",
    },
    explain: "Pogoda, kursy walut, wyniki meczów, godziny otwarcia i definicje mają odpowiedź od razu w wynikach albo w AI Overview. Wtedy wartość daje marka przy odpowiedzi, wizytówka i cytowanie w AI.",
    concepts: ["zero-click", "ai-overview"],
    slide: { deck, index: 40 },
  },
  {
    id: "s2-r-intencja",
    world: 2,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "„**decathlon rowery**”: jaka to intencja?",
    options: ["Nawigacyjna", "Transakcyjna", "Komercyjna", "Informacyjna"],
    answer: 0,
    whyWrong: {
      1: "Transakcyjna to gotowość do zakupu, np. „kross level 2.0 cena”. Tu ktoś chce trafić do konkretnej marki.",
      2: "Komercyjna to porównywanie, np. „najlepszy rower miejski 2026”.",
      3: "Informacyjna to „chcę się dowiedzieć”, np. „jak dobrać rozmiar roweru”.",
    },
    explain: "Nazwa marki w zapytaniu to zwykle intencja **nawigacyjna**: człowiek chce trafić w konkretne miejsce. Google pokazuje stronę marki i wizytówkę.",
    concepts: ["intencja"],
    slide: { deck, index: 43 },
  },
  {
    id: "s2-r-serp-strona",
    world: 2,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Na „jak wymienić dętkę w rowerze” w pierwszej dziesiątce są wideo, AI Overview i trzy poradniki ze zdjęciami. Co zbudujesz?",
    options: ["Poradnik krok po kroku ze zdjęciami i filmem", "Kategorię „Dętki” z filtrami", "Kartę produktu jednej dętki", "Ranking „top 10 dętek 2026”"],
    answer: 0,
    whyWrong: {
      1: "Sklepy i kategorie Google pokazuje, gdy ludzie chcą wybierać produkty. Tu chcą wiedzy.",
      2: "Karta produktu pasuje do zapytań o konkretny model. Tu ktoś pyta „jak”.",
      3: "Ranking to odpowiedź na intencję komercyjną. Tu w wynikach są poradniki.",
    },
    explain: "Wyniki zdradzają, czego chce Google. Same poradniki i wideo = poradnik, najlepiej ze zdjęciami i osadzonym filmem. Z poradnika linkujesz do kategorii.",
    concepts: ["analiza-serp"],
    slide: { deck, index: 45 },
  },
  {
    id: "s2-r-liczby",
    world: 2,
    rematch: true,
    type: "cloze",
    difficulty: 2,
    minutes: 0.8,
    prompt: "Badasz frazę „rower trekkingowy”. Skąd weźmiesz każdą informację?",
    code: `wolumen i CPC (z kontem Google Ads)    → [[0]]
sezonowość w skali 0–100               → [[1]]
frazy, na które już się wyświetlasz    → [[2]]
liczby wyszukiwań podane przez czat AI → [[3]]`,
    gaps: [
      {
        accept: ["Planer słów kluczowych"],
        options: ["Planer słów kluczowych", "Google Trends", "Search Console", "czat AI"],
        why: "Planer słów kluczowych jest w Google Ads i podaje wolumeny oraz CPC, często w przedziałach.",
      },
      {
        accept: ["Google Trends"],
        options: ["Google Trends", "Planer słów kluczowych", "Search Console", "PageSpeed Insights"],
        why: "Google Trends pokazuje względne zainteresowanie w czasie (0–100), a nie liczby wyszukiwań.",
      },
      {
        accept: ["Search Console"],
        options: ["Search Console", "Google Trends", "Planer słów kluczowych", "Ahrefs"],
        why: "Search Console pokazuje prawdziwe dane Twojej witryny. Ahrefs tylko je szacuje.",
      },
      {
        accept: ["niewiarygodne"],
        options: ["niewiarygodne", "dokładne", "z Google Ads", "z Trends"],
        why: "Czaty AI nie mają danych o wolumenach: liczby bywają zmyślone. Nadają się do burzy mózgów i grupowania fraz, a nie do liczb.",
      },
    ],
    explain: "Wolumen i CPC z Planera, sezonowość z Trends, własne frazy z Search Console, a trudność z płatnych narzędzi (Ahrefs, Semrush, Senuto). Wszystkie wolumeny to szacunki.",
    concepts: ["liczby-fraz"],
    slide: { deck, index: 48 },
  },
  {
    id: "s2-r-kanibal",
    world: 2,
    rematch: true,
    type: "quiz",
    difficulty: 1,
    minutes: 0.5,
    prompt: "Dwie podstrony sklepu na zmianę wyskakują na „rower dla 6-latka”, a pozycja skacze. Co robisz?",
    options: [
      "Łączę je w jedną stronę, a drugą przekierowuję (301)",
      "Piszę trzecią stronę na tę samą frazę",
      "Daję obu `noindex`",
      "Przekierowuję obie na stronę główną (302)",
    ],
    answer: 0,
    whyWrong: {
      1: "Trzecia strona to trzeci kanibal. Problem rośnie.",
      2: "`noindex` usunie obie z wyników. Fraza zostanie bez strony.",
      3: "Strona główna nie odpowiada na tę intencję, a 302 jest tymczasowe i nie przenosi sygnałów na stałe.",
    },
    explain: "Kanibalizacja to kilka własnych podstron walczących o jedną frazę. Rozwiązanie: połączyć treść i przekierować 301, żeby sygnały trafiły do jednej mocnej strony.",
    concepts: ["kanibalizacja"],
    slide: { deck, index: 49 },
  },
  {
    id: "s2-r-filar",
    world: 2,
    rematch: true,
    type: "rebus",
    difficulty: 1,
    minutes: 0.5,
    emoji: "🏛️ ➡️ 📄📄📄",
    prompt: "Szeroki przewodnik, który linkuje do stron szczegółowych tematu. Jak nazywa się taka strona? (jedno słowo)",
    accept: ["filar", "strona filar", "strona filarowa", "pillar", "pillar page"],
    whyWrong: "To strona **filar** (pillar page). Razem ze stronami szczegółowymi tworzy klaster tematyczny.",
    explain: "Klaster tematyczny: filar linkuje do każdej strony szczegółowej, a każda z nich z powrotem do filaru. Każda strona szczegółowa odpowiada na osobną potrzebę, inaczej powstaje kanibalizacja.",
    concepts: ["klastry"],
    slide: { deck, index: 50 },
  },
];
