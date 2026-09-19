import { connection } from "next/server";
import type { CSSProperties } from "react";
import { DeckOpener } from "@/components/panel/DeckOpener";
import { Empty, PageTitle } from "@/components/panel/ui";
import { coursesByUniversity } from "@/lib/data";
import { listDecks } from "@/lib/decks";

export const metadata = { title: "Prezentacje · Study" };

export default async function DecksPage() {
  await connection();
  const [decks, courses] = await Promise.all([listDecks(), coursesByUniversity()]);
  return (
    <>
      <PageTitle eyebrow="Biblioteka" sub="Jedna treść, trzy skórki. Kliknij uczelnię i wybierz przedmiot — jego nazwa pojawi się na slajdzie tytułowym i w stopce.">
        Prezentacje
      </PageTitle>
      {decks.length === 0 && <Empty>Brak prezentacji w content/decks.</Empty>}
      <ul className="grid gap-4 sm:grid-cols-2">
        {decks.map((deck, i) => (
          <li key={deck.slug} className="card rise flex flex-col p-5" style={{ "--i": i + 1 } as CSSProperties}>
            <div className="mb-1 flex items-start justify-between gap-2">
              <div className="font-display text-xl leading-snug">{deck.title}</div>
              {deck.status === "draft" && (
                <span className="shrink-0 rounded-full bg-amber-soft px-2 py-0.5 text-[0.7rem] font-semibold">szkic</span>
              )}
            </div>
            <div className="mb-4 text-xs text-muted">
              {deck.course ?? deck.slug}
              {deck.description && ` · ${deck.description}`}
            </div>
            <DeckOpener slug={deck.slug} courses={courses} />
          </li>
        ))}
      </ul>
    </>
  );
}
