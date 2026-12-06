/**
 * Tryb „krok po kroku” w symulatorze kampanii: kroki w kolejności kreatora danej platformy i stan każdego kroku
 * liczony z tej samej oceny, którą dostaje kampania po publikacji (lib/ads/grade.ts, grade-google.ts).
 *
 * Kroki mówią, GDZIE w panelu co ustawić i na co patrzeć w briefie, ale nie podają rozwiązania. Postęp pokazuje
 * tylko stan kroku (zrobione / częściowo / jeszcze nie), bez punktów i bez treści poprawki: tę student dostaje
 * dopiero w raporcie po publikacji. Teksty są po polsku (symulator kampanii w grze działa po polsku).
 */
import type { Grade, PlatformId } from "./model";
import type { Scenario } from "./scenario-types";

export type AdsStep = {
  id: string;
  title: string;
  /** Co zrobić, punkt po punkcie (nazwy pól jak w panelu). */
  detail: string[];
  /** Dlaczego to ważne / na co uważać. */
  hint?: string;
  /** Pozycje oceny, które sprawdzają ten krok (`seed:*` = wszystkie błędy do naprawy). Pusto: krok bez sprawdzania. */
  checks: string[];
};

export type StepState = "done" | "partial" | "todo";
/** `state: null`: krok bez sprawdzania (np. „przeczytaj brief”). `count`: ile błędów poprawiono (napraw konto). */
export type StepProgress = { id: string; state: StepState | null; count?: { done: number; total: number } };

const PUBLISH = (extra?: string): AdsStep => ({
  id: "publish",
  title: "Sprawdź i opublikuj",
  detail: [
    "Kliknij „Sprawdź postęp” u góry: kroki bez ✓ wymagają jeszcze uwagi.",
    "Przejrzyj kampanię i popraw błędy, które panel blokuje przed publikacją.",
    ...(extra ? [extra] : []),
    "Opublikuj. W raporcie zobaczysz punkty, wyjaśnienie każdej pozycji i slajd do powtórki.",
  ],
  hint: "Każda kolejna publikacja obniża maksimum punktów o 10% (najniżej do 70%). Najpierw dopracuj, potem publikuj.",
  checks: [],
});

const BRIEF: AdsStep = {
  id: "brief",
  title: "Przeczytaj brief",
  detail: [
    "Otwórz „Brief klienta” (przycisk u góry) i zapisz sobie: cel biznesowy, budżet, daty, obszar działania, kim są klienci.",
    "Policz, ile klient może zapłacić za jeden wynik: średnia wartość zamówienia × marża.",
  ],
  hint: "Wszystkie odpowiedzi wynikają z briefu. Ustawienia, których brief nie uzasadnia, zwykle szkodzą.",
  checks: [],
};

