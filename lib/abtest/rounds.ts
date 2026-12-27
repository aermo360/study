/**
 * Rundy „Wyścigu wariantów” dla marki świec Lumi (ta sama marka co w zadaniach z Menedżera tagów).
 * Część publiczna (Round) idzie do przeglądarki; prawda, klucz i omówienie (TRUTH, CHART_BASE) zostają na serwerze.
 * Liczby są wymyślone, ale w realistycznych rzędach wielkości dla reklam w Polsce (CPM ok. 20–30 zł, CTR ok. 1%).
 */
import type { ChartRound, ChartTruth, RaceData, RaceRound, RaceTruth, Round } from "./model";
import type { ChartBase } from "./sim";
import { cumulative, metric } from "./stats";

const DECK = "asm-cw-3";
const ALL = [{ id: "all", label: "Razem", share: 1 }];
const last = (d: RaceData) => d.days.length;

/* ------------------------------------------------------------------ 1. haczyk rolki */

const hook: ChartRound = {
  id: "haczyk",
  n: 1,
  kind: "chart",
  chart: "retention",
  title: "Haczyk rolki",
  lesson: "Pierwsze 3 sekundy i krzywa utrzymania widza",
  story: "Lumi ma dwie wersje 15-sekundowej rolki o świecy „Las po deszczu”. Obie poszły do 20 tys. osób. Porównaj krzywe utrzymania: ilu widzów zostaje w każdej sekundzie.",
  variants: [
    { id: "A", name: "A · Produkt", art: { emoji: "🕯️", bg: "warm", text: "Świeca sojowa, 40 h palenia", caption: "Zbliżenie świecy i napis z cechami", format: "reel" } },
    { id: "B", name: "B · Sytuacja", art: { emoji: "🌧️", bg: "dark", text: "POV: wracasz do domu po deszczu", caption: "Dłoń zapala świecę, deszcz za oknem", format: "reel" } },
  ],
  predictions: [
    { id: "A", label: "Wygra A" },
    { id: "B", label: "Wygra B" },
    { id: "same", label: "Bez różnicy" },
  ],
  decisions: [
    { id: "A", label: "Zostajemy przy haczyku A" },
    { id: "B", label: "Przechodzimy na haczyk B" },
    { id: "same", label: "Bez różnicy, zostawiamy obie" },
  ],
  questions: [
    { id: "a3", label: "Jaki odsetek widzów A ogląda jeszcze w 3. sekundzie?", unit: "%", hint: "Najedź na krzywą A przy 3 s." },
    { id: "bdrop", label: "W której sekundzie B traci najwięcej widzów naraz?", unit: "s", hint: "Szukaj najbardziej stromego spadku krzywej B." },
  ],
  slide: { deck: DECK, slide: 10 },
};

const hookBase: ChartBase = {
  kind: "retention",
  series: [
    { variant: "A", curve: [100, 62, 41, 33, 30, 28, 27, 26, 25, 24, 23, 22, 21, 20, 19, 18], views: 20000, ctr: 0.9 },
    { variant: "B", curve: [100, 88, 79, 72, 68, 65, 62, 60, 58, 41, 39, 38, 37, 36, 35, 34], views: 20000, ctr: 1.3 },
  ],
};

const hookTruth: ChartTruth = {
  kind: "chart",
  prediction: "B",
  decision: "B",
  answers: {
    a3: { value: (d) => (d.chart === "retention" ? d.series[0].curve[3] : 0), tol: 3 },
    bdrop: {
      value: (d) => {
        if (d.chart !== "retention") return 0;
        const c = d.series[1].curve;
        let at = 1;
        for (let i = 1; i < c.length; i++) if (c[i - 1] - c[i] > c[at - 1] - c[at]) at = i;
        return at;
      },
      tol: 0,
    },
  },
  reveal:
    "Haczyk B zatrzymuje ponad dwa razy więcej osób po 3 sekundach, a CTR ma wyższy. Produkt na starcie wygląda jak reklama, więc ludzie przewijają. Sytuacja, w której widz może się odnaleźć, działa lepiej. Ostry spadek B w 9. sekundzie to moment pojawienia się ceny: warto sprawdzić, czy cena nie powinna być wcześniej albo później.",
};

