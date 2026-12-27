"use server";

/**
 * Akcje „Wojny agencji” (paczka „agencje”). Komunikaty w języku gracza przez tx() (lib/ads/i18n, słownik obszaru
 * „agency”), feed i rzutnik po polsku. Kampanie zleceń używają tych samych workspace'ów co symulator; ten plik daje
 * im backend drużynowy (stery).
 */
import { z } from "zod";
import { CODE_RE } from "@/lib/game/clock";
import { addEvent, clockOf, currentPlayer, sessionByCode, teamsOf, type GamePlayerRow, type GameSessionRow } from "@/lib/game/data";
import { gradeFor, validateFor } from "@/lib/ads/engine";
import { resultsView, type ResultsView } from "@/lib/ads/results";
import type { Campaign, Grade } from "@/lib/ads/model";
import { campaignSchema } from "@/lib/ads/schema";
import { publicScenario, type Scenario } from "@/lib/ads/scenario-types";
import { creativeOf } from "@/lib/ads/creatives/library";
import { scenarioFor } from "@/lib/ads/scenarios";
import { BOSS, belowMinimum, bossSharedBrief, splitAmounts, splitScore } from "@/lib/ads/scenarios/boss";
import { marketOf } from "@/lib/ads/market-events";
import { hashSeed } from "@/lib/ads/rng";
import { takeAttempt } from "@/lib/rate-limit";
import { isLang, tx, zl, type Lang } from "@/lib/ads/i18n";
import { canCreateTeam } from "@/lib/game/teams";
import { clientById, clientsFor } from "@/lib/agency/clients";
import * as data from "@/lib/agency/data";
import { rankingOf } from "@/lib/agency/ranking";
import { briefBudget } from "@/lib/ads/grade";
import { paidPct } from "@/lib/agency/pay";
import { packNote, readNote } from "@/lib/agency/notes";
import { phaseOf } from "@/lib/agency/phase";
import { agencyEvent, type AgencyEvent } from "@/lib/agency/events";
import {
  ROUNDS,
  SERVICES,
  bossEarnings,
  earningsOf,
  normalizeSplit,
  profitInBrief,
  takeProblem,
  type Award,
  type RoundId,
  type Limits,
  type ServiceId,
  type Split,
  type Standing,
} from "@/lib/agency/rules";
import type { OpenedScenario, PublishOutcome } from "./ads-actions";

type Result<T> = ({ ok: true } & T) | { ok: false; error: string };
const fail = (error: string) => ({ ok: false as const, error });
/** Bez ważnej sesji języka gracza nie znamy: komunikat po polsku, klient tłumaczy go słownikiem (t(error)). */
const expired = () => fail(tx("pl", "Sesja wygasła. Dołącz ponownie kodem i PIN-em."));

type Ctx = { session: GameSessionRow; player: GamePlayerRow; state: data.AgencyStateRow; round: RoundId; event: string | null; lang: Lang };

async function agencyContext(code: string): Promise<Ctx | null> {
  const parsed = z.string().trim().toUpperCase().regex(CODE_RE).safeParse(code);
  if (!parsed.success) return null;
  const session = await sessionByCode(parsed.data);
  if (!session || session.game !== "agencje") return null;
  const player = await currentPlayer(session.id);
  if (!player || player.kicked) return null;
  return { session, player, lang: isLang(player.lang) ? player.lang : "pl", ...(await phaseOf(session, await data.stateOf(session.id))) };
}

function blocked(session: GameSessionRow, lang: Lang): string | null {
  const { status } = clockOf(session);
  if (status === "lobby") return tx(lang, "Gra jeszcze się nie zaczęła. Poczekajcie na start prowadzącego.");
  if (status === "paused") return tx(lang, "Pauza: słuchamy prowadzącego.");
  if (status === "finished") return tx(lang, "Koniec gry. Wyniki są na rzutniku.");
  return null;
}

const seedOf = (sessionId: number, teamId: number, scenarioId: string) => hashSeed(sessionId, teamId, scenarioId);
/** Rynek kampanii: wydarzenie aktywne w chwili jej publikacji (Black Friday, kryzys) albo spokojny rynek. */
const marketAt = (event: string | null) => marketOf(event ? [event] : []);

// ── Ranking i stan dla klienta ─────────────────────────────────────────────────

