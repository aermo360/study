import { GtmPanel } from "@/components/gtm/panel/GtmPanel";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { AbPanel } from "@/components/abtest/panel/AbPanel";
import { AdsPanel } from "@/components/ads/panel/AdsPanel";
import { AgencyPanel } from "@/components/agency/AgencyPanel";
import { AutoPanel } from "@/components/auto/panel/AutoPanel";
import { ClarityPanel } from "@/components/clarity/panel/ClarityPanel";
import { ContentPanel } from "@/components/content/panel/ContentPanel";
import { ConfirmButton } from "@/components/panel/ConfirmButton";
import { CopyLink } from "@/components/panel/CopyLink";
import { Card, Empty, PageTitle } from "@/components/panel/ui";
import { packMeta } from "@/lib/game/packs";
import { tasksOf } from "@/lib/game/packs/tasks";
import { stateOf } from "@/lib/agency/data";
import { finaleInS } from "@/lib/agency/rules";
import { formatClock, isUnlimited } from "@/lib/game/clock";
import { chatLog, clockOf, playersOf, sessionAnswers, standingsOf, teamsOf } from "@/lib/game/data";
import { requireOwnGame } from "@/lib/game/lecturer";
import { taskNumber } from "@/lib/game/progress";
import { classInsights } from "@/lib/game/standings";
import { addTeam, clockAction, deleteGame, deleteTeam, renameTeam, setTeamMode, toggleCards, toggleChat, toggleMessage, updatePlayer } from "../actions";

export const metadata = { title: "Gra · Study" };

const STATUS = { lobby: "Lobby: czekamy na graczy", running: "Gra trwa", paused: "Pauza", finished: "Koniec gry" } as const;

