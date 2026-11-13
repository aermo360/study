/** Formatowanie liczb i kwot po polsku (spacja nierozdzielająca jako separator tysięcy). */

const intFmt = new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 0 });
const decFmt = new Intl.NumberFormat("pl-PL", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function num(n: number): string {
  return intFmt.format(Math.round(n));
}

export function zl(n: number): string {
  return `${decFmt.format(n)} zł`;
}

export function pct(fraction: number, digits = 2): string {
  return `${new Intl.NumberFormat("pl-PL", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(fraction * 100)}%`;
}

export function dec(n: number, digits = 2): string {
  return new Intl.NumberFormat("pl-PL", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
}

/** Skrót dużych liczb: 1,2 mln, 340 tys. */
export function short(n: number): string {
  if (n >= 1_000_000) return `${dec(n / 1_000_000, 1)} mln`;
  if (n >= 10_000) return `${num(n / 1000)} tys.`;
  return num(n);
}

const MONTHS = ["sty", "lut", "mar", "kwi", "maj", "cze", "lip", "sie", "wrz", "paź", "lis", "gru"];

/** „24 lis 2026” z daty YYYY-MM-DD. */
export function day(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}
