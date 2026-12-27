/**
 * Scenariusz zajęć z prezentacji: dla każdego slajdu tytuł, rodzaj i notatki prelegenta (<Notes>).
 * Czysty parser źródła MDX — strona notatek w panelu nie kompiluje slajdów.
 */

export type SlideKind = "title" | "section" | "ask" | "exercise" | "quote" | "content";

export type SlideOutline = {
  /** Numer slajdu, od 1 (taki sam jak w stopce i w adresie #N). */
  number: number;
  kind: SlideKind;
  title: string;
  /** Czas z <Exercise time="…">, jeśli jest. */
  time?: string;
  /** Akapity notatek; pusta tablica = slajd bez notatek. */
  notes: string[];
};

/** Fragment akapitu notatek: zwykły tekst, **etykieta** albo `kod`. */
export type NotePart = { kind: "text" | "strong" | "code"; text: string };

/** Dzieli akapit notatek (Markdown) na fragmenty do wyświetlenia: `kod` w odwrotnych apostrofach i **pogrubienie**. */
export function noteParts(paragraph: string): NotePart[] {
  return paragraph
    .split(/(`[^`]+`|\*\*[^*]+\*\*)/)
    .filter(Boolean)
    .map((part): NotePart => {
      if (part.length > 2 && part.startsWith("`") && part.endsWith("`")) return { kind: "code", text: part.slice(1, -1) };
      if (part.length > 4 && part.startsWith("**") && part.endsWith("**")) return { kind: "strong", text: part.slice(2, -2) };
      return { kind: "text", text: part };
    });
}

const attr = (tag: string, name: string): string | undefined => {
  const m = new RegExp(`\\b${name}=(?:"([^"]*)"|'([^']*)')`).exec(tag);
  return m ? (m[1] ?? m[2]) : undefined;
};

/** Pierwszy element slajdu, który niesie tytuł. Kolejność w źródle decyduje, który wygrywa. */
const CANDIDATES: { re: RegExp; read: (m: RegExpExecArray) => Pick<SlideOutline, "kind" | "title" | "time"> | null }[] = [
  { re: /<TitleSlide\b[^>]*>/, read: (m) => ({ kind: "title", title: attr(m[0], "subtitle") ?? attr(m[0], "title") ?? "" }) },
  { re: /<Section\b[^>]*>/, read: (m) => ({ kind: "section", title: attr(m[0], "title") ?? "" }) },
  { re: /<Ask\b[^>]*>/, read: (m) => ({ kind: "ask", title: attr(m[0], "title") ?? "" }) },
  { re: /<Exercise\b[^>]*>/, read: (m) => ({ kind: "exercise", title: attr(m[0], "title") ?? "", time: attr(m[0], "time") }) },
  { re: /<Head\b[^>]*>([\s\S]*?)<\/Head>/, read: (m) => ({ kind: "content", title: m[1].trim() }) },
  { re: /^##\s+(.+)$/m, read: (m) => ({ kind: "content", title: m[1].trim() }) },
  { re: /<Quote\b[^>]*>/, read: (m) => ({ kind: "quote", title: attr(m[0], "author") ? `Cytat: ${attr(m[0], "author")}` : "Cytat" }) },
];

export function slideOutline(source: string, number: number): SlideOutline {
  const notes = [...source.matchAll(/<Notes>([\s\S]*?)<\/Notes>/g)]
    .flatMap((m) => m[1].split(/\n\s*\n/))
    .map((p) => p.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);
  // Tytułu szukamy poza notatkami (w notatkach też bywają słowa w rodzaju „## …”).
  const body = withoutNotes(source);

  let best: { at: number; found: Pick<SlideOutline, "kind" | "title" | "time"> } | null = null;
  for (const { re, read } of CANDIDATES) {
    const m = re.exec(body);
    if (!m) continue;
    const found = read(m);
    if (found && (best === null || m.index < best.at)) best = { at: m.index, found };
  }
  const found = best?.found ?? { kind: "content" as const, title: "" };
  return { number, ...found, title: found.title || `Slajd ${number}`, notes };
}

export const deckOutline = (slides: string[]): SlideOutline[] => slides.map((source, i) => slideOutline(source, i + 1));

/** Slajd bez notatek prelegenta: tak dostaje go każdy, kto nie jest właścicielem prezentacji. */
export function withoutNotes(source: string): string {
  return source.replace(/<Notes>[\s\S]*?<\/Notes>/g, "");
}
