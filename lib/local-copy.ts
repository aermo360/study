/**
 * Kopia niezapisanego szkicu w localStorage. Zna rewizję serwera i kartę, która ją zapisała, więc druga karta
 * nie kasuje cudzych niezapisanych zmian, a stara kopia nie nadpisuje nowszej wersji z serwera.
 */
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type Copy = { v: 2; rev: number; tab: string; draft: unknown };

const parse = (raw: string | null): Copy | { v: 1; draft: unknown } | null => {
  if (!raw) return null;
  try {
    const x = JSON.parse(raw) as Copy;
    return x && x.v === 2 && "draft" in x ? x : { v: 1, draft: x };
  } catch {
    return null;
  }
};

export function saveCopy(store: Store, key: string, tab: string, rev: number, draft: unknown): void {
  store.setItem(key, JSON.stringify({ v: 2, rev, tab, draft } satisfies Copy));
}

/** Kasuje kopię tylko tej karty (albo starego formatu, bez właściciela). */
export function dropCopy(store: Store, key: string, tab: string): void {
  const c = parse(store.getItem(key));
  if (!c || c.v === 1 || c.tab === tab) store.removeItem(key);
}

/** Szkic do przywrócenia przy otwarciu albo null. Kopia do starszej rewizji przepada: serwer ma nowszą wersję. */
export function copyFor(store: Store, key: string, rev: number): unknown | null {
  const c = parse(store.getItem(key));
  if (!c) return null;
  if (c.v === 2 && c.rev !== rev) {
    store.removeItem(key);
    return null;
  }
  return c.draft;
}
