/**
 * Gotowe testy do utworzenia jednym kliknięciem w panelu.
 * GA4: pytania prowadzącego do konta demo Google Merchandise Store (25 z dokumentu, bez dwóch powtórzeń
 * i bez pytania o słowo kluczowe, którego GA4 nie pokazuje), w kolejności kart z decku analityka-marketingowa.
 * Klucz jest pusty tam, gdzie odpowiedź zmienia się z dnia na dzień: prowadzący ustawia go w panelu (także po teście).
 */
import type { Hint, Question } from "./model";

const EMPTY_KEY = { min: null, max: null, accept: [], items: [] };

function q(id: string, text: string, kind: Question["kind"], hint: Partial<Hint> & { path: string[]; area: Hint["area"] }, extra: Partial<Question> = {}): Question {
  return {
    id,
    text,
    kind,
    count: 1,
    points: 1,
    note: "",
    key: EMPTY_KEY,
    hint: { dimension: "", metric: "", dates: "", tip: "", ...hint },
    ...extra,
  };
}

const R = "Raporty";
const ACQ = [R, "Cykl życia", "Pozyskiwanie", "Pozyskiwanie ruchu"];
const ENG = [R, "Cykl życia", "Zaangażowanie"];
const MON = [R, "Cykl życia", "Generowanie przychodu"];
const DEMO = [R, "Użytkownik", "Atrybuty użytkownika", "Szczegóły demograficzne"];
const TECH = [R, "Użytkownik", "Technologia", "Szczegóły technologii"];