/* ------------------------------------------------------------------ 2. klik czy zakup */

const clickbait: RaceRound = {
  id: "klik-czy-zakup",
  n: 2,
  kind: "race",
  title: "Klik czy zakup?",
  lesson: "Wybór metryki: CTR a koszt zakupu",
  story: "Dwie reklamy na Instagramie prowadzą do tego samego sklepu. Budżet dzienny po 480 zł na wariant. Plan ustalony przed startem: test trwa co najmniej 7 dni, bo w weekend ludzie kupują inaczej niż w tygodniu. Zdecyduj, którą reklamę skalować na święta.",
  variants: [
    { id: "A", name: "A · Promocja", art: { emoji: "🔥", bg: "warm", text: "–30% TYLKO DZIŚ!", caption: "Duży napis z rabatem", format: "post" } },
    { id: "B", name: "B · Rzemiosło", art: { emoji: "🤲", bg: "soft", text: "Ręcznie lane w Krakowie", caption: "Zdjęcie z pracowni, 40 h palenia", format: "post" } },
  ],
  predictions: [
    { id: "A", label: "Wygra A" },
    { id: "B", label: "Wygra B" },
    { id: "same", label: "Bez różnicy" },
  ],
  decisions: [
    { id: "A", label: "Skalujemy A" },
    { id: "B", label: "Skalujemy B" },
    { id: "same", label: "Bez różnicy" },
  ],
  questions: [{ id: "cpaB", label: "Koszt zakupu (CPA) wariantu B w dniu zakończenia testu", unit: "zł", hint: "Tabela pod wykresem, kolumna CPA." }],
  top: "impressions",
  metrics: ["ctr", "cvr", "perMille", "cpa"],
  primary: "perMille",
  segments: ALL,
  daily: 20000,
  maxDays: 14,
  cpm: 24,
  slide: { deck: DECK, slide: 11 },
};

const clickbaitTruth: RaceTruth = {
  kind: "race",
  rates: { A: { all: { ctr: 0.018, cvr: 0.02, aov: 92 } }, B: { all: { ctr: 0.011, cvr: 0.05, aov: 92 } } },
  split: { A: 0.5, B: 0.5 },
  prediction: "B",
  decision: "B",
  claims: ["A", "B"],
  confidence: [{ better: "B", worse: "A", segment: null }],
  goodDays: 10,
  minDays: 7,
  answers: { cpaB: { value: (d) => metric(cumulative(d, "B", last(d), null), "cpa", 24) ?? 0, tol: 0.06, rel: true } },
  reveal:
    "Promocja ma wyższy CTR (ok. 1,8% wobec 1,1%), ale klikają w nią łowcy okazji: tylko 2% kupuje. Rzemiosło przyciąga mniej kliknięć, za to 5% z nich kończy się zakupem. Na 1000 wyświetleń B daje ok. 0,55 zakupu, A ok. 0,36, więc zakup z B kosztuje ok. 44 zł, a z A ok. 67 zł. Metrykę decyzyjną wybiera się przed testem: dla sprzedaży to koszt zakupu, nie CTR.",
};

/* ------------------------------------------------------------------ 3. test A/A */

const aa: RaceRound = {
  id: "aa",
  n: 3,
  kind: "race",
  title: "Dwie takie same reklamy",
  lesson: "Szum, podglądanie wyników i test A/A",
  story: "Agencja twierdzi, że ich narzędzie losuje ruch poprawnie. Sprawdzamy to testem A/A: dwie identyczne reklamy z tym samym budżetem, po 145 zł dziennie. Mały budżet, mało zakupów.",
  variants: [
    { id: "A", name: "A", art: { emoji: "🎁", bg: "green", text: "Zestaw Trzy wieczory", caption: "Pudełko z trzema świecami", format: "post" } },
    { id: "A2", name: "A′ (kopia)", art: { emoji: "🎁", bg: "green", text: "Zestaw Trzy wieczory", caption: "Ta sama reklama, skopiowana", format: "post" } },
  ],
  predictions: [
    { id: "A", label: "Wygra A" },
    { id: "A2", label: "Wygra A′" },
    { id: "same", label: "Bez różnicy" },
  ],
  decisions: [
    { id: "A", label: "A jest lepsze" },
    { id: "A2", label: "A′ jest lepsze" },
    { id: "same", label: "Brak różnicy" },
  ],
  questions: [],
  top: "impressions",
  metrics: ["ctr", "perMille", "cpa"],
  primary: "perMille",
  segments: ALL,
  daily: 6000,
  maxDays: 14,
  cpm: 24,
  slide: { deck: DECK, slide: 13 },
};

