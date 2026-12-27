/**
 * „Wojna agencji”: reguły gry jako czyste funkcje (bez bazy). Drużyny to agencje reklamowe, klienci pojawiają się
 * na mapie w kolejnych rundach, agencja przyjmuje zlecenie i robi kampanię w symulatorze (lib/ads).
 */
import { plural, tx, zl, type Lang } from "@/lib/ads/i18n";

export type RoundId = 1 | 2 | 3 | 4;

export type RoundInfo = { id: RoundId; name: string; lead: string; /** Udział czasu gry, w którym runda się zaczyna (0–1). */ from: number; event: string | null };

/**
 * Rundy jako ułamki czasu gry (70 min: 0–18, 18–36, 36–53, 53–70). Wszyscy klienci są na mapie od startu;
 * rundy niosą wydarzenia rynkowe (2: Black Friday, 3: kryzys wybrany przez prowadzącego) i otwierają finał (4).
 */
export const ROUNDS: RoundInfo[] = [
  { id: 1, name: "Otwarcie", lead: "Wszyscy klienci są już w mieście. Czytajcie briefy, bierzcie zlecenia i pokażcie, co umiecie.", from: 0, event: null },
  { id: 2, name: "Gorący sezon", lead: "Black Friday: reklamy są droższe, ale ludzie kupują chętniej.", from: 0.26, event: "black-friday" },
  { id: 3, name: "Kryzys", lead: "Rynek się zmienia. Sprawdźcie wydarzenie i dostosujcie kampanie.", from: 0.52, event: null },
  { id: 4, name: "Wielki przetarg", lead: "Finał otwarty: jeden duży klient, trzy platformy, wspólny budżet. Pozostali klienci nadal czekają.", from: 0.76, event: null },
];

/** Wydarzenia, które prowadzący może wybrać na rundę 3. */
export const CRISIS_EVENTS = ["google-bidding-war", "moderation-raid", "vertical-trend"] as const;

/** Runda z upływu czasu (sekundy od startu / długość gry) i ręcznego przyspieszenia prowadzącego. */
export function roundAt(elapsedS: number, durationS: number, forced: number | null): RoundId {
  const share = durationS > 0 ? Math.max(0, elapsedS) / durationS : 0;
  const byTime = [...ROUNDS].reverse().find((r) => share >= r.from)?.id ?? 1;
  return Math.max(byTime, Math.min(4, forced ?? 1)) as RoundId;
}

/** Ile sekund zostało do finału (0 = już trwa); `remainingS` to czas do końca wszystkich rund. */
export function finaleInS(remainingS: number, durationMin: number, forced: number | null): number {
  const from = ROUNDS.find((r) => r.id === 4)!.from;
  return (forced ?? 1) >= 4 ? 0 : Math.max(0, Math.ceil(remainingS - (1 - from) * durationMin * 60));
}

/** Wydarzenie aktywne w rundzie (runda 3: wybór prowadzącego albo losowanie z ziarna sesji). */
export function eventOf(round: RoundId, chosen: string | null, sessionId: number): string | null {
  if (round === 2) return "black-friday";
  if (round === 3) return chosen && (CRISIS_EVENTS as readonly string[]).includes(chosen) ? chosen : CRISIS_EVENTS[sessionId % CRISIS_EVENTS.length];
  return null;
}

// ── Zlecenia ─────────────────────────────────────────────────────────────────────

/**
 * Limity przetargu: ile agencji może obsługiwać jednego klienta i ile zleceń agencja prowadzi naraz.
 * Ustawienie gry (agency_state), prowadzący zmienia je na żywo w panelu; tu domyślne wartości i zakresy.
 */
export type Limits = { perClient: number; active: number };
export const DEFAULT_LIMITS: Limits = { perClient: 2, active: 2 };
export const LIMIT_RANGE = { perClient: [1, 8], active: [1, 4] } as const;

/** „1 miejsce”, „2 miejsca”, „5 miejsc”. */
export function places(n: number, lang?: Lang): string {
  return plural(lang, n, "{n} miejsce", "{n} miejsca", "{n} miejsc");
}
/** Ocena, od której zlecenie daje gwiazdkę reputacji; klienci premium wymagają tylu gwiazdek. */
export const STAR_PCT = 70;
export const PREMIUM_STARS = 2;
/** Premia „klient poleca” dla agencji z najlepszą oceną u klienta (gdy obsługiwały go co najmniej dwie). */
export const RECOMMEND_BONUS = 0.2;
/** Udział agencji w zysku klienta (gdy dodatni). */
export const PROFIT_SHARE = 0.1;

/** Runda po „Następna runda teraz” albo null, gdy nie ma czego przesuwać (poczekalnia, koniec, runda już się zmieniła). */
export function nextRound(from: number, current: RoundId, status: string): RoundId | null {
  if (status === "lobby" || status === "finished" || from !== current || current >= 4) return null;
  return (current + 1) as RoundId;
}

