/** Ranking „Wojny agencji” (gracz, rzutnik, panel, CSV). Tylko serwer. */
import "server-only";
import { playersOf, teamsOf } from "@/lib/game/data";
import { clientById } from "./clients";
import * as data from "./data";
import { agencyAwards, agencyStandings, recommendBonuses } from "./rules";
import type { Lang } from "@/lib/ads/i18n";

/** Wspólne wyliczenie rankingu (gracz, rzutnik, panel). Zlecenia agencji bez graczy pomijamy: nie zajmują miejsc i nie zabierają premii. */
export async function rankingOf(sessionId: number) {
  const [teams, players, allContracts, purchases] = await Promise.all([teamsOf(sessionId), playersOf(sessionId), data.contractsOf(sessionId), data.purchasesOf(sessionId)]);
  const members = new Map<number, number>();
  for (const p of players) if (!p.kicked) members.set(p.teamId, (members.get(p.teamId) ?? 0) + 1);
  const lite = teams.map((t) => ({ id: t.id, name: t.name, emoji: t.emoji, members: members.get(t.id) ?? 0 }));
  const contracts = allContracts.filter((c) => members.has(c.teamId));
  const spent = new Map<number, number>();
  for (const p of purchases) spent.set(p.teamId, (spent.get(p.teamId) ?? 0) + p.cost);
  // Finał: premia liczy brakujące kampanie jako 0%, więc jedna dobra nie wygrywa z trzema.
  const finals = contracts.filter((c) => c.pct !== null && clientById(c.clientId)?.round === 4);
  const started = await data.publishedCounts(finals.map((c) => c.id));
  const bonusPct = new Map(finals.map((c) => [c.id, (c.pct! * (started.get(c.id) ?? 0)) / clientById(c.clientId)!.scenarios.length]));
  const full = contracts.map((c) => ({ ...data.liteOf(c), bonusPct: bonusPct.get(c.id), fee: c.fee, earned: c.earned, profit: c.profit, rejected: c.rejected, publishes: 0, kind: clientById(c.clientId)?.kind ?? "brief" }));
  return { teams: lite, players, contracts, purchases, /** Premie „klient poleca”: klucz „drużyna:klient”. */ bonuses: recommendBonuses(full), standings: agencyStandings(lite, full, spent), awards: (lang?: Lang) => agencyAwards(lite, full, lang) };
}

