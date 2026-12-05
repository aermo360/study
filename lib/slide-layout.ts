/**
 * Rozpoznaje layout slajdu po pierwszym elemencie źródła MDX i liczy dane stopki.
 * Klasy sekcji odpowiadają app/uni-slides.css (projekt Claude Design).
 */

export type SlideLayout = "title" | "section" | "topic" | "quote" | "ask" | "image" | "content";

export type SlideFrame = {
  layout: SlideLayout;
  /** Klasy <section> poza bazowym .uni-slide. */
  className: string;
  /** Czy treść owinąć w .uni-slide__body (slajdy treści). */
  wrapBody: boolean;
  footer: boolean;
  progress: boolean;
};

// Przed layoutem mogą stać białe znaki, komentarze MDX i notatki prelegenta.
const LEADING = /^(?:\s|\{\/\*[\s\S]*?\*\/\}|<Notes>[\s\S]*?<\/Notes>)*<(TitleSlide|Section|Topic|Quote|Ask|FullImage)\b/;

const FRAMES: Record<SlideLayout, Omit<SlideFrame, "layout">> = {
  title: { className: "uni-title", wrapBody: false, footer: false, progress: false },
  section: { className: "uni-section", wrapBody: false, footer: true, progress: true },
  topic: { className: "uni-topic", wrapBody: false, footer: true, progress: true },
  quote: { className: "uni-quote", wrapBody: false, footer: true, progress: true },
  ask: { className: "uni-ask", wrapBody: false, footer: true, progress: true },
  image: { className: "uni-slide--image uni-slide--plain", wrapBody: false, footer: true, progress: false },
  content: { className: "", wrapBody: true, footer: true, progress: true },
};

const BY_COMPONENT: Record<string, SlideLayout> = {
  TitleSlide: "title",
  Section: "section",
  Topic: "topic",
  Quote: "quote",
  Ask: "ask",
  FullImage: "image",
};

export function slideFrame(source: string): SlideFrame {
  const match = LEADING.exec(source);
  const layout = match ? BY_COMPONENT[match[1]] : "content";
  return { layout, ...FRAMES[layout] };
}

export type ProgressState = { segments: ("done" | "current" | "todo")[] };

/**
 * Pasek postępu: część wstępna + jedna część na każdą sekcję (slajd <Section>).
 * Slajdy przed pierwszą sekcją należą do części wstępnej.
 */
export function progressFor(layouts: SlideLayout[], index: number): ProgressState {
  const sectionCount = layouts.filter((l) => l === "section").length;
  const total = sectionCount + 1;
  const current = layouts.slice(0, index + 1).filter((l) => l === "section").length;
  return {
    segments: Array.from({ length: total }, (_, i) => (i < current ? "done" : i === current ? "current" : "todo")),
  };
}

export const pageLabel = (index: number, count: number) => ({
  current: String(index + 1).padStart(2, "0"),
  total: String(count).padStart(2, "0"),
});
