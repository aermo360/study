"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { decksLabel, filterDecks, groupByFolder, slidesLabel } from "@/lib/deck-library";
import type { DeckListItem } from "@/lib/decks";
import { DeckOpener } from "./DeckOpener";
import { Empty } from "./ui";

type Courses = Record<string, { id: number; name: string }[]>;

function DeckCard({ deck, courses, i }: { deck: DeckListItem; courses: Courses; i: number }) {
  const allNotes = deck.notesCount === deck.slideCount;
  return (
    <li className="card rise flex flex-col p-5" style={{ "--i": i + 1 } as CSSProperties}>
      <div className="mb-1 flex items-start justify-between gap-2">
        <div className="font-display text-xl leading-snug">{deck.title}</div>
        {deck.status === "draft" && <span className="shrink-0 rounded-full bg-amber-soft px-2 py-0.5 text-[0.7rem] font-semibold">szkic</span>}
      </div>
      {deck.description && <div className="mb-2 text-xs text-muted">{deck.description}</div>}
      <div className="num mb-4 text-xs text-muted">
        {slidesLabel(deck.slideCount)} · notatki do {allNotes ? "każdego slajdu" : `${deck.notesCount} z ${deck.slideCount}`}
      </div>
      <DeckOpener slug={deck.slug} courses={courses}>
        <Link href={`/panel/decks/${deck.slug}/notes`} className="btn btn-ghost btn-sm ml-auto">
          Notatki
        </Link>
      </DeckOpener>
    </li>
  );
}

/** Biblioteka prezentacji: wyszukiwarka nad listą, prezentacje pogrupowane w foldery (frontmatter `folder`). */
export function DeckLibrary({ decks, courses }: { decks: DeckListItem[]; courses: Courses }) {
  const [query, setQuery] = useState("");
  const [closed, setClosed] = useState<ReadonlySet<string>>(new Set());
  const searching = query.trim() !== "";
  const found = filterDecks(decks, query);
  const groups = groupByFolder(found);

  const toggle = (folder: string) => {
    const next = new Set(closed);
    if (!next.delete(folder)) next.add(folder);
    setClosed(next);
  };

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <input
          type="search"
          className="input max-w-md"
          placeholder="Szukaj prezentacji: tytuł, temat, folder"
          aria-label="Szukaj prezentacji"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <span className="text-xs text-muted" role="status">
          {searching ? `Znaleziono: ${found.length} z ${decks.length}` : decksLabel(decks.length)}
        </span>
      </div>

      {found.length === 0 && <Empty>Żadna prezentacja nie pasuje do „{query.trim()}”.</Empty>}

      {groups.map(({ folder, decks: list }) => {
        // Podczas wyszukiwania foldery są zawsze rozwinięte: wynik ma być widać od razu.
        const open = folder === null || searching || !closed.has(folder);
        return (
          <section key={folder ?? ""} className="mb-8">
            {folder !== null ? (
              <button
                type="button"
                className="mb-3 flex w-full items-center gap-3 rounded-xl border border-line bg-canvas px-4 py-3 text-left hover:border-line-strong"
                aria-expanded={open}
                onClick={() => toggle(folder)}
              >
                <span aria-hidden className={`text-muted transition-transform ${open ? "rotate-90" : ""}`}>
                  ▸
                </span>
                <span className="font-display text-lg">{folder}</span>
                <span className="num ml-auto text-xs text-muted">{decksLabel(list.length)}</span>
              </button>
            ) : (
              groups.length > 1 && <h2 className="eyebrow mb-3">Bez folderu</h2>
            )}
            {open && (
              <ul className="grid gap-4 sm:grid-cols-2">
                {list.map((deck, i) => (
                  <DeckCard key={deck.slug} deck={deck} courses={courses} i={i} />
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </>
  );
}
