import fs from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import { compareDecks } from "./deck-library";

const DECKS_DIR = path.join(process.cwd(), "content", "decks");
const SLUG_RE = /^[a-z0-9-]+$/;

export type DeckMeta = {
  slug: string;
  title: string;
  course?: string;
  description?: string;
  /** Tekst w stopce slajdów (domyślnie tytuł). */
  footer?: string;
  /** "draft" dla szkiców z importu, które nie przeszły jeszcze redakcji. */
  status?: string;
  /** Folder w bibliotece prezentacji (panel grupuje prezentacje o tym samym folderze). */
  folder?: string;
  /** Miejsce w folderze (frontmatter `order`), np. kolejność zajęć w semestrze. */
  order?: number;
  /** E-mail konta, do którego należy prezentacja (frontmatter `owner`). Brak = prezentacja właściciela aplikacji. */
  owner?: string;
  /** Domyślna skórka uczelni (frontmatter `uni`, np. "uo"), gdy adres nie ma `?uni=`. */
  uni?: string;
};

/** Pozycja na liście prezentacji: metadane plus liczba slajdów i slajdów z notatkami prelegenta. */
export type DeckListItem = DeckMeta & { slideCount: number; notesCount: number };

export type Deck = DeckMeta & { slides: string[] };

/** Slides are separated by a line containing only `---` (ignored inside ``` / ~~~ code fences). */
export function splitSlides(body: string): string[] {
  const slides: string[] = [];
  let current: string[] = [];
  let fence: string | null = null;
  for (const line of body.split("\n")) {
    const marker = /^\s*(`{3,}|~{3,})/.exec(line)?.[1];
    if (marker) {
      if (fence === null) fence = marker[0];
      else if (marker[0] === fence) fence = null;
    }
    if (fence === null && /^\s*---\s*$/.test(line)) {
      slides.push(current.join("\n"));
      current = [];
    } else {
      current.push(line);
    }
  }
  slides.push(current.join("\n"));
  return slides.map((s) => s.trim()).filter(Boolean);
}

export async function listDecks(): Promise<DeckListItem[]> {
  const files = await fs.readdir(DECKS_DIR).catch(() => []);
  const decks = await Promise.all(
    files.filter((f) => f.endsWith(".mdx")).map((f) => getDeck(f.replace(/\.mdx$/, ""))),
  );
  return decks
    .filter((d): d is Deck => d !== null)
    .map(({ slug, title, course, description, status, folder, order, owner, slides }) => ({
      slug,
      title,
      course,
      description,
      status,
      folder,
      order,
      owner,
      slideCount: slides.length,
      notesCount: slides.filter((slide) => slide.includes("<Notes>")).length,
    }))
    .sort(compareDecks);
}

export async function getDeck(slug: string): Promise<Deck | null> {
  if (!SLUG_RE.test(slug)) return null;
  let raw: string;
  try {
    raw = await fs.readFile(path.join(DECKS_DIR, `${slug}.mdx`), "utf8");
  } catch {
    return null;
  }
  const { data, content } = matter(raw);
  return {
    slug,
    title: typeof data.title === "string" ? data.title : slug,
    course: typeof data.course === "string" ? data.course : undefined,
    description: typeof data.description === "string" ? data.description : undefined,
    status: typeof data.status === "string" ? data.status : undefined,
    footer: typeof data.footer === "string" ? data.footer : undefined,
    folder: typeof data.folder === "string" && data.folder.trim() ? data.folder.trim() : undefined,
    order: typeof data.order === "number" && Number.isFinite(data.order) ? data.order : undefined,
    owner: typeof data.owner === "string" && data.owner.trim() ? data.owner.trim().toLowerCase() : undefined,
    uni: typeof data.uni === "string" && data.uni.trim() ? data.uni.trim() : undefined,
    slides: splitSlides(content),
  };
}
