import Link from "next/link";
import { Card, Empty, Field, PageTitle, UniBadge } from "@/components/panel/ui";
import { requireUser } from "@/lib/auth-guard";
import { testsOf } from "@/lib/tests/data";
import { TEST_TEMPLATES } from "@/lib/tests/templates";
import { formatWarsawShortDay } from "@/lib/time";
import { UNIVERSITIES, UNIVERSITY_CODES } from "@/lib/universities";
import { createTestAction } from "./actions";

export const metadata = { title: "Testy · Study" };

export default async function TestsPage() {
  const user = await requireUser();
  const list = await testsOf(user.id);
  return (
    <>
      <PageTitle eyebrow="Sprawdzanie wiedzy" sub="Pytania z odpowiedzią do wpisania, publiczny link bez logowania i bez limitu czasu. Klucz możesz zmieniać także po teście: wyniki przeliczą się same.">
        Testy
      </PageTitle>
      <Card title="Twoje testy" i={1}>
        {list.length === 0 ? (
          <Empty>Nie masz jeszcze testów. Utwórz pierwszy poniżej.</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {list.map((t) => (
              <li key={t.id}>
                <Link href={`/panel/testy/${t.id}`} className="flex flex-wrap items-center gap-3 py-3 hover:text-accent">
                  <UniBadge code={t.universityCode} />
                  <span className="min-w-0 flex-1 font-semibold">{t.title}</span>
                  <span className="text-sm text-muted">{t.questions.length} pytań</span>
                  <span className="text-sm text-muted">{t.submissions} odpowiedzi</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${t.isOpen ? "bg-moss-soft text-moss" : "bg-paper-3 text-muted"}`}>{t.isOpen ? "otwarty" : "zamknięty"}</span>
                  <span className="text-xs text-muted">{formatWarsawShortDay(t.createdAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card title="Nowy test" i={2}>
        <form action={createTestAction} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
          <Field label="Szablon">
            <select name="template" className="input" defaultValue={TEST_TEMPLATES[0].id}>
              {TEST_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.id === "blank" ? "Pusty test" : `${t.title} (${t.questions().length} pytań)`}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Tytuł (opcjonalnie)">
            <input name="title" className="input" maxLength={160} placeholder="np. GA4 · grupa 2" />
          </Field>
          <Field label="Uczelnia">
            <select name="uni" className="input" defaultValue="wsb">
              {UNIVERSITY_CODES.map((c) => (
                <option key={c} value={c}>
                  {UNIVERSITIES[c].short}
                </option>
              ))}
            </select>
          </Field>
          <button type="submit" className="btn btn-primary">
            Utwórz
          </button>
        </form>
      </Card>
    </>
  );
}
