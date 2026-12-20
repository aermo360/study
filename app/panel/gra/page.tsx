import { requireGames } from "@/lib/auth-guard";
import Link from "next/link";
import { connection } from "next/server";
import { Card, Empty, PageTitle } from "@/components/panel/ui";
import { listGroupsOverview } from "@/lib/data";
import { clockOf, listSessions, playersOf } from "@/lib/game/data";
import { NewGameForm, type PackChoice } from "@/components/game/NewGameForm";
import { availablePacks, packMeta } from "@/lib/game/packs";
import { tasksOf } from "@/lib/game/packs/tasks";
import { CLIENTS } from "@/lib/agency/clients";
import { SCENARIO_LIST } from "@/lib/ads/scenarios";
import { ROUNDS as AB_ROUNDS } from "@/lib/abtest/rounds";
import { ROUNDS as CLARITY_ROUNDS } from "@/lib/clarity/rounds";
import { AUTO_SCENARIO_LIST } from "@/lib/auto/scenarios";
import { CONTENT_SCENARIO_LIST } from "@/lib/content/server";
import { GTM_SCENARIO_LIST } from "@/lib/gtm/scenarios";
import { formatWarsaw } from "@/lib/time";
import { createGame } from "./actions";

export const metadata = { title: "Gra · Study" };

const STATUS = { lobby: "Lobby", running: "Trwa", paused: "Pauza", finished: "Koniec" } as const;

export default async function GamesPage() {
  await connection();
  const user = await requireGames();
  const [sessions, groups] = await Promise.all([listSessions(user.id), listGroupsOverview(user.id, new Date())]);
  const counts = await Promise.all(sessions.map((s) => playersOf(s.id).then((p) => p.filter((x) => !x.kicked).length)));
  const packs: PackChoice[] = availablePacks().map((p) => {
    if (p.kind === "agency") {
      return { id: p.id, kind: p.kind, name: p.name, course: p.course, defaultTitle: p.defaultTitle, defaultMinutes: p.defaultMinutes, teamNames: p.teamNames, tasks: CLIENTS.length, minutes: p.defaultMinutes };
    }
    if (p.kind === "sim") {
      return { id: p.id, kind: p.kind, name: p.name, course: p.course, defaultTitle: p.defaultTitle, defaultMinutes: p.defaultMinutes, teamNames: p.teamNames, tasks: SCENARIO_LIST.length, minutes: SCENARIO_LIST.reduce((s, x) => s + x.minutes, 0) };
    }
    if (p.kind === "gtm") {
      return { id: p.id, kind: p.kind, name: p.name, course: p.course, defaultTitle: p.defaultTitle, defaultMinutes: p.defaultMinutes, teamNames: p.teamNames, tasks: GTM_SCENARIO_LIST.length, minutes: GTM_SCENARIO_LIST.reduce((s, x) => s + x.minutes, 0) };
    }
    if (p.kind === "auto") {
      return { id: p.id, kind: p.kind, name: p.name, course: p.course, defaultTitle: p.defaultTitle, defaultMinutes: p.defaultMinutes, teamNames: p.teamNames, tasks: AUTO_SCENARIO_LIST.length, minutes: AUTO_SCENARIO_LIST.reduce((s, x) => s + x.minutes, 0) };
    }
    if (p.kind === "content") {
      return { id: p.id, kind: p.kind, name: p.name, course: p.course, defaultTitle: p.defaultTitle, defaultMinutes: p.defaultMinutes, teamNames: p.teamNames, tasks: CONTENT_SCENARIO_LIST.length, minutes: CONTENT_SCENARIO_LIST.reduce((s, x) => s + x.minutes, 0) };
    }
    if (p.kind === "abtest") {
      return { id: p.id, kind: p.kind, name: p.name, course: p.course, defaultTitle: p.defaultTitle, defaultMinutes: p.defaultMinutes, teamNames: p.teamNames, tasks: AB_ROUNDS.length, minutes: p.defaultMinutes };
    }
    if (p.kind === "clarity") {
      return { id: p.id, kind: p.kind, name: p.name, course: p.course, defaultTitle: p.defaultTitle, defaultMinutes: p.defaultMinutes, teamNames: p.teamNames, tasks: CLARITY_ROUNDS.length, minutes: p.defaultMinutes };
    }
    const main = tasksOf(p.id).filter((t) => !t.rematch);
    return { id: p.id, kind: p.kind, name: p.name, course: p.course, defaultTitle: p.defaultTitle, defaultMinutes: p.defaultMinutes, teamNames: p.teamNames, tasks: main.length, minutes: Math.round(main.reduce((s, t) => s + t.minutes, 0)) };
  });

  return (
    <>
      <PageTitle
        eyebrow="Gry na zajęcia"
        sub={packs.map((p) => `${p.name}: ${p.tasks} ${p.kind === "sim" || p.kind === "gtm" || p.kind === "auto" || p.kind === "content" ? "scenariusze" : p.kind === "abtest" || p.kind === "clarity" ? "rund" : "zadań"}, ok. ${p.minutes} min`).join(" · ")}
        actions={
          <Link href="/panel/gra/sprawdz" className="btn btn-ghost">
            Sprawdź bank zadań
          </Link>
        }
      >
        Gry drużynowe
      </PageTitle>

      <Card title="Gry" i={1}>
        {sessions.length === 0 ? (
          <Empty>Nie ma jeszcze żadnej gry. Załóż pierwszą poniżej.</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {sessions.map((s, i) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <Link href={`/panel/gra/${s.id}`} className="font-semibold hover:text-accent">
                  {s.title} <span className="text-xs font-normal text-muted">· {packMeta(s.game).name}</span>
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
        <NewGameForm
          action={createGame}
          packs={packs}
          groups={groups.map(({ group, courseName }) => ({ id: group.id, label: `${group.name} · ${courseName}` }))}
        />
      </Card>
    </>
  );
}