export type ClientPin = {
  id: string;
  name: string;
  pitch: string;
  fee: number;
  platform: string;
  kind: "brief" | "fix";
  premium: boolean;
  round: number;
  x: number;
  y: number;
  district: string;
  takers: { teamId: number; emoji: string; name: string; pct: number | null }[];
  /** Ile agencji klient przyjmuje (limit gry); null w finale (każda agencja). */
  slots: number | null;
  /** Powód, dla którego moja agencja nie może go wziąć (null = można). */
  problem: string | null;
};

export type ContractView = {
  id: number;
  clientId: string;
  name: string;
  status: string;
  fee: number;
  earned: number;
  /** Premia „klient poleca” w zł (0 = brak): w rankingu, ale nie w `earned`. */
  bonus: number;
  pct: number | null;
  profit: number;
  final: boolean;
  split: Split | null;
  retryReady: boolean;
  /** Finał: budżet klienta i minimum na platformę (do suwaków); null w zwykłych zleceniach. */
  boss: { total: number; min: Split; brief: { paragraphs: string[]; facts: { label: string; value: string }[] } } | null;
  campaigns: { id: number; scenarioId: string; title: string; platform: string; holder: { id: number; nickname: string; emoji: string } | null; mine: boolean; published: boolean; pct: number | null; publishes: number }[];
  notes: { kind: string; note: string }[];
};

export type AgencyHome = {
  status: string;
  remainingS: number;
  rev: number;
  me: { id: number; nickname: string; emoji: string; teamId: number };
  round: { id: number; name: string; lead: string };
  event: AgencyEvent | null;
  clients: ClientPin[];
  contracts: ContractView[];
  standings: Standing[];
  mates: { nickname: string; emoji: string }[];
  services: { id: ServiceId; name: string; cost: number; text: string }[];
  awards: Award[] | null;
  limits: Limits;
  /** Tylko w lobby: drużyny do przejścia albo założenia nowej. */
  lobby: { teams: { id: number; name: string; emoji: string; size: number }[]; maxTeamSize: number; canCreate: boolean } | null;
};

/** @param viewing kampania otwarta teraz na ekranie gracza (podtrzymuje jego stery). */
export async function agencyHome(code: string, viewing?: number): Promise<Result<{ home: AgencyHome }>> {
  const ctx = await agencyContext(code);
  if (!ctx) return expired();
  const { session, player, round, event } = ctx;
  if (viewing) await data.heartbeat(session.id, player.id, viewing);
  const [rank, campaigns] = await Promise.all([rankingOf(session.id), data.campaignsOfSession(session.id)]);
  const byId = new Map(rank.players.map((p) => [p.id, p]));
  const teamOf = new Map(rank.teams.map((t) => [t.id, t]));
  const lite = rank.contracts.map(data.liteOf);
  const clock = clockOf(session);
  const limits = data.limitsOf(ctx.state);
  const clients: ClientPin[] = clientsFor().map((c) => ({
    id: c.id,
    name: c.name,
    pitch: tx(ctx.lang, c.pitch),
    fee: c.fee,
    platform: c.platform,
    kind: c.kind,
    premium: !!c.premium,
    round: c.round,
    x: c.x,
    y: c.y,
    district: tx(ctx.lang, c.district),
    takers: rank.contracts
      .filter((k) => k.clientId === c.id && k.status !== "dropped")
      .map((k) => ({ teamId: k.teamId, emoji: teamOf.get(k.teamId)?.emoji ?? "?", name: teamOf.get(k.teamId)?.name ?? "?", pct: k.pct })),
    slots: c.round === 4 ? null : limits.perClient,
    problem: takeProblem(c, player.teamId, round, lite, limits, ctx.lang),
  }));
  const stale = Date.now() - data.HELM_TIMEOUT_S * 1000;
  const contracts: ContractView[] = rank.contracts
    .filter((k) => k.teamId === player.teamId && k.status !== "dropped")
    .map((k) => {
      const cl = clientById(k.clientId);
      return {
        id: k.id,
        clientId: k.clientId,
        name: cl?.name ?? k.clientId,
        status: k.status,
        fee: k.fee,
        earned: k.earned,
        bonus: rank.bonuses.get(`${k.teamId}:${k.clientId}`) ?? 0,
        pct: k.pct,
        profit: k.profit,
        final: cl?.round === 4,
        split: k.split ?? null,
        retryReady: k.retryReady,
        boss: cl?.round === 4 ? bossInfo(ctx.lang) : null,
        campaigns: campaigns
          .filter((c) => c.contractId === k.id)
          .map((c) => {
            const h = c.holderPlayerId && c.holderSeenAt && c.holderSeenAt.getTime() > stale ? byId.get(c.holderPlayerId) : undefined;
            return {
              id: c.id,
              scenarioId: c.scenarioId,
              title: data.scenarioOfCampaign(c, k, ctx.lang)?.title ?? c.scenarioId,
              platform: c.platform,
              holder: h ? { id: h.id, nickname: h.nickname, emoji: h.emoji } : null,
              mine: h?.id === player.id,
              published: !!c.published,
              pct: c.grade?.pct ?? null,
              publishes: c.publishes,
            };
          }),
        notes: rank.purchases.filter((p) => p.contractId === k.id && p.note).map((p) => ({ kind: p.kind, note: readNote(p.note!, ctx.lang) })),
      };
    });
  const info = ROUNDS.find((r) => r.id === round)!;
  return {
    ok: true,
    home: {
      status: clock.status,
      remainingS: clock.remainingS,
      rev: ctx.state.rev,
      me: { id: player.id, nickname: player.nickname, emoji: player.emoji, teamId: player.teamId },
      round: { id: info.id, name: tx(ctx.lang, info.name), lead: tx(ctx.lang, info.lead) },
      event: agencyEvent(event, ctx.lang),
      clients,
      contracts,
      standings: rank.standings,
      mates: rank.players.filter((p) => p.teamId === player.teamId && !p.kicked).map((p) => ({ nickname: p.nickname, emoji: p.emoji })),
      services: (Object.keys(SERVICES) as ServiceId[]).map((id) => ({ id, cost: SERVICES[id].cost, name: tx(ctx.lang, SERVICES[id].name), text: tx(ctx.lang, SERVICES[id].text) })),
      awards: clock.status === "finished" ? rank.awards(ctx.lang) : null,
      limits,
      lobby:
        clock.status === "lobby"
          ? { teams: rank.teams.map((t) => ({ id: t.id, name: t.name, emoji: t.emoji, size: t.members })), maxTeamSize: session.maxTeamSize, canCreate: canCreateTeam(session.teamMode, rank.teams.length, session.maxTeams) }
          : null,
    },
  };
}

