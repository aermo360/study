import { currentUser } from "@/lib/auth-guard";
import { ownsGame } from "@/lib/game/lecturer";
import { campaignsOfSession, configOf } from "@/lib/ads/data";
import { SCENARIO_LIST } from "@/lib/ads/scenarios";
import { abConfigOf, playsOfSession as abPlaysOfSession, stateOf as abStateOf } from "@/lib/abtest/data";
import { roundById as abRoundById } from "@/lib/abtest/rounds";
import { autoConfigOf, workspacesOfSession as autoWorkspacesOfSession } from "@/lib/auto/data";
import { clarityConfigOf, playsOfSession as clarityPlaysOfSession, stateOf as clarityStateOf } from "@/lib/clarity/data";
import { roundById as clarityRoundById } from "@/lib/clarity/rounds";
import { AUTO_SCENARIO_LIST } from "@/lib/auto/scenarios";
import { contentConfigOf, workspacesOfSession as contentWorkspacesOfSession } from "@/lib/content/data";
import { contentSummary } from "@/lib/content/server";
import { gtmConfigOf, workspacesOfSession } from "@/lib/gtm/data";
import { GTM_SCENARIO_LIST } from "@/lib/gtm/scenarios";
import { clientById } from "@/lib/agency/clients";
import { rankingOf } from "@/lib/agency/ranking";
import { sessionById, standingsOf, teamsOf } from "@/lib/game/data";

/** Komórka CSV. Tekst zaczynający się od = + - @ dostaje apostrof, żeby arkusz nie potraktował go jak formuły (nick „-2+3”). */
const cell = (v: string | number) => {
  const text = typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v);
  return `"${text.replaceAll('"', '""')}"`;
};

