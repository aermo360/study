import { requireUser } from "@/lib/auth-guard";
import { connection } from "next/server";
import Link from "next/link";
import type { CSSProperties } from "react";
import { Progress } from "@/components/panel/Progress";
import { Empty, Field, PageTitle, UniBadge, btnCls } from "@/components/panel/ui";
import { listArchived, listCourses, listGroupsOverview, listUniversities } from "@/lib/data";
import { formatWarsawTime, relativeDayLabel } from "@/lib/time";
import { createGroup, restoreGroup } from "../actions";

export const metadata = { title: "Grupy · Study" };

export default async function GroupsPage() {
  await connection(); // dane z bazy tylko w czasie żądania, bez prerenderu przy buildzie
  const user = await requireUser();
  const now = new Date();
  const [rows, allCourses, unis, archived] = await Promise.all([
    listGroupsOverview(user.id, now),
    listCourses(user.id),
    listUniversities(),
    listArchived(user.id),
  ]);

  return (
    <>
      <PageTitle
        eyebrow="Semestr"
        sub={`${rows.length} aktywnych grup`}
        actions={
          <Link href="/panel/import" className="btn btn-ghost">
            Importuj plan z uczelni
          </Link>
        }
      >
        Grupy
      </PageTitle>

      {rows.length === 0 ? (
        <Empty>
          Nie masz jeszcze grup.{" "}
          <Link href="/panel/import" className="link">
            Zaimportuj plan z uczelni
          </Link>{" "}
          albo dodaj grupę poniżej.
        </Empty>
      ) : (
        <div className="mb-8 grid gap-4 sm:grid-cols-2">
          {rows.map(({ group, courseName, topicsDone, topicsTotal, doneHours, nextSession }, i) => (
            <Link
              key={group.id}
              href={`/panel/groups/${group.id}`}
              data-uni={group.universityCode}
              className="card rise group relative block overflow-hidden p-5 transition-transform hover:-translate-y-0.5"
              style={{ "--i": i + 1 } as CSSProperties}
            >
              <div aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ background: "var(--uni-brand)" }} />
              <div className="mb-3 flex items-center justify-between gap-2">
                <UniBadge code={group.universityCode} size="md" />
                <span className="text-xs text-muted">
                  {group.semester} · {group.mode}
                </span>
              </div>
              <div className="font-display text-2xl group-hover:text-accent">{group.name}</div>
              <div className="mb-4 text-sm text-ink-2">{courseName}</div>
              <Progress done={topicsDone} total={topicsTotal} uni={group.universityCode} />
              <div className="mt-3 flex justify-between text-xs text-muted">
                <span>
                  {nextSession
                    ? `Następne: ${relativeDayLabel(nextSession.startsAt, now)}, ${formatWarsawTime(nextSession.startsAt)}`
                    : "Brak zaplanowanych zajęć"}
                </span>
                <span className="num">{doneHours} h</span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <details className="card rise disclosure p-5 sm:p-6" style={{ "--i": rows.length + 1 } as CSSProperties} open={rows.length === 0}>
        <summary className="font-display text-xl">Nowa grupa</summary>
        {allCourses.length === 0 ? (
          <p className="mt-4 text-sm text-muted">
            Najpierw dodaj przedmiot w zakładce{" "}
            <Link href="/panel/courses" className="link">
              Przedmioty
            </Link>
            .
          </p>
        ) : (
          <form action={createGroup} className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="Nazwa grupy">
              <input name="name" placeholder="np. NZ-MRK-2" className="input" required />
            </Field>
            <Field label="Uczelnia">
              <select name="universityCode" className="input">
                {unis.map((u) => (
                  <option key={u.code} value={u.code}>
                    {u.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Przedmiot">
              <select name="courseId" className="input">
                {allCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Semestr">
                <input name="semester" placeholder="2026/27 Z" className="input" required />
              </Field>
              <Field label="Tryb">
                <select name="mode" className="input">
                  <option value="stacjonarne">stacjonarne</option>
                  <option value="niestacjonarne">niestacjonarne</option>
                  <option value="online">online</option>
                </select>
              </Field>
            </div>
            <div className="sm:col-span-2">
              <button type="submit" className={btnCls}>
                Utwórz grupę
              </button>
            </div>
          </form>
        )}
      </details>

      {archived.groups.length > 0 && (
        <details className="disclosure mt-6 rounded-xl border border-line px-5 py-4">
          <summary className="text-sm font-semibold text-ink-2">Archiwum ({archived.groups.length})</summary>
          <ul className="mt-3 divide-y divide-line text-sm">
            {archived.groups.map((g) => (
              <li key={g.id} className="flex flex-wrap items-center gap-3 py-2">
                <UniBadge code={g.universityCode} />
                <Link href={`/panel/groups/${g.id}`} className="link">
                  {g.name}
                </Link>
                <span className="flex-1 text-muted">{g.courseName}</span>
                <form action={restoreGroup.bind(null, g.id)}>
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
