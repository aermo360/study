/**
 * Ranking drużyn i graczy, bonusy drużynowe, nagrody na koniec i mapa ciepła pojęć dla prowadzącego.
 * Czyste funkcje: wszystko liczone z wierszy odpowiedzi jednej sesji.
 */
import { answerClean, finished, mainTasks, worldIdsOf, type AnswerLite } from "./progress";
import { BOSS_TEAM_BONUS, WORLD_FIRST_BONUS, longestStreak } from "./scoring";
import type { Task, WorldId } from "./types";

export type PlayerLite = { id: number; teamId: number; nickname: string; emoji: string; kicked: boolean; createdAt?: Date };
export type TeamLite = { id: number; name: string; emoji: string; position: number };
export type SessionAnswer = AnswerLite & { playerId: number; points: number };

export type PlayerStanding = {
  id: number;
  teamId: number;
  nickname: string;
  emoji: string;
  points: number;
  solved: number;
  /** Ukończone światy (bez bossa). */
  worlds: number;
  bossBeaten: boolean;
};

export type TeamStanding = {
  id: number;
  name: string;
  emoji: string;
  members: number;
  /** Średnia punktów na członka (zaokrąglona). */
  average: number;
  bonus: number;
  score: number;
  /** Światy, w których drużyna była pierwsza (dla feedu i podium). */
  firstIn: WorldId[];
  bossBonus: boolean;
};

function groupBy<T, K>(items: T[], key: (t: T) => K): Map<K, T[]> {
  const m = new Map<K, T[]>();
  for (const it of items) {
    const k = key(it);
    const list = m.get(k);
    if (list) list.push(it);
    else m.set(k, [it]);
  }
  return m;
}

/** Kiedy gracz ukończył świat (ostatnie zadanie główne), albo null. */
function worldDoneAt(tasks: Task[], answers: Map<string, AnswerLite>, world: WorldId): Date | null {
  const main = mainTasks(tasks, world);
  if (!main.length) return null;
  let last = 0;
  for (const t of main) {
    const a = answers.get(t.id);
    if (!finished(a)) return null;
    last = Math.max(last, a!.finishedAt!.getTime());
  }
  return new Date(last);
}

/** Kiedy gracz pokonał bossa (pierwszego), albo null. */
function bossAt(list: SessionAnswer[], bossIds: Set<string>): number | null {
  const times = list.filter((a) => bossIds.has(a.taskId) && a.status === "solved").map((a) => a.finishedAt?.getTime() ?? 0);
  return times.length ? Math.min(...times) : null;
}

type Attendance = { joined: number; done: number | null };

/**
 * Najwcześniejsza chwila, w której warunek spełniali wszyscy (albo `need` z nich) obecni wtedy członkowie.
 * Kto dołączył później, nie odbiera drużynie zdobytego bonusu (decyzja z 27.12.2026).
 */
function reachedAt(list: Attendance[], need: (present: number) => number): number | null {
  const times = list.flatMap((p) => (p.done === null ? [] : [p.done])).sort((a, b) => a - b);
  for (const at of times) {
    const present = list.filter((p) => p.joined <= at);
    if (present.length && present.filter((p) => p.done !== null && p.done <= at).length >= need(present.length)) return at;
  }
  return null;
}

export function computeStandings(
  tasks: Task[],
  teams: TeamLite[],
  players: PlayerLite[],
  answers: SessionAnswer[],
): { teams: TeamStanding[]; players: PlayerStanding[] } {
  const active = players.filter((p) => !p.kicked);
  const byPlayer = groupBy(answers, (a) => a.playerId);
  const bossIds = new Set(tasks.filter((t) => t.boss).map((t) => t.id));
  const bossWorlds = new Set(tasks.filter((t) => t.boss).map((t) => t.world));
  const worldIds = worldIdsOf(tasks);

  const doneAt = new Map<number, Map<WorldId, Date | null>>();
  const playerRows: PlayerStanding[] = active.map((p) => {
    const list = byPlayer.get(p.id) ?? [];
    const map = new Map(list.map((a) => [a.taskId, a]));
    const worlds = new Map<WorldId, Date | null>();
    for (const w of worldIds) worlds.set(w, worldDoneAt(tasks, map, w));
    doneAt.set(p.id, worlds);
    return {
      id: p.id,
      teamId: p.teamId,
      nickname: p.nickname,
      emoji: p.emoji,
      points: list.reduce((s, a) => s + a.points, 0),
      solved: list.filter((a) => a.status === "solved").length,
      worlds: worldIds.filter((w) => !bossWorlds.has(w) && worlds.get(w)).length,
      bossBeaten: list.some((a) => bossIds.has(a.taskId) && a.status === "solved"),
    };
  });

  const members = groupBy(playerRows, (p) => p.teamId);

  const joinedAt = new Map(active.map((p) => [p.id, p.createdAt?.getTime() ?? 0]));

  // Pierwsza drużyna, w której wszyscy obecni ukończyli świat.
  const firstIn = new Map<number, WorldId[]>();
  for (const w of worldIds.map((id) => ({ id }))) {
    if (bossWorlds.has(w.id)) continue;
    let best: { team: number; at: number } | null = null;
    for (const t of teams) {
      const list = members.get(t.id) ?? [];
      if (!list.length) continue;
      const at = reachedAt(
        list.map((p) => ({ joined: joinedAt.get(p.id)!, done: doneAt.get(p.id)!.get(w.id)?.getTime() ?? null })),
        (present) => present,
      );
      if (at === null) continue;
      if (!best || at < best.at) best = { team: t.id, at };
    }
    if (best) firstIn.set(best.team, [...(firstIn.get(best.team) ?? []), w.id]);
  }

  const teamRows: TeamStanding[] = [...teams]
    .sort((a, b) => a.position - b.position)
    .map((t) => {
      const list = members.get(t.id) ?? [];
      const average = list.length ? Math.round(list.reduce((s, p) => s + p.points, 0) / list.length) : 0;
      const first = firstIn.get(t.id) ?? [];
      const bossBonus =
        reachedAt(
          list.map((p) => ({ joined: joinedAt.get(p.id)!, done: bossAt(byPlayer.get(p.id) ?? [], bossIds) })),
          (present) => Math.ceil(present / 2),
        ) !== null;
      const bonus = first.length * WORLD_FIRST_BONUS + (bossBonus ? BOSS_TEAM_BONUS : 0);
      return { id: t.id, name: t.name, emoji: t.emoji, members: list.length, average, bonus, score: average + bonus, firstIn: first, bossBonus };
    })
    .sort((a, b) => b.score - a.score);

  playerRows.sort((a, b) => b.points - a.points || b.solved - a.solved);
  return { teams: teamRows, players: playerRows };
}