/** Brief klienta do przeczytania przed wzięciem zlecenia (wariant drużyny; w finale wspólny brief bez kwot kanałów). */
export async function clientBrief(code: string, clientId: string): Promise<Result<{ brief: { title: string; lead: string; paragraphs: string[]; facts: { label: string; value: string }[] } }>> {
  const ctx = await agencyContext(code);
  if (!ctx) return expired();
  const client = clientById(String(clientId));
  if (!client) return fail(tx(ctx.lang, "Nie ma takiego klienta."));
  if (client.round === 4) {
    const b = bossInfo(ctx.lang).brief;
    return { ok: true, brief: { title: client.name, lead: tx(ctx.lang, client.pitch), paragraphs: b.paragraphs, facts: b.facts } };
  }
  const s = scenarioFor(client.scenarios[0], ctx.player.teamId, ctx.lang);
  if (!s) return fail(tx(ctx.lang, "Brief tego klienta jest niedostępny."));
  return { ok: true, brief: { title: s.title, lead: s.lead, paragraphs: s.brief.paragraphs, facts: s.brief.facts } };
}

// ── Zlecenia ─────────────────────────────────────────────────────────────────────

export async function takeClient(code: string, clientId: string): Promise<Result<{ contractId: number; campaignId: number | null }>> {
  const ctx = await agencyContext(code);
  if (!ctx) return expired();
  const stop = blocked(ctx.session, ctx.lang);
  if (stop) return fail(stop);
  if (!takeAttempt(`agency-take:${ctx.player.id}`, 20, 60_000)) return fail(tx(ctx.lang, "Za dużo prób naraz. Odczekaj chwilę."));
  const client = clientById(String(clientId));
  if (!client) return fail(tx(ctx.lang, "Nie ma takiego klienta."));
  const r = await data.takeContract(ctx.session.id, ctx.player.teamId, ctx.player.id, client, ctx.round, ctx.lang);
  if ("error" in r) return fail(r.error);
  const teams = await teamsOf(ctx.session.id);
  const team = teams.find((t) => t.id === ctx.player.teamId);
  await addEvent({ sessionId: ctx.session.id, kind: "agency:take", teamId: ctx.player.teamId, playerId: ctx.player.id, message: `🤝 ${team?.emoji ?? ""} ${team?.name ?? "Agencja"} bierze zlecenie od klienta ${client.name}` });
  const mine = (await data.campaignsOfContract(r.contract.id)).find((c) => c.holderPlayerId === ctx.player.id);
  return { ok: true, contractId: r.contract.id, campaignId: mine?.id ?? null };
}

