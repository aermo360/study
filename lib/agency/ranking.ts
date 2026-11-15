/** Ranking „Wojny agencji” (gracz, rzutnik, panel, CSV). Tylko serwer. */
import "server-only";
import { playersOf, teamsOf } from "@/lib/game/data";
import { clientById } from "./clients";
import * as data from "./data";
import { agencyAwards, agencyStandings } from "./rules";
import type { Lang } from "@/lib/ads/i18n";

/** Wspólne wyliczenie rankingu (gracz, rzutnik, panel). */
export async function rankingOf(sessionId: number) {
  const [teams, players, contracts, purchases] = await Promise.all([teamsOf(sessionId), playersOf(sessionId), data.contractsOf(sessionId), data.purchasesOf(sessionId)]);
  const members = new Map<number, number>();
  for (const p of players) if (!p.kicked) members.set(p.teamId, (members.get(p.teamId) ?? 0) + 1);
  const lite = teams.map((t) => ({ id: t.id, name: t.name, emoji: t.emoji, members: members.get(t.id) ?? 0 }));
  const spent = new Map<number, number>();
  for (const p of purchases) spent.set(p.teamId, (spent.get(p.teamId) ?? 0) + p.cost);
  const full = contracts.map((c) => ({ ...data.liteOf(c), fee: c.fee, earned: c.earned, profit: c.profit, rejected: c.rejected, publishes: 0, kind: clientById(c.clientId)?.kind ?? "brief" }));
  return { teams: lite, players, contracts, purchases, standings: agencyStandings(lite, full, spent), awards: (lang?: Lang) => agencyAwards(lite, full, lang) };
}