function metaSteps(): AdsStep[] {
  return [
    BRIEF,
    {
      id: "objective",
      title: "Cel kampanii",
      detail: [
        "Utwórz → wybierz cel kampanii. Pytanie z briefu: co ma się wydarzyć po kliknięciu? Zakup w sklepie, zgłoszenie, wizyta?",
        "Szczegóły kampanii → Kategorie reklam specjalnych: zaznacz tylko, gdy reklama dotyczy kredytu, zatrudnienia, mieszkań albo polityki.",
      ],
      hint: "Cel mówi algorytmowi, kogo szukać. Przy celu „Ruch” znajdzie ludzi, którzy chętnie klikają, a nie tych, którzy kupują.",
      checks: ["objective", "special"],
    },
    {
      id: "goal",
      title: "Cel skuteczności i piksel",
      detail: [
        "Zestaw reklam → Lokalizacja konwersji: gdzie dzieje się wynik (witryna, połączenie, wiadomość).",
        "Cel skuteczności i zdarzenie konwersji piksela: wybierz zdarzenie, które oznacza prawdziwy sukces klienta, a nie samo wejście na stronę.",
      ],
      hint: "Piksel z właściwym zdarzeniem to jedyny sposób, żeby algorytm wiedział, kto kupił.",
      checks: ["goal", "tracking"],
    },
    {
      id: "budget",
      title: "Budżet i harmonogram",
      detail: [
        "Budżet i harmonogram: kwota i typ budżetu (dzienny albo całkowity) zgodne z briefem.",
        "Data rozpoczęcia i zakończenia jak w briefie.",
      ],
      hint: "Zestaw uczy się na ok. 50 konwersjach tygodniowo. Za mały budżet albo za drogi wynik = kampania utknie w fazie nauki.",
      checks: ["budget", "schedule"],
    },
    {
      id: "audience",
      title: "Grupa odbiorców",
      detail: [
        "Lokalizacje: tam, gdzie klient sprzedaje albo dowozi, nie szerzej i nie węziej.",
        "Wiek i płeć: zawężaj tylko wtedy, gdy brief daje konkretny powód.",
        "Nie dokładaj zainteresowań na siłę: przy dobrej kreacji Advantage+ sam znajdzie klientów.",
      ],
      hint: "Za wąska grupa podnosi koszt wyświetlenia i spowalnia naukę algorytmu.",
      checks: ["geo", "demo", "breadth"],
    },
    {
      id: "creative",
      title: "Kreacje",
      detail: [
        "Reklama → Multimedia: wybierz z biblioteki kreacje, które pokazują to, co klient sprzedaje, i zatrzymują kciuk.",
        "Proporcje pod umiejscowienia: 4:5 w kanale, 9:16 w relacjach i rolkach.",
      ],
      hint: "W Meta kreacja wybiera dziś odbiorców: pokazuje algorytmowi, do kogo reklama mówi.",
      checks: ["creative", "placements"],
    },
    {
      id: "copy",
      title: "Tekst i przycisk",
      detail: [
        "Tekst główny: najważniejsze w pierwszych ok. 125 znakach (reszta chowa się pod „więcej”).",
        "Nagłówek i Wezwanie do działania pasujące do celu (np. „Kup teraz” przy sprzedaży).",
      ],
      hint: "Bez obietnic, których klient nie daje, bez WIELKICH LITER i serii wykrzykników: weryfikacja reklam może je odrzucić.",
      checks: ["copy"],
    },
    {
      id: "utm",
      title: "Adres i parametry UTM",
      detail: ["Adres URL witryny: właściwa strona klienta.", "Parametry adresu URL: utm_source, utm_medium i utm_campaign."],
      hint: "Bez UTM ruch z reklamy trafi w GA4 do worka bez źródła i nie policzysz, czy kampania zarabia.",
      checks: ["utm"],
    },
    PUBLISH(),
  ];
}

