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
              <li key={t.id} className="group flex items-center gap-1 px-2 py-1.5">
                <form
                  action={updateTopic.bind(null, t.id)}
                  className="grid min-w-0 flex-1 grid-cols-[3.25rem_minmax(0,1fr)] items-center gap-2 sm:grid-cols-[3.25rem_minmax(0,1fr)_13rem_auto]"
                >
                  <input
                    name="position"
                    type="number"
                    defaultValue={t.position}
                    aria-label="Kolejność"
                    className="input input-quiet num text-center font-semibold text-muted"
                  />
                  <input name="title" defaultValue={t.title} aria-label="Temat" className="input input-quiet font-medium" required />
                  <select
                    name="deckSlug"
                    defaultValue={t.deckSlug ?? ""}
                    aria-label="Prezentacja"
                    className={`input input-quiet col-start-2 sm:col-start-auto ${t.deckSlug ? "" : "text-muted"}`}
                  >
                    <option value="">bez prezentacji</option>
                    {decks.map((d) => (
                      <option key={d.slug} value={d.slug}>
                        {d.title}
                      </option>
                    ))}
                  </select>
                  <button type="submit" className="btn btn-dark btn-sm col-start-2 justify-self-start sm:col-start-auto">
                    Zapisz
                  </button>
                </form>
                <form action={archiveTopic.bind(null, t.id)}>
                  <button
                    type="submit"
                    title="Usuń temat z programu"
                    aria-label={`Usuń temat ${t.title}`}
                    className="grid size-8 place-items-center rounded-lg text-muted opacity-60 hover:bg-accent-soft hover:text-accent hover:opacity-100 group-hover:opacity-100"
                  >
                    ×
                  </button>
                </form>
              </li>
            ))}
          </ol>
        )}
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card i={2} title="Dodaj tematy">
          <form action={addTopics.bind(null, course.id)} className="flex flex-col gap-3">
            <Field label="Jeden temat w linii — trafią na koniec programu">
              <textarea name="titles" rows={5} className="input" placeholder={"Wprowadzenie\nPersony i segmentacja\n…"} />
            </Field>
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
              <button type="submit" className="btn btn-dark">
                Zmień nazwę
              </button>
            </div>
          </form>
        </Card>
      </div>
    </>
  );
}
