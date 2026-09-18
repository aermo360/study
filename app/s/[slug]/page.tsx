import type { Metadata } from "next";
import { Fragment } from "react";
import { notFound } from "next/navigation";
import { compileMDX } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import { Deck } from "@/components/slides/Deck";
import { slideComponents } from "@/components/slides/layouts";
import { getDeck } from "@/lib/decks";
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
  const [{ slug }, { uni }] = await Promise.all([params, searchParams]);
  const deck = await getDeck(slug);
  if (!deck) notFound();

  const slides = await Promise.all(
    deck.slides.map(async (source, i) => {
      const { content } = await compileMDX({
        source,
        components: slideComponents,
        options: { mdxOptions: { remarkPlugins: [remarkGfm] } },
      });
      return <Fragment key={i}>{content}</Fragment>;
    }),
  );

  return <Deck title={deck.title} slides={slides} initialUni={isUniversityCode(uni) ? uni : "wsb"} />;
}