function tiktokSteps(s: Scenario): AdsStep[] {
  return [
    BRIEF,
    {
      id: "objective",
      title: "Cel kampanii",
      detail: [
        "Kampania → cel reklamowy: co ma się wydarzyć po obejrzeniu filmu? Zakup, zgłoszenie, wejście na stronę?",
        "Kategorie reklam specjalnych: tylko kredyt, zatrudnienie albo mieszkania.",
      ],
      hint: "Przy celu „Ruch” TikTok szuka ludzi, którzy klikają, a nie tych, którzy kupują.",
      checks: ["objective", "special"],
    },
    {
      id: "placements",
      title: "Umiejscowienia",
      detail: ["Grupa reklam → umiejscowienia: sam TikTok albo automatyczne. TikTok Ad Network (dawniej Pangle) nie działa przy kierowaniu na kraje UE, m.in. Polskę.", "Przy sprzedaży liczy się jakość ruchu, a nie najtańsze wyświetlenia."],
      checks: ["network"],
    },
    {
      id: "audience",
      title: "Odbiorcy",
      detail: ["Lokalizacja: tam, gdzie klient wysyła albo obsługuje.", "Wiek i płeć: tylko z powodem z briefu.", "Zainteresowania i zachowania: z umiarem, bez zawężania na siłę."],
      hint: "TikTok dobrze szuka odbiorców po samym filmie. Za wąska grupa podnosi koszt.",
      checks: ["geo", "demo", "breadth"],
    },
    {
      id: "budget",
      title: "Budżet, harmonogram i godziny",
      detail: ["Budżet zgodny z briefem (dzienny albo całkowity).", "Harmonogram: daty z briefu.", "Godziny emisji (dayparting): czy klienci kupują o każdej porze?"],
      hint: "Grupa reklam uczy się na ok. 50 konwersjach tygodniowo: za mały budżet nie da algorytmowi danych.",
      checks: ["budget", "schedule", "daypart"],
    },
    {
      id: "goal",
      title: "Optymalizacja i piksel",
      detail: ["Cel optymalizacji i Zdarzenie optymalizacji: zdarzenie piksela, które oznacza sukces klienta.", "Strategia określania stawek: „Maksymalne dostarczanie”, jeśli brief nie podaje docelowego kosztu."],
      checks: ["goal", "tracking"],
    },
    ...(s.truth.spark
      ? [
          {
            id: "spark",
            title: "Konto TikTok i Spark Ads",
            detail: ["Reklama → Konto TikTok: kto ma publikować? Konto marki czy twórca, który dał kod autoryzacji?", "Przy Spark Ads wybierasz post z konta, a nie wgrywasz nowy film."],
            hint: "Spark Ads to reklama z prawdziwego posta: zachowuje polubienia i komentarze, wygląda jak zwykły TikTok.",
            checks: ["spark"],
          },
        ]
      : []),
    {
      id: "creative",
      title: "Film i hook",
      detail: ["Wideo w pionie 9:16, z biblioteki.", "Pierwsze 2 sekundy: czy od razu widać, o co chodzi (problem, efekt, twarz)?"],
      hint: "Na TikToku reklama konkuruje z rozrywką: film bez hooka zostaje przewinięty, zanim ktoś zobaczy produkt.",
      checks: ["creative", "hook", "placements"],
    },
    {
      id: "copy",
      title: "Tekst, przycisk i adres",
      detail: ["Tekst reklamy: krótko, po ludzku, bez ulotkowego tonu.", "Wezwanie do działania pasujące do celu.", "Adres URL i Parametry URL (utm_source, utm_medium, utm_campaign)."],
      hint: "Bez UTM nie odróżnisz w GA4 ruchu z TikToka od innych źródeł.",
      checks: ["copy", "utm"],
    },
    PUBLISH(),
  ];
}

function redditSteps(): AdsStep[] {
  // Panel Reddita jest po angielsku: nazwy pól jak w interfejsie.
  return [
    BRIEF,
    {
      id: "objective",
      title: "Cel kampanii",
      detail: ["Wybierz cel, który pasuje do celu biznesowego klienta: Awareness and consideration, Traffic, Sales, Lead generation albo App promotion.", "Campaign budget: tylko jeśli chcesz jeden budżet na całą kampanię."],
      hint: "Przy celu Traffic Reddit szuka ludzi, którzy klikają, a nie tych, którzy kupują.",
      checks: ["objective"],
    },
    {
      id: "communities",
      title: "Communities i Keywords",
      detail: [
        "Grupa reklam → Communities: subreddity, w których naprawdę rozmawiają klienci, a nie największe ogólne.",
        "Keywords: frazy, po których klienci szukają rozmów. Tylko po angielsku (albo DE, FR, IT, ES, NL): polskich Reddit nie obsługuje. Interests tylko jako uzupełnienie.",
      ],
      hint: "Na Reddicie kierujesz reklamę do tematów rozmów, nie do profilu osoby. Trafna społeczność to połowa sukcesu.",
      checks: ["communities"],
    },
    {
      id: "audience",
      title: "Location i odbiorcy",
      detail: ["Location: kraj albo region, tam, gdzie klient sprzedaje albo wysyła (Reddit nie kieruje na miasta ani po wieku).", "Gender i Devices: zawężaj tylko z powodem z briefu. Automated targeting poszerza grupę poza Twój wybór."],
      checks: ["geo", "demo", "breadth"],
    },
    {
      id: "budget",
      title: "Budget i Schedule",
      detail: ["Budget: kwota i typ (dzienny albo na całą emisję) zgodne z briefem.", "Schedule: daty rozpoczęcia i zakończenia z briefu."],
      checks: ["budget", "schedule"],
    },
    {
      id: "goal",
      title: "Optymalizacja i piksel",
      detail: ["Conversion location, Optimization goal i Conversion event: zdarzenie Reddit Pixel, które oznacza sukces klienta.", "Bid strategy: Lowest cost, jeśli brief nie podaje docelowego kosztu."],
      checks: ["goal", "tracking"],
    },
    {
      id: "post",
      title: "Post: ton i kreacja",
      detail: [
        "Headline pisany jak post użytkownika: konkret, szczerość, bez WIELKICH LITER i haseł z ulotki.",
        "Obraz albo film, który pokazuje produkt w użyciu, w proporcjach pod Placements (Feed, Conversation).",
        "Call to action pasujące do celu.",
      ],
      hint: "Redditorzy wyczuwają reklamę z daleka. Post, który brzmi jak ulotka, zbiera minusy i złośliwe komentarze.",
      checks: ["tone", "creative", "copy", "placements"],
    },
    {
      id: "comments",
      title: "Allow comments on Reddit post",
      detail: ["Allow comments on Reddit post: zaznacz tylko wtedy, gdy ktoś u klienta będzie odpowiadał na pytania (sprawdź brief). Domyślnie komentarze są wyłączone."],
      hint: "Komentarze to najmocniejszy dowód społeczny na Reddicie, ale pytania bez odpowiedzi szkodzą marce.",
      checks: ["comments"],
    },
    {
      id: "utm",
      title: "Destination URL i UTM",
      detail: ["Destination URL: właściwa strona klienta.", "URL parameters: utm_source, utm_medium i utm_campaign."],
      hint: "Bez UTM ruch z Reddita zniknie w GA4 wśród wejść bez źródła.",
      checks: ["utm"],
    },
    PUBLISH(),
  ];
}

