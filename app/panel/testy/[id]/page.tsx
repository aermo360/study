import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyLink } from "@/components/panel/CopyLink";
import { PageTitle, Stat, UniBadge } from "@/components/panel/ui";
import { requireUser } from "@/lib/auth-guard";
import { ownTest, submissionsOf } from "@/lib/tests/data";
import { formatNumber } from "@/lib/tests/grade";
import { testStats } from "@/lib/tests/stats";
import { toggleAction } from "../actions";
import { QuestionsEditor } from "./QuestionsEditor";
import { Results } from "./Results";
import { Settings } from "./Settings";

export const metadata = { title: "Test · Study" };

const TABS = [
  { id: "wyniki", label: "Wyniki i statystyki" },
  { id: "pytania", label: "Pytania i klucz" },
  { id: "ustawienia", label: "Ustawienia" },
] as const;

function Toggle({ id, field, on, label, hint }: { id: number; field: "isOpen" | "showHints" | "showResults"; on: boolean; label: string; hint: string }) {
  return (
    <form action={toggleAction} className="contents">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="field" value={field} />
      <input type="hidden" name="value" value={on ? "0" : "1"} />
      <button type="submit" title={hint} className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition ${on ? "border-moss bg-moss-soft text-moss" : "border-line bg-paper text-muted hover:text-ink"}`}>
        <span className={`inline-block size-2.5 rounded-full ${on ? "bg-moss" : "bg-line-strong"}`} aria-hidden />
        {label}: <b>{on ? "tak" : "nie"}</b>
      </button>
    </form>
  );
}

export default async function TestPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const user = await requireUser();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const test = await ownTest(user.id, id);
  if (!test) notFound();
  const tabParam = (await searchParams).tab;
  const tab = TABS.find((t) => t.id === tabParam)?.id ?? "wyniki";
  const subs = await submissionsOf(test.id);
  const stats = testStats(test.questions, subs);
  const path = `/t/${test.shareId}`;

  return (
    <>
      <div className="mb-2 text-sm">
        <Link href="/panel/testy" className="text-muted hover:text-ink">
          ← Testy
        </Link>
      </div>
      <PageTitle
        eyebrow={
          <span className="flex items-center gap-2">
            <UniBadge code={test.universityCode} /> Test · {test.questions.length} pytań
          </span>
        }
        actions={
          <>
            <CopyLink path={path} label="Kopiuj link dla studentów" />
            <a href={path} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
              Otwórz test ↗
            </a>
          </>
        }
      >
        {test.title}
      </PageTitle>

      <div className="rise mb-6 flex flex-wrap items-center gap-2">
        <Toggle id={test.id} field="isOpen" on={test.isOpen} label="Przyjmuje odpowiedzi" hint="Zamknięty test można oglądać, ale nie da się wysłać odpowiedzi." />
        <Toggle id={test.id} field="showHints" on={test.showHints} label="Podpowiedzi" hint="Dymek „Gdzie to znaleźć?” przy pytaniach." />
        <Toggle id={test.id} field="showResults" on={test.showResults} label="Wyniki widoczne dla studentów" hint="Po włączeniu każdy zobaczy pod tym samym linkiem swoją ocenę i klucz." />
        <span className="ml-auto truncate text-xs text-muted">{path}</span>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat i={0} label="Odpowiedzi" value={stats.submissions.length} />
        <Stat i={1} label="Średni wynik" value={stats.avgPct === null ? "—" : `${formatNumber(stats.avgPct)}%`} hint={stats.medianPct === null ? undefined : `mediana ${formatNumber(Math.round(stats.medianPct * 10) / 10)}%`} />
        <Stat
          i={2}
          label="Pytania bez klucza"
          value={stats.noKey}
          hint={
            stats.noKey ? (
              <Link href="?tab=pytania" className="link">
                ustaw klucz
              </Link>
            ) : (
              "wszystkie ocenia klucz"
            )
          }
        />
        <Stat i={3} label="Do oceny ręcznej" value={stats.pending} hint="pytania otwarte i bez klucza" />
      </div>

      <nav className="mb-6 flex gap-1 border-b border-line" aria-label="Zakładki testu">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={`?tab=${t.id}`}
            aria-current={tab === t.id ? "page" : undefined}
            className={`-mb-px border-b-2 px-3 py-2 text-sm ${tab === t.id ? "border-ink font-semibold text-ink" : "border-transparent text-muted hover:text-ink"}`}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {tab === "wyniki" && <Results test={test} stats={stats} />}
      {tab === "pytania" && <QuestionsEditor test={test} stats={stats} />}
      {tab === "ustawienia" && <Settings test={test} />}
    </>
  );
}
