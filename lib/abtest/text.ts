/** Drobne funkcje wspólne dla „Wyścigu wariantów” i „Detektywa z mapą cieplną” (czyste funkcje, też w przeglądarce). */

/** Polska odmiana po liczebniku: 1 osoba, 2 osoby, 5 osób, 22 osoby. */
export function plural(n: number, one: string, few: string, many: string): string {
  if (n === 1) return one;
  const d = n % 10;
  const h = n % 100;
  return d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many;
}

/** Liczba z pola odpowiedzi: „ok. 44”, „44 zł”, „3,8x”, „9 sek”, „1 234,5”. Brak liczby, minus albo dwie liczby („40-45”) = null. */
export function parseNum(s: string): number | null {
  if (/[-−–]\s*\d/.test(s)) return null;
  const found = s.match(/\d{1,3}(?:\s\d{3})+(?!\d)(?:[.,]\d+)?|\d+(?:[.,]\d+)?/g);
  if (found?.length !== 1) return null;
  return Number(found[0].replace(/\s/g, "").replace(",", "."));
}

/** „1 osoba”, „3 osoby”, „12 osób”. */
export const people = (n: number) => `${n} ${plural(n, "osoba", "osoby", "osób")}`;

/** Przebiegi bez graczy wyrzuconych przez prowadzącego (panel i rzutnik liczą tylko obecnych). */
export function withoutKicked<T extends { playerId: number }>(rows: T[], players: Array<{ id: number; kicked: boolean }>): T[] {
  const active = new Set(players.filter((p) => !p.kicked).map((p) => p.id));
  return rows.filter((r) => active.has(r.playerId));
}

export const NETWORK_ERROR = "Nie udało się połączyć z serwerem. Sprawdź internet i spróbuj jeszcze raz.";