function linkedinSteps(): AdsStep[] {
  // Polski Menedżer kampanii: nazwy pól jak w panelu.
  return [
    BRIEF,
    {
      id: "objective",
      title: "Cel kampanii",
      detail: [
        "Wybierz cel, który pasuje do celu biznesowego klienta. Kontakty od firm zbierane w LinkedIn to „Generowanie potencjalnych klientów”, zgłoszenia na stronie to „Konwersje w witrynie”.",
        "Kampania: nazwa i ewentualnie jeden budżet na całą kampanię („Dynamiczny budżet grupy”).",
      ],
      hint: "Przy celu Odwiedziny witryny LinkedIn szuka ludzi, którzy klikają, a nie tych, którzy zostawiają kontakt.",
      checks: ["objective"],
    },
    {
      id: "audience",
      title: "Kto jest Twoją grupą docelową?",
      detail: [
        "Lokalizacja: tam, gdzie klient prowadzi sprzedaż.",
        "Atrybuty odbiorców z briefu: Funkcja stanowiska pracy albo Stanowisko, Poziom w hierarchii, Rozmiar firmy. Kolejny atrybut dodajesz przyciskiem „Zawęź” (łączy się przez I).",
        "Sprawdź „Prognozowane wyniki” po prawej: grupa nie może być mniejsza niż 300 osób, a przy wąskiej grupie każda decyzja jest droga.",
      ],
      hint: "Na LinkedIn kierujesz reklamę do roli zawodowej: kto w firmie decyduje o zakupie, a nie kto się czymś interesuje.",
      checks: ["professional", "geo", "demo", "breadth"],
    },
    {
      id: "switches",
      title: "Rozszerzenie i Sieć odbiorców",
      detail: [
        "„Włącz rozszerzenie grupy odbiorców” jest domyślnie zaznaczone: zdecyduj, czy chcesz pokazywać reklamę osobom spoza wybranych atrybutów.",
        "Umiejscowienia: „Sieć odbiorców LinkedIn” (aplikacje i strony partnerów) też jest domyślnie włączona.",
      ],
      hint: "Domyślne ustawienia są wygodne dla platformy, niekoniecznie dla klienta. Każde ustawienie zostaw albo zmień z powodem z briefu.",
      checks: ["expansion", "network"],
    },
    {
      id: "budget",
      title: "Budżet i plan",
      detail: ["Budżet: dzienny albo całkowity, zgodnie z briefem (minimum 40 zł dziennie).", "Plan: daty rozpoczęcia i zakończenia z briefu."],
      checks: ["budget", "schedule"],
    },
    {
      id: "goal",
      title: "Cel optymalizacji i stawka",
      detail: [
        "Cel optymalizacji: wynik, który ma dla klienta wartość (np. Potencjalni klienci albo Konwersje w witrynie).",
        "Konwersje w witrynie: wybierz konwersję mierzoną przez LinkedIn Insight Tag.",
        "Strategia określania stawek: Maksymalne dostarczanie, jeśli brief nie podaje docelowego kosztu.",
      ],
      checks: ["goal", "tracking"],
    },
    {
      id: "ad",
      title: "Reklama",
      detail: [
        "Format: pojedynczy obraz, karuzela albo wideo. Obraz najlepiej 1,91:1 (1200 × 628), kwadrat albo 4:5.",
        "Tekst wstępu: najważniejsze w pierwszych 150 znakach. Nagłówek pod obrazem: konkretna korzyść.",
        "Wezwanie do działania pasujące do celu (np. Poproś o demo, Pobierz).",
      ],
      hint: "LinkedIn to kanał zawodowy: wygrywa konkret i wiarygodność (liczby, ludzie z firmy, klient), nie mem i nie trend z TikToka.",
      checks: ["creative", "copy", "placements"],
    },
    {
      id: "form",
      title: "Formularz albo strona docelowa",
      detail: [
        "Formularz generowania potencjalnych klientów: nagłówek, tylko pola potrzebne sprzedaży (sprawdź brief), adres polityki prywatności, podziękowanie z informacją, co dalej.",
        "Reklama prowadząca na stronę: adres strony i parametry UTM (utm_source, utm_medium, utm_campaign).",
      ],
      hint: "Formularz wypełnia się danymi z profilu jednym kliknięciem. Każde dodatkowe pole i pytanie to mniej leadów.",
      checks: ["leadform", "utm"],
    },
    PUBLISH(),
  ];
}

