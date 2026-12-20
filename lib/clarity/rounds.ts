/**
 * Rundy „Detektywa z mapą cieplną” dla sklepu ze świecami Lumi (lumiswiece.pl, ta sama marka co w Menedżerze tagów i „Wyścigu wariantów”).
 * Ten plik jest publiczny (może trafić do przeglądarki): strony, dowody i opcje odpowiedzi. Klucz jest w truth.ts (tylko serwer).
 * Liczby są wymyślone, ale w realistycznych rzędach wielkości dla małego sklepu internetowego (kilka tysięcy sesji tygodniowo).
 */
import type { Block, Option, Round } from "./model";

/** Sygnały do wyboru w diagnozie: te same w każdej rundzie, żeby wybór był prawdziwy. */
export const SIGNAL_OPTIONS: Option[] = [
  { id: "dead", label: "Martwe kliknięcia" },
  { id: "rage", label: "Wściekłe kliknięcia" },
  { id: "excessive", label: "Nadmierne przewijanie" },
  { id: "quickback", label: "Szybkie powroty" },
  { id: "fold", label: "Mapa przewijania: element pod średnią linią zgięcia" },
  { id: "volume", label: "Najjaśniejsza plama na mapie kliknięć" },
  { id: "calm", label: "Brak sygnałów frustracji przy dobrym lejku" },
];

const P = (phone: number, desktop: number) => ({ phone, desktop });
const NAV: Block = { id: "nav", kind: "nav", label: "Menu i wyszukiwarka", text: "Lumi", h: P(44, 48) };
const FOOTER = (h = P(110, 80)): Block => ({ id: "footer", kind: "footer", label: "Stopka", items: ["Dostawa i płatności", "Zwroty", "Regulamin", "Kontakt"], h });
const PERIOD = "ostatnie 7 dni";

/* ------------------------------------------------------------------ 1. zdjęcie bez powiększenia */

const zoom: Round = {
  id: "zdjecie",
  n: 1,
  title: "Zdjęcie, które nic nie robi",
  lesson: "Martwe kliknięcia: element wygląda na klikalny, a nie spełnia oczekiwań",
  story:
    "Karta świecy „Las po deszczu” ma dużo wejść z Instagrama, ale do koszyka trafia ją tylko ok. 3% odwiedzających (średnia sklepu: 5,5%). Szefowa prosi: znajdź w Clarity, co przeszkadza, i zaproponuj test.",
  page: { url: "lumiswiece.pl/swieca-las-po-deszczu", title: "Karta produktu" },
  device: "phone",
  blocks: [
    NAV,
    { id: "image", kind: "image", label: "Główne zdjęcie świecy", text: "🕯️", sub: "Las po deszczu", h: P(290, 290) },
    { id: "thumbs", kind: "thumbs", label: "Miniatury zdjęć", items: ["🕯️", "🔥", "🌲", "📦"], h: P(64, 64) },
    { id: "title", kind: "title", label: "Nazwa produktu", text: "Świeca sojowa „Las po deszczu”", sub: "180 g · ok. 40 h palenia", h: P(62, 52) },
    { id: "price", kind: "price", label: "Cena", text: "69 zł", h: P(40, 40) },
    { id: "button", kind: "button", label: "Przycisk „Dodaj do koszyka”", text: "Dodaj do koszyka", h: P(58, 54) },
    { id: "desc", kind: "text", label: "Opis produktu", text: "Opis", sub: "Zapach mchu, cedru i mokrej ziemi. Wosk sojowy, knot bawełniany.", h: P(120, 90) },
    { id: "reviews", kind: "reviews", label: "Opinie", text: "★★★★★ 4,8", sub: "126 opinii", h: P(90, 70) },
    FOOTER(),
  ],
  notes: [{ icon: "📸", title: "Skąd ruch", text: "70% wejść na kartę to telefony, głównie z rolek i relacji na Instagramie." }],
  evidence: {
    period: PERIOD,
    sessions: P(5200, 1400),
    clicks: {
      phone: [
        { el: "image", x: 50, y: 45, all: 1850, dead: 1420, rage: 160 },
        { el: "thumbs", x: 30, y: 50, all: 420, dead: 30, rage: 2 },
        { el: "button", x: 50, y: 50, all: 610, dead: 6, rage: 3 },
        { el: "nav", x: 86, y: 50, all: 300, dead: 10, rage: 1 },
        { el: "title", x: 40, y: 40, all: 90, dead: 40, rage: 0 },
        { el: "reviews", x: 35, y: 45, all: 140, dead: 20, rage: 0 },
      ],
      desktop: [
        { el: "image", x: 50, y: 45, all: 520, dead: 310, rage: 30 },
        { el: "thumbs", x: 30, y: 50, all: 260, dead: 10, rage: 0 },
        { el: "button", x: 50, y: 50, all: 330, dead: 4, rage: 1 },
        { el: "nav", x: 86, y: 50, all: 220, dead: 8, rage: 0 },
        { el: "reviews", x: 35, y: 45, all: 90, dead: 12, rage: 0 },
      ],
    },
    scroll: {
      phone: { fold: 600, reach: { nav: 100, image: 100, thumbs: 97, title: 95, price: 94, button: 92, desc: 63, reviews: 45, footer: 30 } },
      desktop: { fold: 700, reach: { nav: 100, image: 100, thumbs: 99, title: 98, price: 98, button: 97, desc: 74, reviews: 58, footer: 41 } },
    },
    signals: [
      { id: "dead", phone: 38, desktop: 21, norm: 8 },
      { id: "rage", phone: 4, desktop: 2, norm: 2 },
      { id: "excessive", phone: 6, desktop: 5, norm: 6 },
      { id: "quickback", phone: 7, desktop: 6, norm: 8 },
    ],
    recordings: [
      {
        id: "r1",
        device: "phone",
        length: "0:38",
        source: "Instagram",
        outcome: "exit",
        events: [
          { t: "0:02", kind: "view", text: "Wchodzi na kartę świecy z relacji na Instagramie." },
          { t: "0:05", kind: "dead", text: "Dotyka głównego zdjęcia: nic się nie dzieje." },
          { t: "0:06", kind: "dead", text: "Rozsuwa palcami zdjęcie (gest powiększenia): strona się nie powiększa." },
          { t: "0:09", kind: "dead", text: "Dotyka zdjęcia jeszcze raz." },
          { t: "0:14", kind: "scroll", text: "Przewija do opisu, czyta skład." },
          { t: "0:22", kind: "scroll", text: "Wraca do zdjęcia na górze." },
          { t: "0:38", kind: "exit", text: "Zamyka kartę bez dodania do koszyka." },
        ],
      },
      {
        id: "r2",
        device: "desktop",
        length: "1:04",
        source: "Wyszukiwarka Google",
        outcome: "cart",
        events: [
          { t: "0:03", kind: "view", text: "Wchodzi z wyszukiwarki." },
          { t: "0:07", kind: "dead", text: "Klika zdjęcie świecy: nic się nie otwiera." },
          { t: "0:12", kind: "click", text: "Klika miniaturę z zapaloną świecą: zdjęcie się zmienia." },
          { t: "0:20", kind: "scroll", text: "Przewija do opinii, czyta dwie." },
          { t: "1:04", kind: "cart", text: "Dodaje świecę do koszyka." },
        ],
      },
      {
        id: "r3",
        device: "phone",
        length: "0:27",
        source: "Instagram",
        outcome: "exit",
        events: [
          { t: "0:01", kind: "view", text: "Wchodzi z rolki o świecy." },
          { t: "0:04", kind: "dead", text: "Dotyka zdjęcia dwa razy (podwójne dotknięcie zwykle powiększa)." },
          { t: "0:09", kind: "click", text: "Przewija miniatury, ale są małe i bez zbliżenia etykiety." },
          { t: "0:27", kind: "exit", text: "Wraca do Instagrama." },
        ],
      },
    ],
    funnel: {
      title: "Karta produktu → zakup",
      steps: [
        { label: "Wejście na kartę", phone: 5200, desktop: 1400 },
        { label: "Dodanie do koszyka", phone: 140, desktop: 70 },
        { label: "Rozpoczęcie zamówienia", phone: 90, desktop: 48 },
        { label: "Zakup", phone: 60, desktop: 34 },
      ],
    },
  },
  suspects: [
    { id: "image", label: "Główne zdjęcie świecy" },
    { id: "thumbs", label: "Miniatury zdjęć" },
    { id: "price", label: "Cena" },
    { id: "button", label: "Przycisk „Dodaj do koszyka”" },
    { id: "reviews", label: "Opinie" },
  ],
  signals: SIGNAL_OPTIONS,
  hypotheses: [
    { id: "zoom", label: "Klienci chcą obejrzeć świecę z bliska (wosk, etykietę, wielkość). Zdjęcie wygląda na klikalne, ale się nie powiększa, więc część rezygnuje, bo nie wie, co dokładnie kupuje." },
    { id: "distract", label: "Zdjęcie jest za ładne i odciąga od zakupu: im więcej kliknięć w zdjęcie, tym mniej kliknięć w koszyk." },
    { id: "buy", label: "Ludzie klikają w zdjęcie, bo chcą od razu kupić: zdjęcie powinno działać jak przycisk „Dodaj do koszyka”." },
    { id: "price", label: "Cena 69 zł jest za wysoka jak na świecę z Instagrama." },
  ],
  changes: [
    { id: "gallery", label: "Powiększanie zdjęcia po dotknięciu i galeria z przesuwaniem (zbliżenie wosku i etykiety, świeca zapalona, świeca w dłoni dla skali)" },
    { id: "bigger", label: "Większe zdjęcie na całą szerokość ekranu, bez powiększania" },
    { id: "tocart", label: "Dotknięcie zdjęcia dodaje świecę do koszyka" },
    { id: "color", label: "Czerwony kolor przycisku „Dodaj do koszyka”" },
  ],
  test: { metric: "Dodanie do koszyka (sesje karty produktu)", baseline: 0.032, sessions: 13000, days: 28 },
};

