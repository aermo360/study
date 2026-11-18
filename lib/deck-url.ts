/** Adres prezentacji w skórce uczelni, opcjonalnie z przedmiotem (nazwa na slajdzie tytułowym i w stopce). */
export function deckUrl(slug: string, uni: string, courseId?: number | null, opts: { print?: boolean } = {}): string {
  const params = new URLSearchParams({ uni });
  if (courseId) params.set("course", String(courseId));
  // Wersja do zapisu jako PDF: prezentacja sama otwiera okno druku (components/slides/Deck.tsx).
  if (opts.print) params.set("print", "1");
  return `/s/${slug}?${params}`;
}
