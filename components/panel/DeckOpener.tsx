"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { deckUrl } from "@/lib/deck-url";
import { UNIVERSITY_CODES, type UniversityCode } from "@/lib/universities";
import { UniBadge } from "./ui";

/** Wiersz listy: otwarcie prezentacji i obok wersja do zapisu jako PDF (okno druku → „Zapisz jako PDF”). */
function DeckRow({ slug, uni, courseId, children }: { slug: string; uni: UniversityCode; courseId: number | null; children: ReactNode }) {
  return (
    <li className="flex items-stretch">
      <Link href={deckUrl(slug, uni, courseId)} target="_blank" className="flex flex-1 justify-between gap-3 px-3 py-2 hover:bg-paper-3">
        {children}
        <span aria-hidden>↗</span>
      </Link>
      <Link
        href={deckUrl(slug, uni, courseId, { print: true })}
        target="_blank"
        title="Otwiera prezentację z oknem druku: wybierz „Zapisz jako PDF”"
        className="flex items-center border-l border-line px-3 text-xs font-semibold text-ink-2 hover:bg-paper-3 hover:text-ink"
      >
        PDF
      </Link>
    </li>
  );
}

/** Otwieranie prezentacji: uczelnia → przedmiot (ta sama prezentacja na różnych zajęciach). `children` = dodatkowe przyciski w tym samym rzędzie. */
export function DeckOpener({
  slug,
  courses,
  children,
}: {
  slug: string;
  courses: Record<string, { id: number; name: string }[]>;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState<UniversityCode | null>(null);
  return (
    <div className="mt-auto">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted">Otwórz:</span>
        {UNIVERSITY_CODES.map((code) => (
          <button
            key={code}
            type="button"
            aria-expanded={open === code}
            onClick={() => setOpen(open === code ? null : code)}
            className={`rounded-md transition-transform hover:-translate-y-0.5 ${open === code ? "ring-2 ring-ink ring-offset-2 ring-offset-paper" : ""}`}
            title={`Wybierz przedmiot (${code.toUpperCase()})`}
          >
            <UniBadge code={code} size="md" />
          </button>
        ))}
        {children}
      </div>
      {open && (
        <ul className="mt-3 divide-y divide-line rounded-xl border border-line text-sm">
          <DeckRow slug={slug} uni={open} courseId={null}>
            <span className="text-muted">Bez przedmiotu (tytuł prezentacji)</span>
          </DeckRow>
          {courses[open].map((c) => (
            <DeckRow key={c.id} slug={slug} uni={open} courseId={c.id}>
              <span className="font-medium">{c.name}</span>
            </DeckRow>
          ))}
          {courses[open].length === 0 && (
            <li className="px-3 py-2 text-xs text-muted">
              Brak przedmiotów tej uczelni.{" "}
              <Link href="/panel/courses" className="link">
                Dodaj przedmiot
              </Link>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