// ---- Nagrody --------------------------------------------------------------------

export type Award = { key: string; title: string; emoji: string; playerId: number; nickname: string; value: number; unit: string };

export function computeAwards(
  tasks: Task[],
  players: PlayerLite[],
  answers: SessionAnswer[],
  cardsPlayed: { playedBy: number | null }[],
): Award[] {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const active = players.filter((p) => !p.kicked);
  const byPlayer = groupBy(answers, (a) => a.playerId);

  const stat = (fn: (list: SessionAnswer[], p: PlayerLite) => number) =>
    active.map((p) => ({ p, v: fn(byPlayer.get(p.id) ?? [], p) }));

  const solvedOf = (list: SessionAnswer[], pred: (t: Task, a: SessionAnswer) => boolean) =>
    list.filter((a) => a.status === "solved" && byId.has(a.taskId) && pred(byId.get(a.taskId)!, a)).length;

  const defs: { key: string; title: string; emoji: string; unit: string; values: { p: PlayerLite; v: number }[] }[] = [
    { key: "mvp", title: "MVP", emoji: "👑", unit: "pkt", values: stat((l) => l.reduce((s, a) => s + a.points, 0)) },
    {
      key: "streak",
      title: "Najdłuższa seria",
      emoji: "🔥",
      unit: "z rzędu",
      values: stat((l) =>
        longestStreak(l.filter((a) => finished(a)).map((a) => ({ correct: a.status === "solved", finishedAt: a.finishedAt! }))),
      ),
    },
    { key: "sniper", title: "Snajper", emoji: "🎯", unit: "selektorów", values: stat((l) => solvedOf(l, (t) => t.type === "selector")) },
    {
      key: "pixel",
      title: "Pixel-perfect",
      emoji: "🖼️",
      unit: "bez podpowiedzi",
      values: stat((l) => solvedOf(l, (t, a) => t.type === "code" && t.variant === "mimic" && a.hintsUsed === 0)),
    },
    { key: "comeback", title: "Comeback", emoji: "🔁", unit: "rewanży", values: stat((l) => l.filter((a) => a.isRematch && a.status === "solved").length) },
    {
      key: "kamikaze",
      title: "Kamikaze",
      emoji: "🃏",
      unit: "kart",
      values: stat((_, p) => cardsPlayed.filter((c) => c.playedBy === p.id).length),
    },
  ];

  const awards: Award[] = [];
  for (const d of defs) {
    const best = [...d.values].sort((a, b) => b.v - a.v)[0];
    if (best && best.v > 0) {
      awards.push({ key: d.key, title: d.title, emoji: d.emoji, playerId: best.p.id, nickname: best.p.nickname, value: best.v, unit: d.unit });
    }
  }
  return awards;
}

// ---- Wnioski dla prowadzącego ---------------------------------------------------------

export type ConceptHeat = { concept: string; attempts: number; problems: number; rate: number };
export type HardTask = { taskId: string; prompt: string; world: WorldId; attempts: number; problems: number; rate: number };

/** Odsetek ukończeń „nieczystych” (błąd, kilka prób, podpowiedź) na pojęcie i na zadanie. */
export function classInsights(tasks: Task[], answers: SessionAnswer[]): { concepts: ConceptHeat[]; hardest: HardTask[] } {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const concepts = new Map<string, { attempts: number; problems: number }>();
  const perTask = new Map<string, { attempts: number; problems: number }>();
  for (const a of answers) {
    const t = byId.get(a.taskId);
    if (!t || !finished(a)) continue;
    const problem = answerClean(t, a) ? 0 : 1;
    for (const c of t.concepts) {
      const e = concepts.get(c) ?? { attempts: 0, problems: 0 };
      e.attempts++;
      e.problems += problem;
      concepts.set(c, e);
    }
    const e = perTask.get(t.id) ?? { attempts: 0, problems: 0 };
    e.attempts++;
    e.problems += problem;
    perTask.set(t.id, e);
  }
  const rate = (e: { attempts: number; problems: number }) => (e.attempts ? e.problems / e.attempts : 0);
  return {
    concepts: [...concepts.entries()]
      .map(([concept, e]) => ({ concept, ...e, rate: rate(e) }))
      .sort((a, b) => b.rate - a.rate || b.attempts - a.attempts),
    hardest: [...perTask.entries()]
      .filter(([, e]) => e.attempts >= 2)
      .map(([taskId, e]) => ({ taskId, prompt: byId.get(taskId)!.prompt, world: byId.get(taskId)!.world, ...e, rate: rate(e) }))
      .sort((a, b) => b.rate - a.rate || b.attempts - a.attempts)
      .slice(0, 5),
  };
}
