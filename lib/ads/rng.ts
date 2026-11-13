/** Deterministyczna losowość symulacji: ten sam scenariusz + gracz + konfiguracja = te same wyniki. */

/** FNV-1a z części (liczb i napisów) → 32-bitowe ziarno. */
export function hashSeed(...parts: (string | number)[]): number {
  let h = 0x811c9dc5;
  for (const part of parts) {
    const s = String(part);
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    h ^= 0x7c;
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Generator mulberry32: zwraca funkcję dającą liczby z [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Mnożnik szumu z przedziału [1 − spread, 1 + spread]. */
export function noise(rand: () => number, spread: number): number {
  return 1 + (rand() * 2 - 1) * spread;
}
