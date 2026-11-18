import { requireUser } from "@/lib/auth-guard";
import Link from "next/link";
import { EarningsChart, type MonthPoint } from "@/components/panel/EarningsChart";
import { Card, Empty, Notice, PageTitle, Stat, UniBadge, formatPln } from "@/components/panel/ui";
import { earningsForYear, sumRows } from "@/lib/earnings-view";
import { formatWarsaw } from "@/lib/time";

export const metadata = { title: "Zarobki · Study" };

const MONTHS = ["styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec", "lipiec", "sierpień", "wrzesień", "październik", "listopad", "grudzień"];

export default async function EarningsPage({ searchParams }: { searchParams: Promise<{ year?: string }> }) {
  const requested = Number((await searchParams).year);
  const year = Number.isInteger(requested) && requested > 2000 ? requested : new Date().getFullYear();
  const user = await requireUser();
  const { rows, missingRate, years } = await earningsForYear(user.id, year);
  const total = sumRows(rows);
  const unis = [...new Set(rows.map((r) => r.universityId))].sort();
  const byUni = unis.map((code) => ({ code, ...sumRows(rows.filter((r) => r.universityId === code)) }));
  const points: MonthPoint[] = MONTHS.map((label, i) => {
    const month = `${year}-${String(i + 1).padStart(2, "0")}`;
    const s = sumRows(rows.filter((r) => r.month === month));
    return { month, label, done: s.doneAmount, planned: s.plannedAmount, hours: s.doneHours };
  });
  const activeMonths = points.filter((p) => p.done + p.planned > 0);

  return (
    <>
      <PageTitle
        eyebrow="Rozliczenia brutto"
        actions={
          <>
            <nav className="flex rounded-full border border-line-strong p-0.5 text-sm">
              {[...new Set([...years, year])].sort().map((y) => (
                <Link
                  key={y}
                  href={`/panel/earnings?year=${y}`}
                  aria-current={y === year ? "page" : undefined}
                  className={`num rounded-full px-3 py-1 ${y === year ? "bg-ink font-semibold text-paper" : "text-ink-2 hover:bg-paper-3"}`}
                >
                  {y}
                </Link>
              ))}
            </nav>
            <a href={`/panel/earnings/csv?year=${year}`} className="btn btn-ghost btn-sm">
              Eksport CSV
            </a>
          </>
        }
      >
        Zarobki <span className="num text-muted">{year}</span>
      </PageTitle>

      {missingRate.length > 0 && (
        <Notice>
          <strong>{missingRate.length} zajęć bez stawki</strong> (np. {formatWarsaw(missingRate[0].startsAt)}) nie zostało policzonych.{" "}
          <Link href="/panel/rates" className="link">
            Uzupełnij stawki
          </Link>
          .
        </Notice>
      )}

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat i={1} label="Zarobione" value={formatPln(total.doneAmount)} hint={`${total.doneHours} h × 45 min`} />
        <Stat i={2} label="W planie" value={formatPln(total.plannedAmount)} hint={`${total.plannedHours} h zaplanowanych`} />
        <Stat i={3} label="Razem na rok" value={formatPln(total.doneAmount + total.plannedAmount)} hint="przy obecnym planie" />
      </div>

      <Card i={4} title="Miesiąc po miesiącu">
        {activeMonths.length === 0 ? <Empty>Brak zajęć w {year} roku.</Empty> : <EarningsChart points={points} />}
      </Card>

      {byUni.length > 0 && (
        <Card i={5} title="Według uczelni">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="eyebrow text-left">
                  <th className="pb-2 font-semibold">Uczelnia</th>
                  <th className="pb-2 text-right font-semibold">Godziny</th>
                  <th className="pb-2 text-right font-semibold">Zarobione</th>
                  <th className="pb-2 text-right font-semibold">W planie</th>
                </tr>
              </thead>
              <tbody className="num">
                {byUni.map((u) => (
                  <tr key={u.code} className="border-t border-line">
                    <td className="py-2.5">
                      <UniBadge code={u.code} size="md" />
                    </td>
                    <td className="text-right">
                      {u.doneHours} <span className="text-muted">+ {u.plannedHours}</span>
                    </td>
                    <td className="text-right font-semibold">{formatPln(u.doneAmount)}</td>
                    <td className="text-right text-muted">{formatPln(u.plannedAmount)}</td>
                  </tr>
                ))}
                <tr className="border-t-2 border-ink">
                  <td className="py-2.5 font-semibold">Razem</td>
                  <td className="text-right">
                    {total.doneHours} <span className="text-muted">+ {total.plannedHours}</span>
                  </td>
                  <td className="text-right font-semibold">{formatPln(total.doneAmount)}</td>
                  <td className="text-right text-muted">{formatPln(total.plannedAmount)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {activeMonths.length > 0 && (
        <Card i={6} title="Szczegóły miesięcy">
          <ul className="divide-y divide-line">
            {activeMonths.map((p) => (
              <li key={p.month} className="py-3">
                <div className="flex items-start justify-between gap-3">
                  <span className="font-display text-lg first-letter:uppercase">{p.label}</span>
                  <span className="num text-right">
                    <span className="block font-semibold">{formatPln(p.done)}</span>
                    {p.planned > 0 && <span className="block text-xs text-muted">+ {formatPln(p.planned)} w planie</span>}
                  </span>
                </div>
                <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-ink-2">
                  {rows
                    .filter((r) => r.month === p.month)
                    .map((r) => (
                      <li key={r.universityId} className="num flex items-center gap-1.5">
                        <UniBadge code={r.universityId} /> {r.doneHours} h · {formatPln(r.doneAmount)}
                        {r.plannedHours > 0 && <span className="text-muted">(+{r.plannedHours} h)</span>}
                      </li>
                    ))}
                </ul>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
