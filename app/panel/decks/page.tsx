import Link from "next/link";
import type { CSSProperties } from "react";
import { Empty, PageTitle, UniBadge } from "@/components/panel/ui";
import { listDecks } from "@/lib/decks";
import { UNIVERSITY_CODES } from "@/lib/universities";

export const metadata = { title: "Prezentacje · Study" };

export default async function DecksPage() {
  const decks = await listDecks();
  return (
    <>
      <PageTitle eyebrow="Biblioteka" sub="Jedna treść, trzy skórki. W prezentacji: ←/→ slajdy, T skórka, P notatki, F pełny ekran.">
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
            <div className="mt-auto flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted">Otwórz:</span>
              {UNIVERSITY_CODES.map((code) => (
                <Link
                  key={code}
                  href={`/s/${deck.slug}?uni=${code}`}
                  target="_blank"
                  className="transition-transform hover:-translate-y-0.5"
                  title={`Otwórz w skórce ${code.toUpperCase()}`}
                >
                  <UniBadge code={code} size="md" />
                </Link>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
