/** Baza „Wojny agencji”: stan sesji, zlecenia, kampanie zleceń ze sterami, usługi. Tylko serwer. */
import "server-only";
import { and, asc, eq, inArray, isNull, lt, or, sql } from "drizzle-orm";
import { adCampaigns, agencyContracts, agencyPurchases, agencyState, gamePlayers, gameSessions } from "@/db/schema";
import { db } from "@/lib/db";
import type { Campaign, Grade } from "@/lib/ads/model";
import { scenarioFor } from "@/lib/ads/scenarios";
import { BOSS, bossScenario, splitAmounts, type BossPlatform } from "@/lib/ads/scenarios/boss";
import type { Scenario } from "@/lib/ads/scenario-types";
import type { AgencyClient } from "./clients";
import { takeProblem, type ContractLite, type Limits, type RoundId } from "./rules";
import * as i18n from "@/lib/ads/i18n";
import type { Lang } from "@/lib/ads/i18n";

export type AgencyStateRow = typeof agencyState.$inferSelect;
export type ContractRow = typeof agencyContracts.$inferSelect;
export type CampaignRow = typeof adCampaigns.$inferSelect;
export type PurchaseRow = typeof agencyPurchases.$inferSelect;
export type ContractPatch = Partial<Pick<ContractRow, "status" | "earned" | "pct" | "profit" | "rejected" | "split" | "retryReady">>;
/** Baza albo trwająca transakcja. */
type Conn = Pick<typeof db, "select" | "insert" | "update">;

/** Po tylu sekundach bez sygnału stery są wolne (ktoś zamknął kartę albo odszedł od komputera). */
export const HELM_TIMEOUT_S = 60;

export async function stateOf(sessionId: number): Promise<AgencyStateRow> {
  const [row] = await db.select().from(agencyState).where(eq(agencyState.sessionId, sessionId));
  if (row) return row;
  await db.insert(agencyState).values({ sessionId }).onConflictDoNothing();
  return (await db.select().from(agencyState).where(eq(agencyState.sessionId, sessionId)))[0];
}

export async function updateState(sessionId: number, patch: Partial<Pick<AgencyStateRow, "forcedRound" | "crisisEvent" | "maxPerClient" | "maxActive">>): Promise<void> {
  await stateOf(sessionId);
  await db
    .update(agencyState)
    .set({ ...patch, rev: sql`${agencyState.rev} + 1`, updatedAt: new Date() })
    .where(eq(agencyState.sessionId, sessionId));
}

export async function contractsOf(sessionId: number): Promise<ContractRow[]> {
  return db.select().from(agencyContracts).where(eq(agencyContracts.sessionId, sessionId)).orderBy(asc(agencyContracts.id));
}

export async function campaignsOfSession(sessionId: number): Promise<CampaignRow[]> {
  return db
    .select()
    .from(adCampaigns)
    .where(and(eq(adCampaigns.sessionId, sessionId), sql`${adCampaigns.contractId} IS NOT NULL`))
    .orderBy(asc(adCampaigns.id));
}

export async function purchasesOf(sessionId: number): Promise<PurchaseRow[]> {
  return db.select().from(agencyPurchases).where(eq(agencyPurchases.sessionId, sessionId)).orderBy(asc(agencyPurchases.id));
}

export const limitsOf = (s: AgencyStateRow): Limits => ({ perClient: s.maxPerClient, active: s.maxActive });

export const liteOf = (c: ContractRow): ContractLite => ({ teamId: c.teamId, clientId: c.clientId, status: c.status as ContractLite["status"], pct: c.pct });

/** Ile kampanii każdego z tych zleceń już wystartowało (premia w finale liczy brakujące jako 0%). */
export async function publishedCounts(contractIds: number[]): Promise<Map<number, number>> {
  if (!contractIds.length) return new Map();
  const rows = await db
    .select({ id: adCampaigns.contractId, n: sql<number>`count(*)::int` })
    .from(adCampaigns)
    .where(and(inArray(adCampaigns.contractId, contractIds), sql`${adCampaigns.published} IS NOT NULL`))
    .groupBy(adCampaigns.contractId);
  return new Map(rows.map((r) => [r.id!, r.n]));
}