/** Porzucenie otwartego zlecenia (zwalnia miejsce w przetargu); opublikowanego nie da się porzucić. */
export async function dropContract(code: string, contractId: number): Promise<Result<object>> {
  const ctx = await agencyContext(code);
  if (!ctx) return expired();
  const k = await data.contractById(Number(contractId));
  if (!k || k.teamId !== ctx.player.teamId) return fail(tx(ctx.lang, "To nie jest zlecenie Waszej agencji."));
  if (!(await data.dropActive(k.id))) return fail(tx(ctx.lang, "Opublikowanego zlecenia nie da się porzucić."));
  return { ok: true };
}

async function ownCampaign(ctx: Ctx, campaignId: number): Promise<{ row: data.CampaignRow; contract: data.ContractRow; s: Scenario } | null> {
  const row = await data.campaignById(Number(campaignId));
  if (!row?.contractId || row.sessionId !== ctx.session.id) return null;
  const contract = await data.contractById(row.contractId);
  if (!contract || contract.teamId !== ctx.player.teamId || contract.status === "dropped") return null;
  const s = data.scenarioOfCampaign(row, contract, ctx.lang);
  return s ? { row, contract, s } : null;
}

export async function claimHelm(code: string, campaignId: number): Promise<Result<object>> {
  const ctx = await agencyContext(code);
  if (!ctx) return expired();
  const own = await ownCampaign(ctx, campaignId);
  if (!own) return fail(tx(ctx.lang, "To nie jest kampania Waszej agencji."));
  if (!(await data.claimHelm(own.row.id, ctx.player.id))) return fail(tx(ctx.lang, "Stery trzyma ktoś z drużyny. Poproś, żeby je oddał(a), albo poczekaj: po 2 minutach bez ruchu zwolnią się same."));
  return { ok: true };
}

export async function releaseHelm(code: string, campaignId: number): Promise<Result<object>> {
  const ctx = await agencyContext(code);
  if (!ctx) return expired();
  await data.releaseHelm(Number(campaignId), ctx.player.id);
  return { ok: true };
}

/** Podgląd kampanii dla osoby bez sterów: szkic na żywo, wyniki i ocena (bez edycji). */
export async function viewCampaign(code: string, campaignId: number): Promise<Result<{ draft: Campaign; revision: number; scenario: ReturnType<typeof publicScenario>; grade: Grade | null; results: ResultsView | null }>> {
  const ctx = await agencyContext(code);
  if (!ctx) return expired();
  const own = await ownCampaign(ctx, campaignId);
  if (!own) return fail(tx(ctx.lang, "To nie jest kampania Waszej agencji."));
  const draft = campaignSchema.safeParse(own.row.draft);
  return { ok: true, draft: draft.success ? draft.data : own.s.start, revision: own.row.revision, scenario: publicScenario(own.s), grade: shownGrade(ctx, own), results: resultsOf(ctx, own) };
}

type Own = { row: data.CampaignRow; contract: data.ContractRow; s: Scenario };

function resultsOf(ctx: Ctx, own: Own): ResultsView | null {
  const published = campaignSchema.safeParse(own.row.published);
  if (!published.success) return null;
  return resultsView(own.s, published.data, { seed: seedOf(ctx.session.id, own.contract.teamId, own.s.id), grade: shownGrade(ctx, own), market: marketAt(own.row.marketEvent), lang: ctx.lang });
}

/**
 * Ocena w języku widza. Zapis jest po polsku (z numerem próby `attempt`); w innym języku przeliczamy teksty tą samą
 * oceną (deterministyczna, z konfiguracji), a punkty i procent zostają z zapisu, więc drużyna widzi te same liczby.
 */
function shownGrade(ctx: Ctx, own: Own): Grade | null {
  const stored = own.row.grade ?? null;
  if (!stored || ctx.lang === "pl") return stored;
  const published = campaignSchema.safeParse(own.row.published);
  if (!published.success) return stored;
  const g = gradeFor(own.s, published.data, stored.attempt ?? own.row.publishes, marketAt(own.row.marketEvent), ctx.lang);
  return { ...g, pct: stored.pct, points: stored.points, attempt: stored.attempt };
}