/* ------------------------------------------------------------------ 2. płatność na telefonie */

const checkout: Round = {
  id: "platnosc",
  n: 2,
  title: "Przycisk, który „nie działa”",
  lesson: "Wściekłe kliknięcia: komunikat błędu, którego nie widać na ekranie telefonu",
  story:
    "Na telefonie co piąta sesja na etapie „Dostawa i płatność” ma wściekłe kliknięcia, a do płatności dochodzi tylko ok. 45% osób (na komputerze ok. 80%). Obsługa klienta podejrzewa operatora płatności. Sprawdź, co się dzieje.",
  page: { url: "lumiswiece.pl/zamowienie/dostawa-i-platnosc", title: "Zamówienie: dostawa i płatność" },
  device: "phone",
  blocks: [
    { id: "nav", kind: "nav", label: "Nagłówek zamówienia", text: "Lumi · bezpieczne zamówienie", h: P(44, 48) },
    { id: "steps", kind: "steps", label: "Kroki zamówienia", items: ["Koszyk", "Dostawa i płatność", "Gotowe"], h: P(36, 36) },
    { id: "alert", kind: "alert", label: "Komunikat błędu na górze formularza", text: "Popraw kod pocztowy: wpisz go w formacie 00-000.", sub: "Pojawia się po dotknięciu „Zamawiam i płacę”", h: P(58, 52) },
    { id: "fields", kind: "fields", label: "Formularz adresu", items: ["Imię i nazwisko", "Ulica i numer", "Kod pocztowy", "Miasto", "Telefon", "E-mail"], h: P(330, 200) },
    { id: "delivery", kind: "choices", label: "Wybór dostawy", text: "Dostawa", items: ["Paczkomat · 12,99 zł", "Kurier · 16,99 zł"], h: P(110, 80) },
    { id: "payment", kind: "choices", label: "Wybór płatności (BLIK, przelew, karta)", text: "Płatność", items: ["BLIK", "Szybki przelew", "Karta płatnicza"], h: P(130, 80) },
    { id: "summary", kind: "price", label: "Podsumowanie", text: "Razem: 81,99 zł", sub: "Świeca 69 zł + Paczkomat 12,99 zł", h: P(70, 50) },
    { id: "button", kind: "button", label: "Przycisk „Zamawiam i płacę”", text: "Zamawiam i płacę", h: P(60, 52) },
    { id: "footer", kind: "footer", label: "Stopka", items: ["Regulamin", "Polityka prywatności"], h: P(60, 50) },
  ],
  notes: [
    { icon: "💬", title: "Obsługa klienta", text: "„Klienci piszą, że BLIK nie działa. Może zmieńmy operatora płatności?” (Kasia z obsługi)" },
    { icon: "🖥️", title: "Komputer", text: "Na komputerze cały formularz mieści się na ekranie bez przewijania." },
  ],
  evidence: {
    period: PERIOD,
    sessions: P(2100, 700),
    clicks: {
      phone: [
        { el: "button", x: 50, y: 50, all: 2900, dead: 120, rage: 1650 },
        { el: "fields", x: 45, y: 45, all: 780, dead: 10, rage: 5 },
        { el: "payment", x: 30, y: 40, all: 900, dead: 20, rage: 40 },
        { el: "delivery", x: 30, y: 45, all: 700, dead: 10, rage: 0 },
        { el: "alert", x: 50, y: 50, all: 15, dead: 12, rage: 0 },
        { el: "nav", x: 20, y: 50, all: 60, dead: 5, rage: 0 },
      ],
      desktop: [
        { el: "button", x: 50, y: 50, all: 820, dead: 20, rage: 60 },
        { el: "fields", x: 45, y: 45, all: 600, dead: 5, rage: 0 },
        { el: "payment", x: 30, y: 40, all: 400, dead: 5, rage: 2 },
        { el: "delivery", x: 30, y: 45, all: 330, dead: 2, rage: 0 },
        { el: "alert", x: 50, y: 50, all: 90, dead: 5, rage: 0 },
      ],
    },
    scroll: {
      phone: { fold: 620, reach: { nav: 100, steps: 100, alert: 100, fields: 100, delivery: 97, payment: 95, summary: 91, button: 89, footer: 58 } },
      desktop: { fold: 700, reach: { nav: 100, steps: 100, alert: 100, fields: 100, delivery: 100, payment: 100, summary: 100, button: 100, footer: 96 } },
    },
    signals: [
      { id: "dead", phone: 6, desktop: 4, norm: 5 },
      { id: "rage", phone: 19, desktop: 3, norm: 2 },
      { id: "excessive", phone: 9, desktop: 4, norm: 6 },
      { id: "quickback", phone: 3, desktop: 2, norm: 4 },
    ],
    recordings: [
      {
        id: "r1",
        device: "phone",
        length: "1:12",
        source: "Koszyk",
        outcome: "exit",
        events: [
          { t: "0:05", kind: "type", text: "Wypełnia imię, ulicę i miasto." },
          { t: "0:31", kind: "type", text: "Wpisuje kod pocztowy „44100” (bez myślnika)." },
          { t: "0:40", kind: "click", text: "Przewija w dół, wybiera Paczkomat i BLIK." },
          { t: "0:44", kind: "click", text: "Dotyka „Zamawiam i płacę”. Na górze formularza pojawia się komunikat, ale jest poza ekranem." },
          { t: "0:46", kind: "rage", text: "Dotyka przycisku 3 razy w 2 sekundy." },
          { t: "0:52", kind: "rage", text: "Dotyka jeszcze 4 razy." },
          { t: "1:05", kind: "click", text: "Zmienia płatność z BLIK na przelew i dotyka przycisku 2 razy." },
          { t: "1:12", kind: "exit", text: "Zamyka kartę." },
        ],
      },
      {
        id: "r2",
        device: "phone",
        length: "1:31",
        source: "Koszyk",
        outcome: "buy",
        events: [
          { t: "0:28", kind: "type", text: "Wpisuje kod pocztowy „50 001” (spacja zamiast myślnika)." },
          { t: "0:41", kind: "rage", text: "Dotyka „Zamawiam i płacę” 4 razy." },
          { t: "0:49", kind: "scroll", text: "Przewija w górę i widzi czerwony komunikat o kodzie pocztowym." },
          { t: "0:58", kind: "type", text: "Poprawia kod na „50-001”." },
          { t: "1:31", kind: "buy", text: "Płaci BLIK-iem, zamówienie złożone." },
        ],
      },
      {
        id: "r3",
        device: "desktop",
        length: "0:52",
        source: "Koszyk",
        outcome: "buy",
        events: [
          { t: "0:20", kind: "type", text: "Wpisuje kod pocztowy „44100”." },
          { t: "0:29", kind: "error", text: "Klika „Zamawiam i płacę”: komunikat o kodzie widać od razu, cały formularz mieści się na ekranie." },
          { t: "0:34", kind: "type", text: "Poprawia kod na „44-100”." },
          { t: "0:52", kind: "buy", text: "Płaci BLIK-iem." },
        ],
      },
    ],
    funnel: {
      title: "Dostawa i płatność → zakup",
      steps: [
        { label: "Etap „Dostawa i płatność”", phone: 2100, desktop: 700 },
        { label: "Dotknięcie „Zamawiam i płacę”", phone: 1700, desktop: 610 },
        { label: "Przejście do operatora płatności", phone: 960, desktop: 565 },
        { label: "Zakup", phone: 900, desktop: 535 },
      ],
    },
    breakdown: {
      title: "Wiadomości do obsługi w tym tygodniu",
      rows: [
        { label: "„BLIK nie działa”", value: 14, unit: "wiad." },
        { label: "„Nie mogę złożyć zamówienia”", value: 9, unit: "wiad." },
        { label: "Inne", value: 6, unit: "wiad." },
      ],
    },
  },
  suspects: [
    { id: "alert", label: "Komunikat błędu na górze formularza" },
    { id: "button", label: "Przycisk „Zamawiam i płacę”" },
    { id: "payment", label: "Wybór płatności (BLIK, przelew, karta)" },
    { id: "delivery", label: "Wybór dostawy" },
    { id: "summary", label: "Podsumowanie z kosztem dostawy" },
  ],
  signals: SIGNAL_OPTIONS,
  hypotheses: [
    { id: "error", label: "Po dotknięciu przycisku walidacja pokazuje błąd kodu pocztowego na górze formularza, poza ekranem telefonu. Klient nie widzi, że coś jest źle, i myśli, że przycisk nie działa." },
    { id: "blik", label: "Operator płatności BLIK ma awarię: klienci klikają wiele razy i piszą do obsługi, że BLIK nie działa." },
    { id: "small", label: "Przycisk jest za mały na telefonie i klienci w niego nie trafiają." },
    { id: "cost", label: "Klienci rezygnują, gdy w podsumowaniu zobaczą koszt dostawy." },
  ],
  changes: [
    { id: "inline", label: "Błąd przy samym polu kodu pocztowego, automatyczne przewinięcie do pierwszego błędu i maska „00-000”" },
    { id: "mask", label: "Tylko maska pola kodu pocztowego (sama wstawia myślnik)" },
    { id: "provider", label: "Zmiana operatora płatności" },
    { id: "bigbtn", label: "Większy przycisk „Zamawiam i płacę”" },
  ],
  test: { metric: "Zakup (sesje na etapie dostawy i płatności, telefon)", baseline: 0.43, sessions: 2100, days: 14 },
};

