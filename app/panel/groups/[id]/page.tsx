import { requireUser } from "@/lib/auth-guard";
import Link from "next/link";
import { deckUrl } from "@/lib/deck-url";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { ConfirmButton } from "@/components/panel/ConfirmButton";
import { CopyLink } from "@/components/panel/CopyLink";
import { Progress } from "@/components/panel/Progress";
import { Card, Empty, Field, PageTitle, StatusBadge, UniBadge, btnCls, roomLabel } from "@/components/panel/ui";
import { getGroup, toGroup, toSession, toTopic, type SessionRow, type TopicRow } from "@/lib/data";
import { nextTopic } from "@/lib/teaching";
import { formatWarsawTime, formatWarsawWeekday, utcToWarsawLocal, warsawDayKey } from "@/lib/time";
import { UNIVERSITIES, isUniversityCode } from "@/lib/universities";
import { addSessionSeries, archiveGroup, restoreGroup, updateSession } from "../../actions";

export const metadata = { title: "Grupa · Study" };

const monthShort = new Intl.DateTimeFormat("pl-PL", { timeZone: "Europe/Warsaw", month: "short" });

function SessionItem({ s, topics, topicById }: { s: SessionRow; topics: TopicRow[]; topicById: Map<number, TopicRow> }) {
  const day = warsawDayKey(s.startsAt).slice(8);
  const topic = s.topicId ? topicById.get(s.topicId) : undefined;
  return (
    <li className={s.status === "cancelled" ? "opacity-60" : ""}>
      <details className="group rounded-xl border border-transparent open:border-line open:bg-paper">
        <summary className="flex cursor-pointer list-none items-center gap-4 rounded-xl px-3 py-3 hover:bg-paper-3/60 [&::-webkit-details-marker]:hidden">
          <div className="w-12 shrink-0 text-center">
            <div className="font-display num text-2xl leading-none">{day}</div>
            <div className="text-[0.7rem] text-muted uppercase">{monthShort.format(s.startsAt)}</div>
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate font-medium">
              {topic?.title ?? <span className="font-normal text-muted">temat nieprzypisany</span>}
            </div>
            <div className="text-xs text-muted">
              {formatWarsawWeekday(s.startsAt)} {formatWarsawTime(s.startsAt)} · {s.hours} h
              {roomLabel(s.room) && ` · ${roomLabel(s.room)}`}
              {s.notes && " · 📝"}
            </div>
          </div>
          <StatusBadge status={s.status} />
          <span aria-hidden className="text-muted transition-transform group-open:rotate-90">
            ›
          </span>
        </summary>
        <form action={updateSession.bind(null, s.id)} className="grid gap-4 px-3 pt-2 pb-4 sm:grid-cols-6">
          <Field label="Termin" className="sm:col-span-2">
            <input name="startsAt" type="datetime-local" defaultValue={utcToWarsawLocal(s.startsAt)} className="input" required />
          </Field>
          <Field label="Godz. dydakt.">
            <input name="hours" type="number" min={1} max={12} defaultValue={s.hours} className="input" />
          </Field>
          <Field label="Sala">
            <input name="room" defaultValue={s.room ?? ""} className="input" />
          </Field>
          <Field label="Status" className="sm:col-span-2">
            <select name="status" defaultValue={s.status} className="input">
              <option value="planned">zaplanowane</option>
              <option value="done">odbyły się</option>
              <option value="cancelled">odwołane</option>
            </select>
          </Field>
          <Field label="Temat" className="sm:col-span-6">
            <select name="topicId" defaultValue={s.topicId ?? ""} className="input">
              <option value="">— temat nieprzypisany —</option>
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.position}. {t.title}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Notatki" className="sm:col-span-6">
            <textarea name="notes" rows={2} defaultValue={s.notes ?? ""} placeholder="np. dokończyć ćwiczenie 3" className="input" />
          </Field>
          <div className="sm:col-span-6">
            <button type="submit" className="btn btn-secondary btn-sm">
              Zapisz zmiany
            </button>
          </div>
        </form>
      </details>
    </li>
  );
}

