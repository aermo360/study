/**
 * Ćwiczenie 1b: krótka kampania w Google Pomelli (ok. 15 min). Student pracuje w Pomelli, a tu wpisuje
 * adres strony, swoje polecenie i poprawkę oraz wgrywa zrzut Business DNA i gotową kreację.
 * Ocena sprawdza kompletność (narzędzie jest poza symulatorem); jakość prowadzący ogląda w panelu.
 */
import { meaningful } from "./analyze";
import type { ContentDoc, UploadDoc, UploadKind } from "./model";
import type { ContentCheck, ContentScenario } from "./scenarios";

const EMPTY: UploadDoc = { url: "", prompt: "", fix: "", files: [] };
const up = (d: ContentDoc): UploadDoc => d.upload ?? EMPTY;
const words = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;
const has = (d: ContentDoc, kind: UploadKind) => up(d).files.some((f) => f.kind === kind);

/** Adres strony: domena z kropką (także z polskimi literami), z protokołem albo bez. */
export const URL_RE = /^(https?:\/\/)?([\p{L}\d-]+\.)+\p{L}{2,}(\/\S*)?$/iu;

export const UPLOAD_SLOTS: { kind: UploadKind; label: string; hint: string }[] = [
  { kind: "dna", label: "Zrzut ekranu Business DNA", hint: "Profil marki w Pomelli po Twojej poprawce: kolory, czcionki, ton." },
  { kind: "creative", label: "Kreacja z Pomelli", hint: "Pobrany post albo reklama z polskim nagłówkiem (1–2 pliki)." },
];

const checks: ContentCheck[] = [
  {
    id: "url",
    label: "Adres strony marki",
    points: 10,
    why: "Pomelli buduje profil marki z jej strony: bez adresu nie ma Business DNA.",
    fix: "Wpisz adres strony, którą podałeś/-aś w Pomelli, np. „szprycha.pl” albo strona Twojej firmy.",
    where: "url",
    test: (d) => (URL_RE.test(up(d).url.trim()) ? 1 : 0),
  },
  {
    id: "dna",
    label: "Business DNA po poprawce",
    points: 25,
    why: "AI czyta stronę z błędami (kolor z banera promocji, zły ton). Sprawdzenie i poprawka DNA to najważniejsza decyzja człowieka w całym procesie.",
    fix: "Zrób zrzut ekranu profilu Business DNA po poprawce i wgraj go w polu „Zrzut ekranu Business DNA”.",
    where: "files",
    test: (d) => (has(d, "dna") ? 1 : 0),
  },
  {
    id: "prompt",
    label: "Własne polecenie: usługa, odbiorca, okazja",
    points: 20,
    why: "Gotowe pomysły Pomelli są ogólne. Polecenie z usługą, odbiorcą i okazją daje kreacje, które pasują do celu.",
    fix: "Wpisz polecenie, którego użyłeś/-aś, np. „Przegląd roweru po zimie dla osób dojeżdżających do pracy, kampania na marzec”. Co najmniej 6 słów.",
    where: "prompt",
    test: (d) => (meaningful(up(d).prompt) ? Math.min(1, words(up(d).prompt) / 6) : 0),
  },
  {
    id: "creative",
    label: "Kreacja z polskim nagłówkiem",
    points: 25,
    why: "Pomelli pisze po angielsku. Kreacja dla polskiego klienta potrzebuje polskiego nagłówka i sprawdzonej obietnicy.",
    fix: "Popraw nagłówek kreacji po polsku, pobierz ją z Pomelli i wgraj w polu „Kreacja z Pomelli”.",
    where: "files",
    test: (d) => (has(d, "creative") ? 1 : 0),
  },
  {
    id: "fix",
    label: "Co AI zrobiło źle i co poprawiłeś/-aś",
    points: 20,
    why: "Ocena pracy AI to umiejętność, której szuka pracodawca: zauważyć błąd i umieć go nazwać.",
    fix: "Jedno, dwa zdania: co Pomelli zrobił źle (DNA albo kreacja) i jak to poprawiłeś/-aś. Co najmniej 8 słów.",
    where: "fix",
    test: (d) => (meaningful(up(d).fix) ? Math.min(1, words(up(d).fix) / 8) : 0),
  },
];