/* ------------------------------------------------------------------ 3. koszt dostawy */

const shipping: Round = {
  id: "dostawa",
  n: 3,
  title: "Gdzie jest dostawa?",
  lesson: "Nadmierne przewijanie: klienci szukają informacji, której nie ma tam, gdzie decydują",
  story:
    "Karta świecy „Cynamon i pomarańcza” ma sporo wejść, ale mało dodań do koszyka. W Clarity widać dużo przewijania tam i z powrotem. Ustal, czego klienci szukają.",
  page: { url: "lumiswiece.pl/swieca-cynamon-i-pomarancza", title: "Karta produktu" },
  device: "phone",
  blocks: [
    NAV,
    { id: "image", kind: "image", label: "Zdjęcie świecy", text: "🍊", sub: "Cynamon i pomarańcza", h: P(250, 250) },
    { id: "title", kind: "title", label: "Nazwa produktu", text: "Świeca sojowa „Cynamon i pomarańcza”", sub: "160 g · ok. 35 h palenia", h: P(62, 52) },
    { id: "price", kind: "price", label: "Cena", text: "59 zł", h: P(40, 40) },
    { id: "button", kind: "button", label: "Przycisk „Dodaj do koszyka”", text: "Dodaj do koszyka", h: P(58, 54) },
    { id: "desc", kind: "text", label: "Opis produktu", text: "Opis", sub: "Ciepły zapach skórki pomarańczy i cynamonu na zimowe wieczory.", h: P(150, 100) },
    { id: "specs", kind: "text", label: "Skład i czas palenia", text: "Skład i czas palenia", sub: "Wosk sojowy, olejki eteryczne, knot bawełniany.", h: P(110, 80) },
    { id: "reviews", kind: "reviews", label: "Opinie", text: "★★★★☆ 4,6", sub: "58 opinii", h: P(90, 70) },
    { id: "related", kind: "tiles", label: "„Może Ci się spodobać”", items: ["🍊", "🌲", "🌸"], h: P(160, 120) },
    { ...FOOTER(P(120, 80)), label: "Link „Dostawa i płatności” w stopce" },
  ],
  notes: [{ icon: "📊", title: "Z GA4", text: "Strona „Dostawa i płatności” jest trzecią najczęściej oglądaną stroną sklepu; 62% wejść na nią pochodzi z kart produktów." }],
  evidence: {
    period: PERIOD,
    sessions: P(4800, 1600),
    clicks: {
      phone: [
        { el: "footer", x: 25, y: 22, all: 1300, dead: 40, rage: 6 },
        { el: "button", x: 50, y: 50, all: 700, dead: 5, rage: 2 },
        { el: "image", x: 50, y: 45, all: 520, dead: 150, rage: 10 },
        { el: "related", x: 50, y: 55, all: 260, dead: 5, rage: 0 },
        { el: "reviews", x: 35, y: 45, all: 120, dead: 10, rage: 0 },
        { el: "nav", x: 86, y: 50, all: 200, dead: 10, rage: 0 },
      ],
      desktop: [
        { el: "footer", x: 25, y: 22, all: 380, dead: 10, rage: 1 },
        { el: "button", x: 50, y: 50, all: 300, dead: 2, rage: 0 },
        { el: "image", x: 50, y: 45, all: 210, dead: 60, rage: 2 },
        { el: "related", x: 50, y: 55, all: 120, dead: 2, rage: 0 },
        { el: "nav", x: 86, y: 50, all: 150, dead: 4, rage: 0 },
      ],
    },
    scroll: {
      phone: { fold: 600, reach: { nav: 100, image: 100, title: 97, price: 96, button: 94, desc: 71, specs: 60, reviews: 53, related: 50, footer: 48 } },
      desktop: { fold: 700, reach: { nav: 100, image: 100, title: 98, price: 97, button: 96, desc: 82, specs: 74, reviews: 66, related: 61, footer: 58 } },
    },
    signals: [
      { id: "dead", phone: 7, desktop: 6, norm: 8 },
      { id: "rage", phone: 2, desktop: 1, norm: 2 },
      { id: "excessive", phone: 24, desktop: 15, norm: 6 },
      { id: "quickback", phone: 9, desktop: 8, norm: 8 },
    ],
    recordings: [
      {
        id: "r1",
        device: "phone",
        length: "0:55",
        source: "Instagram",
        outcome: "exit",
        events: [
          { t: "0:03", kind: "view", text: "Ogląda zdjęcie i cenę 59 zł." },
          { t: "0:09", kind: "scroll", text: "Szybko przewija w dół… w górę… znowu w dół." },
          { t: "0:21", kind: "click", text: "W stopce dotyka „Dostawa i płatności”." },
          { t: "0:24", kind: "view", text: "Nowa strona: tabela dostaw (Paczkomat 12,99 zł, darmowa od 150 zł)." },
          { t: "0:33", kind: "back", text: "Wraca na kartę świecy." },
          { t: "0:48", kind: "exit", text: "Zamyka kartę." },
        ],
      },
      {
        id: "r2",
        device: "phone",
        length: "1:40",
        source: "Wyszukiwarka Google",
        outcome: "cart",
        events: [
          { t: "0:06", kind: "scroll", text: "Przewija całą stronę do stopki." },
          { t: "0:14", kind: "click", text: "Otwiera „Dostawa i płatności”, czyta o darmowej dostawie od 150 zł." },
          { t: "0:30", kind: "back", text: "Wraca na kartę." },
          { t: "1:40", kind: "cart", text: "Dodaje do koszyka trzy świece (177 zł), żeby mieć darmową dostawę." },
        ],
      },
      {
        id: "r3",
        device: "desktop",
        length: "1:05",
        source: "Wejście bezpośrednie",
        outcome: "cart",
        events: [
          { t: "0:05", kind: "scroll", text: "Przewija do stopki." },
          { t: "0:09", kind: "click", text: "Otwiera „Dostawa i płatności” w nowej karcie." },
          { t: "0:40", kind: "back", text: "Wraca do karty produktu." },
          { t: "1:05", kind: "cart", text: "Dodaje świecę do koszyka." },
        ],
      },
    ],
    funnel: {
      title: "Karta produktu → zakup",
      steps: [
        { label: "Wejście na kartę", phone: 4800, desktop: 1600 },
        { label: "Dodanie do koszyka", phone: 220, desktop: 110 },
        { label: "Rozpoczęcie zamówienia", phone: 150, desktop: 80 },
        { label: "Zakup", phone: 110, desktop: 66 },
      ],
    },
  },
  suspects: [
    { id: "footer", label: "Link „Dostawa i płatności” w stopce" },
    { id: "price", label: "Cena" },
    { id: "desc", label: "Opis produktu" },
    { id: "reviews", label: "Opinie" },
    { id: "image", label: "Zdjęcie świecy" },
  ],
  signals: SIGNAL_OPTIONS,
  hypotheses: [
    { id: "cost", label: "Przed dodaniem do koszyka klienci chcą znać koszt i czas dostawy. Nie ma ich przy cenie, więc szukają po całej stronie, a część rezygnuje." },
    { id: "long", label: "Opis produktu jest za długi, więc ludzie przewijają z nudów." },
    { id: "sample", label: "To kilka osób z nagrań: trzy nagrania to za mało, żeby cokolwiek zmieniać." },
    { id: "contact", label: "Klienci szukają kontaktu ze sklepem, bo mają pytania o zapach." },
  ],
  changes: [
    { id: "near", label: "Pod ceną: „Dostawa od 12,99 zł · darmowa od 150 zł · wysyłka w 24 h”" },
    { id: "menu", label: "Link „Dostawa” w menu na górze strony" },
    { id: "short", label: "Krótszy opis produktu" },
    { id: "sticky", label: "Przycisk „Dodaj do koszyka” przyklejony do dołu ekranu" },
  ],
  test: { metric: "Dodanie do koszyka (sesje karty produktu)", baseline: 0.052, sessions: 12800, days: 28 },
};