export default async function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  const groupId = Number((await params).id);
  if (!Number.isInteger(groupId)) notFound();
  const user = await requireUser();
  const data = await getGroup(user.id, groupId);
  if (!data) notFound();
  const { group, course, topics, sessions } = data;
  const now = new Date();

  const next = nextTopic(toGroup(group), topics.map(toTopic), sessions.map(toSession));
  const nextRow = next ? topics.find((t) => String(t.id) === next.id) : undefined;
  const topicById = new Map(topics.map((t) => [t.id, t]));
  const doneTopicIds = new Set(sessions.filter((s) => s.status === "done").map((s) => s.topicId));
  const plannedTopicIds = new Set(sessions.filter((s) => s.status === "planned").map((s) => s.topicId));
  const doneHours = sessions.filter((s) => s.status === "done").reduce((sum, s) => sum + s.hours, 0);
  const plannedHours = sessions.filter((s) => s.status === "planned").reduce((sum, s) => sum + s.hours, 0);
  const upcoming = sessions.filter((s) => s.startsAt >= now);
  const past = sessions.filter((s) => s.startsAt < now).reverse();
  const deckHref = (slug: string | null) => (slug ? deckUrl(slug, group.universityCode, group.courseId) : null);
  const uniName = isUniversityCode(group.universityCode) ? UNIVERSITIES[group.universityCode].name : group.universityCode;

  return (
    <div data-uni={group.universityCode}>
      <PageTitle
        eyebrow={
          <span className="flex items-center gap-2 normal-case tracking-normal">
            <UniBadge code={group.universityCode} /> {uniName}
          </span>
        }
        sub={
          <>
            <Link href={`/panel/courses/${course.id}`} className="link">
              {course.name}
            </Link>{" "}
            · {group.semester} · {group.mode}
          </>
        }
        actions={
          group.isActive ? (
            <form action={archiveGroup.bind(null, group.id)}>
              <ConfirmButton message={`Zarchiwizować grupę ${group.name}? Zniknie z list i pulpitu; przywrócisz ją z archiwum na stronie Grupy.`}>
                Archiwizuj
              </ConfirmButton>
            </form>
          ) : (
            <form action={restoreGroup.bind(null, group.id)}>
              <button type="submit" className="btn btn-primary btn-sm">
                Przywróć z archiwum
              </button>
            </form>
          )
        }
      >
        {group.name}
      </PageTitle>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 order-2 xl:order-1">
          <Card i={1} title="Nadchodzące" aside={`${plannedHours} h w planie`}>
            {upcoming.length === 0 ? (
              <Empty>Brak zaplanowanych zajęć. Dodaj je poniżej.</Empty>
            ) : (
              <ul className="-mx-3 space-y-1">
                {upcoming.map((s) => (
                  <SessionItem key={s.id} s={s} topics={topics} topicById={topicById} />
                ))}
              </ul>
            )}
          </Card>

          <Card i={2} title="Dodaj zajęcia">
            <form action={addSessionSeries.bind(null, group.id)} className="grid gap-4 sm:grid-cols-6">
              <Field label="Pierwszy termin" className="sm:col-span-2">
                <input name="firstStartsAt" type="datetime-local" className="input" required />
              </Field>
              <Field label="Ile spotkań">
                <input name="count" type="number" min={1} max={40} defaultValue={1} className="input" />
              </Field>
              <Field label="Co ile dni">
                <input name="intervalDays" type="number" min={1} max={60} defaultValue={7} className="input" />
              </Field>
              <Field label="Godz. dydakt.">
                <input name="hours" type="number" min={1} max={12} defaultValue={2} className="input" />
              </Field>
              <Field label="Sala">
                <input name="room" className="input" />
              </Field>
              <label className="flex items-center gap-2 text-sm text-ink-2 sm:col-span-4">
                <input name="assignTopics" type="checkbox" defaultChecked className="size-4 accent-[var(--accent)]" />
                Przypisz kolejne tematy z programu
              </label>
              <div className="sm:col-span-2 sm:text-right">
                <button type="submit" className={btnCls}>
                  Dodaj do terminarza
                </button>
              </div>
            </form>
            <p className="mt-3 text-xs text-muted">
              Seria zachowuje godzinę zegarową także po zmianie czasu. 1 godzina dydaktyczna = 45 min.
            </p>
          </Card>

          {past.length > 0 && (
            <Card i={3} title="Minione" aside={`${doneHours} h przeprowadzonych`}>
              <ul className="-mx-3 space-y-1">
                {past.map((s) => (
                  <SessionItem key={s.id} s={s} topics={topics} topicById={topicById} />
                ))}
              </ul>
            </Card>
          )}
        </div>

        <aside className="order-1 grid items-start gap-x-6 md:grid-cols-2 xl:order-2 xl:block">
          <div>
            <section className="card rise relative mb-6 overflow-hidden p-5" style={{ "--i": 1 } as CSSProperties}>
              <div aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ background: "var(--uni-brand)" }} />
              <div className="eyebrow mb-2">Następny temat</div>
              {next ? (
                <>
                  <div className="font-display text-xl leading-snug">{next.title}</div>
                  {deckHref(nextRow?.deckSlug ?? null) ? (
                    <Link href={deckHref(nextRow?.deckSlug ?? null)!} target="_blank" className="btn btn-accent mt-4 w-full">
                      Otwórz prezentację ↗
                    </Link>
                  ) : (
                    <p className="mt-2 text-xs text-muted">
                      Bez prezentacji.{" "}
                      <Link href={`/panel/courses/${course.id}`} className="link">
                        Przypnij w programie
                      </Link>
                    </p>
                  )}
                </>
              ) : (
                <p className="text-sm text-muted">{topics.length ? "Program zrealizowany 🎉" : "Przedmiot nie ma programu."}</p>
              )}
            </section>
            <Card i={3} title="Dla studentów">
              <p className="mb-3 text-sm text-muted">Program i slajdy w barwach uczelni, bez logowania.</p>
              <div className="flex flex-wrap gap-2">
                <CopyLink path={`/g/${group.shareId}`} />
                <Link href={`/g/${group.shareId}`} target="_blank" className="btn btn-ghost btn-sm">
                  Podgląd ↗
                </Link>
              </div>
            </Card>
          </div>
          <div>
            <Card i={2} title="Program">
              <Progress done={topics.filter((t) => doneTopicIds.has(t.id)).length} total={topics.length} uni={group.universityCode} />
              <ol className="mt-4 space-y-2 text-sm">
                {topics.map((t) => {
                  const done = doneTopicIds.has(t.id);
                  const planned = !done && plannedTopicIds.has(t.id);
                  const href = deckHref(t.deckSlug);
                  return (
                    <li key={t.id} className="flex items-start gap-2">
                      <span
                        aria-hidden
                        className={`mt-1.5 size-2 shrink-0 rounded-full ${done ? "" : planned ? "border border-line-strong" : "bg-paper-3"}`}
                        style={done ? { background: "var(--uni-brand)" } : undefined}
                      />
                      <span className={`flex-1 ${done ? "text-muted line-through decoration-line-strong" : ""}`}>{t.title}</span>
                      {href && (
                        <Link href={href} target="_blank" className="link text-xs" title="Prezentacja">
                          slajdy
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ol>
            </Card>
          </div>
        </aside>
      </div>
    </div>
  );
}