export type ContractLite = { teamId: number; clientId: string; status: "active" | "published" | "dropped"; pct: number | null; /** Ocena do premii „klient poleca”, gdy różni się od `pct` (finał: brakujące kampanie jako 0%). */ bonusPct?: number };

/** Powód, dla którego agencja nie może przyjąć zlecenia, albo null. */
export function takeProblem(
  client: { id: string; round: RoundId; premium?: boolean },
  teamId: number,
  round: RoundId,
  contracts: ContractLite[],
  limits: Limits = DEFAULT_LIMITS,
  lang?: Lang,
): string | null {
  if (client.round === 4 && round < 4) return tx(lang, "Finał otwiera się w ostatniej rundzie. Przeczytajcie brief i zaplanujcie podział budżetu.");
  if (contracts.some((c) => c.teamId === teamId && c.clientId === client.id && c.status !== "dropped")) return tx(lang, "Już obsługujecie tego klienta.");
  const takers = new Set(contracts.filter((c) => c.clientId === client.id && c.status !== "dropped").map((c) => c.teamId));
  if (client.round !== 4 && takers.size >= limits.perClient) return tx(lang, "Klient ma już komplet agencji ({n}). Szukajcie innego.", { n: limits.perClient });
  const active = contracts.filter((c) => c.teamId === teamId && c.status === "active").length;
  if (client.round !== 4 && active >= limits.active) return tx(lang, "Macie już komplet otwartych zleceń ({n}). Opublikujcie albo porzućcie jedno.", { n: limits.active });
  if (client.premium && stars(contracts, teamId) < PREMIUM_STARS) return tx(lang, "Klient premium pracuje tylko z agencjami z reputacją {stars}.", { stars: "★".repeat(PREMIUM_STARS) });
  return null;
}

/** Gwiazdki reputacji: opublikowane zlecenia z oceną co najmniej STAR_PCT. */
export function stars(contracts: ContractLite[], teamId: number): number {
  return contracts.filter((c) => c.teamId === teamId && c.status === "published" && (c.pct ?? 0) >= STAR_PCT).length;
}

/**
 * Zysk klienta, od którego agencja dostaje udział: tylko w ramach budżetu z briefu (10% tolerancji, jak w ocenie).
 * Kampania, która wydała więcej, liczy się proporcjonalnie, więc przepalanie budżetu nie wygrywa gry.
 */
export function profitInBrief(profit: number, spend: number, briefBudget: number): number {
  const limit = briefBudget * 1.1;
  return profit > 0 && spend > limit ? (profit * limit) / spend : profit;
}

/** Przychód agencji ze zlecenia: honorarium × ocena + udział w zysku klienta (bez premii „poleca”). */
export function earningsOf(fee: number, pct: number, clientProfit: number): number {
  return Math.round((fee * pct) / 100 + PROFIT_SHARE * Math.max(0, clientProfit));
}

/** Premie „klient poleca”: dla każdego klienta z co najmniej dwiema opublikowanymi agencjami najlepsza ocena (także ex aequo) dostaje +20% honorarium. */
export function recommendBonuses(contracts: (ContractLite & { fee: number })[]): Map<string, number> {
  const out = new Map<string, number>();
  const byClient = new Map<string, (ContractLite & { fee: number })[]>();
  const score = (c: ContractLite) => c.bonusPct ?? c.pct!;
  for (const c of contracts) if (c.status === "published" && c.pct !== null) byClient.set(c.clientId, [...(byClient.get(c.clientId) ?? []), c]);
  for (const [clientId, list] of byClient) {
    if (list.length < 2) continue;
    const best = Math.max(...list.map(score));
    for (const c of list) if (score(c) === best) out.set(`${c.teamId}:${clientId}`, Math.round(c.fee * RECOMMEND_BONUS));
  }
  return out;
}

// ── Finał ────────────────────────────────────────────────────────────────────────

export type Split = { meta: number; tiktok: number; google: number };

/** Podział budżetu znormalizowany do sumy 1 (ujemne i puste traktujemy jak 0; same zera = po równo). */
export function normalizeSplit(s: Partial<Split>): Split {
  const raw = { meta: Math.max(0, Number(s.meta) || 0), tiktok: Math.max(0, Number(s.tiktok) || 0), google: Math.max(0, Number(s.google) || 0) };
  const sum = raw.meta + raw.tiktok + raw.google;
  if (sum <= 0) return { meta: 1 / 3, tiktok: 1 / 3, google: 1 / 3 };
  return { meta: raw.meta / sum, tiktok: raw.tiktok / sum, google: raw.google / sum };
}

