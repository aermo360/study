import { requireUser } from "@/lib/auth-guard";
import { connection } from "next/server";
import type { CSSProperties } from "react";
import { Card, Empty, Field, PageTitle, UniBadge, btnCls, formatPln } from "@/components/panel/ui";
import { listRates, listUniversities } from "@/lib/data";
import { createRate } from "../actions";

export const metadata = { title: "Stawki · Study" };

export default async function RatesPage() {
  await connection(); // dane z bazy tylko w czasie żądania, bez prerenderu przy buildzie
  const user = await requireUser();
  const [unis, allRates] = await Promise.all([listUniversities(), listRates(user.id)]);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <PageTitle eyebrow="Rozliczenia" sub="Stawka brutto za godzinę dydaktyczną (45 min). Obowiązuje od podanej daty do następnej zmiany.">
        Stawki
      </PageTitle>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        {unis.map((u, i) => {
          const history = allRates.filter((r) => r.universityCode === u.code);
          const current = [...history].reverse().find((r) => r.validFrom <= today);
          return (
            <div key={u.code} data-uni={u.code} className="card rise relative overflow-hidden p-5" style={{ "--i": i + 1 } as CSSProperties}>
              <div aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ background: "var(--uni-brand)" }} />
              <div className="mb-3 flex items-center gap-2">
                <UniBadge code={u.code} size="md" />
                <span className="truncate text-xs text-muted">{u.name}</span>
              </div>
              <div className="font-display num text-3xl">
                {current ? formatPln(current.rateGrosze) : <span className="text-muted">—</span>}
                <span className="font-sans text-sm text-muted"> / h</span>
              </div>
              <ul className="mt-3 space-y-0.5 text-xs text-muted">
                {history.length === 0 && <li>Brak stawki — zajęcia nie zostaną policzone.</li>}
                {history.map((r) => (
                  <li key={r.id} className="num flex justify-between">
                    <span>od {r.validFrom}</span>
                    <span>{formatPln(r.rateGrosze)}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <Card i={4} title="Nowa stawka lub zmiana">
        <form action={createRate} className="grid gap-4 sm:grid-cols-4 sm:items-end">
          <Field label="Uczelnia">
            <select name="universityCode" className="input" required>
              {unis.map((u) => (
                <option key={u.code} value={u.code}>
                  {u.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Stawka (zł / h)">
            <input
              name="rate"
              inputMode="decimal"
              placeholder="150,00"
              pattern="0*[1-9]\d*([.,]\d{1,2})?"
              title="Kwota w złotych, większa od zera, np. 150 lub 150,50"
              className="input"
              required
            />
          </Field>
          <Field label="Obowiązuje od">
            <input name="validFrom" type="date" defaultValue={today} className="input" required />
          </Field>
          <button type="submit" className={btnCls}>
            Zapisz stawkę
          </button>
        </form>
        <p className="mt-3 text-xs text-muted">
          Zajęcia sprzed daty zmiany liczą się po poprzedniej stawce. Ta sama data nadpisuje wpis.
        </p>
      </Card>
      {allRates.length === 0 && <Empty>Dodaj stawki, żeby liczyć zarobki.</Empty>}
    </>
  );
}
