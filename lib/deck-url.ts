/** Adres prezentacji w skórce uczelni, opcjonalnie z przedmiotem (nazwa na slajdzie tytułowym i w stopce). */
export function deckUrl(slug: string, uni: string, courseId?: number | null): string {
  const params = new URLSearchParams({ uni });
  if (courseId) params.set("course", String(courseId));
  return `/s/${slug}?${params}`;
}
