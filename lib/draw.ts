/**
 * Losowacz: dzieli listę osób (lub dowolnych pozycji) na losowe grupy.
 * Czyste funkcje; źródło losowości wstrzykiwane, żeby testy były deterministyczne.
 */

/** Zwraca liczbę z przedziału [0, 1). */
export type Rng = () => number;

/** Losowość kryptograficzna (uczciwe tasowanie bez wzorców Math.random). */
export const cryptoRng: Rng = () => {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] / 2 ** 32;
};

/**
 * Lista z wklejonego tekstu: jedna pozycja na linię (albo po przecinkach/średnikach, gdy wklejono jedną linię).
 * Usuwa numerację w stylu „1.”, „2)”, „3 -”, zamienia tabulatory z arkusza na spacje, pomija puste wiersze.
 */
export function parseList(text: string): string[] {
  const lines = text.split(/\r?\n/);
  const nonEmpty = lines.filter((l) => l.trim() !== "");
  const parts = nonEmpty.length === 1 ? nonEmpty[0].split(/[;,]/) : nonEmpty;
  return parts
    .map((p) =>
      p
        .replace(/\t+/g, " ")
        .replace(/^\s*\d{1,3}\s*[.)\-–]\s+/, "")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter((p) => p !== "");
}

/** Fisher–Yates; nie zmienia wejścia. */
export function shuffle<T>(items: readonly T[], rng: Rng = cryptoRng): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export type DrawMode =
  | { kind: "groups"; count: number }
  /** `remainder`: „spread” dokłada nadmiarowe osoby do grup (3,3,4), „extra” tworzy z nich mniejszą grupę (3,3,3,1). */
  | { kind: "size"; size: number; remainder: "spread" | "extra" };

/** Rozmiary grup dla `total` osób, od największej. Pusta lista, gdy nie ma kogo dzielić. */
export function groupSizes(total: number, mode: DrawMode): number[] {
  if (total <= 0) return [];
  let count: number;
  if (mode.kind === "groups") {
    count = Math.min(Math.max(1, Math.floor(mode.count)), total);
  } else {
    const size = Math.max(1, Math.floor(mode.size));
    if (mode.remainder === "extra") {
      const full = Math.floor(total / size);
      const rest = total % size;
      return [...Array<number>(full).fill(size), ...(rest > 0 ? [rest] : [])];
    }
    count = Math.max(1, Math.floor(total / size));
  }
  const base = Math.floor(total / count);
  const extra = total % count;
  return Array.from({ length: count }, (_, i) => base + (i < extra ? 1 : 0));
}

/** Tasuje i kroi na grupy o rozmiarach z `groupSizes`. */
export function drawGroups<T>(items: readonly T[], mode: DrawMode, rng: Rng = cryptoRng): T[][] {
  const shuffled = shuffle(items, rng);
  const groups: T[][] = [];
  let at = 0;
  for (const size of groupSizes(shuffled.length, mode)) {
    groups.push(shuffled.slice(at, at + size));
    at += size;
  }
  return groups;
}

/** Wynik jako zwykły tekst do schowka (np. na Teams albo do Moodle). */
export function groupsAsText(groups: readonly (readonly string[])[], label = "Grupa"): string {
  return groups.map((g, i) => `${label} ${i + 1} (${g.length})\n${g.map((p) => `- ${p}`).join("\n")}`).join("\n\n");
}
