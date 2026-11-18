import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageTitle } from "@/components/panel/ui";
import { deckOutline, noteParts, type SlideKind } from "@/lib/deck-notes";
import { canSeeDeck, slidesLabel } from "@/lib/deck-library";
import { requireUser } from "@/lib/auth-guard";
import { getDeck } from "@/lib/decks";

type Props = { params: Promise<{ slug: string }> };

const KIND_LABEL: Partial<Record<SlideKind, string>> = {
  title: "Tytuł",
  section: "Sekcja",
  ask: "Pytanie do sali",
  exercise: "Ćwiczenie",
  quote: "Cytat",
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const deck = await getDeck((await params).slug);
  return { title: deck ? `Notatki: ${deck.title} · Study` : "Notatki · Study" };
}

/** Notatki prelegenta jako scenariusz: slajd po slajdzie, do czytania przed zajęciami i do druku (Ctrl+P). */
export default async function DeckNotesPage({ params }: Props) {
  const { slug } = await params;
  const user = await requireUser();
  const deck = await getDeck(slug);
  if (!deck || !canSeeDeck(deck, user)) notFound();
  const slides = deckOutline(deck.slides);
  const withNotes = slides.filter((s) => s.notes.length > 0).length;

  return (
    <>
      <PageTitle
        eyebrow={
          <Link href="/panel/decks" className="link print:hidden">
            ← Prezentacje
          </Link>
        }
        sub={`${slidesLabel(slides.length)} · notatki do ${withNotes === slides.length ? "każdego slajdu" : `${withNotes} z ${slides.length}`}. Te same notatki widać w oknie prelegenta (klawisz P w prezentacji).`}
        actions={
          <Link href={`/s/${deck.slug}`} target="_blank" className="btn btn-primary print:hidden">
            Otwórz prezentację ↗
          </Link>
        }
      >
        {deck.title}
      </PageTitle>

      <ol className="space-y-3">
        {slides.map((slide) => {
          const label = KIND_LABEL[slide.kind];
          const section = slide.kind === "section";
          return (
            <li
              key={slide.number}
              className={`card flex break-inside-avoid gap-4 p-4 sm:p-5 ${section ? "mt-8 border-line-strong bg-canvas" : ""}`}
            >
              <Link
                href={`/s/${deck.slug}#${slide.number}`}
                target="_blank"
                className="num font-display shrink-0 text-lg text-accent hover:underline"
                title={`Otwórz prezentację na slajdzie ${slide.number}`}
              >
                {String(slide.number).padStart(2, "0")}
              </Link>
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h2 className={`font-display leading-snug ${section ? "text-xl" : "text-base"}`}>{slide.title}</h2>
                  {label && (
                    <span className="eyebrow">
                      {label}
                      {slide.time && ` · ${slide.time}`}
                    </span>
                  )}
                </div>
                {slide.notes.length === 0 ? (
                  <p className="text-sm text-muted">Brak notatek do tego slajdu.</p>
                ) : (
                  slide.notes.map((paragraph, i) => (
                    <p key={i} className="mt-2 text-sm leading-relaxed text-ink-2">
                      {noteParts(paragraph).map((part, j) =>
                        part.kind === "code" ? (
                          <code key={j} className="rounded bg-paper-3 px-1 py-0.5 text-[0.85em]">
                            {part.text}
                          </code>
                        ) : part.kind === "strong" ? (
                          <strong key={j} className="font-semibold text-ink">
                            {part.text}
                          </strong>
                        ) : (
                          part.text
                        ),
                      )}
                    </p>
                  ))
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}