const aaTruth: RaceTruth = {
  kind: "race",
  rates: { A: { all: { ctr: 0.012, cvr: 0.03, aov: 149 } }, A2: { all: { ctr: 0.012, cvr: 0.03, aov: 149 } } },
  split: { A: 0.5, A2: 0.5 },
  prediction: "same",
  decision: "same",
  claims: ["A", "A2"],
  noWinner: true,
  goodDays: 14,
  minDays: 10,
  answers: {},
  reveal:
    "Obie reklamy są identyczne, więc każda „wygrana” to szum. Przy ok. 2 zakupach dziennie na wariant wskaźnik szansy skacze przez pierwsze dni i czasem na chwilę przekracza 90%. Kto zatrzymał test w takiej chwili, ogłosił fałszywego zwycięzcę. Kto po dwóch dniach ogłosił „brak różnicy”, też zgadywał: przy tak małej próbie nie dało się wykluczyć nawet dużej różnicy. Czekanie do końca też nie usuwa szumu: po 14 dniach mniej więcej co szósta osoba nadal widzi szansę powyżej 90% albo poniżej 10%. Dlatego długość testu ustala się przed startem i nie kończy go przy pierwszym ładnym wyniku.",
};

/* ------------------------------------------------------------------ 4. segmenty */

const segments: RaceRound = {
  id: "segmenty",
  n: 4,
  kind: "race",
  title: "Rolki czy aktualności?",
  lesson: "Segmenty: średnia ukrywa dwa przeciwne efekty (interakcja)",
  story: "Ta sama kampania leci w rolkach i w aktualnościach Instagrama, pół na pół. Porównujemy zdjęcie produktu ze studia z filmem klientki (UGC). Budżet po 576 zł dziennie na wariant, plan: co najmniej 7 dni testu.",
  variants: [
    { id: "A", name: "A · Zdjęcie ze studia", art: { emoji: "📸", bg: "cool", text: "Las po deszczu · 69 zł", caption: "Packshot na jasnym tle", format: "post" } },
    { id: "B", name: "B · Film klientki", art: { emoji: "🤳", bg: "warm", text: "„Pachnie jak las po burzy”", caption: "Klientka nagrywa telefonem", format: "reel" } },
  ],
  predictions: [
    { id: "A", label: "Wygra A" },
    { id: "B", label: "Wygra B" },
    { id: "same", label: "Bez różnicy" },
  ],
  decisions: [
    { id: "A", label: "Wszędzie zdjęcie (A)" },
    { id: "B", label: "Wszędzie film (B)" },
    { id: "same", label: "Bez różnicy, zostawiamy jak jest" },
    { id: "split", label: "Film w rolkach, zdjęcie w aktualnościach" },
    { id: "split2", label: "Zdjęcie w rolkach, film w aktualnościach" },
  ],
  questions: [{ id: "bReels", label: "Zakupy na 1000 wyświetleń filmu (B) w rolkach", unit: "", hint: "Przełącz segment na „Rolki”." }],
  top: "impressions",
  metrics: ["ctr", "perMille", "cpa"],
  primary: "perMille",
  segments: [
    { id: "reels", label: "Rolki", share: 0.5 },
    { id: "feed", label: "Aktualności", share: 0.5 },
  ],
  daily: 24000,
  maxDays: 14,
  cpm: 24,
  slide: { deck: DECK, slide: 15 },
};

