/**
 * Frazy Szprychy do zadania „Frazy i intencje”: dane z narzędzia (wolumen, trudność, CPC), miniatura wyników Google
 * i ukryta prawda (dopuszczalne intencje, grupa tematyczna, wartość biznesowa) do oceny. Dane wymyślone, realistyczne.
 */
import type { Intent, KeywordRow } from "./model";

export type KeywordTruth = KeywordRow & { intents: Intent[]; group: string; value: 1 | 2 | 3 };

/** Podstrony, do których można przypisać klaster. */
export const PAGES = [
  { value: "/", label: "Strona główna (/)" },
  { value: "/serwis-rowerowy-wroclaw", label: "Serwis (/serwis-rowerowy-wroclaw)" },
  { value: "/cennik", label: "Cennik (/cennik)" },
  { value: "/sklep/rowery-gravel", label: "Sklep: rowery gravel (/sklep/rowery-gravel)" },
  { value: "/sklep/akcesoria", label: "Sklep: akcesoria (/sklep/akcesoria)" },
  { value: "/kontakt", label: "Kontakt i dojazd (/kontakt)" },
  { value: "new", label: "Nowy artykuł na blogu" },
];

/** Grupa tematyczna → podstrony, które są dobrym celem dla jej fraz. */
export const GROUP_PAGES: Record<string, string[]> = {
  serwis: ["/serwis-rowerowy-wroclaw"],
  cennik: ["/cennik"],
  gravel: ["/sklep/rowery-gravel"],
  wybor: ["new"],
  zima: ["new"],
  diy: ["new"],
  akcesoria: ["/sklep/akcesoria"],
  marka: ["/", "/kontakt"],
};

export const GROUP_LABELS: Record<string, string> = {
  serwis: "Serwis we Wrocławiu",
  cennik: "Ceny serwisu",
  gravel: "Rowery gravel (sklep)",
  wybor: "Jak wybrać gravel (poradnik)",
  zima: "Rower zimą (poradnik)",
  diy: "Naprawy samemu (poradnik)",
  akcesoria: "Akcesoria (sklep)",
  marka: "Marka Szprycha",
};

const k = (keyword: string, volume: number, kd: number, cpc: number, serp: string[], intents: Intent[], group: string, value: 1 | 2 | 3): KeywordTruth => ({ keyword, volume, kd, cpc, serp, intents, group, value });

