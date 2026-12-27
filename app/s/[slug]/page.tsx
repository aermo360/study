import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { compileMDX } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import { Deck, type DeckSlide } from "@/components/slides/Deck";
import { SlideFooter } from "@/components/slides/SlideFooter";
import { TitleSlide, slideComponents } from "@/components/slides/layouts";
import { CodeDemo } from "@/components/slides/web";
import { SealedQuiz } from "@/components/slides/SealedQuiz";
import { currentUser } from "@/lib/auth-guard";
import { courseName } from "@/lib/data";
import { canSeeDeck } from "@/lib/deck-library";
import { withoutNotes } from "@/lib/deck-notes";
import { getDeck } from "@/lib/decks";
import rehypeUni from "@/lib/rehype-uni";
import { pageLabel, progressFor, slideFrame } from "@/lib/slide-layout";
import { isUniversityCode } from "@/lib/universities";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const deck = await getDeck((await params).slug);
  return { title: deck?.title ?? "Prezentacja" };
}

export default async function DeckPage({ params, searchParams }: Props) {
  const [{ slug }, { uni, theme, view, course, print }] = await Promise.all([params, searchParams]);
  const deck = await getDeck(slug);
  if (!deck) notFound();

  // Notatki i klucz quizów dostaje tylko prowadzący, do którego należy prezentacja. Student nie ma ich nawet w kodzie strony.
  const user = await currentUser();
  const lecturer = !!user && canSeeDeck(deck, user);

  // Ta sama prezentacja na różnych przedmiotach: ?course=<id> podmienia tytuł na slajdzie tytułowym i w stopce.
  const courseId = typeof course === "string" && /^\d+$/.test(course) ? Number(course) : null;
  const courseTitle = courseId ? await courseName(courseId) : null;
  const components = {
    ...slideComponents,
    // Demo zna swoją prezentację, żeby link „Otwórz w piaskownicy” trafił do właściwego kodu.
    CodeDemo: (p: Parameters<typeof CodeDemo>[0]) => <CodeDemo {...p} deck={slug} />,
    ...(lecturer ? {} : { Quiz: SealedQuiz }),
    ...(courseTitle ? { TitleSlide: (p: Parameters<typeof TitleSlide>[0]) => <TitleSlide {...p} title={courseTitle} /> } : {}),
  };

  const frames = deck.slides.map(slideFrame);
  const layouts = frames.map((f) => f.layout);
  const count = deck.slides.length;

  const slides: DeckSlide[] = await Promise.all(
    deck.slides.map(async (source, i) => {
      const frame = frames[i];
      const { content } = await compileMDX({
        source: lecturer ? source : withoutNotes(source),
        components,
        options: { mdxOptions: { remarkPlugins: [remarkGfm], rehypePlugins: [rehypeUni] } },
      });
      return {
        className: frame.className,
        content: (
          <>
            {frame.wrapBody ? <div className="uni-slide__body">{content}</div> : content}
            {frame.footer && (
              <SlideFooter
                title={courseTitle ?? deck.footer ?? deck.title}
                page={pageLabel(i, count)}
                progress={frame.progress ? progressFor(layouts, i) : undefined}
              />
            )}
          </>
        ),
      };
    }),
  );

  return (
    <Deck
      slides={slides}
      initialUni={isUniversityCode(uni) ? uni : isUniversityCode(deck.uni) ? deck.uni : "wsb"}
      initialTheme={theme === "dark" ? "dark" : "light"}
      view={view === "presenter" ? "presenter" : "audience"}
      notesAccess={lecturer ? "yes" : user ? "other" : "login"}
      autoPrint={print === "1"}
    />
  );
}