/* ------------------------------------------------------------------ 4. reklama z TikToka */

const tiktok: Round = {
  id: "tiktok",
  n: 4,
  title: "Szybki powrót z TikToka",
  lesson: "Szybkie powroty: strona nie spełnia obietnicy reklamy (brak zgodności przekazu)",
  story:
    "Lumi puściło reklamę na TikToku. Kliknięć jest dużo i są tanie, ale zakupów prawie nie ma. W Clarity strona kolekcji ma mnóstwo szybkich powrotów. Dowiedz się dlaczego.",
  page: { url: "lumiswiece.pl/kolekcja-zimowa?utm_source=tiktok", title: "Strona kolekcji" },
  device: "phone",
  blocks: [
    NAV,
    { id: "hero", kind: "hero", label: "Baner główny na górze strony", text: "Zimowa kolekcja Lumi", sub: "Świece na długie wieczory", items: ["Zobacz kolekcję"], h: P(280, 220) },
    { id: "tiles", kind: "tiles", label: "Siatka produktów z cenami", items: ["🕯️ Las po deszczu · 69 zł", "🍊 Cynamon i pomarańcza · 59 zł", "🌲 Zimowy las · 69 zł", "🍪 Piernik · 59 zł"], h: P(360, 200) },
    { id: "about", kind: "text", label: "O marce", text: "O marce", sub: "Ręcznie lane świece sojowe z Wrocławia.", h: P(140, 90) },
    FOOTER(P(100, 70)),
  ],
  notes: [
    { icon: "🎵", title: "Reklama na TikToku", text: "„−20% na pierwsze zamówienie! Tylko w ten weekend 🕯️” Przycisk „Kup teraz” prowadzi na stronę kolekcji zimowej." },
    { icon: "⚡", title: "Szybkość strony", text: "Największy element strony ładuje się na telefonie w 1,9 s (wynik dobry)." },
  ],
  evidence: {
    period: PERIOD,
    sessions: P(6100, 300),
    clicks: {
      phone: [
        { el: "hero", x: 50, y: 68, all: 380, dead: 120, rage: 30 },
        { el: "tiles", x: 50, y: 40, all: 520, dead: 20, rage: 0 },
        { el: "nav", x: 86, y: 50, all: 160, dead: 5, rage: 0 },
        { el: "footer", x: 30, y: 40, all: 40, dead: 2, rage: 0 },
      ],
      desktop: [
        { el: "hero", x: 50, y: 68, all: 60, dead: 10, rage: 0 },
        { el: "tiles", x: 50, y: 40, all: 90, dead: 2, rage: 0 },
        { el: "nav", x: 86, y: 50, all: 30, dead: 1, rage: 0 },
      ],
    },
    scroll: {
      phone: { fold: 620, reach: { nav: 100, hero: 100, tiles: 72, about: 31, footer: 22 } },
      desktop: { fold: 700, reach: { nav: 100, hero: 100, tiles: 90, about: 64, footer: 50 } },
    },
    signals: [
      { id: "dead", phone: 5, desktop: 4, norm: 5 },
      { id: "rage", phone: 1, desktop: 1, norm: 2 },
      { id: "excessive", phone: 3, desktop: 4, norm: 6 },
      { id: "quickback", phone: 41, desktop: 14, norm: 8 },
    ],
    recordings: [
      {
        id: "r1",
        device: "phone",
        length: "0:06",
        source: "Reklama TikTok",
        outcome: "back",
        events: [
          { t: "0:00", kind: "view", text: "Wejście z reklamy na TikToku." },
          { t: "0:02", kind: "view", text: "Patrzy na baner „Zimowa kolekcja Lumi”." },
          { t: "0:04", kind: "scroll", text: "Przewija trochę: ceny 69 zł i 59 zł, bez rabatu." },
          { t: "0:06", kind: "back", text: "Wraca do TikToka." },
        ],
      },
      {
        id: "r2",
        device: "phone",
        length: "0:11",
        source: "Reklama TikTok",
        outcome: "back",
        events: [
          { t: "0:00", kind: "view", text: "Wejście z reklamy na TikToku." },
          { t: "0:03", kind: "dead", text: "Dotyka napisu na banerze (szuka kodu rabatowego)." },
          { t: "0:05", kind: "scroll", text: "Przewija ceny: nigdzie nie ma −20%." },
          { t: "0:08", kind: "click", text: "Otwiera wyszukiwarkę, nic nie wpisuje." },
          { t: "0:11", kind: "back", text: "Wraca do TikToka." },
        ],
      },
      {
        id: "r3",
        device: "phone",
        length: "2:05",
        source: "Instagram",
        outcome: "buy",
        events: [
          { t: "0:04", kind: "view", text: "Wejście z profilu na Instagramie (bez obietnicy rabatu)." },
          { t: "0:20", kind: "click", text: "Otwiera świecę „Zimowy las”." },
          { t: "1:10", kind: "cart", text: "Dodaje ją do koszyka." },
          { t: "2:05", kind: "buy", text: "Płaci BLIK-iem." },
        ],
      },
    ],
    funnel: {
      title: "Ruch z reklamy TikTok → zakup",
      steps: [
        { label: "Wejście na stronę kolekcji", phone: 5800, desktop: 280 },
        { label: "Obejrzenie produktu", phone: 900, desktop: 90 },
        { label: "Dodanie do koszyka", phone: 120, desktop: 12 },
        { label: "Zakup", phone: 38, desktop: 5 },
      ],
    },
    breakdown: {
      title: "Szybkie powroty wg źródła ruchu",
      rows: [
        { label: "Reklama TikTok", value: 46, unit: "%" },
        { label: "Instagram", value: 9, unit: "%" },
        { label: "Wyszukiwarka Google", value: 7, unit: "%" },
        { label: "Wejścia bezpośrednie", value: 5, unit: "%" },
      ],
    },
  },
  suspects: [
    { id: "hero", label: "Baner główny na górze strony" },
    { id: "tiles", label: "Siatka produktów z cenami" },
    { id: "nav", label: "Menu i wyszukiwarka" },
    { id: "about", label: "O marce" },
    { id: "footer", label: "Stopka" },
  ],
  signals: SIGNAL_OPTIONS,
  hypotheses: [
    { id: "match", label: "Reklama obiecuje −20%, a strona nie pokazuje ani rabatu, ani kodu. Ludzie myślą, że trafili w złe miejsce albo że promocja nie działa, i wracają." },
    { id: "quality", label: "Ruch z TikToka jest po prostu słabej jakości: tamtejsi użytkownicy nie kupują świec." },
    { id: "slow", label: "Strona ładuje się za wolno na telefonie, więc ludzie nie czekają." },
    { id: "short", label: "Im krótsza wizyta, tym mniej zakupów, więc trzeba wydłużyć stronę o więcej treści o marce." },
  ],
  changes: [
    { id: "banner", label: "Baner z tym samym hasłem co reklama: „−20% na pierwsze zamówienie · kod LUMI20” i ceny po rabacie" },
    { id: "footer", label: "Kod rabatowy w stopce strony" },
    { id: "stop", label: "Wyłączamy reklamy na TikToku" },
    { id: "story", label: "Dłuższa strona z historią marki" },
  ],
  test: { metric: "Dodanie do koszyka (wejścia z reklamy TikTok)", baseline: 0.021, sessions: 12200, days: 28 },
};