const segmentsTruth: RaceTruth = {
  kind: "race",
  rates: {
    A: { reels: { ctr: 0.009, cvr: 0.05, aov: 85 }, feed: { ctr: 0.015, cvr: 0.05, aov: 85 } },
    B: { reels: { ctr: 0.016, cvr: 0.05, aov: 85 }, feed: { ctr: 0.008, cvr: 0.05, aov: 85 } },
  },
  split: { A: 0.5, B: 0.5 },
  prediction: "same",
  decision: "split",
  claims: ["A", "B"],
  confidence: [
    { better: "B", worse: "A", segment: "reels" },
    { better: "A", worse: "B", segment: "feed" },
  ],
  goodDays: 10,
  minDays: 7,
  answers: { bReels: { value: (d) => metric(cumulative(d, "B", last(d), "reels"), "perMille", 24) ?? 0, tol: 0.12, rel: true } },
  reveal:
    "Razem warianty idą łeb w łeb (ok. 0,6 zakupu na 1000 wyświetleń), ale to średnia dwóch przeciwnych efektów. W rolkach film klientki daje ok. 0,8 zakupu na 1000, a zdjęcie 0,45. W aktualnościach odwrotnie: zdjęcie 0,75, film 0,4. Kto patrzył tylko na wynik razem, uznał, że różnicy nie ma, i przegapił ok. 80% zakupów więcej w każdym miejscu. Segmenty, w których efekt może się odwrócić, ustala się przed testem.",
};

/* ------------------------------------------------------------------ 5. SRM */

const srm: RaceRound = {
  id: "srm",
  n: 5,
  kind: "race",
  title: "Nowa strona produktu",
  lesson: "Zły podział ruchu (SRM): kiedy wynikowi nie wolno wierzyć",
  story: "Ruch z reklam na Instagramie dzielimy 50/50 między starą stronę produktu (A) i nową, z filmem w tle (B). Liczymy wejścia i zakupy. Koszt wejścia ok. 0,60 zł.",
  variants: [
    { id: "A", name: "A · Obecna strona", art: { emoji: "🧾", bg: "soft", text: "Las po deszczu · 69 zł", caption: "Zdjęcia i opis, ładuje się w 1,2 s", format: "page" } },
    { id: "B", name: "B · Strona z wideo", art: { emoji: "🎬", bg: "dark", text: "Las po deszczu · 69 zł", caption: "Film w tle, ładuje się w 4,8 s", format: "page" } },
  ],
  predictions: [
    { id: "A", label: "Wygra A" },
    { id: "B", label: "Wygra B" },
    { id: "same", label: "Bez różnicy" },
  ],
  decisions: [
    { id: "B", label: "Wdrażamy nową stronę (B)" },
    { id: "A", label: "Zostajemy przy obecnej (A)" },
    { id: "same", label: "Bez różnicy" },
    { id: "srm", label: "Nie ufamy wynikowi: naprawiamy test i powtarzamy" },
  ],
  questions: [{ id: "shareB", label: "Jaki odsetek wejść trafił do wariantu B?", unit: "%", hint: "Pasek „Podział ruchu” pod wykresem." }],
  top: "visits",
  metrics: ["cvr", "aov", "revMille"],
  primary: "cvr",
  segments: ALL,
  daily: 1500,
  maxDays: 14,
  cpm: 600,
  slide: { deck: DECK, slide: 16 },
};

const srmTruth: RaceTruth = {
  kind: "race",
  rates: { A: { all: { ctr: 1, cvr: 0.03, aov: 90 } }, B: { all: { ctr: 1, cvr: 0.035, aov: 90 } } },
  split: { A: 0.56, B: 0.44 },
  prediction: "A",
  decision: "srm",
  claims: ["B"],
  noWinner: true,
  goodDays: 5,
  answers: {
    shareB: {
      value: (d) => {
        const a = cumulative(d, "A", last(d), null).top;
        const b = cumulative(d, "B", last(d), null).top;
        return a + b ? (b / (a + b)) * 100 : 0;
      },
      tol: 1.5,
    },
  },
  reveal:
    "Miało być 50/50, a B dostało ok. 44% wejść. Przy tysiącach wejść taka różnica nie jest przypadkiem: część osób zamknęła wolną stronę B, zanim wczytał się tag, więc nie zostały policzone. Zostali cierpliwi, a oni częściej kupują, dlatego B „wygrywa” konwersją. To SRM (sample ratio mismatch): wynik testu jest niewiarygodny, trzeba naprawić stronę albo pomiar i powtórzyć test. Zanim spojrzysz na konwersję, sprawdź podział ruchu.",
};

/* ------------------------------------------------------------------ 6. darmowa dostawa */