function googleSteps(): AdsStep[] {
  return [
    BRIEF,
    {
      id: "objective",
      title: "Cel i typ kampanii",
      detail: ["Nowa kampania → Wybierz cel: co klient chce dostać z wyszukiwarki? Sprzedaż, potencjalnych klientów (telefony, formularze), ruch?", "Typ kampanii: Sieć wyszukiwania."],
      hint: "W usługach, w których klient dzwoni albo wysyła formularz, wynikiem jest zgłoszenie, a nie zakup.",
      checks: ["objective"],
    },
    {
      id: "conversions",
      title: "Stawki i cele konwersji",
      detail: ["Stawki → „Na czym chcesz się skupić?”: konwersje, wartość konwersji czy kliknięcia?", "Cele konwersji: zostaw tylko działania, które są prawdziwym wynikiem dla klienta."],
      hint: "Docelowy CPA ustaw tylko wtedy, gdy znasz realny koszt pozyskania. Za niski zatrzyma wyświetlanie.",
      checks: ["conversions"],
    },
    {
      id: "settings",
      title: "Sieci i lokalizacja",
      detail: [
        "Ustawienia kampanii → Sieci: zdecyduj, czy reklama ma iść poza wyniki wyszukiwania Google.",
        "Lokalizacje: obszar działania klienta; w opcjach wybierz, czy liczy się obecność, czy także zainteresowanie lokalizacją.",
      ],
      hint: "Usługa lokalna: liczy się osoba, która jest na miejscu. „Zainteresowanie” pokaże reklamę też komuś, kto tylko czyta o mieście.",
      checks: ["networks", "location"],
    },
    {
      id: "structure",
      title: "Grupy reklam według usług",
      detail: ["Słowa kluczowe i reklamy: osobna grupa reklam dla każdej usługi z briefu.", "W każdej grupie słowa kluczowe i reklama o tej jednej usłudze."],
      hint: "Ktoś, kto szuka „udrażnianie rur”, ma zobaczyć reklamę o udrażnianiu, a nie ogólną o całej firmie.",
      checks: ["structure"],
    },
    {
      id: "matching",
      title: "Słowa kluczowe i wykluczenia",
      detail: [
        "Typy dopasowania: przybliżone łapie najwięcej, ale też przypadkowe zapytania; do fraz z jasną intencją użyj dopasowania do wyrażenia albo ścisłego.",
        "Wykluczające słowa kluczowe: odetnij zapytania osób, które nie zostaną klientem (praca, za darmo, poradniki zrób to sam).",
      ],
      hint: "Pomysły na słowa kluczowe ze strony klienta mają liczbę wyszukiwań. Nie każde popularne hasło przynosi klientów.",
      checks: ["matching"],
    },
    {
      id: "rsa",
      title: "Reklama elastyczna",
      detail: [
        "Nagłówki: co najmniej 8 różnych, w 2–3 główne słowo kluczowe grupy (+ miasto, korzyść).",
        "Opisy: konkret z briefu (czas dojazdu, cena, gwarancja).",
        "Przypinaj tylko wtedy, gdy musisz (np. nazwa marki na pozycji 1).",
      ],
      hint: "Google składa reklamę z Twoich elementów. Powtórzenia i przypięcia odbierają mu kombinacje.",
      checks: ["rsa_keyword", "rsa_unique", "rsa_pins"],
    },
    {
      id: "assets",
      title: "Zasoby",
      detail: ["Zasoby: linki do podstron (strony usług), objaśnienia (krótkie atuty) i połączenie telefoniczne, jeśli klient przyjmuje telefony."],
      hint: "Zasoby powiększają reklamę i dają więcej miejsc do kliknięcia, a wpływają też na ranking reklamy.",
      checks: ["assets"],
    },
    {
      id: "url",
      title: "Strona docelowa i śledzenie",
      detail: ["Końcowy URL: strona tej usługi, nie strona główna, kariera ani blog.", "Opcje adresu URL kampanii: automatyczne tagowanie albo parametry UTM."],
      checks: ["url"],
    },
    {
      id: "budget",
      title: "Budżet",
      detail: ["Budżet: średni budżet dzienny z briefu.", "Sprawdź, czy przy typowej stawce za kliknięcie wystarczy na sensowną liczbę kliknięć dziennie."],
      hint: "Budżet na 2–3 kliknięcia dziennie nie da algorytmowi danych do nauki.",
      checks: ["budget"],
    },
    PUBLISH(),
  ];
}