/** Finał: honorarium dzielone na platformy po równo × ocena każdej kampanii + premia za podział (`closeness` 0–1, splitScore z lib/ads/scenarios/boss.ts) + udział w zysku. */
export function bossEarnings(fee: number, pcts: (number | null)[], closeness: number, totalProfit: number): number {
  const perPlatform = fee / 3;
  const base = pcts.reduce<number>((sum, p) => sum + (p === null ? 0 : (perPlatform * p) / 100), 0);
  const published = pcts.filter((p) => p !== null).length;
  // Premia za podział liczy się dopiero, gdy wystartowała co najmniej jedna kampania.
  const splitBonus = published > 0 ? 0.25 * fee * closeness : 0;
  return Math.round(base + splitBonus + PROFIT_SHARE * Math.max(0, totalProfit));
}

// ── Usługi ───────────────────────────────────────────────────────────────────────

export const SERVICES = {
  strategist: { name: "Konsultacja stratega", cost: 250, text: "Strateg przegląda wersję roboczą i wskazuje jeden błąd, zanim kampania wystartuje." },
  retry: { name: "Druga szansa", cost: 350, text: "Najbliższa ponowna publikacja tego zlecenia bez kary za poprawkę." },
  research: { name: "Badanie rynku", cost: 150, text: "Podpowiedź, które materiały klienta najlepiej trafią do jego grupy." },
} as const;
export type ServiceId = keyof typeof SERVICES;

// ── Ranking ──────────────────────────────────────────────────────────────────────

export type TeamLite = { id: number; name: string; emoji: string; members: number };
export type ContractFull = ContractLite & { fee: number; earned: number; profit: number; rejected: number; publishes: number };
export type Standing = TeamLite & { cash: number; earned: number; spent: number; stars: number; done: number; rank: number };

/** Ranking agencji: gotówka (przychody + premie − usługi), przy remisie gwiazdki. Puste drużyny pomijamy. */
export function agencyStandings(teams: TeamLite[], contracts: ContractFull[], spentBy: Map<number, number>): Standing[] {
  const bonus = recommendBonuses(contracts);
  const rows = teams
    .filter((t) => t.members > 0)
    .map((t) => {
      const own = contracts.filter((c) => c.teamId === t.id && c.status === "published");
      const earned = own.reduce((s, c) => s + c.earned + (bonus.get(`${t.id}:${c.clientId}`) ?? 0), 0);
      const spent = spentBy.get(t.id) ?? 0;
      return { ...t, earned, spent, cash: earned - spent, stars: stars(contracts, t.id), done: own.length, rank: 0 };
    })
    .sort((a, b) => b.cash - a.cash || b.stars - a.stars || a.name.localeCompare(b.name, "pl"));
  rows.forEach((r, i) => (r.rank = i > 0 && rows[i - 1].cash === r.cash && rows[i - 1].stars === r.stars ? rows[i - 1].rank : i + 1));
  return rows;
}

/** Nagroda na gali; przy remisie dostają ją wszystkie najlepsze agencje. */
export type Award = { title: string; text: string; teamIds: number[] };

/** Nazwy nagród na gali (klucze słownika: lib/ads/i18n/keys.ts). */
export const AWARD_TITLES = { profit: "Złota kura", fix: "Ratownik kont", clean: "Czyste konto", busy: "Pracoholicy" } as const;

/** Nagrody na gali: najwyższy średni zysk klienta, ratownik kont, najczystsze reklamy, najwięcej zleceń. */
export function agencyAwards(teams: TeamLite[], contracts: (ContractFull & { kind: string })[], lang?: Lang): Award[] {
  const live = teams.filter((t) => t.members > 0);
  const pub = (id: number) => contracts.filter((c) => c.teamId === id && c.status === "published");
  const best = (score: (id: number) => number | null, title: string, text: (v: number) => string): Award | null => {
    let top: { ids: number[]; v: number } | null = null;
    for (const t of live) {
      const v = score(t.id);
      if (v === null) continue;
      if (!top || v > top.v) top = { ids: [t.id], v };
      else if (v === top.v) top.ids.push(t.id);
    }
    return top ? { title: tx(lang, title), text: text(top.v), teamIds: top.ids } : null;
  };
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  return [
    best((id) => avg(pub(id).map((c) => c.profit)), AWARD_TITLES.profit, (v) => tx(lang, "Najwyższy średni zysk klientów: {amount}", { amount: zl(lang, v) })),
    best((id) => avg(pub(id).filter((c) => c.kind === "fix").map((c) => c.pct ?? 0)), AWARD_TITLES.fix, (v) => tx(lang, "Najlepiej naprawione konta: średnio {pct}%", { pct: Math.round(v) })),
    best((id) => (pub(id).length ? -pub(id).reduce((s, c) => s + c.rejected, 0) : null), AWARD_TITLES.clean, (v) => (v === 0 ? tx(lang, "Ani jednej odrzuconej reklamy") : tx(lang, "Najmniej odrzuconych reklam: {n}", { n: -v }))),
    best((id) => pub(id).length || null, AWARD_TITLES.busy, (v) => tx(lang, "Najwięcej opublikowanych zleceń: {n}", { n: v })),
  ].filter((a): a is Award => !!a);
}
