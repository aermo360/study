import { ConfirmButton } from "@/components/panel/ConfirmButton";
import { Card, Field } from "@/components/panel/ui";
import type { TestRow } from "@/lib/tests/data";
import { UNIVERSITIES, UNIVERSITY_CODES } from "@/lib/universities";
import { deleteTestAction, updateSettingsAction } from "../actions";

export function Settings({ test }: { test: TestRow }) {
  return (
    <>
      <Card title="Ustawienia">
        <form action={updateSettingsAction} className="grid gap-4">
          <input type="hidden" name="id" value={test.id} />
          <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
            <Field label="Tytuł">
              <input name="title" className="input" defaultValue={test.title} maxLength={160} required />
            </Field>
            <Field label="Uczelnia (kolor strony)">
              <select name="uni" className="input" defaultValue={test.universityCode}>
                {UNIVERSITY_CODES.map((c) => (
                  <option key={c} value={c}>
                    {UNIVERSITIES[c].name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Wstęp na stronie testu">
            <textarea name="intro" className="input min-h-24" defaultValue={test.intro} maxLength={2000} />
          </Field>
          <div>
            <button type="submit" className="btn btn-primary btn-sm">
              Zapisz
            </button>
          </div>
        </form>
      </Card>
      <Card title="Usuń test">
        <form action={deleteTestAction} className="flex flex-wrap items-center justify-between gap-3">
          <input type="hidden" name="id" value={test.id} />
          <p className="text-sm text-muted">Usuwa test razem ze wszystkimi odpowiedziami. Link przestanie działać.</p>
          <ConfirmButton message={`Usunąć test „${test.title}” i wszystkie odpowiedzi? Tego nie da się cofnąć.`} className="btn btn-secondary btn-sm">
            Usuń test
          </ConfirmButton>
        </form>
      </Card>
    </>
  );
}
