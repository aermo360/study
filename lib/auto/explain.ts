/**
 * Błędy symulatora automatyzacji po ludzku: co się stało, dlaczego i jak to naprawić.
 * Każdy komunikat z silnika (engine.ts: błędy modułów i walidacja) ma tu wyjaśnienie; pilnuje tego test.
 */

export type Explanation = { title: string; what: string; fix: string };

type Rule = { test: RegExp; explain: (m: RegExpExecArray) => Explanation };

const RULES: Rule[] = [
  {
    test: /^\[429\]/,
    explain: () => ({
      title: "Limit zapytań do modelu (błąd 429)",
      what: "Dostawca AI odrzucił zapytanie, bo w jednej chwili przyszło ich za dużo. To normalne w szczycie. Bez obsługi błędu to zgłoszenie przepada i nikt się o nim nie dowie.",
      fix: "Otwórz moduł Gemini → sekcja „Obsługa błędów” → wybierz „Ponów”. Moduł spróbuje jeszcze raz po chwili.",
    }),
  },
  {
    test: /^Pole „Prompt” jest wymagane/,
    explain: () => ({
      title: "Pusty prompt",
      what: "Model nie dostał żadnego polecenia, więc nie wie, co ma zrobić.",
      fix: "Otwórz moduł Gemini i wpisz polecenie, np. „Sklasyfikuj zgłoszenie klienta”, a potem przyciskiem „+ Wstaw” dodaj treść zgłoszenia ({{1.wiadomosc}}).",
    }),
  },
  {
    test: /^Schemat odpowiedzi jest pusty/,
    explain: () => ({
      title: "Brak pól w schemacie odpowiedzi",
      what: "Moduł „Wyodrębnij dane strukturalne” zwraca tylko pola, które wpiszesz w schemacie. Pusty schemat = pusta odpowiedź.",
      fix: "W module Gemini → „Schemat odpowiedzi” → „+ Dodaj pole”: np. kategoria (tekst), pilne (prawda/fałsz), streszczenie (tekst).",
    }),
  },
  {
    test: /^Nie można przetworzyć JSON-a/,
    explain: () => ({
      title: "Tekst nie jest czystym JSON-em",
      what: "Moduł „Parsuj JSON” dostał tekst z dodatkami, np. blokiem ```json albo zdaniem przed JSON-em. Tak często odpowiada model poproszony o JSON w zwykłym trybie tekstowym.",
      fix: "Najprościej: zamień moduł Gemini na „Wyodrębnij dane strukturalne (JSON)” i usuń „Parsuj JSON”. Albo dopisz w prompcie: „zwróć tylko JSON, bez formatowania”.",
    }),
  },
  {
    test: /^Oczekiwano obiektu JSON/,
    explain: () => ({
      title: "JSON bez pól",
      what: "Tekst jest poprawnym JSON-em, ale to lista albo pojedyncza wartość, a nie obiekt z polami.",
      fix: "Poproś model o obiekt z nazwanymi polami, np. {\"kategoria\": \"…\", \"pilne\": true}, albo użyj modułu danych strukturalnych.",
    }),
  },
  {
    test: /^Wybierz arkusz/,
    explain: () => ({ title: "Nie wybrano arkusza", what: "Moduł Arkuszy nie wie, do którego arkusza zapisać dane.", fix: "Otwórz moduł i wybierz arkusz z listy „Arkusz”." }),
  },
  {
    test: /^Wiersz jest pusty/,
    explain: () => ({
      title: "Pusty wiersz arkusza",
      what: "Żadna kolumna arkusza nie ma przypisanej wartości, więc nie ma czego zapisać.",
      fix: "Otwórz moduł Arkuszy i przy każdej kolumnie kliknij „+ Wstaw”, np. Kategoria = {{2.kategoria}}, E-mail = {{1.email}}.",
    }),
  },
  {
    test: /^W tym arkuszu nie ma jeszcze danych/,
    explain: () => ({
      title: "Arkusz bez danych",
      what: "„Pobierz wiersze” działa tylko na arkuszach z danymi: Kampanie i Nowości.",
      fix: "Otwórz moduł i wybierz właściwy arkusz.",
    }),
  },
  {
    test: /^Brak adresu odbiorcy/,
    explain: () => ({
      title: "Mail bez adresu",
      what: "Pole „Do” jest puste: zwykle to zgłoszenie, w którym klient nie podał e-maila, albo w polu nic nie wstawiono.",
      fix: "Przed Gmailem dodaj filtr na połączeniu: {{1.email}} → „istnieje”. Wtedy zgłoszenia bez e-maila ominą Gmaila, a scenariusz się nie zatrzyma.",
    }),
  },
  {
    test: /^Nieprawidłowy adres e-mail/,
    explain: () => ({
      title: "To nie jest adres e-mail",
      what: "W polu „Do” jest tekst, który nie wygląda jak adres, np. imię albo treść wiadomości.",
      fix: "Otwórz moduł Gmail i w polu „Do” wstaw pole z adresem: {{1.email}} (albo wpisz adres na stałe, np. szefowa@ziarno.pl).",
    }),
  },
  {
    test: /^Pusta wiadomość/,
    explain: () => ({ title: "Pusta wiadomość na Slacku", what: "Pole „Tekst” jest puste albo wstawione pole nie ma wartości.", fix: "Otwórz moduł Slack i wpisz tekst, np. „Pilna reklamacja: {{2.streszczenie}}”." }),
  },
  {
    test: /^Brak adresu e-mail kontaktu/,
    explain: () => ({ title: "Kontakt bez e-maila", what: "CRM wymaga adresu e-mail kontaktu.", fix: "W module CRM wstaw {{1.email}} i dodaj przed nim filtr „e-mail istnieje”." }),
  },
  {
    test: /^Za dużo operacji/,
    explain: () => ({
      title: "Za dużo operacji",
      what: "Scenariusz wykonał kilka tysięcy kroków i został zatrzymany. Zwykle to pętla albo dwa połączenia między tymi samymi modułami.",
      fix: "Usuń zbędne połączenia: do każdego modułu ma prowadzić jedno.",
    }),
  },
  {
    test: /^Za dużo pakietów/,
    explain: () => ({
      title: "Za dużo pakietów",
      what: "Scenariusz wytworzył ponad 200 pakietów naraz, co zwykle oznacza moduły mnożące się nawzajem.",
      fix: "Sprawdź, czy agregator stoi tam, gdzie trzeba (zbiera wiersze przed modelem i mailem).",
    }),
  },
  {
    test: /^Scenariusz nie ma modułu startowego/,
    explain: () => ({ title: "Brak wyzwalacza", what: "Każdy scenariusz zaczyna się od modułu, który go uruchamia (formularz albo harmonogram).", fix: "Kliknij „Wyczyść” w piaskownicy albo zacznij zadanie od nowa." }),
  },
  {
    test: /^Nieznany moduł/,
    explain: () => ({ title: "Nieznany moduł", what: "W scenariuszu jest moduł, którego symulator nie zna.", fix: "Usuń go i dodaj moduł z listy „+”." }),
  },
  {
    test: /^Moduł ma więcej niż jedno wejście/,
    explain: () => ({ title: "Moduł z dwoma wejściami", what: "Do jednego modułu prowadzą dwa połączenia. W Make każdy moduł ma jedno wejście.", fix: "Usuń moduł i dodaj go ponownie w jednym miejscu; do rozgałęzień służy router." }),
  },
  {
    test: /^Moduł nie jest połączony/,
    explain: () => ({ title: "Moduł bez połączenia", what: "Ten moduł nie leży na żadnej ścieżce od wyzwalacza, więc nigdy się nie wykona.", fix: "Usuń go albo dodaj od nowa przyciskiem „+” przy module, po którym ma działać." }),
  },
  {
    test: /^Pole „([^”]+)” odwołuje się do \{\{([^}]+)\}\}, a moduł (\S+) nie jest przed tym modułem/,
    explain: (m) => ({
      title: `Dane z modułu ${m[3]} są tu niedostępne`,
      what: `Pole „${m[1]}” korzysta z {{${m[2]}}}, ale moduł ${m[3]} jest za tym modułem albo na innej trasie routera. Moduł może brać dane tylko z modułów przed nim na tej samej ścieżce.`,
      fix: "Otwórz moduł, usuń to odwołanie i wstaw dane jeszcze raz przyciskiem „+ Wstaw”: lista pokazuje tylko dostępne pola.",
    }),
  },
  {
    test: /^Pole „([^”]+)” jest wymagane/,
    explain: (m) => ({ title: `Puste pole „${m[1]}”`, what: "Bez tego pola moduł nie może się wykonać.", fix: `Otwórz moduł i uzupełnij pole „${m[1]}” (dane z wcześniejszych modułów wstawisz przyciskiem „+ Wstaw”).` }),
  },
  {
    test: /^Agregator: wybierz moduł źródłowy/,
    explain: () => ({
      title: "Agregator bez źródła",
      what: "Agregator musi wiedzieć, od którego modułu zbiera pakiety (np. od „Pobierz wiersze”).",
      fix: "Otwórz agregator i w polu „Moduł źródłowy” wybierz moduł, który zwraca wiele pakietów.",
    }),
  },
];

const FALLBACK: Explanation = { title: "Błąd modułu", what: "Moduł nie mógł się wykonać z tymi danymi.", fix: "Otwórz moduł, sprawdź pola i uruchom scenariusz jeszcze raz." };

export function explainError(message: string): Explanation {
  for (const r of RULES) {
    const m = r.test.exec(message);
    if (m) return r.explain(m);
  }
  return FALLBACK;
}

export function hasExplanation(message: string): boolean {
  return RULES.some((r) => r.test.test(message));
}
