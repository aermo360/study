"use client";

import Link from "next/link";
import { useActionState } from "react";
import { UNIVERSITIES, UNIVERSITY_CODES } from "@/lib/universities";
import { applyPlanImport, previewPlanImport, type PreviewState } from "./actions";

function Pill({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "new" | "warn" }) {
  const cls = {
    neutral: "bg-paper-3 text-ink-2",
    new: "bg-moss-soft text-moss",
    warn: "bg-amber-soft text-ink",
  }[tone];
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${cls}`}>{children}</span>;
}

export function ImportForm({ defaultSemester }: { defaultSemester: string }) {
  const [preview, previewAction, previewing] = useActionState<PreviewState, FormData>(previewPlanImport, { stage: "idle" });
  const [applied, applyAction, applying] = useActionState<PreviewState, FormData>(applyPlanImport, { stage: "idle" });

  if (applied.stage === "done") {
    return (
      <div className="card rise p-6">
        <h2 className="font-display mb-2 text-xl">Plan zaimportowany</h2>
        <p className="text-sm text-ink-2">
          Dodano {applied.created.sessions} zajęć, {applied.created.groups} grup i {applied.created.courses} przedmiotów.
          {applied.updated > 0 && ` Zaktualizowano ${applied.updated} zajęć.`}
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/panel" className="btn btn-primary">
            Przejdź do pulpitu
          </Link>
          <Link href="/panel/groups" className="btn btn-ghost">
            Zobacz grupy
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <form action={previewAction} className="card rise mb-6 grid gap-4 p-5 sm:grid-cols-[minmax(0,1.5fr)_minmax(0,0.8fr)_minmax(0,1.7fr)_auto] sm:items-end sm:p-6">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-ink-2">Uczelnia</span>
          <select name="universityCode" defaultValue="dsw" className="input">
            {UNIVERSITY_CODES.map((c) => (
              <option key={c} value={c}>
                {UNIVERSITIES[c].name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-ink-2">Semestr</span>
          <input name="semester" defaultValue={defaultSemester} className="input" required />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-ink-2">Plik CSV („Plan dla prowadzącego”)</span>
          <input
            name="file"
            type="file"
            accept=".csv,text/csv"
            required
            className="input file:mr-3 file:rounded-md file:border-0 file:bg-paper-3 file:px-3 file:py-1 file:text-sm file:font-semibold"
          />
        </label>
        <button type="submit" disabled={previewing} className="btn btn-primary disabled:opacity-60">
          {previewing ? "Sprawdzam…" : "Pokaż podgląd"}
        </button>
        {preview.stage === "idle" && preview.error && (
          <p role="alert" className="rounded-lg bg-accent-soft px-3 py-2 text-sm sm:col-span-4">
            {preview.error}
          </p>
        )}
      </form>

      {preview.stage === "preview" && (
        <section className="card rise p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-xl">Podgląd importu</h2>
            <span className="text-sm text-muted">
              {preview.lecturer && `${preview.lecturer} · `}
              {preview.summary.range && `${preview.summary.range[0]} – ${preview.summary.range[1]}`}
            </span>
          </div>

          <div className="mb-5 grid gap-3 sm:grid-cols-4">
            {[
              ["Nowe zajęcia", `${preview.summary.newSessions}`, `${preview.summary.newHours} h dydaktycznych`],
              ["Nowe grupy", `${preview.summary.newGroups.length}`, ""],
              ["Nowe przedmioty", `${preview.summary.newCourses.length}`, ""],
              ["Bez zmian / zmienione", `${preview.summary.unchanged} / ${preview.summary.updated.length}`, ""],
            ].map(([label, value, hint]) => (
              <div key={label} className="rounded-xl bg-paper-3/60 px-4 py-3">
                <div className="eyebrow">{label}</div>
                <div className="font-display num mt-1 text-2xl">{value}</div>
                {hint && <div className="text-xs text-muted">{hint}</div>}
              </div>
            ))}
          </div>

          {preview.summary.newGroups.length > 0 && (
            <div className="mb-5">
              <h3 className="mb-2 text-sm font-semibold">Grupy do utworzenia</h3>
              <ul className="divide-y divide-line text-sm">
                {preview.summary.newGroups.map((g) => (
                  <li key={`${g.name}|${g.courseName}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                    <span className="font-medium">{g.name}</span>
                    <span className="text-muted">{g.courseName}</span>
                    <Pill tone="new">{g.mode}</Pill>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {preview.summary.updated.length > 0 && (
            <div className="mb-5">
              <h3 className="mb-2 text-sm font-semibold">Zmiany w istniejących zajęciach</h3>
              <ul className="divide-y divide-line text-sm">
                {preview.summary.updated.map((u, i) => (
                  <li key={i} className="flex flex-wrap gap-x-3 py-2">
                    <span className="num w-40 text-muted">{u.when}</span>
                    <span className="font-medium">{u.group}</span>
                    <span>{u.changes.join(", ")}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {preview.summary.missing.length > 0 && (
            <div className="mb-5 rounded-xl bg-amber-soft px-4 py-3 text-sm">
              <strong>{preview.summary.missing.length} zaplanowanych zajęć nie ma już w planie</strong> — nie zostaną usunięte,
              sprawdź je i ewentualnie oznacz jako odwołane:
              <ul className="mt-2 list-disc pl-5">
                {preview.summary.missing.map((m, i) => (
                  <li key={i}>
                    {m.when} · {m.group}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {preview.errors.length > 0 && (
            <div className="mb-5 rounded-xl bg-accent-soft px-4 py-3 text-sm">
              <strong>Pominięte wiersze ({preview.errors.length}):</strong>
              <ul className="mt-1 list-disc pl-5">
                {preview.errors.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </div>
          )}

          <form action={applyAction} className="flex flex-wrap items-center gap-3">
            <input type="hidden" name="text" value={preview.text} />
            <input type="hidden" name="universityCode" value={preview.universityCode} />
            <input type="hidden" name="semester" value={preview.semester} />
            <button
              type="submit"
              disabled={applying || (preview.summary.newSessions === 0 && preview.summary.updated.length === 0)}
              className="btn btn-accent disabled:opacity-50"
            >
              {applying ? "Importuję…" : "Importuj do panelu"}
            </button>
            <span className="text-xs text-muted">
              Ponowny import tego samego planu niczego nie zdubluje. Statusy i tematy zajęć zostają bez zmian.
            </span>
          </form>
        </section>
      )}
    </>
  );
}