// ── Backend workspace'u (AdsBackend z kluczem = id kampanii) ───────────────────

export async function agencyOpen(code: string, key: string): Promise<Result<{ opened: OpenedScenario }>> {
  const ctx = await agencyContext(code);
  if (!ctx) return expired();
  const own = await ownCampaign(ctx, Number(key));
  if (!own) return fail(tx(ctx.lang, "To nie jest kampania Waszej agencji."));
  const draft = campaignSchema.safeParse(own.row.draft);
  return {
    ok: true,
    opened: {
      scenario: { ...publicScenario(own.s), id: String(own.row.id) },
      draft: draft.success ? draft.data : own.s.start,
      revision: own.row.revision,
      published: !!own.row.published,
      publishes: own.row.publishes,
      grade: shownGrade(ctx, own),
      results: resultsOf(ctx, own),
      pacing: "self",
    },
  };
}

export async function agencySave(code: string, key: string, revision: number, draft: unknown): Promise<Result<{ revision: number }> | { ok: false; error: string; conflict: true; revision: number; draft: Campaign }> {
  const ctx = await agencyContext(code);
  if (!ctx) return expired();
  if (!takeAttempt(`agency-save:${ctx.player.id}`, 90, 60_000)) return fail(tx(ctx.lang, "Za dużo zapisów naraz. Odczekaj chwilę."));
  const own = await ownCampaign(ctx, Number(key));
  if (!own) return fail(tx(ctx.lang, "To nie jest kampania Waszej agencji."));
  const parsed = campaignSchema.safeParse(draft);
  if (!parsed.success) return fail(tx(ctx.lang, "Nie udało się zapisać: nieprawidłowe dane kampanii."));
  const next = await data.saveDraft(own.row.id, ctx.player.id, Number(revision), parsed.data);
  if (next === null) {
    const fresh = (await data.campaignById(own.row.id))!;
    const freshDraft = campaignSchema.safeParse(fresh.draft);
    const lost = fresh.holderPlayerId !== ctx.player.id;
    return {
      ok: false,
      conflict: true,
      error: lost ? tx(ctx.lang, "Stery przejął ktoś z drużyny. Wczytano jego wersję; przejmij stery, żeby dalej edytować.") : tx(ctx.lang, "Kampania zmieniła się w innej karcie. Wczytano najnowszą wersję."),
      revision: fresh.revision,
      draft: freshDraft.success ? freshDraft.data : own.s.start,
    };
  }
  return { ok: true, revision: next };
}

export async function agencyReset(code: string, key: string): Promise<Result<{ draft: Campaign; revision: number }>> {
  const ctx = await agencyContext(code);
  if (!ctx) return expired();
  const own = await ownCampaign(ctx, Number(key));
  if (!own) return fail(tx(ctx.lang, "To nie jest kampania Waszej agencji."));
  if (!data.holdsHelm(own.row, ctx.player.id)) return fail(tx(ctx.lang, "Najpierw przejmij stery."));
  return { ok: true, draft: own.s.start, revision: await data.resetDraft(own.row.id, own.s.start) };
}