const shipping: RaceRound = {
  id: "dostawa",
  n: 6,
  kind: "race",
  title: "Darmowa dostawa od 99 zł",
  lesson: "Metryka ochronna: więcej zakupów to nie zawsze więcej pieniędzy",
  story: "Reklama A obiecuje darmową dostawę od 150 zł, reklama B od 99 zł (sklep zmienia próg dla osób z B). Budżet po 480 zł dziennie na wariant. Sprawdź, co dzieje się z zakupami i z koszykiem.",
  variants: [
    { id: "A", name: "A · Dostawa od 150 zł", art: { emoji: "📦", bg: "soft", text: "Darmowa dostawa od 150 zł", caption: "Zestaw świec w pudełku", format: "post" } },
    { id: "B", name: "B · Dostawa od 99 zł", art: { emoji: "🚚", bg: "green", text: "Darmowa dostawa od 99 zł", caption: "Ten sam zestaw, niższy próg", format: "post" } },
  ],
  predictions: [
    { id: "A", label: "Wygra A" },
    { id: "B", label: "Wygra B" },
    { id: "same", label: "Bez różnicy" },
  ],
  decisions: [
    { id: "B", label: "Wdrażamy próg 99 zł" },
    { id: "A", label: "Zostajemy przy progu 150 zł" },
    { id: "same", label: "Bez różnicy w zakupach" },
  ],
  questions: [{ id: "revB", label: "Przychód na 1000 wyświetleń wariantu B", unit: "zł", hint: "Zakładka „Przychód na 1000”." }],
  top: "impressions",
  metrics: ["perMille", "aov", "revMille", "cpa"],
  primary: "perMille",
  segments: ALL,
  daily: 20000,
  maxDays: 21,
  cpm: 24,
  slide: { deck: DECK, slide: 17 },
};

const shippingTruth: RaceTruth = {
  kind: "race",
  rates: { A: { all: { ctr: 0.012, cvr: 0.033, aov: 104 } }, B: { all: { ctr: 0.012, cvr: 0.039, aov: 88 } } },
  split: { A: 0.5, B: 0.5 },
  prediction: "same",
  decision: "A",
  claims: ["B"],
  unclear: { decision: "same", better: "B", worse: "A" },
  goodDays: 12,
  minDays: 7,
  answers: { revB: { value: (d) => metric(cumulative(d, "B", last(d), null), "revMille", 24) ?? 0, tol: 0.03, rel: true } },
  reveal:
    "Niższy próg podniósł liczbę zakupów o ok. 18%, ale klienci przestali dobierać trzecią świecę, żeby dobić do 150 zł: średni koszyk spadł ze 104 do 88 zł. Przychód na 1000 wyświetleń jest praktycznie taki sam, a sklep płaci za więcej darmowych dostaw. Metryka główna (zakupy) wygrała, metryka ochronna (koszyk, marża) przegrała. Taki test wymaga z góry ustalonej metryki ochronnej. Jeśli u Ciebie szansa na więcej zakupów nie doszła do 95%, „bez różnicy w zakupach” też jest uczciwą odpowiedzią: wtedy zostaje tańszy próg 150 zł.",
};

/* ------------------------------------------------------------------ 7. zmęczenie kreacji */

const fatigue: ChartRound = {
  id: "zmeczenie",
  n: 7,
  kind: "chart",
  chart: "fatigue",
  title: "Zmęczenie kreacji",
  lesson: "Częstotliwość, CTR i moment wymiany kreacji",
  story: "Reklama w stylu „Rzemiosło” leci od 8 tygodni do tej samej, małej grupy: osób, które były już w sklepie. Dlatego na starcie klikają i kupują chętniej niż nowe osoby z rundy 2. Budżet się nie zmienia. Cel: koszt zakupu najwyżej 45 zł.",
  variants: [{ id: "A", name: "Rzemiosło", art: { emoji: "🤲", bg: "soft", text: "Ręcznie lane w Krakowie", caption: "Ta sama reklama od 8 tygodni", format: "post" } }],
  predictions: [
    { id: "early", label: "Zmęczy się, zanim miną 2 miesiące" },
    { id: "late", label: "Wytrzyma 2 miesiące" },
  ],
  decisions: [
    { id: "keep", label: "Zostawiamy ją, dopóki CTR jest powyżej 0,6%" },
    { id: "w4", label: "Wymieniamy kreację, gdy częstotliwość przekroczy ok. 3" },
    { id: "w8", label: "Wymieniamy kreację, gdy CPA przekroczy 70 zł" },
  ],
  questions: [
    { id: "week", label: "W którym tygodniu CPA pierwszy raz przekracza cel 45 zł?", unit: "tydz.", hint: "Linia CPA i przerywana linia celu." },
    { id: "freq", label: "Jaka była częstotliwość w tym tygodniu?", unit: "×", hint: "Słupki częstotliwości." },
  ],
  slide: { deck: DECK, slide: 18 },
};

