import { requireUser } from "@/lib/auth-guard";
import { connection } from "next/server";
import { deckUrl } from "@/lib/deck-url";
import Link from "next/link";
import type { CSSProperties } from "react";
import { Card, Empty, PageTitle, Stat, UniBadge, UniStripe, formatPln, roomLabel } from "@/components/panel/ui";
import { earningsInputs, overdueSessions, sessionsBetween } from "@/lib/data";
import { computeEarnings } from "@/lib/teaching";
import {
  formatWarsawDay,
  formatWarsawDayMonth,
  formatWarsawShortDay,
  formatWarsawWeekday,
  formatWarsawTime,
  greeting,
  relativeDayLabel,
  warsawDayKey,
  warsawMonth,
} from "@/lib/time";
import { setSessionStatus } from "./actions";

export const metadata = { title: "Pulpit · Study" };

type Row = Awaited<ReturnType<typeof sessionsBetween>>[number];

const deckHref = ({ topic, group }: Row) => (topic?.deckSlug ? deckUrl(topic.deckSlug, group.universityCode, group.courseId) : null);

function NextUp({ row, now }: { row: Row; now: Date }) {
  const { session, group, courseName, topic } = row;
  const deck = deckHref(row);
  return (
    <section
      data-uni={group.universityCode}
      className="card rise relative mb-6 overflow-hidden p-6 sm:p-8"
      style={{ "--i": 1 } as CSSProperties}
    >
      <div aria-hidden className="absolute inset-y-0 left-0 w-1.5" style={{ background: "var(--uni-brand)" }} />
      <div className="eyebrow mb-4">Najbliższe zajęcia · {relativeDayLabel(session.startsAt, now)}</div>
      <div className="flex flex-col gap-x-8 gap-y-4 sm:flex-row sm:items-end">
        <div className="font-display text-5xl leading-none tracking-tight sm:text-7xl">
          {formatWarsawTime(session.startsAt)}
        </div>
        <div className="min-w-0 flex-1 pb-1">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <UniBadge code={group.universityCode} size="md" />
            <Link href={`/panel/groups/${group.id}`} className="link font-semibold">
              {group.name}
            </Link>
            <span className="text-muted">· {courseName}</span>
          </div>
          <div className="font-display text-xl leading-snug sm:text-2xl">
            {topic?.title ?? <span className="text-muted">temat nieprzypisany</span>}
          </div>
          <div className="mt-1 text-sm text-muted">
            {formatWarsawDay(session.startsAt)} · {session.hours} × 45 min
            {roomLabel(session.room) && ` · ${roomLabel(session.room)}`}
          </div>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2">
        {deck ? (
          <Link href={deck} target="_blank" className="btn btn-accent">
            Otwórz prezentację
            <span aria-hidden>↗</span>
          </Link>
        ) : (
          <span className="text-sm text-muted">Do tematu nie ma jeszcze prezentacji.</span>
        )}
        <Link href={`/panel/groups/${group.id}`} className="btn btn-ghost">
          Szczegóły grupy
        </Link>
      </div>
    </section>
  );
}

function AgendaRow({ row, actions }: { row: Row; actions?: boolean }) {
  const { session, group, courseName, topic } = row;
  const deck = deckHref(row);
  return (
    <li className="relative flex flex-wrap items-center gap-x-4 gap-y-1 py-3 pl-4">
      <UniStripe code={group.universityCode} />
      <span className="num w-14 font-semibold">
        {actions && <span className="block text-xs font-normal text-muted">{formatWarsawShortDay(session.startsAt)}</span>}
        {formatWarsawTime(session.startsAt)}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <UniBadge code={group.universityCode} />
          <Link href={`/panel/groups/${group.id}`} className="link font-medium">
            {group.name}
          </Link>
          <span className="text-muted">{courseName}</span>
        </div>
        <div className="mt-0.5 truncate">
          {topic?.title ?? <span className="text-muted">temat nieprzypisany</span>}
        </div>
      </div>
      <span className="text-xs text-muted">
        {session.hours} h{roomLabel(session.room) && ` · ${roomLabel(session.room)}`}
      </span>
      {deck && !actions && (
        <Link href={deck} target="_blank" className="btn btn-ghost btn-sm">
          Slajdy ↗
        </Link>
      )}
      {actions && (
        <span className="flex gap-1.5">
          <form action={setSessionStatus.bind(null, session.id, "done")}>
            <button type="submit" className="btn btn-secondary btn-sm">
              Odbyły się
            </button>
          </form>
          <form action={setSessionStatus.bind(null, session.id, "cancelled")}>
            <button type="submit" className="btn btn-ghost btn-sm">
              Odwołane
            </button>
          </form>
        </span>
      )}
    </li>
  );
}