function ClockButton({ id, action, label, primary, confirm }: { id: number; action: string; label: string; primary?: boolean; confirm?: string }) {
  return (
    <form action={clockAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="action" value={action} />
      {confirm ? (
        <ConfirmButton message={confirm} className="btn btn-ghost">
          {label}
        </ConfirmButton>
      ) : (
        <button type="submit" className={primary ? "btn btn-primary" : "btn btn-ghost"}>
          {label}
        </button>
      )}
    </form>
  );
}

export default async function GamePage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const gameId = Number((await params).id);
  if (!Number.isInteger(gameId)) notFound();
  const { session } = await requireOwnGame(gameId);
  const [teams, players, standings, answers, chat] = await Promise.all([
    teamsOf(gameId),
    playersOf(gameId),
    standingsOf(gameId, session.game),
    sessionAnswers(gameId),
    chatLog(gameId),
  ]);
  const clock = clockOf(session);
  const pack = packMeta(session.game);
  // „Wojna agencji”: finał zaczyna się przed końcem czasu rund, więc liczymy do niego, a nie do zera na zegarze.
  const toFinale = pack.kind === "agency" ? finaleInS(clock.remainingS, session.durationMin, (await stateOf(gameId)).forcedRound) : clock.remainingS;
  const tasks = tasksOf(pack.id);
  const insights = classInsights(tasks, answers);
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const points = new Map(standings.players.map((p) => [p.id, p]));

  return (
    <>
      <PageTitle
        eyebrow={<Link href="/panel/gra">← Gry</Link>}
        sub={`${STATUS[clock.status]} · ${isUnlimited(session) ? "bez limitu czasu" : toFinale > 0 ? `do finału ${formatClock(toFinale)}` : "runda finałowa"} · ${players.filter((p) => !p.kicked).length} graczy`}
        actions={
          <>
            <Link href={`/panel/gra/${gameId}/ekran`} className="btn btn-primary" target="_blank">
              Otwórz rzutnik ↗
            </Link>
            <a href={`/panel/gra/${gameId}/csv`} className="btn btn-ghost">
              Wyniki CSV
            </a>
          </>
        }
      >
        {session.title}
      </PageTitle>

      {session.anonymizedAt && <p className="mb-4 text-sm text-muted">Dane studentów z tej gry zostały usunięte po 6 miesiącach. Punkty i oceny zostały, a zamiast prac zobaczysz stan początkowy zadań.</p>}

      <Card title="Sterowanie" i={1} aside={<CopyLink path={`/gra/${session.code}`} label="Kopiuj link do gry" />}>
        <p className="mb-4 text-sm text-muted">
          Studenci wchodzą na <strong className="text-ink">/gra</strong> i wpisują kod <span className="num text-3xl font-bold text-ink">{session.code}</span>
        </p>
        <div className="flex flex-wrap gap-2">
          {clock.status === "lobby" && <ClockButton id={gameId} action="start" label="▶ Start" primary />}
          {clock.status === "running" && <ClockButton id={gameId} action="pause" label="⏸ Pauza" />}
          {clock.status === "paused" && <ClockButton id={gameId} action="resume" label="▶ Wznów" primary />}
          {clock.status !== "lobby" && clock.status !== "finished" && !isUnlimited(session) && <ClockButton id={gameId} action="extend" label="+10 min" />}
          {session.status !== "finished" && !isUnlimited(session) && pack.kind !== "agency" && <ClockButton id={gameId} action="unlimit" label="♾️ Bez limitu" />}
          {clock.status !== "finished" && <ClockButton id={gameId} action="finish" label="🏁 Koniec" confirm={pack.kind === "agency" && toFinale > 0 ? "Zakończyć grę teraz? Finału jeszcze nie było. Jeśli otworzysz ją ponownie, od razu zacznie się finał, a pominięte rundy nie wrócą." : undefined} />}
          {clock.status === "finished" && <ClockButton id={gameId} action="reopen" label="↺ Otwórz grę ponownie" primary />}
          {pack.kind === "quest" && (
            <form action={toggleCards}>
              <input type="hidden" name="id" value={gameId} />
              <button type="submit" className="btn btn-ghost">
                Karty chaosu: {session.cardsEnabled ? "włączone" : "wyłączone"}
              </button>
            </form>
          )}
          <form action={toggleChat}>
            <input type="hidden" name="id" value={gameId} />
            <button type="submit" className="btn btn-ghost">
              Czat: {session.chatEnabled ? "włączony" : "wyłączony"}
            </button>
          </form>
        </div>
      </Card>

      <Card title="Drużyny i gracze" i={2} aside="Nazwy drużyn, przenoszenie graczy, wyrzucenie z gry">
        <div className="mb-4 flex flex-wrap items-end gap-4 text-sm">
          <form action={setTeamMode} className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="id" value={gameId} />
            <select name="teamMode" aria-label="Kto tworzy drużyny" defaultValue={session.teamMode} className="input w-auto py-1">
              <option value="fixed">Drużyny ustalam ja</option>
              <option value="open">Studenci mogą zakładać drużyny</option>
            </select>
            <label className="flex items-center gap-1">
              maks.
              <input name="maxTeams" type="number" min={1} max={12} defaultValue={session.maxTeams} className="input w-16 py-1" />
            </label>
            <button type="submit" className="btn btn-ghost btn-sm">
              Zapisz
            </button>
          </form>
          <form action={addTeam} className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="id" value={gameId} />
            <input name="name" className="input w-44 py-1" placeholder="Nowa drużyna" maxLength={24} required />
            <button type="submit" className="btn btn-ghost btn-sm">
              Dodaj drużynę
            </button>
          </form>
        </div>
        {standings.teams.length === 0 ? (
          <Empty>Nie ma jeszcze drużyn. Studenci założą je przy dołączaniu albo dodaj je powyżej.</Empty>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {standings.teams.map((t) => (
              <div key={t.id} className="rounded-xl border border-line p-4">
                <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                  <form action={renameTeam} className="flex items-center gap-1">
                    <input type="hidden" name="id" value={gameId} />
                    <input type="hidden" name="teamId" value={t.id} />
                    <span>{t.emoji}</span>
                    <input name="name" defaultValue={t.name} className="input w-40 py-1 font-semibold" maxLength={24} aria-label="Nazwa drużyny" />
                    <button type="submit" className="btn btn-ghost btn-sm">
                      Zmień
                    </button>
                    {t.members === 0 && (
                      <button type="submit" formAction={deleteTeam} className="btn btn-ghost btn-sm">
                        Usuń
                      </button>
                    )}
                  </form>
                  {pack.kind !== "agency" && (
                    <span className="num text-sm text-muted">
                      {t.score} pkt (średnio {t.average}
                      {t.bonus ? ` + bonus ${t.bonus}` : ""})
                    </span>
                  )}
                </div>
                <ul className="flex flex-col gap-2">
                  {players
                    .filter((p) => p.teamId === t.id)
                    .map((p) => (
                      <li key={p.id}>
                        <form action={updatePlayer} className="flex flex-wrap items-center gap-2 text-sm">
                          <input type="hidden" name="id" value={p.id} />
                          <input type="hidden" name="gameId" value={gameId} />
                          <span>{p.emoji}</span>
                          <input name="nickname" aria-label={`Nick gracza ${p.nickname}`} defaultValue={p.nickname} className="input w-36 py-1" maxLength={20} />
                          <select name="teamId" aria-label={`Drużyna gracza ${p.nickname}`} defaultValue={p.teamId} className="input w-36 py-1">
                            {teams.map((x) => (
                              <option key={x.id} value={x.id}>
                                {x.emoji} {x.name}
                              </option>
                            ))}
                          </select>
                          <label className="flex items-center gap-1 text-xs text-muted">
                            <input type="checkbox" name="kicked" defaultChecked={p.kicked} /> wyrzucony
                          </label>
                          <label className="flex items-center gap-1 text-xs text-muted">
                            <input type="checkbox" name="muted" defaultChecked={p.muted} /> wyciszony
                          </label>
                          <span className="num text-xs text-muted">{points.get(p.id)?.points ?? 0} pkt</span>
                          <button type="submit" className="btn btn-ghost btn-sm">
                            Zapisz
                          </button>
                        </form>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </Card>

      {pack.kind === "sim" && <AdsPanel gameId={gameId} players={players} />}
      {pack.kind === "agency" && <AgencyPanel session={session} />}
      {pack.kind === "gtm" && <GtmPanel gameId={gameId} players={players} />}
      {pack.kind === "auto" && <AutoPanel gameId={gameId} players={players} />}
      {pack.kind === "content" && <ContentPanel gameId={gameId} players={players} />}
      {pack.kind === "abtest" && <AbPanel gameId={gameId} players={players} />}
      {pack.kind === "clarity" && <ClarityPanel gameId={gameId} players={players} />}

      {pack.kind === "quest" && (
        <Card title="Co sprawia problem" i={3} aside="Odsetek błędów, kilku prób i podpowiedzi">
          {insights.concepts.length === 0 ? (
            <Empty>Dane pojawią się, gdy gracze zaczną odpowiadać.</Empty>
          ) : (
            <div className="grid gap-6 lg:grid-cols-2">
              <div>
                <h3 className="mb-2 text-sm font-semibold">Pojęcia</h3>
                <ul className="flex flex-col gap-1.5">
                  {insights.concepts.slice(0, 15).map((c) => (
                    <li key={c.concept} className="flex items-center gap-3 text-sm">
                      <span className="w-32 shrink-0 truncate">{c.concept}</span>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-paper-3">
                        <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.round(c.rate * 100)}%` }} />
                      </span>
                      <span className="num w-20 text-right text-xs text-muted">
                        {Math.round(c.rate * 100)}% z {c.attempts}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="mb-2 text-sm font-semibold">Najtrudniejsze zadania</h3>
                <ol className="flex flex-col gap-2 text-sm">
                  {insights.hardest.map((h) => (
                    <li key={h.taskId}>
                      <span className="num font-semibold">{taskNumber(tasks, byId.get(h.taskId)!)}</span> {h.prompt.replace(/[`*]/g, "").slice(0, 110)}
                      <span className="num text-xs text-muted"> · {Math.round(h.rate * 100)}% problemów</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}
        </Card>

      )}

      <Card title="Czat" i={4} aside="Oba kanały, od najnowszych. Przekleństwa są już zamienione na słowa z gry.">
        {chat.length === 0 ? (
          <Empty>Nikt jeszcze nie napisał.</Empty>
        ) : (
          <ul className="flex flex-col gap-1.5 text-sm">
            {chat.map((m) => (
              <li key={m.id} className={`flex flex-wrap items-baseline gap-2 ${m.hidden ? "opacity-40 line-through" : ""}`}>
                <span className="text-xs text-muted">{m.channel === "all" ? "🌍 wszyscy" : `🛡️ ${m.teamName}`}</span>
                <strong>
                  {m.emoji} {m.nickname}
                </strong>
                <span className="min-w-0 break-words">{m.text}</span>
                {m.censored && <span className="text-xs text-muted">🥙 ocenzurowane</span>}
                <form action={toggleMessage} className="ml-auto">
                  <input type="hidden" name="id" value={m.id} />
                  <input type="hidden" name="gameId" value={gameId} />
                  <input type="hidden" name="hidden" value={m.hidden ? "0" : "1"} />
                  <button type="submit" className="btn btn-ghost btn-sm">
                    {m.hidden ? "Przywróć" : "Ukryj"}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <form action={deleteGame} className="mt-8">
        <input type="hidden" name="id" value={gameId} />
        <ConfirmButton message="Usunąć grę razem z graczami i wynikami? Tego nie da się cofnąć.">Usuń grę</ConfirmButton>
      </form>
    </>
  );
}