const FIX_WHERE: Record<PlatformId, string[]> = {
  google: [
    "Ustawienia kampanii: cel, stawki i cele konwersji, sieci, lokalizacja, budżet.",
    "Słowa kluczowe i reklamy: grupy, typy dopasowania, wykluczenia, nagłówki, końcowe adresy URL.",
  ],
  meta: ["Kampania: cel, kategoria reklam specjalnych, budżet.", "Zestaw reklam: cel skuteczności, piksel, daty, lokalizacja, wiek.", "Reklamy: kreacje, tekst, przycisk, adres i UTM."],
  tiktok: ["Kampania: cel i budżet.", "Grupa reklam: umiejscowienia, odbiorcy, harmonogram, optymalizacja.", "Reklamy: konto, film, tekst, adres i UTM."],
  reddit: ["Kampania: cel i budżet.", "Grupa reklam: Communities, Keywords, Location, optymalizacja.", "Reklamy: Headline, kreacja, Allow comments on Reddit post, Destination URL i UTM."],
  linkedin: [
    "Kampania: cel i budżet.",
    "Grupa reklam: lokalizacja, atrybuty odbiorców, rozszerzenie grupy odbiorców, umiejscowienia, cel optymalizacji i konwersja (Insight Tag).",
    "Reklamy: kreacja, tekst wstępu, nagłówek, adres strony i UTM albo formularz.",
  ],
};

