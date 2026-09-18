import { notFound } from "next/navigation";
import { Card, Empty, Field, PageTitle, btnCls } from "@/components/panel/ui";
import { getCourse } from "@/lib/data";
import { listDecks } from "@/lib/decks";
import { addTopics, archiveCourse, archiveTopic, renameCourse, updateTopic } from "../../actions";

export const metadata = { title: "Przedmiot · Study" };

export default async function CoursePage({ params }: { params: Promise<{ id: string }> }) {
  const courseId = Number((await params).id);
  if (!Number.isInteger(courseId)) notFound();
  const [data, decks] = await Promise.all([getCourse(courseId), listDecks()]);
  if (!data) notFound();
  const { course, topics } = data;
  const withDeck = topics.filter((t) => t.deckSlug).length;

  return (
    <>
      <PageTitle
        eyebrow="Przedmiot"
        sub={`${topics.length} tematów · ${withDeck} z prezentacją`}
        actions={
          <form action={archiveCourse.bind(null, course.id)}>
            <button type="submit" className="btn btn-ghost btn-sm">
              Archiwizuj
            </button>
          </form>
        }
      >
        {course.name}
      </PageTitle>

      <Card i={1} title="Program">
        {topics.length === 0 ? (
          <Empty>Brak tematów. Wklej program poniżej, jeden temat w linii.</Empty>
        ) : (
          <ol className="-mx-2 divide-y divide-line">
            {topics.map((t) => (
              <li key={t.id} className="px-2 py-2">
                <form
                  action={updateTopic.bind(null, t.id)}
                  className="grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1.5 md:grid-cols-[2.75rem_minmax(0,1fr)_15rem_auto]"
                >
                  <input
                    name="position"
                    type="number"
                    defaultValue={t.position}
                    aria-label="Kolejność"
                    className="input input-quiet num px-1 text-center font-semibold text-muted"
                  />
                  <input name="title" defaultValue={t.title} aria-label="Temat" className="input input-quiet col-span-2 font-medium md:col-span-1" required />
                  <select
                    name="deckSlug"
                    defaultValue={t.deckSlug ?? ""}
                    aria-label="Prezentacja"
                    className={`input input-quiet col-start-2 row-start-2 md:col-start-3 md:row-start-1 ${t.deckSlug ? "" : "text-muted"}`}
                  >
                    <option value="">bez prezentacji</option>
                    {decks.map((d) => (
                      <option key={d.slug} value={d.slug}>
                        {d.title}
                      </option>
                    ))}
                  </select>
                  <div className="col-start-3 row-start-2 flex items-center gap-2 md:col-start-4 md:row-start-1">
                    <button type="submit" className="btn btn-secondary btn-sm">
                      Zapisz
                    </button>
                    <button
                      type="submit"
                      formAction={archiveTopic.bind(null, t.id)}
                      formNoValidate
                      title="Usuń temat z programu"
                      aria-label={`Usuń temat ${t.title}`}
                      className="btn-icon"
                    >
                      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
                        <path d="M6 6l12 12M18 6 6 18" />
                      </svg>
                    </button>
                  </div>
                </form>
              </li>
            ))}
          </ol>
        )}
      </Card>

      <div className="grid items-start gap-6 md:grid-cols-2">
        <Card i={2} title="Dodaj tematy">
          <form action={addTopics.bind(null, course.id)} className="flex flex-col gap-3">
            <Field label="Tematy">
              <textarea name="titles" rows={5} className="input" placeholder={"Wprowadzenie\nPersony i segmentacja\n…"} />
            </Field>
            <p className="-mt-1 text-xs text-muted">Jeden temat w linii. Trafią na koniec programu.</p>
            <div>
              <button type="submit" className={btnCls}>
                Dodaj tematy
              </button>
            </div>
          </form>
        </Card>
        <Card i={3} title="Nazwa przedmiotu">
          <form action={renameCourse.bind(null, course.id)} className="flex flex-col gap-3">
            <input name="name" defaultValue={course.name} className="input" required />
            <div>
              <button type="submit" className="btn btn-ghost">
                Zmień nazwę
              </button>
            </div>
          </form>
        </Card>
      </div>
    </>
  );
}
