"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { deckUrl } from "@/lib/deck-url";
import { UNIVERSITY_CODES, type UniversityCode } from "@/lib/universities";
import { UniBadge } from "./ui";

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
          <li>
            <Link href={deckUrl(slug, open)} target="_blank" className="flex justify-between px-3 py-2 hover:bg-paper-3">
              <span className="text-muted">Bez przedmiotu (tytuł prezentacji)</span>
              <span aria-hidden>↗</span>
            </Link>
          </li>
          {courses[open].map((c) => (
            <li key={c.id}>
              <Link href={deckUrl(slug, open, c.id)} target="_blank" className="flex justify-between gap-3 px-3 py-2 hover:bg-paper-3">
                <span className="font-medium">{c.name}</span>
                <span aria-hidden>↗</span>
              </Link>
            </li>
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