export function ga4DemoQuestions(): Question[] {
  return [
    // Karta 1: czas rzeczywisty i odbiorcy
    q("ga-1", "Ile osób było na stronie w ostatnich 30 minutach?", "number", {
      path: [R, "Czas rzeczywisty"],
      area: "realtime",
      metric: "Użytkownicy w ciągu ostatnich 30 minut",
      tip: "Pierwsza karta w lewym górnym rogu raportu. Liczba zmienia się co minutę, więc każdy może mieć trochę inny wynik.",
    }),
    q(
      "ga-2",
      "Jakie 5 krajów reprezentowali?",
      "list",
      {
        path: [R, "Czas rzeczywisty"],
        area: "realtime",
        metric: "Użytkownicy według kraju",
        tip: "Na mapie i w karcie „Użytkownicy według kraju” w raporcie czasu rzeczywistego. Wpisz kraje z ostatnich 30 minut.",
      },
      { count: 5, note: "Po jednym kraju w polu, kolejność dowolna." },
    ),
    q("ga-3", "Z jakiego miasta na stronę wchodzi najwięcej ludzi?", "text", {
      path: DEMO,
      area: "users",
      dimension: "Miasto",
      metric: "Aktywni użytkownicy",
      tip: "W tabeli pod wykresem zmień wymiar w pierwszej kolumnie z „Kraj” na „Miasto”. Wiersz „(not set)” to brak danych, weź pierwsze prawdziwe miasto.",
    }),
    q("ga-4", "Jaki język jest drugi najpopularniejszy?", "text", {
      path: DEMO,
      area: "users",
      dimension: "Język",
      metric: "Aktywni użytkownicy",
      tip: "Wymiar „Język” w pierwszej kolumnie tabeli. Pierwszy jest zwykle angielski, pytanie dotyczy drugiego wiersza.",
    }),
    q(
      "ga-5",
      "Jaka jest grupa docelowa: demografia (wiek, płeć, zainteresowania)?",
      "open",
      {
        path: DEMO,
        area: "users",
        dimension: "Wiek / Płeć / Zainteresowania",
        metric: "Aktywni użytkownicy",
        tip: "Zmieniaj wymiar w pierwszej kolumnie: Wiek, Płeć, Zainteresowania. Wiersz „unknown” to osoby, o których GA4 tego nie wie, pomiń go.",
      },
      { note: "Opisz w jednym, dwóch zdaniach." },
    ),
    // Karta 2: skąd przychodzą
    q("ga-6", "Które medium przyniosło najwięcej ruchu?", "text", {
      path: ACQ,
      area: "acquisition",
      dimension: "Medium sesji",
      metric: "Sesje",
      tip: "Kliknij strzałkę przy nazwie pierwszej kolumny tabeli („Główna grupa kanałów…”) i wybierz „Medium sesji”. Pierwszy wiersz to odpowiedź.",
    }),
    q("ga-7", "Jaki kanał social media przyniósł najwięcej ruchu?", "text", {
      path: ACQ,
      area: "acquisition",
      dimension: "Źródło sesji",
      metric: "Sesje",
      tip: "Wymiar „Źródło sesji” i wyszukiwarka nad tabelą: wpisz np. „youtube”, „facebook”, „instagram”, „linkedin” i porównaj sesje.",
    }),
    q("ga-8", "Jaka wyszukiwarka jest na drugim miejscu w ruchu?", "text", {
      path: ACQ,
      area: "acquisition",
      dimension: "Źródło sesji",
      metric: "Sesje",
      tip: "Wymiar „Źródło sesji”. Na pierwszym miejscu wśród wyszukiwarek jest google, szukasz następnej wyszukiwarki na liście.",
    }),
    q(
      "ga-9",
      "Ile czasu spędzają na stronie ludzie z kanału Organic Search?",
      "duration",
      {
        path: ACQ,
        area: "acquisition",
        dimension: "Główna grupa kanałów domyślnych dla sesji",
        metric: "Średni czas zaangażowania na sesję",
        tip: "Zostaw domyślny wymiar (grupa kanałów) i odczytaj kolumnę „Średni czas zaangażowania na sesję” w wierszu Organic Search.",
      },
      { note: "Np. 1 min 20 s." },
    ),
    // Karta 3: co robią
    q(
      "ga-10",
      "Ile czasu użytkownicy spędzili na stronie w ostatnich 90 dniach (średnio)?",
      "duration",
      {
        path: [...ENG, "Przegląd"],
        area: "engagement",
        metric: "Średni czas zaangażowania",
        dates: "Ostatnie 90 dni",
        tip: "Najpierw zmień zakres dat w prawym górnym rogu na ostatnie 90 dni. Odpowiedź jest na pierwszej karcie przeglądu zaangażowania.",
      },
      { note: "Np. 1 min 20 s." },
    ),
    q(
      "ga-11",
      "Jakie są 3 najczęściej odwiedzane strony?",
      "list",
      {
        path: [...ENG, "Strony i ekrany"],
        area: "engagement",
        dimension: "Tytuł strony i klasa ekranu",
        metric: "Wyświetlenia",
        tip: "Tabela jest posortowana po wyświetleniach. Możesz zmienić wymiar na „Ścieżka strony i klasa ekranu”: strona główna ma wtedy adres „/”.",
      },
      { count: 3, note: "Tytuł strony albo jej adres." },
    ),
    q("ga-12", "Ile zdarzeń wykonali użytkownicy w ostatnich 30 dniach?", "number", {
      path: [...ENG, "Zdarzenia"],
      area: "engagement",
      metric: "Liczba zdarzeń (suma nad tabelą)",
      dates: "Ostatnie 30 dni",
      tip: "Ustaw zakres dat na ostatnie 30 dni. Suma wszystkich zdarzeń jest w pierwszym wierszu tabeli, nad listą zdarzeń.",
    }),
    q(
      "ga-13",
      "Jakie są 3 najczęstsze zdarzenia?",
      "list",
      {
        path: [...ENG, "Zdarzenia"],
        area: "engagement",
        dimension: "Nazwa zdarzenia",
        metric: "Liczba zdarzeń",
        tip: "Trzy pierwsze wiersze tabeli. To zwykle zdarzenia zbierane automatycznie, np. page_view, a nie zakupy.",
      },
      { count: 3, note: "Nazwy zdarzeń, np. page_view." },
    ),
    // Karta 4: co kupują
    q(
      "ga-14",
      "Jakie 3 produkty są najczęściej kupowane?",
      "list",
      {
        path: [...MON, "Zakupy e-commerce"],
        area: "monetization",
        dimension: "Nazwa produktu",
        metric: "Kupione produkty",
        tip: "Posortuj tabelę po kolumnie „Kupione produkty” (kliknij nagłówek), domyślnie bywa posortowana po wyświetleniach produktu.",
      },
      { count: 3 },
    ),
    q(
      "ga-15",
      "Jakie były przychody w ostatnich 45 dniach?",
      "number",
      {
        path: [...MON, "Przegląd"],
        area: "monetization",
        metric: "Łączne przychody",
        dates: "Niestandardowy: 45 dni",
        tip: "45 dni nie ma na liście gotowych zakresów: wybierz „Niestandardowy” i zaznacz daty w kalendarzu. Przychód jest na pierwszej karcie przeglądu.",
      },
      { note: "Kwota w USD, np. 12 345." },
    ),
    q("ga-16", "Ile osób kupiło coś po raz pierwszy w ostatnich 28 dniach?", "number", {
      path: [...MON, "Przegląd"],
      area: "monetization",
      metric: "Osoby kupujące po raz pierwszy",
      dates: "Ostatnie 28 dni",
      tip: "Zakres dat: ostatnie 28 dni. Szukaj karty z osobami kupującymi po raz pierwszy w przeglądzie generowania przychodu.",
    }),
    q(
      "ga-17",
      "Jaka jest średnia wartość koszyka (zakupu)?",
      "number",
      {
        path: [...MON, "Przegląd"],
        area: "monetization",
        metric: "Średnia wartość zakupu",
        tip: "Karta ze średnią wartością zakupu w przeglądzie generowania przychodu. To przychód podzielony przez liczbę transakcji.",
      },
      { note: "Kwota w USD." },
    ),
    q(
      "ga-18",
      "Jaki procent osób odpada na kroku płatności?",
      "number",
      {
        path: [...MON, "Ścieżka zakupu"],
        area: "monetization",
        metric: "Współczynnik porzuceń (krok płatności)",
        tip: "Raport ścieżki zakupu (lejek). Szukasz procentu osób, które zaczęły płatność i nie przeszły do zakupu. To nie jest współczynnik odrzuceń strony.",
      },
      { note: "Wynik w procentach." },
    ),
    q("ga-19", "Jak nazywa się najczęściej używana promocja?", "text", {
      path: ["Eksploracje", "Dowolny format"],
      area: "explore",
      dimension: "Nazwa promocji",
      metric: "Liczba zdarzeń",
      tip: "Najtrudniejsze pytanie. W Eksploracjach utwórz „Dowolny format”, dodaj wymiar „Nazwa promocji” i miarę „Liczba zdarzeń”, przeciągnij je do tabeli.",
    }),
    // Karta 5: technologia
    q("ga-20", "Z jakich urządzeń wchodzi najwięcej ludzi?", "text", {
      path: TECH,
      area: "tech",
      dimension: "Kategoria urządzenia",
      metric: "Aktywni użytkownicy",
      tip: "Wymiar „Kategoria urządzenia” w pierwszej kolumnie tabeli: desktop (komputer), mobile (telefon), tablet.",
    }),
    q(
      "ga-21",
      "Z jakiej przeglądarki wchodzi najwięcej ludzi?",
      "text",
      {
        path: TECH,
        area: "tech",
        dimension: "Przeglądarka",
        metric: "Aktywni użytkownicy",
        tip: "Wymiar „Przeglądarka” w pierwszej kolumnie tabeli szczegółów technologii.",
      },
      { key: { ...EMPTY_KEY, accept: ["Chrome"] } },
    ),
    q("ga-22", "Z jakiego systemu operacyjnego wchodzi najwięcej ludzi?", "text", {
      path: TECH,
      area: "tech",
      dimension: "System operacyjny",
      metric: "Aktywni użytkownicy",
      tip: "Wymiar „System operacyjny” w pierwszej kolumnie tabeli szczegółów technologii.",
    }),
  ];
}

export type TestTemplate = { id: string; title: string; intro: string; questions: () => Question[] };

export const TEST_TEMPLATES: TestTemplate[] = [
  {
    id: "ga4-demo",
    title: "Detektyw w GA4: konto demo",
    intro:
      "Otwórz konto demo Google Analytics 4 (Google Merchandise Store) i znajdź odpowiedzi w raportach. Nie ma limitu czasu. Przy każdym pytaniu możesz otworzyć podpowiedź „Gdzie to znaleźć?”. Liczby wpisuj tak, jak widzisz je w GA4.",
    questions: ga4DemoQuestions,
  },
  { id: "blank", title: "Nowy test", intro: "", questions: () => [] },
];
