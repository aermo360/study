import type { Metadata } from "next";
import { deckUrl } from "@/lib/deck-url";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { UniBadge } from "@/components/panel/ui";
import { getGroupByShareId, toGroup, toSession, toTopic } from "@/lib/data";
import { nextTopic } from "@/lib/teaching";
import { UNIVERSITIES, isUniversityCode } from "@/lib/universities";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Publiczna strona grupy: program i prezentacje w skórce uczelni grupy. Bez danych osobowych i finansowych. */
export default async function GroupPublicPage({ params }: { params: Promise<{ shareId: string }> }) {
  const { shareId } = await params;
  if (!/^[A-Za-z0-9_-]{8,32}$/.test(shareId)) notFound();
  const data = await getGroupByShareId(shareId);
  if (!data) notFound();
  const { group, course, topics, sessions } = data;
  const next = nextTopic(toGroup(group), topics.map(toTopic), sessions.map(toSession));
  const uni = isUniversityCode(group.universityCode) ? UNIVERSITIES[group.universityCode].name : group.universityCode;

  return (
    <div data-uni={group.universityCode} className="flex-1 bg-canvas">
      <header className="border-b border-line bg-paper">
        <div aria-hidden className="h-1.5" style={{ background: "var(--uni-brand)" }} />
        <div className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
          <div className="mb-4 flex items-center gap-2 text-sm text-muted">
            <UniBadge code={group.universityCode} size="md" /> {uni}
          </div>
          <h1 className="font-display rise text-4xl sm:text-5xl">{course.name}</h1>
          <p className="mt-3 text-muted">
            Grupa {group.name} · {group.semester}
          </p>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10">
        <h2 className="eyebrow mb-4">Program zajęć</h2>
        <ol className="space-y-3">
          {topics.map((t, i) => {
            const isNext = next?.id === String(t.id);
            return (
              <li
                key={t.id}
                className={`card rise flex items-center gap-4 px-4 py-3.5 ${isNext ? "ring-2" : ""}`}
                style={{ "--i": i, ...(isNext ? { "--tw-ring-color": "var(--uni-brand)" } : {}) } as CSSProperties}
              >
                <span className="num w-6 text-right text-sm text-muted">{t.position}</span>
                <span className="flex-1 font-medium">
                  {t.title}
                  {isNext && (
                    <span className="ml-2 rounded-full px-2 py-0.5 text-xs font-semibold text-white" style={{ background: "var(--uni-brand)" }}>
                      następne zajęcia
                    </span>
                  )}
                </span>
                {t.deckSlug && (
                  <Link href={deckUrl(t.deckSlug, group.universityCode, group.courseId)} className="btn btn-ghost btn-sm">
                    Slajdy →
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </main>
    </div>
  );
}
