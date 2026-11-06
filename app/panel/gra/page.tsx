import Link from "next/link";
import { connection } from "next/server";
import { Card, Empty, Field, PageTitle, btnCls } from "@/components/panel/ui";
import { listGroupsOverview } from "@/lib/data";
import { TEAM_NAME_IDEAS } from "@/lib/game/copy";
import { clockOf, listSessions, playersOf } from "@/lib/game/data";
import { allTasks } from "@/lib/game/bank";
import { formatWarsaw } from "@/lib/time";
import { createGame } from "./actions";

export const metadata = { title: "Gra · Study" };

const STATUS = { lobby: "Lobby", running: "Trwa", paused: "Pauza", finished: "Koniec" } as const;

export default async function GamesPage() {
  await connection();
  const [sessions, groups] = await Promise.all([listSessions(), listGroupsOverview(new Date())]);
  const counts = await Promise.all(sessions.map((s) => playersOf(s.id).then((p) => p.filter((x) => !x.kicked).length)));
  const tasks = allTasks().filter((t) => !t.rematch);
  const minutes = Math.round(tasks.reduce((s, t) => s + t.minutes, 0));

  return (
    <>
      <PageTitle
        eyebrow="Podstawy HTML i CSS"
        sub={`Drużynowa gra na zajęcia: ${tasks.length} zadań, ok. ${minutes} min dla przeciętnego studenta.`}
        actions={
          <Link href="/panel/gra/sprawdz" className="btn btn-ghost">
            Sprawdź bank zadań
          </Link>
        }
      >
        Bitwa o &lt;body&gt;
      </PageTitle>

      <Card title="Gry" i={1}>
        {sessions.length === 0 ? (
          <Empty>Nie ma jeszcze żadnej gry. Załóż pierwszą poniżej.</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {sessions.map((s, i) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <Link href={`/panel/gra/${s.id}`} className="font-semibold hover:text-accent">
                  {s.title}
                </Link>
                <span className="text-sm text-muted">
                  kod <span className="num font-semibold text-ink">{s.code}</span> · {STATUS[clockOf(s).status]} · {counts[i]} graczy · {formatWarsaw(s.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Nowa gra" i={2}>
        <form action={createGame} className="grid gap-4 sm:grid-cols-2">
          <Field label="Tytuł">
            <input name="title" className="input" defaultValue="Bitwa o <body>: powtórka HTML i CSS" required maxLength={120} />
          </Field>
          <Field label="Grupa (opcjonalnie)">
            <select name="groupId" className="input" defaultValue="">
              <option value="">—</option>
              {groups.map(({ group, courseName }) => (
                <option key={group.id} value={group.id}>
                  {group.name} · {courseName}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Czas gry (min)">
            <input name="durationMin" type="number" min={5} max={240} defaultValue={90} className="input" required />
          </Field>
          <Field label="Maks. osób w drużynie">
            <input name="maxTeamSize" type="number" min={1} max={12} defaultValue={4} className="input" required />
          </Field>
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input type="checkbox" name="cardsEnabled" defaultChecked /> Karty chaosu (łagodny sabotaż, bez odbierania punktów)
          </label>
          <fieldset className="grid gap-2 sm:col-span-2 sm:grid-cols-2">
            <legend className="mb-2 text-xs font-semibold text-ink-2">Drużyny (puste pola pomijam, min. 2)</legend>
            {TEAM_NAME_IDEAS.map((name, i) => (
              <input key={i} name={`team${i}`} className="input" defaultValue={i < 6 ? name : ""} placeholder={name} maxLength={40} />
            ))}
          </fieldset>
          <div className="sm:col-span-2">
            <button type="submit" className={btnCls}>
              Załóż grę
            </button>
          </div>
        </form>
      </Card>
    </>
  );
}
