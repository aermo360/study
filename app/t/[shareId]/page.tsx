import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { TestRunner } from "@/components/tests/TestRunner";
import { UniBadge } from "@/components/panel/ui";
import { testByShareId } from "@/lib/tests/data";
import { toPublic } from "@/lib/tests/model";
import { UNIVERSITIES, isUniversityCode } from "@/lib/universities";

export const metadata: Metadata = { title: "Test · Study", robots: { index: false, follow: false } };

/** Publiczny test: bez logowania, bez limitu czasu. Klucz odpowiedzi nigdy nie trafia do przeglądarki. */
export default async function PublicTestPage({ params }: { params: Promise<{ shareId: string }> }) {
  await connection();
  const { shareId } = await params;
  if (!/^[A-Za-z0-9_-]{8,32}$/.test(shareId)) notFound();
  const test = await testByShareId(shareId);
  if (!test) notFound();
  const uniCode = isUniversityCode(test.universityCode) ? test.universityCode : "wsb";
  const uni = UNIVERSITIES[uniCode].name;

  return (
    <div data-uni={uniCode} className="flex-1 bg-canvas">
      <header className="border-b border-line bg-paper">
        <div aria-hidden className="h-1.5" style={{ background: "var(--uni-brand)" }} />
        <div className="mx-auto max-w-2xl px-4 py-8 sm:py-10">
          <div className="mb-3 flex items-center gap-2 text-sm text-muted">
            <UniBadge code={uniCode} size="md" /> {uni}
          </div>
          <h1 className="font-display rise text-3xl sm:text-4xl">{test.title}</h1>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-4 py-8 pb-16">
        <TestRunner shareId={test.shareId} intro={test.intro} isOpen={test.isOpen} questions={test.questions.map((q) => toPublic(q, test.showHints))} />
      </main>
    </div>
  );
}