const fatigueBase: ChartBase = {
  kind: "fatigue",
  target: 45,
  weeks: [
    { week: 1, frequency: 1.3, ctr: 1.62, cpa: 34, spend: 2520 },
    { week: 2, frequency: 1.8, ctr: 1.55, cpa: 35, spend: 2520 },
    { week: 3, frequency: 2.4, ctr: 1.41, cpa: 38, spend: 2520 },
    { week: 4, frequency: 3.1, ctr: 1.2, cpa: 42, spend: 2520 },
    { week: 5, frequency: 3.8, ctr: 1.01, cpa: 50, spend: 2520 },
    { week: 6, frequency: 4.6, ctr: 0.86, cpa: 57, spend: 2520 },
    { week: 7, frequency: 5.3, ctr: 0.75, cpa: 64, spend: 2520 },
    { week: 8, frequency: 6.0, ctr: 0.66, cpa: 72, spend: 2520 },
  ],
};

const firstOver = (d: Parameters<ChartTruth["answers"][string]["value"]>[0]) => (d.chart === "fatigue" ? (d.weeks.find((w) => w.cpa > d.target) ?? d.weeks.at(-1)!) : null);

const fatigueTruth: ChartTruth = {
  kind: "chart",
  prediction: "early",
  decision: "w4",
  answers: {
    week: { value: (d) => firstOver(d)?.week ?? 0, tol: 0 },
    freq: { value: (d) => firstOver(d)?.frequency ?? 0, tol: 0.25 },
  },
  reveal:
    "Ta sama grupa odbiorców widzi reklamę coraz częściej: częstotliwość rośnie z 1,3 do 6. Po trzecim, czwartym kontakcie ludzie przestają klikać, CTR spada o ponad połowę, a koszt zakupu przebija cel w 5. tygodniu. Kreację wymienia się, zanim CPA przekroczy cel: sygnałem ostrzegawczym jest częstotliwość ok. 3 i spadający CTR. Czekanie do 70 zł to kilka tysięcy złotych przepalonego budżetu.",
};

/* ------------------------------------------------------------------ rejestr */

export const ROUNDS: Round[] = [hook, clickbait, aa, segments, srm, shipping, fatigue];

export const TRUTH: Record<string, RaceTruth | ChartTruth> = {
  haczyk: hookTruth,
  "klik-czy-zakup": clickbaitTruth,
  aa: aaTruth,
  segmenty: segmentsTruth,
  srm: srmTruth,
  dostawa: shippingTruth,
  zmeczenie: fatigueTruth,
};

export const CHART_BASE: Record<string, ChartBase> = { haczyk: hookBase, zmeczenie: fatigueBase };

export function roundById(id: string): Round | undefined {
  return ROUNDS.find((r) => r.id === id);
}

/** Krótki opis prawdy do odsłony („co było naprawdę”). */
export const TRUTH_LINE: Record<string, string> = {
  haczyk: "B zatrzymuje ok. 72% widzów po 3 s, A tylko ok. 33%.",
  "klik-czy-zakup": "Zakup z A kosztuje ok. 67 zł, z B ok. 44 zł.",
  aa: "Warianty były identyczne: każda różnica to szum.",
  segmenty: "Film wygrywa w rolkach, zdjęcie w aktualnościach; razem remis.",
  srm: "B dostało ok. 44% ruchu zamiast 50%: test niewiarygodny.",
  dostawa: "Zakupy +18%, koszyk −15%: przychód bez zmian.",
  zmeczenie: "CPA przebija cel w 5. tygodniu przy częstotliwości ok. 3,8.",
};