/* ------------------------------------------------------------------ 5. newsletter pod linią zgięcia */

const fold: Round = {
  id: "newsletter",
  n: 5,
  title: "Zapis, którego nikt nie widzi",
  lesson: "Mapa przewijania i segment urządzeń: średnia linia zgięcia na telefonie i komputerze",
  story:
    "Szefowa chce więcej zapisów do newslettera: to najtańszy kanał sprzedaży Lumi. Na komputerze zapisuje się ok. 5% odwiedzających stronę główną, na telefonie niecałe 2%. Sprawdź, co się dzieje.",
  page: { url: "lumiswiece.pl", title: "Strona główna" },
  device: "phone",
  blocks: [
    NAV,
    { id: "hero", kind: "hero", label: "Duże zdjęcie na górze", text: "Świece, które pachną domem", sub: "Ręcznie lane, sojowe, z Wrocławia", items: ["Zobacz bestsellery"], h: P(420, 260) },
    { id: "intro", kind: "text", label: "Dlaczego Lumi", text: "Dlaczego Lumi", sub: "Wosk sojowy, naturalne olejki, 40 h palenia.", h: P(150, 80) },
    { id: "tiles", kind: "tiles", label: "Bestsellery", items: ["🕯️ Las po deszczu · 69 zł", "🍊 Cynamon i pomarańcza · 59 zł", "🌲 Zimowy las · 69 zł", "🍪 Piernik · 59 zł"], h: P(520, 220) },
    { id: "newsletter", kind: "newsletter", label: "Formularz newslettera", text: "Zapisz się i odbierz 10% rabatu", items: ["Twój e-mail", "Zapisz się"], h: P(200, 140) },
    { id: "reviews", kind: "reviews", label: "Opinie", text: "★★★★★ 4,8", sub: "1 240 opinii", h: P(100, 80) },
    FOOTER(P(110, 80)),
  ],
  notes: [{ icon: "📧", title: "Cel kwartału", text: "+50% zapisów do newslettera. Osoba z newslettera kupuje średnio 2,4 razy w roku." }],
  evidence: {
    period: PERIOD,
    sessions: P(9800, 3100),
    clicks: {
      phone: [
        { el: "hero", x: 50, y: 82, all: 900, dead: 15, rage: 2 },
        { el: "tiles", x: 50, y: 35, all: 1400, dead: 30, rage: 1 },
        { el: "newsletter", x: 50, y: 62, all: 210, dead: 3, rage: 0 },
        { el: "nav", x: 86, y: 50, all: 300, dead: 10, rage: 0 },
        { el: "footer", x: 30, y: 40, all: 60, dead: 2, rage: 0 },
      ],
      desktop: [
        { el: "hero", x: 50, y: 78, all: 300, dead: 4, rage: 0 },
        { el: "tiles", x: 50, y: 40, all: 600, dead: 8, rage: 0 },
        { el: "newsletter", x: 50, y: 62, all: 640, dead: 5, rage: 0 },
        { el: "nav", x: 86, y: 50, all: 150, dead: 3, rage: 0 },
      ],
    },
    scroll: {
      phone: { fold: 640, reach: { nav: 100, hero: 100, intro: 76, tiles: 61, newsletter: 30, reviews: 24, footer: 18 } },
      desktop: { fold: 720, reach: { nav: 100, hero: 100, intro: 98, tiles: 95, newsletter: 88, reviews: 63, footer: 47 } },
    },
    signals: [
      { id: "dead", phone: 6, desktop: 5, norm: 8 },
      { id: "rage", phone: 1, desktop: 1, norm: 2 },
      { id: "excessive", phone: 4, desktop: 4, norm: 6 },
      { id: "quickback", phone: 9, desktop: 8, norm: 8 },
    ],
    recordings: [
      {
        id: "r1",
        device: "phone",
        length: "0:41",
        source: "Wejście bezpośrednie",
        outcome: "cart",
        events: [
          { t: "0:03", kind: "view", text: "Ogląda duże zdjęcie na górze." },
          { t: "0:07", kind: "scroll", text: "Przewija do bestsellerów." },
          { t: "0:15", kind: "click", text: "Dotyka świecy „Las po deszczu”." },
          { t: "0:41", kind: "cart", text: "Dodaje ją do koszyka. Formularza newslettera nie zobaczyła." },
        ],
      },
      {
        id: "r2",
        device: "desktop",
        length: "0:25",
        source: "Wyszukiwarka Google",
        outcome: "signup",
        events: [
          { t: "0:04", kind: "view", text: "Od razu widzi bestsellery i pole newslettera." },
          { t: "0:09", kind: "type", text: "Wpisuje e-mail." },
          { t: "0:12", kind: "click", text: "Klika „Zapisz się” i dostaje kod −10%." },
          { t: "0:25", kind: "click", text: "Przechodzi do bestsellerów." },
        ],
      },
      {
        id: "r3",
        device: "phone",
        length: "1:20",
        source: "Instagram",
        outcome: "signup",
        events: [
          { t: "0:10", kind: "scroll", text: "Przewija powoli całą stronę." },
          { t: "0:38", kind: "view", text: "Dociera do formularza newslettera." },
          { t: "0:46", kind: "type", text: "Wpisuje e-mail i zapisuje się." },
          { t: "1:20", kind: "click", text: "Wraca na górę do bestsellerów." },
        ],
      },
    ],
    funnel: {
      title: "Strona główna → zapis do newslettera",
      steps: [
        { label: "Wejście na stronę główną", phone: 9800, desktop: 3100 },
        { label: "Formularz na ekranie", phone: 2900, desktop: 2750 },
        { label: "Zapis", phone: 160, desktop: 150 },
      ],
    },
  },
  suspects: [
    { id: "newsletter", label: "Formularz newslettera" },
    { id: "hero", label: "Duże zdjęcie na górze" },
    { id: "tiles", label: "Bestsellery" },
    { id: "nav", label: "Menu i wyszukiwarka" },
    { id: "reviews", label: "Opinie" },
  ],
  signals: SIGNAL_OPTIONS,
  hypotheses: [
    { id: "fold", label: "Na telefonie formularz jest daleko pod średnią linią zgięcia i widzi go tylko ok. 30% osób. Ci, którzy go widzą, zapisują się równie często jak na komputerze." },
    { id: "average", label: "Formularz działa dobrze: średnio dla całej strony zapisuje się ponad 2% osób, a na komputerze 5%, więc nic nie trzeba zmieniać." },
    { id: "discount", label: "Rabat 10% jest za mały, nikt nie chce się zapisać." },
    { id: "mobile", label: "Ludzie na telefonach po prostu nie lubią newsletterów." },
  ],
  changes: [
    { id: "up", label: "Na telefonie formularz zaraz pod zdjęciem (niższe zdjęcie na górze); na komputerze bez zmian" },
    { id: "popup", label: "Wyskakujące okienko z zapisem po 5 sekundach na każdym urządzeniu" },
    { id: "bigger", label: "Większy rabat: 15% zamiast 10%" },
    { id: "color", label: "Nowy kolor przycisku „Zapisz się”" },
  ],
  test: { metric: "Zapis do newslettera (sesje na telefonie)", baseline: 0.016, sessions: 9800, days: 14 },
};