export default async function Dashboard() {
  await connection(); // dane z bazy tylko w czasie żądania, bez prerenderu przy buildzie
  const user = await requireUser();
  const now = new Date();
  const in14 = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
  const [upcoming, overdue, inputs] = await Promise.all([
    sessionsBetween(user.id, now, in14),
    overdueSessions(user.id, now),
    earningsInputs(user.id),
  ]);
  const month = warsawMonth(now);
  const monthRows = computeEarnings(inputs.sessions, inputs.groups, inputs.rates).rows.filter((r) => r.month === month);
  const monthDone = monthRows.reduce((s, r) => s + r.doneAmount, 0);
  const monthPlanned = monthRows.reduce((s, r) => s + r.plannedAmount, 0);
  const monthHours = monthRows.reduce((s, r) => s + r.doneHours, 0);

  const [nextUp, ...rest] = upcoming;
  const days = new Map<string, Row[]>();
  for (const row of rest) {
    const key = warsawDayKey(row.session.startsAt);
    days.set(key, [...(days.get(key) ?? []), row]);
  }

  return (
    <>
      <PageTitle eyebrow={formatWarsawDay(now)}>{greeting(now)}.</PageTitle>

      {nextUp ? (
        <NextUp row={nextUp} now={now} />
      ) : (
        <Card i={1}>
          <Empty>
            W najbliższych dwóch tygodniach nie ma zajęć.{" "}
            <Link href="/panel/groups" className="link">
              Zaplanuj je w grupie
            </Link>
            .
          </Empty>
        </Card>
      )}

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat i={2} label="Zarobione w tym miesiącu" value={formatPln(monthDone)} hint={`${monthHours} godzin dydaktycznych`} />
        <Stat i={3} label="Jeszcze w planie" value={formatPln(monthPlanned)} hint="do końca miesiąca" />
        <Stat
          i={4}
          label="Do potwierdzenia"
          value={overdue.length}
          hint={overdue.length ? "zajęcia czekają na status" : "wszystko rozliczone"}
        />
      </div>

      {overdue.length > 0 && (
        <Card i={5} title="Czy te zajęcia się odbyły?" aside="Tylko potwierdzone liczą się do zarobków.">
          <ul className="divide-y divide-line">
            {overdue.map((row) => (
              <AgendaRow key={row.session.id} row={row} actions />
            ))}
          </ul>
        </Card>
      )}

      <Card i={6} title="Terminarz" aside="najbliższe 14 dni">
        {days.size === 0 ? (
          <p className="text-sm text-muted">Poza najbliższymi zajęciami nic więcej nie zaplanowano.</p>
        ) : (
          <div className="space-y-5">
            {[...days.entries()].map(([key, rows]) => (
              <div key={key}>
                <div className="mb-1 flex items-baseline gap-3 border-b border-line pb-1">
                  <span className="font-display text-lg first-letter:uppercase">
                    {relativeDayLabel(rows[0].session.startsAt, now)}
                  </span>
                  <span className="text-xs text-muted">
                    {/^\d/.test(relativeDayLabel(rows[0].session.startsAt, now))
                      ? formatWarsawWeekday(rows[0].session.startsAt)
                      : formatWarsawDayMonth(rows[0].session.startsAt)}
                  </span>
                </div>
                <ul className="divide-y divide-line">
                  {rows.map((row) => (
                    <AgendaRow key={row.session.id} row={row} />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </Card>
    </>
  );
}