/** Platforma finału, jeśli to kampania klienta-bossa. */
export function bossPlatform(scenarioId: string): BossPlatform | null {
  return (Object.keys(BOSS.scenarioIds) as BossPlatform[]).find((p) => BOSS.scenarioIds[p] === scenarioId) ?? null;
}

/**
 * Scenariusz kampanii zlecenia: w wariancie drużyny (różne drużyny mogą dostać inne liczby w briefie),
 * a w finale z kwotą, którą drużyna przydzieliła tej platformie.
 */
export function scenarioOfCampaign(row: Pick<CampaignRow, "scenarioId">, contract: Pick<ContractRow, "teamId" | "split">, lang?: Lang): Scenario | null {
  const p = bossPlatform(row.scenarioId);
  if (p) return bossScenario(p, splitAmounts(contract.split ?? {})[p], lang);
  return scenarioFor(row.scenarioId, contract.teamId, lang) ?? null;
}

/** Finał: po zatwierdzeniu podziału budżetu powstają trzy kampanie (stery wolne: każdy bierze swoją platformę). */
export async function createBossCampaigns(contract: ContractRow, playerId: number, conn: Conn = db): Promise<void> {
  for (const p of Object.keys(BOSS.scenarioIds) as BossPlatform[]) {
    const s = scenarioOfCampaign({ scenarioId: BOSS.scenarioIds[p] }, contract);
    if (!s) continue;
    await conn.insert(adCampaigns).values({ sessionId: contract.sessionId, playerId, scenarioId: s.id, platform: s.platform, draft: s.start, contractId: contract.id }).onConflictDoNothing();
  }
}

/** Zatwierdzenie podziału i trzy kampanie, raz na zlecenie: false, gdy ktoś z drużyny był szybszy. */
export async function approveSplit(contractId: number, split: NonNullable<ContractRow["split"]>, playerId: number): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [contract] = await tx.select().from(agencyContracts).where(eq(agencyContracts.id, contractId)).for("update");
    const started = await tx.select({ id: adCampaigns.id }).from(adCampaigns).where(eq(adCampaigns.contractId, contractId)).limit(1);
    if (!contract || contract.status === "dropped" || started.length) return false;
    await tx.update(agencyContracts).set({ split, updatedAt: new Date() }).where(eq(agencyContracts.id, contractId));
    await createBossCampaigns({ ...contract, split }, playerId, tx);
    return true;
  });
}

/**
 * Przyjęcie zlecenia: pod blokadą stanu sesji sprawdza przetarg i limity, zakłada zlecenie i kampanie
 * (po jednej na scenariusz klienta; w finale trzy) ze sterami u osoby, która kliknęła.
 */
export async function takeContract(sessionId: number, teamId: number, playerId: number, client: AgencyClient, round: RoundId, lang?: Lang): Promise<{ contract: ContractRow } | { error: string }> {
  await stateOf(sessionId);
  return db.transaction(async (tx) => {
    // Blokada stanu sesji: równoczesne kliknięcia czekają w kolejce, a limity czytamy aktualne.
    const [state] = await tx.select().from(agencyState).where(eq(agencyState.sessionId, sessionId)).for("update");
    const all = await tx.select().from(agencyContracts).where(eq(agencyContracts.sessionId, sessionId));
    // Agencja, z której wszyscy odeszli, nie blokuje miejsca u klienta (tak samo liczy rankingOf).
    const live = new Set((await tx.selectDistinct({ id: gamePlayers.teamId }).from(gamePlayers).where(and(eq(gamePlayers.sessionId, sessionId), eq(gamePlayers.kicked, false)))).map((p) => p.id));
    const problem = takeProblem(client, teamId, round, all.filter((c) => live.has(c.teamId)).map(liteOf), limitsOf(state), lang);
    if (problem) return { error: problem };
    // Porzucone wcześniej zlecenie tego klienta wraca do gry (unikalność drużyna + klient).
    const old = all.find((c) => c.teamId === teamId && c.clientId === client.id);
    const [contract] = old
      ? await tx.update(agencyContracts).set({ status: "active", updatedAt: new Date() }).where(eq(agencyContracts.id, old.id)).returning()
      : await tx.insert(agencyContracts).values({ sessionId, teamId, clientId: client.id, fee: client.fee }).returning();
    const now = new Date();
    // Finał: kampanie powstają dopiero po zatwierdzeniu podziału budżetu (createBossCampaigns).
    if (client.round === 4) return { contract };
    for (const id of client.scenarios) {
      const s = scenarioFor(id, teamId);
      if (!s) continue;
      await tx
        .insert(adCampaigns)
        .values({ sessionId, playerId, scenarioId: s.id, platform: s.platform, draft: s.start, contractId: contract.id, holderPlayerId: playerId, holderSeenAt: now })
        .onConflictDoNothing();
    }
    return { contract };
  });
}

