import type { DeckListItem } from "./decks";

/**
 * Czyja jest prezentacja: bez `owner` należy do właściciela aplikacji, z `owner: e-mail` do tego konta.
 * Każde konto widzi w panelu tylko swoje prezentacje (link /s/<slug> pozostaje publiczny, jak dotąd).
 */
export function canSeeDeck(deck: { owner?: string }, user: { email: string; role: "owner" | "member" }): boolean {
  return deck.owner ? deck.owner === user.email.toLowerCase() : user.role === "owner";
}

/** Tekst do porównań w wyszukiwarce: małe litery, bez polskich znaków („Ćw” znajdzie się po wpisaniu „cw”). */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/ł/g, "l")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

/** Prezentacje pasujące do zapytania: każde słowo musi wystąpić w tytule, opisie, folderze, przedmiocie albo slugu. */
export function filterDecks<T extends DeckListItem>(decks: T[], query: string): T[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return decks;
  return decks.filter((deck) => {
    const haystack = normalize([deck.title, deck.description, deck.folder, deck.course, deck.slug].filter(Boolean).join(" "));
    return words.every((w) => haystack.includes(w));
  });
}

/** Najpierw prezentacje z `order` (rosnąco), potem reszta po tytule. numeric: „Prezentacja 10” po „Prezentacja 2”. */
export function compareDecks(a: Pick<DeckListItem, "title" | "order">, b: Pick<DeckListItem, "title" | "order">): number {
  const byOrder = (a.order ?? Number.POSITIVE_INFINITY) - (b.order ?? Number.POSITIVE_INFINITY);
  if (byOrder !== 0 && !Number.isNaN(byOrder)) return byOrder;
  return a.title.localeCompare(b.title, "pl", { numeric: true });
}

export type DeckGroup<T> = { folder: string | null; decks: T[] };

/** Foldery alfabetycznie, prezentacje bez folderu na końcu. Kolejność prezentacji w folderze zostaje. */
export function groupByFolder<T extends DeckListItem>(decks: T[]): DeckGroup<T>[] {
  const folders = new Map<string, T[]>();
  const loose: T[] = [];
  for (const deck of decks) {
    if (!deck.folder) loose.push(deck);
    else folders.set(deck.folder, [...(folders.get(deck.folder) ?? []), deck]);
  }
  const groups: DeckGroup<T>[] = [...folders.entries()]
    .sort(([a], [b]) => a.localeCompare(b, "pl", { numeric: true }))
    .map(([folder, list]) => ({ folder, decks: list }));
  if (loose.length > 0) groups.push({ folder: null, decks: loose });
  return groups;
}

/** Polska odmiana po liczebniku: 1 slajd, 3 slajdy, 25 slajdów, 34 slajdy. */
function plural(n: number, one: string, few: string, many: string): string {
  const last = n % 10;
  const teens = n % 100 >= 12 && n % 100 <= 14;
  return `${n} ${n === 1 ? one : last >= 2 && last <= 4 && !teens ? few : many}`;
}

export const slidesLabel = (n: number) => plural(n, "slajd", "slajdy", "slajdów");
export const decksLabel = (n: number) => plural(n, "prezentacja", "prezentacje", "prezentacji");