export async function agencyPublish(code: string, key: string, draft: unknown): Promise<Result<{ outcome: PublishOutcome }>> {
  const ctx = await agencyContext(code);
  if (!ctx) return expired();
  const stop = blocked(ctx.session, ctx.lang);
  if (stop) return fail(stop);
  if (!takeAttempt(`agency-publish:${ctx.player.id}`, 6, 60_000)) return fail(tx(ctx.lang, "Za dużo publikacji naraz. Odczekaj minutę."));
  const own = await ownCampaign(ctx, Number(key));
  if (!own) return fail(tx(ctx.lang, "To nie jest kampania Waszej agencji."));
  if (!data.holdsHelm(own.row, ctx.player.id)) return fail(tx(ctx.lang, "Publikuje osoba, która trzyma stery. Przejmij je najpierw."));
  const parsed = campaignSchema.safeParse(draft);
  if (!parsed.success) return fail(tx(ctx.lang, "Nieprawidłowe dane kampanii."));
  const issues = validateFor(own.s, parsed.data, ctx.lang);
  if (issues.some((i) => i.level === "error")) return { ok: true, outcome: { issues } };

  // „Druga szansa”: ta poprawka liczy się jak pierwsza publikacja (przy pierwszej nie ma kary, więc szansa czeka dalej). Zapis oceny po polsku, z numerem próby (shownGrade).
  const retry = own.contract.retryReady && own.row.publishes > 0;
  const attempt = retry ? 1 : own.row.publishes + 1;
  const stored = { ...gradeFor(own.s, parsed.data, attempt, marketAt(ctx.event)), attempt };
  const saved = await data.publishCampaign(own.row.id, own.contract.id, parsed.data, stored, ctx.event, (k, rows) => ({ ...settled(ctx, k, rows), ...(retry ? { retryReady: false } : {}) }));
  if (!saved) return fail(tx(ctx.lang, "To nie jest kampania Waszej agencji."));
  const results = resultsOf(ctx, { ...own, row: saved })!;
  const grade = shownGrade(ctx, { ...own, row: saved })!;
  const teams = await teamsOf(ctx.session.id);
  const team = teams.find((t) => t.id === ctx.player.teamId);
  const client = clientById(own.contract.clientId);
  await addEvent({
    sessionId: ctx.session.id,
    kind: "agency:publish",
    teamId: ctx.player.teamId,
    playerId: ctx.player.id,
    message: `📣 ${team?.emoji ?? ""} ${team?.name ?? "Agencja"}: kampania dla ${client?.name ?? "klienta"} wystartowała (${grade.pct}%)`,
  });
  return { ok: true, outcome: { grade, results, revision: saved.revision, publishes: saved.publishes } };
}

/** Wynik zlecenia z opublikowanych kampanii (przychód, ocena, zysk klienta, odrzucone reklamy). */
function settled(ctx: Ctx, contract: data.ContractRow, rows: data.CampaignRow[]): data.ContractPatch {
  const client = clientById(contract.clientId);
  let profit = 0;
  let rejected = 0;
  const pcts: (number | null)[] = [];
  const paid: (number | null)[] = [];
  for (const row of rows) {
    const s = data.scenarioOfCampaign(row, contract);
    const published = campaignSchema.safeParse(row.published);
    if (!s || !published.success || !row.grade) {
      pcts.push(null);
      paid.push(null);
      continue;
    }
    const view = resultsView(s, published.data, { seed: seedOf(ctx.session.id, contract.teamId, s.id), grade: row.grade, market: marketAt(row.marketEvent) });
    profit += profitInBrief(view.sim.profit, view.sim.campaign.total.spend, briefBudget(s, view.sim.days));
    rejected += Object.values(view.policy).flat().filter((f) => f.level === "reject").length;
    pcts.push(row.grade.pct);
    paid.push(paidPct(row.grade, row.publishes));
  }
  const done = pcts.filter((p): p is number => p !== null);
  if (!done.length) return {};
  const pct = Math.round(done.reduce((a, b) => a + b, 0) / done.length);
  // Gwiazdki i nagrody liczą się z oceny kampanii, a honorarium z oceny po karze za poprawki.
  const paidDone = paid.filter((p): p is number => p !== null);
  const paidAvg = paidDone.reduce((a, b) => a + b, 0) / paidDone.length;
  const earned =
    client?.round === 4
      ? bossEarnings(contract.fee, paid, splitScore(contract.split ?? {}), profit)
      : earningsOf(contract.fee, paidAvg, profit);
  return { status: "published", pct, profit: Math.round(profit), rejected, earned };
}

/**
 * Finał: drużyna zatwierdza podział budżetu klienta (raz). Wtedy powstają trzy kampanie z kwotami z podziału;
 * kanał poniżej minimum platformy blokuje zatwierdzenie (kampanii nie dałoby się opublikować).
 */
export async function setSplit(code: string, contractId: number, split: Partial<Split>): Promise<Result<{ split: Split }>> {
  const ctx = await agencyContext(code);
  if (!ctx) return expired();
  const stop = blocked(ctx.session, ctx.lang);
  if (stop) return fail(stop);
  const k = await data.contractById(Number(contractId));
  if (!k || k.teamId !== ctx.player.teamId || clientById(k.clientId)?.round !== 4) return fail(tx(ctx.lang, "Podział budżetu ustawiacie tylko w finale."));
  if ((await data.campaignsOfContract(k.id)).length > 0) return fail(tx(ctx.lang, "Podział jest już zatwierdzony. Teraz konfigurujcie kampanie."));
  const next = normalizeSplit(split);
  const amounts = splitAmounts(next);
  const low = belowMinimum(amounts);
  if (low.length) return fail(low.map((p) => tx(ctx.lang, "Za mało na kanał {platform}: minimum {min}. Platforma nie przyjmie tak małej kampanii.", { platform: PLATFORM_NAME[p], min: zl(ctx.lang, BOSS.minAmount[p]) })).join(" "));
  if (!(await data.approveSplit(k.id, next, ctx.player.id))) return fail(tx(ctx.lang, "Podział jest już zatwierdzony. Teraz konfigurujcie kampanie."));
  return { ok: true, split: next };
}