/** Wyniki gry do arkusza: gracz, drużyna, punkty, zadania, światy. */
export async function GET(_req: Request, ctx: RouteContext<"/panel/gra/[id]/csv">) {
  const user = await currentUser();
  if (!user) return new Response("Brak dostępu", { status: 401 });
  const id = Number((await ctx.params).id);
  const session = Number.isInteger(id) ? await sessionById(id) : null;
  if (!ownsGame(user, session)) return new Response("Nie ma takiej gry", { status: 404 });
  const [standings, teams] = await Promise.all([standingsOf(id, session.game), teamsOf(id)]);
  const teamName = new Map(teams.map((t) => [t.id, t.name]));
  let rows: (string | number)[][] = [
    ["miejsce", "nick", "drużyna", "punkty", "zadania zaliczone", "światy ukończone", "boss"],
    ...standings.players.map((p, i) => [i + 1, p.nickname, teamName.get(p.teamId) ?? "", p.points, p.solved, p.worlds, p.bossBeaten ? "tak" : "nie"]),
  ];
  if (session.game === "ads") {
    // Symulator: procent i punkty za każdy scenariusz zamiast światów i bossa.
    const [config, campaigns] = await Promise.all([configOf(id), campaignsOfSession(id)]);
    const scenarios = SCENARIO_LIST.filter((s) => config.scenarios.includes(s.id));
    rows = [
      ["nick", "grupa", "punkty razem", ...scenarios.flatMap((s) => [`${s.title}: %`, `${s.title}: pkt`, `${s.title}: publikacje`])],
      ...standings.players.map((p) => [
        p.nickname,
        teamName.get(p.teamId) ?? "",
        p.points,
        ...scenarios.flatMap((s) => {
          const c = campaigns.find((x) => x.playerId === p.id && x.scenarioId === s.id);
          return [c?.grade?.pct ?? "", c?.grade?.points ?? "", c?.publishes ?? 0];
        }),
      ]),
    ];
  }
  if (session.game === "gtm") {
    // Menedżer tagów: procent, punkty i liczba publikacji za każde zadanie.
    const [config, ws] = await Promise.all([gtmConfigOf(id), workspacesOfSession(id)]);
    const scenarios = GTM_SCENARIO_LIST.filter((s) => config.scenarios.includes(s.id));
    rows = [
      ["nick", "grupa", "punkty razem", ...scenarios.flatMap((s) => [`${s.title}: %`, `${s.title}: pkt`, `${s.title}: publikacje`])],
      ...standings.players.map((p) => [
        p.nickname,
        teamName.get(p.teamId) ?? "",
        p.points,
        ...scenarios.flatMap((s) => {
          const w = ws.find((x) => x.playerId === p.id && x.scenarioId === s.id);
          return [w?.grade?.pct ?? "", w?.grade?.points ?? "", w?.publishes ?? 0];
        }),
      ]),
    ];
  }
  if (session.game === "auto") {
    // Automatyzacje z AI: procent, punkty i liczba włączeń za każde zadanie.
    const [config, ws] = await Promise.all([autoConfigOf(id), autoWorkspacesOfSession(id)]);
    const scenarios = AUTO_SCENARIO_LIST.filter((s) => config.scenarios.includes(s.id));
    rows = [
      ["nick", "grupa", "punkty razem", ...scenarios.flatMap((s) => [`${s.title}: %`, `${s.title}: pkt`, `${s.title}: włączenia`])],
      ...standings.players.map((p) => [
        p.nickname,
        teamName.get(p.teamId) ?? "",
        p.points,
        ...scenarios.flatMap((s) => {
          const w = ws.find((x) => x.playerId === p.id && x.scenarioId === s.id);
          return [w?.grade?.pct ?? "", w?.grade?.points ?? "", w?.publishes ?? 0];
        }),
      ]),
    ];
  }
  if (session.game === "abtest") {
    // Wyścig wariantów: punkty, decyzja (trafna?) i dzień zatrzymania w każdej rundzie.
    const [config, plays] = await Promise.all([abConfigOf(id), abPlaysOfSession(id)]);
    const rounds = config.rounds.flatMap((r) => abRoundById(r) ?? []);
    rows = [
      ["nick", "grupa", "punkty razem", ...rounds.flatMap((r) => [`${r.n}. ${r.title}: pkt`, `${r.n}. ${r.title}: decyzja`, `${r.n}. ${r.title}: trafna`, `${r.n}. ${r.title}: dzień`])],
      ...standings.players.map((p) => [
        p.nickname,
        teamName.get(p.teamId) ?? "",
        p.points,
        ...rounds.flatMap((r) => {
          const row = plays.find((x) => x.playerId === p.id && x.roundId === r.id);
          const st = row ? abStateOf(row) : null;
          return [st?.result?.points ?? "", st?.decision ?? "", st?.result ? (st.result.correctDecision ? "tak" : "nie") : "", r.kind === "race" && st ? st.day : ""];
        }),
      ]),
    ];
  }
  if (session.game === "clarity") {
    // Detektyw z mapą cieplną: punkty i wybory (id opcji) w każdej sprawie, z oceną każdego kroku.
    const [config, plays] = await Promise.all([clarityConfigOf(id), clarityPlaysOfSession(id)]);
    const rounds = config.rounds.flatMap((r) => clarityRoundById(r) ?? []);
    const ok = (b: boolean | undefined) => (b === undefined ? "" : b ? "tak" : "nie");
    rows = [
      [
        "nick",
        "grupa",
        "punkty razem",
        ...rounds.flatMap((r) => [`${r.n}. ${r.title}: pkt`, `${r.n}. element`, `${r.n}. sygnał`, `${r.n}. hipoteza`, `${r.n}. zmiana`, `${r.n}. diagnoza trafna`, `${r.n}. hipoteza trafna`, `${r.n}. zmiana najlepsza`]),
      ],
      ...standings.players.map((p) => [
        p.nickname,
        teamName.get(p.teamId) ?? "",
        p.points,
        ...rounds.flatMap((r) => {
          const row = plays.find((x) => x.playerId === p.id && x.roundId === r.id);
          const st = row ? clarityStateOf(row) : null;
          const res = st?.result;
          return [
            res?.points ?? "",
            st?.element ?? "",
            st?.signal ?? "",
            st?.hypothesis ?? "",
            st?.change ?? "",
            ok(res ? res.correct.element && res.correct.signal : undefined),
            ok(res?.correct.hypothesis),
            ok(res?.correct.change),
          ];
        }),
      ]),
    ];
  }
  if (session.game === "content") {
    // SEO i treści: procent, punkty i liczba oddań za każde zadanie.
    const [config, ws] = await Promise.all([contentConfigOf(id), contentWorkspacesOfSession(id)]);
    const scenarios = config.scenarios.flatMap((id) => contentSummary(id) ?? []);
    rows = [
      ["nick", "grupa", "punkty razem", ...scenarios.flatMap((s) => [`${s.title}: %`, `${s.title}: pkt`, `${s.title}: oddania`])],
      ...standings.players.map((p) => [
        p.nickname,
        teamName.get(p.teamId) ?? "",
        p.points,
        ...scenarios.flatMap((s) => {
          const w = ws.find((x) => x.playerId === p.id && x.scenarioId === s.id);
          return [w?.grade?.pct ?? "", w?.grade?.points ?? "", w?.publishes ?? 0];
        }),
      ]),
    ];
  }
  if (session.game === "agencje") {
    // Wojna agencji: agencja, gotówka, reputacja i każde zlecenie (ocena, przychód, zysk klienta).
    const rank = await rankingOf(id);
    rows = [
      ["miejsce", "agencja", "gotówka", "przychód", "usługi", "gwiazdki", "zlecenie", "status", "ocena %", "przychód ze zlecenia", "premia klient poleca", "zysk klienta", "odrzucone reklamy", "członkowie"],
      ...rank.standings.flatMap((t) => {
        const members = rank.players.filter((p) => p.teamId === t.id && !p.kicked).map((p) => p.nickname).join(", ");
        const own = rank.contracts.filter((k) => k.teamId === t.id);
        const head = [t.rank, t.name, t.cash, t.earned, t.spent, t.stars];
        if (!own.length) return [[...head, "", "", "", "", "", "", "", members]];
        return own.map((k) => [...head, clientById(k.clientId)?.name ?? k.clientId, k.status, k.pct ?? "", k.earned, rank.bonuses.get(`${k.teamId}:${k.clientId}`) ?? 0, k.profit, k.rejected, members]);
      }),
    ];
  }
  const csv = "﻿" + rows.map((r) => r.map(cell).join(";")).join("\r\n");
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="gra-${session.code}.csv"`, "Cache-Control": "no-store" },
  });
}
