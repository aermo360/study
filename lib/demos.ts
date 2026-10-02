import "server-only";
import { serialize } from "next-mdx-remote/serialize";
import remarkGfm from "remark-gfm";
import type { Deck } from "./decks";
import rehypeUni, { type DemoSource } from "./rehype-uni";

/**
 * Dema (<CodeDemo>) z jednego slajdu. Ten sam parser i ten sam plugin co przy renderowaniu slajdu,
 * więc piaskownica dostaje dokładnie ten kod, który widać na slajdzie.
 */
export async function collectDemos(slide: string): Promise<DemoSource[]> {
  const demos: DemoSource[] = [];
  await serialize(slide, {
    mdxOptions: { remarkPlugins: [remarkGfm], rehypePlugins: [[rehypeUni, { onDemo: (d: DemoSource) => demos.push(d) }]] },
  });
  return demos;
}

/** Demo o danym `id` w prezentacji (kod startowy piaskownicy). */
export async function findDemo(deck: Deck, id: string): Promise<DemoSource | null> {
  for (const slide of deck.slides) {
    if (!slide.includes("<CodeDemo")) continue;
    const demo = (await collectDemos(slide)).find((d) => d.id === id);
    if (demo) return demo;
  }
  return null;
}