function fixSteps(s: Scenario): AdsStep[] {
  const n = s.seeds?.length ?? 0;
  return [
    { ...BRIEF, detail: [...BRIEF.detail, "Porównaj brief z tym, co jest ustawione w koncie: każda różnica to kandydat na błąd."] },
    {
      id: "seeds",
      title: `Znajdź i popraw błędy (${n})`,
      detail: ["Przejdź po kolei przez wszystkie poziomy konta:", ...FIX_WHERE[s.platform]],
      hint: "„Sprawdź postęp” pokaże, ile błędów już poprawiono, ale nie które. Szukaj, zanim opublikujesz.",
      checks: ["seed:*"],
    },
    {
      id: "general",
      title: "Nie psuj reszty",
      detail: ["Poprawiając błędy, nie zmieniaj ustawień, które były dobre. Cała kampania ma być zgodna z briefem."],
      checks: ["general"],
    },
    PUBLISH(),
  ];
}

function roundsSteps(s: Scenario): AdsStep[] {
  const google = s.platform === "google";
  return [
    { ...BRIEF, detail: ["Otwórz „Brief klienta”: cel, budżet i ile klient może zapłacić za wynik."] },
    {
      id: "read",
      title: "Przeczytaj wyniki dnia",
      detail: google
        ? ["Tabela kampanii: kliknięcia, koszt, konwersje, koszt konwersji.", "Raport „Wyszukiwane hasła”: za jakie zapytania płacisz?"]
        : ["Tabela kampanii: wydatki, wyniki i koszt wyniku w każdym zestawie i reklamie."],
      hint: "Pierwsze dni to faza nauki: wyniki skaczą. Nie oceniaj po jednym dniu.",
      checks: [],
    },
    {
      id: "decide",
      title: "Podejmij decyzję albo poczekaj",
      detail: google
        ? ["Z raportu haseł dodaj wykluczenia dla zapytań, które nie przyniosą klienta.", "Budżet i stawkę zmieniaj rzadko i o niewiele."]
        : ["Wyłącz tylko to, co po kilku dniach wyraźnie przegrywa.", "Budżet zmieniaj rzadko i o niewiele."],
      hint: "Duże skoki budżetu i ciągłe zmiany resetują naukę algorytmu. Czasem najlepsza decyzja to żadna.",
      checks: [],
    },
    {
      id: "next",
      title: "Kolejna runda",
      detail: ["Przewiń do kolejnej rundy (albo poczekaj, aż zrobi to prowadzący) i sprawdź, czy decyzja pomogła.", "Ocena przyjdzie po ostatnim dniu."],
      checks: [],
    },
  ];
}

/** Kroki zadania (bez rozwiązań: można je wysłać do przeglądarki). */
export function stepsFor(s: Scenario): AdsStep[] {
  if (s.kind === "rounds") return roundsSteps(s);
  if (s.kind === "fix") return fixSteps(s);
  switch (s.platform) {
    case "google":
      return googleSteps();
    case "meta":
      return metaSteps();
    case "tiktok":
      return tiktokSteps(s);
    case "reddit":
      return redditSteps();
    case "linkedin":
      return linkedinSteps();
  }
}

/** Stan kroków z oceny szkicu. Krok bez sprawdzanych pozycji w tej ocenie: null (nie da się powiedzieć). */
export function progressFor(steps: AdsStep[], grade: Grade): StepProgress[] {
  return steps.map((step) => {
    if (!step.checks.length) return { id: step.id, state: null };
    const items = grade.items.filter((i) => step.checks.some((c) => (c === "seed:*" ? i.id.startsWith("seed:") : i.id === c)));
    // Kampania, która się nie wyświetla, ma w ocenie tylko pozycję „live”: wszystkie kroki są jeszcze przed nami.
    if (!items.length) return { id: step.id, state: grade.items.some((i) => i.id === "live") ? "todo" : null };
    const done = items.filter((i) => i.ok).length;
    const score = items.reduce((sum, i) => sum + (i.max ? i.earned / i.max : 0), 0) / items.length;
    const state: StepState = done === items.length ? "done" : done > 0 || score >= 0.5 ? "partial" : "todo";
    return { id: step.id, state, ...(step.checks.includes("seed:*") ? { count: { done, total: items.length } } : {}) };
  });
}