export function pomelliTask(): ContentScenario {
  const reference: ContentDoc = {
    upload: {
      url: "szprycha.pl",
      prompt: "Przegląd roweru po zimie dla osób dojeżdżających do pracy rowerem, kampania na marzec, ton koleżeński",
      fix: "Pomelli wziął pomarańczowy kolor z banera promocji jako główny i pisał po angielsku. Zmieniłem kolor na zielony z logo i przepisałem nagłówek po polsku.",
      files: [
        { id: "wzor-dna-01", name: "business-dna.png", kind: "dna" },
        { id: "wzor-post-01", name: "post-przeglad.png", kind: "creative" },
      ],
    },
  };
  return {
    id: "c-pomelli",
    kind: "upload",
    title: "Kampania w Pomelli",
    lead: "Strona marki → Business DNA → kampania z Twojego polecenia → kreacja po polsku. Wgraj zrzut DNA i gotową kreację.",
    minutes: 15,
    maxPoints: 100,
    ready: true,
    client: { name: "Google Pomelli", about: "Eksperyment Google Labs: z adresu strony buduje profil marki (Business DNA) i tworzy posty oraz reklamy w jej stylu." },
    brief: {
      paragraphs: [
        "Narzędzie: labs.google/pomelli (konto Google). Strona: Twojej firmy albo dowolnej małej firmy, np. lokalnego sklepu lub serwisu.",
        "Pomelli działa poza symulatorem. Tu wpisujesz, co zrobiłeś/-aś, i wgrywasz dwa obrazki: zrzut Business DNA i kreację. Prowadzący ogląda je w panelu.",
      ],
      requirements: ["Adres strony", "Zrzut Business DNA po poprawce", "Polecenie: usługa, odbiorca, okazja", "Kreacja z polskim nagłówkiem", "Jedno zdanie: co AI zrobiło źle i co poprawiłeś/-aś"],
      tips: ["Analiza strony trwa do kilku minut: w tym czasie przygotuj polecenie.", "Pliki ze zrzutów i z Pomelli zmniejszamy w przeglądarce, więc wgrywanie trwa chwilę."],
    },
    steps: [
      { title: "Strona i Business DNA", detail: ["Wpisz w Pomelli adres strony i poczekaj na Business DNA. Popraw jeden element (kolor, czcionkę albo ton)."], hint: "Najczęstszy błąd AI: kolor z banera promocji zamiast koloru marki.", checks: ["url"], where: "url" },
      { title: "Kampania z własnego polecenia", detail: ["Zamiast gotowego pomysłu wpisz własne polecenie: usługa + odbiorca + okazja."], hint: "Np. „Przegląd roweru po zimie dla osób dojeżdżających do pracy, kampania na marzec”.", checks: ["prompt"], where: "prompt" },
      { title: "Kreacja po polsku i pobranie", detail: ["Wybierz najlepszą kreację, popraw nagłówek po polsku i pobierz plik."], hint: "Sprawdź obietnicę: cena, termin i adres muszą być prawdziwe.", checks: [], where: "files" },
      { title: "Wgraj pliki", detail: ["Wgraj zrzut Business DNA i kreację w polach obok."], hint: "Zrzut ekranu: na Macu Cmd+Shift+4, w Windows Win+Shift+S.", checks: ["dna", "creative"], where: "files" },
      { title: "Co poprawiłeś/-aś", detail: ["Jedno, dwa zdania: co Pomelli zrobił źle i jak to poprawiłeś/-aś."], hint: "Np. „Zły kolor główny i angielski nagłówek: zmieniłem na zielony z logo i polski tekst”.", checks: ["fix"], where: "fix" },
    ],
    start: { upload: { ...EMPTY, files: [] } },
    reference,
    checks,
  };
}