/* ------------------------------------------------------------------ 6. pułapka: czerwona plama */

const decoy: Round = {
  id: "baner",
  n: 6,
  title: "Czerwona plama na banerze",
  lesson: "Intensywność mapy cieplnej to nie problem biznesowy: popularny element nie musi wymagać zmiany",
  story:
    "Szefowa pisze rano: „Widzieliście mapę? Baner świąteczny świeci się na czerwono! Coś jest z nim nie tak, zmieńmy go od razu”. Do świąt zostały 3 tygodnie, a na stronie głównej mieści się jeden test naraz. Zdecyduj, co robimy.",
  page: { url: "lumiswiece.pl", title: "Strona główna (grudzień)" },
  device: "desktop",
  blocks: [
    NAV,
    { id: "hero", kind: "hero", label: "Baner świąteczny", text: "Świąteczne zestawy Lumi", sub: "3 świece w pudełku · od 149 zł", items: ["Zobacz zestawy"], h: P(300, 240) },
    { id: "tiles", kind: "tiles", label: "Bestsellery", items: ["🕯️ Las po deszczu · 69 zł", "🍊 Cynamon i pomarańcza · 59 zł", "🌲 Zimowy las · 69 zł", "🍪 Piernik · 59 zł"], h: P(400, 200) },
    { id: "about", kind: "text", label: "O marce", text: "O marce", sub: "Ręcznie lane świece sojowe z Wrocławia.", h: P(120, 80) },
    FOOTER(P(100, 70)),
  ],
  notes: [{ icon: "📣", title: "Wiadomość od szefowej", text: "„Baner świeci się na czerwono! Zmieńmy go od razu.”" }],
  evidence: {
    period: PERIOD,
    sessions: P(8600, 3400),
    clicks: {
      phone: [
        { el: "hero", x: 50, y: 55, all: 2400, dead: 30, rage: 4 },
        { el: "tiles", x: 50, y: 40, all: 1500, dead: 25, rage: 1 },
        { el: "nav", x: 86, y: 50, all: 280, dead: 8, rage: 0 },
        { el: "footer", x: 30, y: 40, all: 50, dead: 2, rage: 0 },
      ],
      desktop: [
        { el: "hero", x: 50, y: 55, all: 900, dead: 10, rage: 1 },
        { el: "tiles", x: 50, y: 40, all: 640, dead: 6, rage: 0 },
        { el: "nav", x: 86, y: 50, all: 160, dead: 3, rage: 0 },
        { el: "footer", x: 30, y: 40, all: 30, dead: 1, rage: 0 },
      ],
    },
    scroll: {
      phone: { fold: 620, reach: { nav: 100, hero: 100, tiles: 78, about: 46, footer: 34 } },
      desktop: { fold: 720, reach: { nav: 100, hero: 100, tiles: 97, about: 80, footer: 66 } },
    },
    signals: [
      { id: "dead", phone: 7, desktop: 6, norm: 8 },
      { id: "rage", phone: 1, desktop: 1, norm: 2 },
      { id: "excessive", phone: 5, desktop: 4, norm: 6 },
      { id: "quickback", phone: 8, desktop: 7, norm: 8 },
    ],
    recordings: [
      {
        id: "r1",
        device: "desktop",
        length: "1:48",
        source: "Wejście bezpośrednie",
        outcome: "buy",
        events: [
          { t: "0:03", kind: "click", text: "Klika baner raz." },
          { t: "0:10", kind: "view", text: "Przegląda świąteczne zestawy." },
          { t: "0:52", kind: "cart", text: "Dodaje zestaw „Zimowy wieczór” do koszyka." },
          { t: "1:48", kind: "buy", text: "Płaci BLIK-iem." },
        ],
      },
      {
        id: "r2",
        device: "phone",
        length: "0:52",
        source: "Instagram",
        outcome: "cart",
        events: [
          { t: "0:02", kind: "click", text: "Dotyka banera." },
          { t: "0:08", kind: "view", text: "Ogląda dwa zestawy." },
          { t: "0:21", kind: "back", text: "Wraca na stronę główną." },
          { t: "0:30", kind: "click", text: "Wybiera bestseller „Las po deszczu”." },
          { t: "0:52", kind: "cart", text: "Dodaje go do koszyka." },
        ],
      },
      {
        id: "r3",
        device: "phone",
        length: "0:20",
        source: "Wyszukiwarka Google",
        outcome: "exit",
        events: [
          { t: "0:04", kind: "scroll", text: "Przewija stronę główną." },
          { t: "0:08", kind: "click", text: "Dotyka banera." },
          { t: "0:14", kind: "view", text: "Ogląda kolekcję świąteczną." },
          { t: "0:20", kind: "exit", text: "Zamyka kartę." },
        ],
      },
    ],
    funnel: {
      title: "Strona główna → zakup",
      steps: [
        { label: "Wejście na stronę główną", phone: 8600, desktop: 3400 },
        { label: "Przejście do kolekcji lub produktu", phone: 4300, desktop: 1750 },
        { label: "Dodanie do koszyka", phone: 380, desktop: 160 },
        { label: "Zakup", phone: 180, desktop: 82 },
      ],
    },
    breakdown: {
      title: "Konwersja wg pierwszego kliknięcia na stronie głównej",
      rows: [
        { label: "Baner świąteczny", value: 3.4, unit: "%" },
        { label: "Bestsellery", value: 2.6, unit: "%" },
        { label: "Menu", value: 1.9, unit: "%" },
        { label: "Średnia sklepu", value: 2.1, unit: "%" },
      ],
    },
  },
  suspects: [
    { id: "hero", label: "Baner świąteczny" },
    { id: "tiles", label: "Bestsellery" },
    { id: "nav", label: "Menu i wyszukiwarka" },
    { id: "footer", label: "Stopka" },
    { id: "none", label: "Żaden: na tej stronie nie ma problemu do naprawy" },
  ],
  signals: SIGNAL_OPTIONS,
  hypotheses: [
    { id: "popular", label: "Baner to główne wejście do świątecznej kolekcji: kliknięcia są pojedyncze i zamierzone, a osoby z banera kupują częściej niż średnio. Jasna plama oznacza popularność, nie problem." },
    { id: "steal", label: "Baner zabiera uwagę bestsellerom: im więcej kliknięć w baner, tym mniej w bestsellery." },
    { id: "angry", label: "Klienci są sfrustrowani banerem, skoro klikają w niego najczęściej ze wszystkich elementów." },
    { id: "sample", label: "Na nagraniu 3 ktoś dotknął banera i wyszedł ze strony, więc baner zniechęca do zakupu." },
  ],
  changes: [
    { id: "skip", label: "Nie testujemy banera: działa. Miejsce na teście dajemy pilniejszemu problemowi (np. błędom w zamówieniu)" },
    { id: "remove", label: "Usuwamy baner, żeby nie przyciągał uwagi" },
    { id: "recolor", label: "Nowy kolor i zdjęcie banera" },
    { id: "carousel", label: "Karuzela z pięcioma banerami zamiast jednego" },
  ],
  test: { metric: "Zakup (sesje strony głównej)", baseline: 0.021, sessions: 12000, days: 14 },
};

/* ------------------------------------------------------------------ rejestr */

export const ROUNDS: Round[] = [zoom, checkout, shipping, tiktok, fold, decoy];

export function roundById(id: string): Round | undefined {
  return ROUNDS.find((r) => r.id === id);
}