/** Finał: wspólny brief klienta (bez kwoty kanału, bo tę ustala podział) i minima platform do suwaków. */
function bossInfo(lang: Lang): NonNullable<ContractView["boss"]> {
  return { total: BOSS.totalBudget, min: { ...BOSS.minAmount }, brief: bossSharedBrief(lang) };
}

const PLATFORM_NAME: Record<string, string> = { meta: "Meta", tiktok: "TikTok", google: "Google", reddit: "Reddit", linkedin: "LinkedIn" };

// ── Usługi agencji ───────────────────────────────────────────────────────────────

/** `free` = usługa nic by nie dała (nie ma czego poprawić albo już ją macie), więc nic nie kosztuje. */
export async function buyService(code: string, contractId: number, kind: string): Promise<Result<{ note: string; free?: true }>> {
  const ctx = await agencyContext(code);
  if (!ctx) return expired();
  const stop = blocked(ctx.session, ctx.lang);
  if (stop) return fail(stop);
  if (!(kind in SERVICES)) return fail(tx(ctx.lang, "Nie ma takiej usługi."));
  const id = kind as ServiceId;
  const k = await data.contractById(Number(contractId));
  if (!k || k.teamId !== ctx.player.teamId || k.status === "dropped") return fail(tx(ctx.lang, "Wybierz zlecenie Waszej agencji."));
  const rows = await data.campaignsOfContract(k.id);
  const row = rows.find((r) => r.holderPlayerId === ctx.player.id) ?? rows[0];
  const s = row ? data.scenarioOfCampaign(row, k, ctx.lang) : null;
  if (!row || !s) return fail(tx(ctx.lang, "To zlecenie nie ma kampanii."));

  let text: (lang: Lang) => string;
  if (id === "strategist") {
    const draft = campaignSchema.safeParse(row.draft);
    /** Najdroższy błąd wersji roboczej; ogólna ocena („napraw konto”) dopiero, gdy nie ma już konkretnych błędów. */
    const missIn = (lang: Lang) => {
      const scenario = data.scenarioOfCampaign(row, k, lang);
      const items = draft.success && scenario ? gradeFor(scenario, draft.data, 1, marketAt(ctx.event), lang).items.filter((i) => !i.ok) : [];
      const single = items.filter((i) => i.id !== "general");
      return (single.length ? single : items).sort((a, b) => b.max - b.earned - (a.max - a.earned))[0];
    };
    if (!missIn("pl")) return { ok: true, free: true, note: tx(ctx.lang, "Strateg: wersja robocza wygląda dobrze. Sprawdźcie jeszcze teksty i daty.") };
    text = (lang) => {
      const miss = missIn(lang)!;
      return tx(lang, "Strateg: „{label}”. {advice}", { label: miss.label, advice: miss.fix ?? miss.why });
    };
  } else if (id === "research") {
    const files = s.truth.bestCreatives.map((c) => creativeOf(c)?.file ?? c);
    if (!files.length) return { ok: true, free: true, note: tx(ctx.lang, "Badanie rynku: w tej kampanii liczą się słowa kluczowe i teksty reklam, nie obrazy.") };
    text = (lang) => tx(lang, "Badanie rynku: najlepiej trafią materiały {files}.", { files: files.map((f) => `„${f}”`).join(", ") });
  } else {
    text = (lang) => tx(lang, "Druga szansa: najbliższa ponowna publikacja bez kary.");
  }
  const earned = (await rankingOf(ctx.session.id)).standings.find((x) => x.id === k.teamId)?.earned ?? 0;
  const r = await data.buy(ctx.session.id, k.teamId, k.id, id, SERVICES[id].cost, earned, packNote(text), ctx.lang);
  return "error" in r ? fail(r.error) : { ...r, note: text(ctx.lang) };
}
