import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { compileMDX } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import { Deck, type DeckSlide } from "@/components/slides/Deck";
import { SlideFooter } from "@/components/slides/SlideFooter";
import { slideComponents } from "@/components/slides/layouts";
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
  const [{ slug }, { uni, theme, view }] = await Promise.all([params, searchParams]);
  const deck = await getDeck(slug);
  if (!deck) notFound();

  const frames = deck.slides.map(slideFrame);
  const layouts = frames.map((f) => f.layout);
  const count = deck.slides.length;

  const slides: DeckSlide[] = await Promise.all(
    deck.slides.map(async (source, i) => {
      const frame = frames[i];
      const { content } = await compileMDX({
        source,
        components: slideComponents,
        options: { mdxOptions: { remarkPlugins: [remarkGfm], rehypePlugins: [rehypeUni] } },
      });
      return {
        className: frame.className,
        content: (
          <>
            {frame.wrapBody ? <div className="uni-slide__body">{content}</div> : content}
            {frame.footer && (
              <SlideFooter
                title={deck.footer ?? deck.title}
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
      initialUni={isUniversityCode(uni) ? uni : "wsb"}
      initialTheme={theme === "dark" ? "dark" : "light"}
      view={view === "presenter" ? "presenter" : "audience"}
    />
  );
}
