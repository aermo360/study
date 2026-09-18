import Link from "next/link";
import type { CSSProperties } from "react";
import { Card, Empty, PageTitle, btnCls } from "@/components/panel/ui";
import { listCourses } from "@/lib/data";
import { createCourse } from "../actions";

export const metadata = { title: "Przedmioty · Study" };

export default async function CoursesPage() {
  const allCourses = await listCourses();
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
                <span className="font-display text-xl group-hover:text-accent">{c.name}</span>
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
          <button type="submit" className={btnCls}>
            Dodaj przedmiot
          </button>
        </form>
      </Card>
    </>
  );
}