export const KEYWORDS: KeywordTruth[] = [
  k("serwis rowerowy wrocław", 1900, 38, 2.1, ["📍 Mapa: 3 serwisy w okolicy", "Rowerownia – serwis rowerowy Wrocław, cennik", "Szprycha – serwis i sklep rowerowy"], ["local", "transactional"], "serwis", 3),
  k("naprawa rowerów wrocław", 720, 30, 1.8, ["📍 Mapa: 3 warsztaty", "Naprawa rowerów od ręki – Krzyki", "Opinie: najlepszy serwis we Wrocławiu (forum)"], ["local", "transactional"], "serwis", 3),
  k("serwis rowerowy krzyki", 90, 8, 1.2, ["📍 Mapa: 2 serwisy na Krzykach", "Szprycha – Powstańców Śląskich 95"], ["local"], "serwis", 3),
  k("serwis rowerów elektrycznych wrocław", 260, 22, 2.6, ["📍 Mapa: autoryzowane serwisy e-bike", "Serwis e-bike Bosch i Shimano Steps – Wrocław"], ["local", "transactional"], "serwis", 3),
  k("serwis rowerowy w pobliżu", 2400, 45, 1.9, ["📍 Mapa: serwisy w pobliżu (zależnie od lokalizacji)", "Godziny otwarcia, trasa, telefon"], ["local"], "serwis", 3),
  k("centrowanie koła rowerowego wrocław", 110, 5, 1.3, ["📍 Mapa: 3 serwisy", "Centrowanie kół – cena i termin"], ["local", "transactional"], "serwis", 3),
  k("przegląd roweru cena", 880, 18, 1.4, ["Cennik przeglądu: 79–249 zł (porównanie serwisów)", "Co obejmuje przegląd roweru? Cena 2026"], ["commercial", "transactional"], "cennik", 3),
  k("ile kosztuje serwis roweru", 590, 15, 1.1, ["Ceny serwisu rowerowego 2026 – zestawienie", "Ludzie pytają też: czy przegląd się opłaca?"], ["commercial", "info"], "cennik", 2),
  k("cennik serwisu rowerowego", 320, 12, 1.3, ["Cennik – Rowerownia Wrocław", "Cennik usług serwisowych (PDF)"], ["commercial", "transactional"], "cennik", 3),
  k("wymiana łańcucha rowerowego cena", 320, 10, 1.0, ["Wymiana łańcucha: robocizna 30–50 zł", "Cennik serwisów – porównanie"], ["commercial", "transactional"], "cennik", 3),
  k("rower gravel", 9900, 72, 0.9, ["🛒 Zakupy: rowery gravel od 2999 zł", "Decathlon, Kross, Canyon – kategorie sklepów", "Wikipedia: rower gravelowy"], ["commercial", "transactional"], "gravel", 2),
  k("rower gravel sklep wrocław", 170, 20, 1.1, ["📍 Mapa: sklepy rowerowe", "Rowery gravel – sklep stacjonarny Wrocław"], ["transactional", "local"], "gravel", 3),
  k("kross esker 4.0", 1300, 35, 0.7, ["🛒 Zakupy: Kross Esker 4.0 – ceny w sklepach", "Kross – strona producenta"], ["transactional", "commercial"], "gravel", 2),
  k("rower gravel czy szosowy", 1600, 28, 0.6, ["Gravel czy szosa? Porównanie (poradnik)", "▶ Wideo: gravel vs szosa", "Forum: co wybrać na start?"], ["commercial", "info"], "wybor", 2),
  k("jaki rower gravel do 5000 zł", 880, 33, 0.8, ["Ranking: 7 gravelów do 5000 zł", "Poradnik: na co zwrócić uwagę"], ["commercial"], "wybor", 2),
  k("rower gravel ranking", 1000, 40, 0.8, ["Ranking rowerów gravel 2026", "Test 10 modeli – porównanie"], ["commercial"], "wybor", 2),
  k("rower elektryczny gravel", 720, 38, 1.0, ["Elektryczne gravele – przegląd modeli", "🛒 Zakupy: e-gravel od 9999 zł"], ["commercial", "transactional"], "wybor", 2),
  k("jak przygotować rower na zimę", 1300, 14, 0.3, ["Poradnik: rower na zimę w 7 krokach", "▶ Wideo: konserwacja przed zimą", "Ludzie pytają też: jak przechowywać rower zimą?"], ["info"], "zima", 3),
  k("przechowywanie roweru zimą", 880, 12, 0.3, ["Gdzie trzymać rower zimą? Piwnica czy balkon", "🛒 Wieszaki na rower (zakupy)"], ["info"], "zima", 1),
  k("czy można jeździć rowerem zimą", 590, 10, 0.2, ["Jazda zimą – porady i bezpieczeństwo", "Forum: kto jeździ zimą?"], ["info"], "zima", 1),
  k("smarowanie łańcucha zimą", 210, 6, 0.3, ["Jaki smar na zimę? Poradnik", "▶ Wideo: smarowanie łańcucha"], ["info"], "zima", 1),
  k("jak wymienić dętkę w rowerze", 2900, 20, 0.2, ["▶ Wideo: wymiana dętki w 5 minut", "Poradnik krok po kroku ze zdjęciami"], ["info"], "diy", 1),
  k("jak załatać dętkę", 1900, 15, 0.2, ["▶ Wideo: łatanie dętki", "Zestaw naprawczy – jak użyć"], ["info"], "diy", 1),
  k("jak wyregulować przerzutkę", 3600, 22, 0.2, ["▶ Wideo: regulacja przerzutki tylnej", "Poradnik: śruby H i L"], ["info"], "diy", 1),
  k("dętka czy bezdętkowe", 480, 18, 0.4, ["Tubeless czy dętka? Zalety i wady", "Forum: przejście na bezdętkowe"], ["info", "commercial"], "diy", 1),
  k("lampka rowerowa ładowana usb", 2400, 42, 0.6, ["🛒 Zakupy: lampki USB od 49 zł", "Ranking lampek rowerowych"], ["transactional", "commercial"], "akcesoria", 2),
  k("kask rowerowy damski", 1600, 48, 0.7, ["🛒 Zakupy: kaski damskie", "Kategorie sklepów: kaski"], ["transactional"], "akcesoria", 2),
  k("błotniki do roweru gravel", 390, 16, 0.5, ["🛒 Zakupy: błotniki gravel", "Jakie błotniki pasują do gravela?"], ["transactional", "commercial"], "akcesoria", 2),
  k("szprycha wrocław", 210, 2, 0.2, ["Szprycha – serwis i sklep rowerowy (strona)", "📍 Profil firmy: opinie 4,8"], ["navigational"], "marka", 3),
  k("szprycha serwis godziny otwarcia", 70, 1, 0.1, ["📍 Profil firmy: otwarte do 18:00", "Szprycha – kontakt i dojazd"], ["navigational", "local"], "marka", 3),
];

/** Dane widoczne dla ucznia (bez prawdy). */
export const KEYWORD_ROWS: KeywordRow[] = KEYWORDS.map(({ keyword, volume, kd, cpc, serp }) => ({ keyword, volume, kd, cpc, serp }));