export async function setContractStatus(id: number, status: ContractRow["status"]): Promise<void> {
  await db.update(agencyContracts).set({ status, updatedAt: new Date() }).where(eq(agencyContracts.id, id));
}

/** Porzucenie otwartego zlecenia: false, gdy w tej samej chwili zostało opublikowane. */
export async function dropActive(id: number): Promise<boolean> {
  const rows = await db
    .update(agencyContracts)
    .set({ status: "dropped", updatedAt: new Date() })
    .where(and(eq(agencyContracts.id, id), eq(agencyContracts.status, "active")))
    .returning({ id: agencyContracts.id });
  return rows.length > 0;
}

export async function campaignsOfContract(contractId: number): Promise<CampaignRow[]> {
  return db.select().from(adCampaigns).where(eq(adCampaigns.contractId, contractId)).orderBy(asc(adCampaigns.id));
}

export async function campaignById(id: number): Promise<CampaignRow | null> {
  const [row] = await db.select().from(adCampaigns).where(eq(adCampaigns.id, id));
  return row ?? null;
}

export async function contractById(id: number): Promise<ContractRow | null> {
  const [row] = await db.select().from(agencyContracts).where(eq(agencyContracts.id, id));
  return row ?? null;
}

const stale = () => new Date(Date.now() - HELM_TIMEOUT_S * 1000);

/** Przejęcie sterów: udaje się, gdy stery są wolne, przeterminowane albo już moje. */
export async function claimHelm(campaignId: number, playerId: number): Promise<boolean> {
  const rows = await db
    .update(adCampaigns)
    .set({ holderPlayerId: playerId, holderSeenAt: new Date() })
    .where(and(eq(adCampaigns.id, campaignId), or(isNull(adCampaigns.holderPlayerId), eq(adCampaigns.holderPlayerId, playerId), lt(adCampaigns.holderSeenAt, stale()))))
    .returning({ id: adCampaigns.id });
  return rows.length > 0;
}

export async function releaseHelm(campaignId: number, playerId: number): Promise<void> {
  await db
    .update(adCampaigns)
    .set({ holderPlayerId: null, holderSeenAt: null })
    .where(and(eq(adCampaigns.id, campaignId), eq(adCampaigns.holderPlayerId, playerId)));
}

/**
 * Sygnał „wciąż tu jestem” od trzymającego stery: tylko dla kampanii, którą ma otwartą na ekranie.
 * Kto wrócił do biura i nie oddał sterów, traci je po minucie, więc nie blokuje drużyny.
 */
export async function heartbeat(sessionId: number, playerId: number, campaignId: number): Promise<void> {
  await db
    .update(adCampaigns)
    .set({ holderSeenAt: new Date() })
    .where(and(eq(adCampaigns.sessionId, sessionId), eq(adCampaigns.id, campaignId), eq(adCampaigns.holderPlayerId, playerId)));
}

/** Stery ma ten, kto trzymał je ostatni: po przerwie bez ruchu dalej może publikować, o ile nikt ich nie przejął. */
export const holdsHelm = (row: CampaignRow, playerId: number) => row.holderPlayerId === playerId;

/** Autozapis tylko dla trzymającego stery i z aktualną rewizją; null = odrzucony. */
export async function saveDraft(id: number, playerId: number, revision: number, draft: Campaign): Promise<number | null> {
  const [row] = await db
    .update(adCampaigns)
    .set({ draft, revision: revision + 1, holderSeenAt: new Date(), updatedAt: new Date() })
    .where(and(eq(adCampaigns.id, id), eq(adCampaigns.revision, revision), eq(adCampaigns.holderPlayerId, playerId)))
    .returning({ revision: adCampaigns.revision });
  return row?.revision ?? null;
}

