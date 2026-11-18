import { requireUser } from "@/lib/auth-guard";
import { connection } from "next/server";
import Link from "next/link";
import type { CSSProperties } from "react";
import { Card, Empty, PageTitle, UniBadge, btnCls } from "@/components/panel/ui";
import { listArchived, listCourses, listUniversities } from "@/lib/data";
import { createCourse, restoreCourse } from "../actions";

export const metadata = { title: "Przedmioty · Study" };

export default async function CoursesPage() {
  await connection(); // dane z bazy tylko w czasie żądania, bez prerenderu przy buildzie
  const user = await requireUser();
  const [allCourses, archived, unis] = await Promise.all([listCourses(user.id), listArchived(user.id), listUniversities()]);
  return (
    <>
      <PageTitle eyebrow="Programy zajęć" sub="Jeden przedmiot może być prowadzony w wielu grupach i na różnych uczelniach.">
        Przedmioty
      </PageTitle>

      {allCourses.length === 0 ? (
        <Empty>Nie ma jeszcze przedmiotów.</Empty>
      ) : (
        <ul className="mb-8 grid gap-3 sm:grid-cols-2">
          {allCourses.map((c, i) => (
            <li key={c.id} className="rise" style={{ "--i": i + 1 } as CSSProperties}>
              <Link
                href={`/panel/courses/${c.id}`}
                className="card group flex items-center justify-between p-5 transition-transform hover:-translate-y-0.5"
              >
                <span className="flex items-center gap-3">
                  {c.universityCode ? <UniBadge code={c.universityCode} /> : <span className="text-xs text-muted">wszystkie</span>}
                  <span className="font-display text-xl group-hover:text-accent">{c.name}</span>
                </span>
                <span aria-hidden className="text-muted">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Card i={allCourses.length + 1} title="Nowy przedmiot">
        <form action={createCourse} className="flex flex-col gap-3 sm:flex-row">
          <input name="name" placeholder="np. Marketing internetowy" className="input flex-1" required />
          <select name="universityCode" defaultValue="" className="input sm:w-64" aria-label="Uczelnia">
            <option value="">Wszystkie uczelnie</option>
            {unis.map((u) => (
              <option key={u.code} value={u.code}>
                {u.name}
              </option>
            ))}
          </select>
          <button type="submit" className={btnCls}>
            Dodaj przedmiot
          </button>
        </form>
      </Card>

      {archived.courses.length > 0 && (
        <details className="disclosure rounded-xl border border-line px-5 py-4">
          <summary className="text-sm font-semibold text-ink-2">Archiwum ({archived.courses.length})</summary>
          <ul className="mt-3 divide-y divide-line text-sm">
            {archived.courses.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 py-2">
                <Link href={`/panel/courses/${c.id}`} className="link">
                  {c.name}
                </Link>
                <form action={restoreCourse.bind(null, c.id)}>
                  <button type="submit" className="btn btn-ghost btn-sm">
                    Przywróć
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
