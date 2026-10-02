import { notFound } from "next/navigation";
import { Playground } from "@/components/playground/Playground";
import { getDeck } from "@/lib/decks";
import { findDemo } from "@/lib/demos";
import { DEMO_ID_RE } from "@/lib/srcdoc";

type Props = { params: Promise<{ deck: string; demo: string }> };

/**
 * Piaskownica z kodem startowym ze slajdu: <CodeDemo id="…"> w prezentacji `deck`.
 * Kod czytamy na serwerze z pliku MDX — nigdy z adresu.
 */
export default async function DemoPlaygroundPage({ params }: Props) {
  const { deck: slug, demo: id } = await params;
  if (!DEMO_ID_RE.test(id)) notFound();
  const deck = await getDeck(slug);
  if (!deck) notFound();
  const demo = await findDemo(deck, id);
  if (!demo) notFound();

  return (
    <Playground
      storageKey={`${slug}/${id}`}
      starter={{ html: demo.html, css: demo.css }}
      title={demo.title ?? deck.title}
      backHref={`/s/${slug}`}
    />
  );
}