export async function resetDraft(id: number, start: Campaign): Promise<number> {
  const [row] = await db
    .update(adCampaigns)
    .set({ draft: start, revision: sql`${adCampaigns.revision} + 1`, updatedAt: new Date() })
    .where(eq(adCampaigns.id, id))
    .returning({ revision: adCampaigns.revision });
  return row.revision;
}

/**
 * Publikacja z rozliczeniem zlecenia w jednej transakcji, pod blokadą wiersza zlecenia: porzucenie i publikacje
 * innych kampanii tego zlecenia czekają w kolejce. `settle` liczy wynik z aktualnych kampanii. Null = zlecenie porzucone.
 */
export async function publishCampaign(id: number, contractId: number, draft: Campaign, grade: Grade, marketEvent: string | null, settle: (contract: ContractRow, rows: CampaignRow[]) => ContractPatch): Promise<CampaignRow | null> {
  return db.transaction(async (tx) => {
    const [contract] = await tx.select().from(agencyContracts).where(eq(agencyContracts.id, contractId)).for("update");
    if (!contract || contract.status === "dropped") return null;
    const [row] = await tx
      .update(adCampaigns)
      .set({ marketEvent, draft, published: draft, publishedAt: new Date(), publishes: sql`${adCampaigns.publishes} + 1`, revision: sql`${adCampaigns.revision} + 1`, grade, updatedAt: new Date() })
      .where(eq(adCampaigns.id, id))
      .returning();
    const rows = await tx.select().from(adCampaigns).where(eq(adCampaigns.contractId, contractId)).orderBy(asc(adCampaigns.id));
    await tx.update(agencyContracts).set({ ...settle(contract, rows), updatedAt: new Date() }).where(eq(agencyContracts.id, contractId));
    return row;
  });
}

export async function updateContract(id: number, patch: ContractPatch): Promise<void> {
  await db
    .update(agencyContracts)
    .set({ ...patch, updatedAt: new Date() })
    .where(eq(agencyContracts.id, id));
}

/**
 * Zakup usługi: pod blokadą stanu sesji sprawdza, czy drużyna ma gotówkę (przychód `earned` minus wszystkie zakupy).
 * To samo drugi raz (aktywna druga szansa, identyczna podpowiedź) nic nie daje, więc nic nie kosztuje: `free`.
 * W środku tylko zapytania przez `tx`: osobne połączenie mogłoby czekać na pulę zajętą przez kolejkę do tej blokady.
 */
export async function buy(sessionId: number, teamId: number, contractId: number, kind: PurchaseRow["kind"], cost: number, earned: number, note: string, lang?: Lang): Promise<{ ok: true; free?: true } | { error: string }> {
  return db.transaction(async (tx) => {
    await tx.select({ id: agencyState.sessionId }).from(agencyState).where(eq(agencyState.sessionId, sessionId)).for("update");
    const [contract] = await tx.select({ retryReady: agencyContracts.retryReady }).from(agencyContracts).where(eq(agencyContracts.id, contractId)).for("update");
    const mine = await tx.select().from(agencyPurchases).where(eq(agencyPurchases.teamId, teamId));
    const repeated = kind === "retry" ? contract?.retryReady : mine.some((p) => p.contractId === contractId && p.kind === kind && p.note === note);
    if (repeated) return { ok: true as const, free: true as const };
    if (earned - mine.reduce((sum, p) => sum + p.cost, 0) < cost) return { error: i18n.tx(lang, "Za mało gotówki w agencji. Najpierw zarób na zleceniu.") };
    await tx.insert(agencyPurchases).values({ sessionId, teamId, contractId, kind, cost, note });
    if (kind === "retry") await tx.update(agencyContracts).set({ retryReady: true, updatedAt: new Date() }).where(eq(agencyContracts.id, contractId));
    return { ok: true as const };
  });
}

export async function sessionDurationS(sessionId: number): Promise<number> {
  const [s] = await db.select({ d: gameSessions.durationMin }).from(gameSessions).where(eq(gameSessions.id, sessionId));
  return (s?.d ?? 70) * 60;
}
