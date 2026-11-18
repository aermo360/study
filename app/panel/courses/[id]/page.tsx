import { requireUser } from "@/lib/auth-guard";
import { notFound } from "next/navigation";
import { ConfirmButton } from "@/components/panel/ConfirmButton";
import { Card, Empty, Field, PageTitle, btnCls } from "@/components/panel/ui";
import { getCourse, listUniversities } from "@/lib/data";
import { canSeeDeck } from "@/lib/deck-library";
import { listDecks } from "@/lib/decks";
import { addTopics, archiveCourse, archiveTopic, renameCourse, restoreCourse, updateTopic } from "../../actions";

const topicsHaveDecks = (data: Awaited<ReturnType<typeof getCourse>>) => Boolean(data?.topics.some((t) => t.deckSlug));

export const metadata = { title: "Przedmiot · Study" };

export default async function CoursePage({ params }: { params: Promise<{ id: string }> }) {
  const courseId = Number((await params).id);
  if (!Number.isInteger(courseId)) notFound();
  const user = await requireUser();
  const [data, allDecks, unis] = await Promise.all([getCourse(user.id, courseId), listDecks(), listUniversities()]);
  // Do tematu można przypiąć tylko własne prezentacje; bez żadnej wybór slajdów jest ukryty.
  const decks = allDecks.filter((d) => canSeeDeck(d, user));
  const showDecks = decks.length > 0 || topicsHaveDecks(data);
  if (!data) notFound();
  const { course, topics } = data;
  const withDeck = topics.filter((t) => t.deckSlug).length;

  return (
    <>
      <PageTitle
        eyebrow="Przedmiot"
        sub={showDecks ? `${topics.length} tematów · ${withDeck} z prezentacją` : `${topics.length} tematów`}
        actions={
          course.isActive ? (
            <form action={archiveCourse.bind(null, course.id)}>
              <ConfirmButton message={`Zarchiwizować przedmiot ${course.name}? Grupy tego przedmiotu zostają; przywrócisz go z archiwum na stronie Przedmioty.`}>
                Archiwizuj
              </ConfirmButton>
            </form>
          ) : (
            <form action={restoreCourse.bind(null, course.id)}>
              <button type="submit" className="btn btn-primary btn-sm">
                Przywróć z archiwum
              </button>
            </form>
          )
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
                  className={`grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1.5 ${showDecks ? "md:grid-cols-[2.75rem_minmax(0,1fr)_15rem_auto]" : ""}`}
                >
                  <input
                    name="position"
                    type="number"
                    defaultValue={t.position}
                    aria-label="Kolejność"
                    className="input input-quiet num px-1 text-center font-semibold text-muted"
                  />
                  <input name="title" defaultValue={t.title} aria-label="Temat" className="input input-quiet col-span-2 font-medium md:col-span-1" required />
                  {showDecks && (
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
                  )}
                  <div
                    className={`flex items-center gap-2 ${showDecks ? "col-start-3 row-start-2 md:col-start-4 md:row-start-1" : ""}`}
                  >
                    <button type="submit" className="btn btn-secondary btn-sm">
                      Zapisz
                    </button>
                    <ConfirmButton
                      message={`Usunąć temat „${t.title}” z programu?`}
                      formAction={archiveTopic.bind(null, t.id)}
                      title="Usuń temat z programu"
                      ariaLabel={`Usuń temat ${t.title}`}
                      className="btn-icon"
                    >
                      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
                        <path d="M6 6l12 12M18 6 6 18" />
                      </svg>
                    </ConfirmButton>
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
        <Card i={3} title="Nazwa i uczelnia">
          <form action={renameCourse.bind(null, course.id)} className="flex flex-col gap-3">
            <input name="name" defaultValue={course.name} aria-label="Nazwa przedmiotu" className="input" required />
            <select name="universityCode" defaultValue={course.universityCode ?? ""} aria-label="Uczelnia" className="input">
              <option value="">Wszystkie uczelnie (przedmiot wspólny)</option>
              {unis.map((u) => (
                <option key={u.code} value={u.code}>
                  {u.name}
                </option>
              ))}
            </select>
            <div>
              <button type="submit" className="btn btn-ghost">
                Zapisz
              </button>
            </div>
          </form>
        </Card>
      </div>
    </>
  );
}
