/**
 * Silnik symulacji kampanii w sieci wyszukiwania Google. Inny mechanizm niż feed (simulate.ts): nie kupujemy
 * wyświetleń w grupie odbiorców, tylko bierzemy udział w aukcjach na zapytania, które ludzie wpisują sami.
 *
 * Na każdy dzień i każde zapytanie z puli scenariusza:
 * 1. wykluczające słowa kluczowe mogą je zablokować;
 * 2. słowa kluczowe grup reklam mogą je dopasować (przybliżone ⊃ do wyrażenia ⊃ ścisłe); wygrywa słowo identyczne
 *    z zapytaniem, potem to z wyższym rankingiem;
 * 3. wolumen zależy od lokalizacji (obecność kontra zainteresowanie), języka, harmonogramu i kierowania na segmenty;
 * 4. aukcja: Ranking reklamy = stawka × Wynik jakości × (1 + premia za zasoby); udział w wyświetleniach rośnie z rankingiem
 *    względem konkurencji, a płacimy tyle, ile trzeba, żeby utrzymać pozycję (ranking następnego ÷ nasz Wynik jakości);
 * 5. kliknięcia i konwersje zależą od intencji zapytania, pozycji, Wyniku jakości i strony docelowej;
 * 6. budżet dzienny przycina wszystko proporcjonalnie (udział w wyświetleniach utracony z powodu budżetu).
 * Partnerzy wyszukiwania i sieć reklamowa to osobne strumienie ruchu (tańszy i słabszy).
 *
 * Wszystko deterministyczne: szum z ziarna (rng.ts), bez zegara i bazy.
 */
import { applyAll } from "./draft";
import { overlapUsers, usersIn } from "./geo";
import { coverage, excludes, identical, matches, parseKeyword, type Keyword } from "./keywords";
import { marketFor, type MarketInput } from "./market";
import { addDays, type Campaign, type Decision } from "./model";
import { adStrength } from "./platforms/google";
import { hashSeed, mulberry32, noise } from "./rng";
import type { Scenario, SearchIntent, SearchMarket, SearchQuery } from "./scenario-types";
import type { DayRow, Delivery, EntityResult, Metrics, SimResult } from "./simulate";

export type Level = "above" | "average" | "below";

export const LEVEL_LABEL: Record<Level, string> = { above: "Powyżej średniej", average: "Średnia", below: "Poniżej średniej" };

/** Bazowy CTR reklamy na górze strony według intencji zapytania. */
export const INTENT_CTR: Record<SearchIntent, number> = { buy: 0.1, price: 0.08, research: 0.065, diy: 0.035, job: 0.05, free: 0.06, shop: 0.025, elsewhere: 0.04 };

/** Konwersja z kliknięcia względem zapytania „kupuję teraz” (truth.cvr). */
export const INTENT_CVR: Record<SearchIntent, number> = { buy: 1, price: 0.6, research: 0.45, diy: 0.03, job: 0, free: 0.04, shop: 0.01, elsewhere: 0 };

/** Zapytania, które mogą przynieść klienta (reszta to przepalony budżet). */
export const GOOD_INTENTS: SearchIntent[] = ["buy", "price", "research"];
export const isJunk = (q: SearchQuery) => !GOOD_INTENTS.includes(q.intent);

/** Wynik jakości 1–10 ze składowych (przybliżenie wag opisywanych przez Google: CTR i strona ważą więcej). */
export function qualityScore(p: { ctr: Level; relevance: Level; landing: Level }): number {
  const w = (l: Level, hi: number, mid: number) => (l === "above" ? hi : l === "average" ? mid : 0);
  return Math.max(1, Math.min(10, Math.round(1 + w(p.ctr, 3.5, 1.75) + w(p.relevance, 2, 1) + w(p.landing, 3.5, 1.75))));
}

/** Konkurencja w aukcji na zapytanie: typowa stawka × typowy Wynik jakości (7). */
export const competitorRank = (q: Pick<SearchQuery, "cpc">) => q.cpc * 7;

/** Udział w wyświetleniach wygrany rankingiem (0..0,96) przy stosunku naszego rankingu do konkurencji. */
export function rankShare(ratio: number): number {
  if (ratio <= 0.25) return 0;
  return Math.min(0.96, (ratio - 0.25) / 0.9);
}

/**
 * Rzeczywisty koszt kliknięcia: tyle, żeby utrzymać ranking nad następnym reklamodawcą (jego ranking ÷ nasz Wynik jakości),
 * nie więcej niż stawka. Przy tym samym rankingu wyższy Wynik jakości = niższy CPC.
 */
export function actualCpc(rank: number, qs: number, competitor: number, bid: number, boost = 0): number {
  const below = Math.min(rank, competitor) * 0.95;
  return Math.min(bid, below / (qs * (1 + boost)) + 0.01);
}

// ── Słowa kluczowe i Wynik jakości ────────────────────────────────────────────

export type KeywordInfo = {
  adSetId: string;
  raw: string;
  keyword: Keyword;
  theme: string | null;
  ctr: Level;
  relevance: Level;
  landing: Level;
  qs: number;
};

type Market = Pick<Scenario, "brief"> & { search: SearchMarket };

const negativesOf = (c: Campaign): Keyword[] => (c.google?.negatives ?? []).map(parseKeyword).filter((k): k is Keyword => !!k);

/** Czy zapytanie jest zablokowane wykluczeniem kampanii. */
export function blockedBy(c: Campaign, query: string): Keyword | null {
  return negativesOf(c).find((n) => excludes(n, query)) ?? null;
}

/** Premia za zasoby w rankingu i CTR (linki do podstron, objaśnienia, połączenie, rozszerzenie informacji): 0..0,15. */
export function assetBoost(c: Campaign): number {
  const g = c.google;
  if (!g) return 0;
  const s = (g.sitelinks.length >= 2 ? 0.06 : 0) + (g.callouts.length >= 2 ? 0.03 : 0) + (g.phone ? 0.03 : 0) + (g.snippet ? 0.03 : 0);
  return s;
}

/** Ścieżka i domena końcowego URL. */
function pageOf(url: string, domain: string): { ok: boolean; path: string } {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    const path = u.pathname.replace(/\/+$/, "") || "/";
    return { ok: host === domain || host.endsWith(`.${domain}`), path };
  } catch {
    return { ok: false, path: "" };
  }
}

/** Jakość strony docelowej dla tematu słowa: podstrona usługi > strona główna > inna podstrona > kariera/blog/obca domena. */
export function landingLevel(url: string, theme: string | null, m: Market): Level {
  const p = pageOf(url, m.brief.domain);
  if (!p.ok || m.search.badPages.some((b) => p.path === b || p.path.startsWith(`${b}/`))) return "below";
  const page = m.search.themes.find((t) => t.page === p.path);
  if (page && theme && page.id === theme) return "above";
  return "average";
}

/** Mnożnik konwersji ze strony docelowej. Obca domena = 0 (błąd 404 albo cudza strona). */
export function landingFactor(url: string, theme: string | null, m: Market): number {
  if (!pageOf(url, m.brief.domain).ok) return 0;
  const l = landingLevel(url, theme, m);
  return l === "above" ? 1.1 : l === "average" ? 0.8 : 0.3;
}

/** Temat słowa kluczowego: najczęstszy temat dobrych zapytań, które słowo dopasowuje. */
function themeOf(k: Keyword, m: Market): string | null {
  const vol = new Map<string, number>();
  for (const q of m.search.queries) {
    if (!q.theme || isJunk(q) || !matches({ ...k, match: k.match === "broad" ? "phrase" : k.match }, q.text)) continue;
    vol.set(q.theme, (vol.get(q.theme) ?? 0) + q.volume);
  }
  if (vol.size === 0) {
    for (const q of m.search.queries) if (q.theme && matches(k, q.text, q.related)) vol.set(q.theme, (vol.get(q.theme) ?? 0) + q.volume);
  }
  return [...vol.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

/** Słowa kluczowe kampanii z ich Wynikiem jakości i składowymi (oczekiwany CTR, trafność reklamy, jakość strony docelowej). */
export function keywordInfo(c: Campaign, m: Market): KeywordInfo[] {
  const boost = assetBoost(c);
  const out: KeywordInfo[] = [];
  for (const s of c.adSets) {
    const ads = s.ads.filter((a) => a.on && a.rsa);
    for (const raw of s.keywords ?? []) {
      const k = parseKeyword(raw);
      if (!k) continue;
      const theme = themeOf(k, m);
      const heads = ads.flatMap((a) => a.rsa!.headlines.map((h) => h.text));
      const cov = Math.max(0, ...heads.map((h) => coverage(k.text, h)));
      const relevance: Level = cov >= 0.99 ? "above" : cov >= 0.5 ? "average" : "below";
      const landing = ads.length ? (["above", "average", "below"] as Level[]).find((l) => ads.some((a) => landingLevel(a.url, theme, m) === l)) ?? "below" : "below";
      let good = 0;
      let all = 0;
      for (const q of m.search.queries) {
        if (!matches(k, q.text, q.related) || blockedBy(c, q.text)) continue;
        all += q.volume;
        if (!isJunk(q)) good += q.volume;
      }
      const goodShare = all ? good / all : 0;
      const ctrScore = 0.65 * goodShare + 0.2 * (boost / 0.15) + 0.15 * (relevance === "above" ? 1 : relevance === "average" ? 0.5 : 0);
      const ctr: Level = all === 0 ? "average" : ctrScore >= 0.75 ? "above" : ctrScore >= 0.45 ? "average" : "below";
      out.push({ adSetId: s.id, raw, keyword: k, theme, ctr, relevance, landing, qs: qualityScore({ ctr, relevance, landing }) });
    }
  }
  return out;
}

export type TermMatch = { query: SearchQuery; keyword: KeywordInfo | null; blocked: Keyword | null };

/**
 * Które zapytania z puli wyświetlą reklamę i dzięki któremu słowu (bez aukcji i budżetu).
 * Dopasowanie ignoruje grupy i reklamy wyłączone; przy AI Max każde słowo działa jak przybliżone.
 */
export function termMatches(c: Campaign, m: Market, info = keywordInfo(c, m)): TermMatch[] {
  const live = new Set(c.adSets.filter((s) => s.on && s.ads.some((a) => a.on)).map((s) => s.id));
  const aiMax = !!c.google?.aiMax;
  return m.search.queries.map((q) => {
    const blocked = blockedBy(c, q.text);
    const candidates = info.filter((k) => live.has(k.adSetId) && matches(aiMax ? { ...k.keyword, match: "broad" } : k.keyword, q.text, q.related));
    // Google woli słowo identyczne z zapytaniem (a z identycznych: ścisłe), dopiero potem wyższy ranking.
    const prio = (k: KeywordInfo) => (identical(k.keyword, q.text) ? (k.keyword.match === "exact" ? 2 : 1) : 0);
    const best = candidates.sort((a, b) => prio(b) - prio(a) || b.qs - a.qs)[0] ?? null;
    return { query: q, keyword: blocked ? null : best, blocked: best ? blocked : null };
  });
}

// ── Symulacja ─────────────────────────────────────────────────────────────────

export type KeywordRow = KeywordInfo & { impressions: number; clicks: number; cost: number; conversions: number };
export type TermRow = { text: string; raw: string | null; adSetId: string | null; impressions: number; clicks: number; cost: number; conversions: number; status: "added" | "excluded" | "none" };
export type SearchReport = {
  keywords: KeywordRow[];
  terms: TermRow[];
  /** Udział w wyświetleniach w sieci wyszukiwania i utracony z powodu rankingu i budżetu (0..1). */
  share: { won: number; lostRank: number; lostBudget: number };
  /** Ruch z sieci reklamowej i partnerów wyszukiwania (null = wyłączone). */
  display: { impressions: number; clicks: number; cost: number; conversions: number } | null;
  partners: { impressions: number; clicks: number; cost: number; conversions: number } | null;
};

export type SearchInput = {
  scenario: Pick<Scenario, "brief" | "truth"> & { search: SearchMarket };
  campaign: Campaign;
  decisions: Decision[];
  days: number;
  seed: number;
  rejected: Set<string>;
  /** Zdarzenia rynkowe (market.ts): `cpc` podnosi stawki konkurencji, `ctr`/`cvr` klikalność i konwersję. Brak = bez zmian. */
  market?: MarketInput;
};

const ZERO: Metrics = { spend: 0, impressions: 0, reach: 0, clicks: 0, lpv: 0, outcomes: 0, revenue: 0, tracked: 0, trackedValue: 0, results: 0 };

function addM(a: Metrics, b: Metrics): Metrics {
  const o = { ...a };
  for (const k of Object.keys(ZERO) as (keyof Metrics)[]) o[k] = a[k] + b[k];
  return o;
}

const scaleM = (m: Metrics, f: number): Metrics => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v * f])) as Metrics;

/** Rozkład wyszukiwań w ciągu doby (usługi: dzień większy, noc mała, ale nie zero). */
const HOURS = [0.4, 0.3, 0.25, 0.2, 0.25, 0.4, 0.8, 1.2, 1.5, 1.6, 1.6, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 1.4, 1.3, 1.2, 1, 0.8, 0.6];
const HOURS_SUM = HOURS.reduce((a, b) => a + b, 0);

/** Jaka część wyszukiwań tygodnia wypada w harmonogramie reklam. */
export function scheduleShare(s: { days: number[]; from: number; to: number } | null): number {
  if (!s) return 1;
  const day = HOURS.slice(s.from, s.to).reduce((a, b) => a + b, 0) / HOURS_SUM;
  return (s.days.length / 7) * day;
}

/** Zasięg geograficzny: część obszaru klienta objęta kierowaniem i nadmiar spoza niego (w wielokrotnościach obszaru). */
export function geoReach(c: Campaign, truthGeo: { id: string; radiusKm?: number }[]): { inside: number; spill: number } {
  const targets = c.google?.locations ?? [];
  const area = truthGeo.reduce((a, g) => a + usersIn(g), 0) || 1;
  const total = targets.reduce((a, l) => a + usersIn(l), 0);
  const inside = targets.reduce((a, l) => a + Math.max(0, ...truthGeo.map((g) => overlapUsers(l, g))), 0);
  return { inside: Math.min(1, inside / area), spill: Math.max(0, total - inside) / area };
}

/** Część konwersji, którą widzi konto (cele konwersji kampanii wobec tego, jak klienci się kontaktują). */
export function trackedShare(c: Campaign, m: SearchMarket): number {
  const goals = c.google?.conversionGoals ?? [];
  return Math.min(1, goals.reduce((a, g) => a + (m.conversionSplit[g] ?? 0), 0));
}

/** Stawka w aukcji na zapytanie według strategii („Na czym chcesz się skupić”). */
export function bidFor(c: Campaign, adSetBid: number | null, q: SearchQuery, predictedCvr: number, truthCvr: number, tracked: number, qs = 7): number {
  const g = c.google!;
  const cap = adSetBid ?? g.maxCpc ?? Infinity;
  switch (g.focus) {
    case "clicks":
      // „Maksymalizacja liczby kliknięć” podbija stawkę, żeby w ogóle się wyświetlić (słaby Wynik jakości = wyższa stawka).
      return Math.min(cap, q.cpc * 1.3 * Math.sqrt(7 / qs));
    case "impression_share": {
      const want = g.target ? Math.min(1, g.target / 100) : 0.9;
      return Math.min(g.maxCpc ?? Infinity, q.cpc * (0.8 + 1.6 * want));
    }
    case "conversions":
    case "conversion_value": {
      // Bez mierzonych konwersji inteligentne ustalanie stawek działa „na ślepo”: licytuje każde zapytanie podobnie.
      if (tracked <= 0) return q.cpc * 1.1;
      if (g.target && g.focus === "conversions") return Math.min(q.cpc * 2.2, g.target * predictedCvr * Math.min(1, tracked + 0.3));
      return q.cpc * 1.5 * Math.max(0.4, Math.min(1.6, predictedCvr / (truthCvr * 0.5)));
    }
  }
}

/** Symulacja kampanii w sieci wyszukiwania: wiersze dzienne grup i reklam (jak w feedzie) plus raport wyszukiwarki. */
export function simulateSearch(input: SearchInput): SimResult & { search: SearchReport } {
  const { scenario, days, seed } = input;
  const market: Market = { brief: scenario.brief, search: scenario.search };
  const firstDate = input.campaign.google?.start ?? scenario.brief.start;
  const truth = scenario.truth;
  const mk = marketFor(input.market, "google");

  const setRows = new Map<string, DayRow[]>();
  const adRows = new Map<string, DayRow[]>();
  const kwAcc = new Map<string, KeywordRow>();
  const termAcc = new Map<string, TermRow>();
  const display = { impressions: 0, clicks: 0, cost: 0, conversions: 0 };
  const partners = { impressions: 0, clicks: 0, cost: 0, conversions: 0 };
  let eligible = 0;
  let won = 0;
  let lostRank = 0;
  let lostBudget = 0;
  let lastInfo: KeywordInfo[] = [];
  let lastCampaign = input.campaign;

  for (let day = 1; day <= days; day++) {
    const date = addDays(firstDate, day - 1);
    const c = applyAll(input.campaign, input.decisions, day);
    lastCampaign = c;
    const g = c.google;
    const live = !!g && c.on && date >= g.start && (!g.end || date <= g.end);
    const info = keywordInfo(c, market);
    lastInfo = info;
    const perSet = new Map<string, Metrics>();
    const perKw = new Map<string, Metrics>();
    const perTerm = new Map<string, Metrics & { raw: string | null; adSetId: string | null }>();

    if (live && g) {
      const rand = mulberry32(hashSeed(seed, day, "search"));
      const boost = assetBoost(c);
      const tracked = trackedShare(c, scenario.search);
      const geo = geoReach(c, truth.geo);
      const lang = g.languages.includes("pl") || g.languages.includes("all") ? 1 : 0.08;
      const sched = scheduleShare(g.schedule);
      const aud = g.audienceMode === "targeting" && g.audiences.length > 0 ? 0.25 : 1;
      const callMul = g.phone ? 1 : 0.9;
      const usable = new Set(c.adSets.filter((s) => s.on && s.ads.some((a) => a.on && a.rsa && !input.rejected.has(a.id))).map((s) => s.id));
      const strengthOf = new Map(c.adSets.map((s) => [s.id, Math.max(0, ...s.ads.filter((a) => a.on && !input.rejected.has(a.id)).map((a) => adStrength(a.rsa, s.keywords ?? []).score))]));

      let searchCost = 0;
      const lines: { key: string; raw: string | null; adSetId: string | null; m: Metrics; eligible: number; won: number; lostRank: number }[] = [];
      for (const t of termMatches(c, market, info)) {
        // Wojna stawek: konkurencja licytuje wyżej, więc rośnie poziom całej aukcji na to zapytanie (także stawki strategii automatycznych).
        const q = mk.cpc === 1 ? t.query : { ...t.query, cpc: t.query.cpc * mk.cpc };
        if (!t.keyword || !usable.has(t.keyword.adSetId)) continue;
        const k = t.keyword;
        const set = c.adSets.find((s) => s.id === k.adSetId)!;
        const ad = set.ads.find((a) => a.on && !input.rejected.has(a.id))!;
        const v = q.volume * noise(rand, 0.15) * lang * sched * aud;
        // Segmenty ruchu: obszar klienta, ludzie spoza niego (za szeroka lokalizacja) i „zainteresowani” spoza kierowania.
        const segs: { vol: number; cvr: number; ctr: number }[] = [{ vol: v * geo.inside, cvr: 1, ctr: 1 }];
        if (geo.spill > 0) segs.push(q.local ? { vol: v * 0.03 * geo.spill, cvr: 0.3, ctr: 0.9 } : { vol: v * geo.spill, cvr: 0.02, ctr: 0.85 });
        if (g.locationMode === "interest") segs.push(q.local ? { vol: v * 0.3, cvr: 0.3, ctr: 0.9 } : { vol: v * (geo.spill > 2 ? 0.05 : 0.6), cvr: 0.02, ctr: 0.85 });
        const vol = segs.reduce((a, s) => a + s.vol, 0);
        if (vol <= 0) continue;
        const lp = landingFactor(ad.url, k.theme, market);
        const pred = truth.cvr * INTENT_CVR[q.intent] * lp * callMul;
        const bid = bidFor(c, set.bidAmount, q, pred, truth.cvr, tracked, k.qs);
        const rank = bid * k.qs * (1 + boost);
        const comp = competitorRank(q);
        const share = rankShare(rank / comp);
        const top = Math.min(1, rank / comp / 1.5);
        const cpc = actualCpc(rank, k.qs, comp, bid, boost);
        const strength = strengthOf.get(set.id) ?? 0;
        const ctrBase = INTENT_CTR[q.intent] * (k.ctr === "above" ? 1.15 : k.ctr === "average" ? 1 : 0.8) * (0.85 + 0.25 * strength) * (1 + boost) * (0.55 + 0.45 * top) * mk.ctr;
        let impressions = 0;
        let clicks = 0;
        let outcomes = 0;
        for (const s of segs) {
          const imp = s.vol * share;
          const cl = imp * ctrBase * s.ctr;
          impressions += imp;
          clicks += cl;
          outcomes += cl * pred * s.cvr * noise(rand, 0.1) * mk.cvr;
        }
        const cost = clicks * cpc;
        searchCost += cost;
        const m: Metrics = { ...ZERO, spend: cost, impressions, reach: impressions * 0.8, clicks, lpv: clicks * 0.9 * (lp > 0 ? 1 : 0), outcomes, revenue: outcomes * scenario.brief.aov };
        lines.push({ key: q.text, raw: k.raw, adSetId: set.id, m, eligible: vol, won: vol * share, lostRank: vol * (1 - share) });

        if (g.searchPartners) {
          const pi = impressions * 0.15;
          const pc = pi * ctrBase * 0.5;
          const po = pc * pred * 0.6 * mk.cvr;
          const pm: Metrics = { ...ZERO, spend: pc * cpc * 0.6, impressions: pi, reach: pi * 0.8, clicks: pc, lpv: pc * 0.9, outcomes: po, revenue: po * scenario.brief.aov };
          searchCost += pm.spend;
          lines.push({ key: `partners:${q.text}`, raw: k.raw, adSetId: set.id, m: pm, eligible: 0, won: 0, lostRank: 0 });
        }
      }

      const budget = c.budget?.amount ?? 0;
      const displayCost = g.display && usable.size > 0 ? budget * 0.3 : 0;
      const searchBudget = Math.max(0, budget - displayCost);
      const scale = searchCost > searchBudget ? searchBudget / searchCost : 1;

      for (const l of lines) {
        const m = scaleM(l.m, scale);
        m.tracked = m.outcomes * tracked;
        m.trackedValue = m.tracked * scenario.brief.aov;
        m.results = m.tracked;
        eligible += l.eligible;
        won += l.won * scale;
        lostRank += l.lostRank;
        lostBudget += l.won * (1 - scale);
        perSet.set(l.adSetId!, addM(perSet.get(l.adSetId!) ?? ZERO, m));
        perKw.set(`${l.adSetId}|${l.raw}`, addM(perKw.get(`${l.adSetId}|${l.raw}`) ?? ZERO, m));
        if (l.key.startsWith("partners:")) {
          partners.impressions += m.impressions;
          partners.clicks += m.clicks;
          partners.cost += m.spend;
          partners.conversions += m.tracked;
        } else {
          const prev = perTerm.get(l.key);
          perTerm.set(l.key, { ...addM(prev ?? ZERO, m), raw: l.raw, adSetId: l.adSetId });
        }
      }

      if (displayCost > 0) {
        const clicks = (displayCost / (0.45 * mk.cpm)) * noise(rand, 0.1);
        const outcomes = clicks * truth.cvr * 0.02 * mk.cvr;
        const dm: Metrics = { ...ZERO, spend: displayCost, impressions: clicks / 0.004, reach: clicks / 0.006, clicks, lpv: clicks * 0.5, outcomes, revenue: outcomes * scenario.brief.aov, tracked: outcomes * tracked, trackedValue: outcomes * tracked * scenario.brief.aov, results: outcomes * tracked };
        display.impressions += dm.impressions;
        display.clicks += dm.clicks;
        display.cost += dm.spend;
        display.conversions += dm.tracked;
        // Sieć reklamowa wyświetla reklamy grup proporcjonalnie (albo po równo, gdy wyszukiwarka nic nie wydała).
        const ids = [...usable];
        const totalSearch = ids.reduce((a, id) => a + (perSet.get(id)?.spend ?? 0), 0);
        for (const id of ids) perSet.set(id, addM(perSet.get(id) ?? ZERO, scaleM(dm, totalSearch > 0 ? (perSet.get(id)?.spend ?? 0) / totalSearch : 1 / ids.length)));
      }
    }

    for (const s of c.adSets) {
      const sm = perSet.get(s.id) ?? ZERO;
      pushRow(setRows, s.id, { ...sm, day, date, frequency: 0 });
      // Reklamy w grupie dzielą ruch według siły reklamy (Google częściej pokazuje lepsze).
      const ads = s.ads.filter((a) => a.on && !input.rejected.has(a.id));
      const w = ads.map((a) => Math.pow(0.5 + adStrength(a.rsa, s.keywords ?? []).score, 2));
      const sum = w.reduce((a, b) => a + b, 0) || 1;
      for (const a of s.ads) {
        const i = ads.indexOf(a);
        pushRow(adRows, a.id, { ...(i >= 0 ? scaleM(sm, w[i] / sum) : ZERO), day, date, frequency: 0 });
      }
    }
    for (const [key, m] of perKw) {
      const [adSetId, raw] = [key.slice(0, key.indexOf("|")), key.slice(key.indexOf("|") + 1)];
      const k = info.find((x) => x.adSetId === adSetId && x.raw === raw);
      if (!k) continue;
      const prev = kwAcc.get(key) ?? { ...k, impressions: 0, clicks: 0, cost: 0, conversions: 0 };
      kwAcc.set(key, { ...prev, ...k, impressions: prev.impressions + m.impressions, clicks: prev.clicks + m.clicks, cost: prev.cost + m.spend, conversions: prev.conversions + m.tracked });
    }
    for (const [text, m] of perTerm) {
      const prev = termAcc.get(text) ?? { text, raw: m.raw, adSetId: m.adSetId, impressions: 0, clicks: 0, cost: 0, conversions: 0, status: "none" as const };
      termAcc.set(text, { ...prev, raw: m.raw ?? prev.raw, adSetId: m.adSetId ?? prev.adSetId, impressions: prev.impressions + m.impressions, clicks: prev.clicks + m.clicks, cost: prev.cost + m.spend, conversions: prev.conversions + m.tracked });
    }
  }

  // Raport: słowa bez ruchu też są w tabeli (z Wynikiem jakości), a stan hasła liczymy na koniec okresu.
  for (const k of lastInfo) {
    const key = `${k.adSetId}|${k.raw}`;
    if (!kwAcc.has(key)) kwAcc.set(key, { ...k, impressions: 0, clicks: 0, cost: 0, conversions: 0 });
  }
  const added = new Set(lastCampaign.adSets.flatMap((s) => (s.keywords ?? []).map(parseKeyword)).filter((k): k is Keyword => !!k && k.match !== "broad").map((k) => k.text));
  const terms = [...termAcc.values()]
    .filter((t) => t.impressions >= 0.5)
    .map((t): TermRow => ({ ...t, status: blockedBy(lastCampaign, t.text) ? "excluded" : [...added].some((a) => identical({ text: a, match: "exact" }, t.text)) ? "added" : "none" }))
    .sort((a, b) => b.impressions - a.impressions);

  const result = assemble(input.campaign, setRows, adRows, days, firstDate, scenario.brief.margin);
  const tot = eligible || 1;
  return {
    ...result,
    search: {
      keywords: [...kwAcc.values()],
      terms,
      share: { won: won / tot, lostRank: lostRank / tot, lostBudget: lostBudget / tot },
      display: input.campaign.google?.display ? display : null,
      partners: input.campaign.google?.searchPartners ? partners : null,
    },
  };
}

function pushRow(map: Map<string, DayRow[]>, id: string, row: DayRow): void {
  const list = map.get(id) ?? [];
  list.push(row);
  map.set(id, list);
}

function entity(id: string, name: string, level: EntityResult["level"], parentId: string | null, delivery: Delivery, rows: DayRow[]): EntityResult {
  const total = rows.reduce((a, r) => addM(a, r), { ...ZERO });
  return { id, name, level, parentId, delivery, resultKind: "conversion", days: rows.map((r) => ({ ...r, frequency: r.reach > 0 ? r.impressions / r.reach : 0 })), total: { ...total, frequency: total.reach > 0 ? total.impressions / total.reach : 0 } };
}

function assemble(c: Campaign, setRows: Map<string, DayRow[]>, adRows: Map<string, DayRow[]>, days: number, firstDate: string, margin: number): SimResult {
  const status = (on: boolean, rows: DayRow[] | undefined): Delivery => (!on || !c.on ? "off" : (rows ?? []).some((r) => r.impressions > 0) ? "active" : "not_delivering");
  const adSets = c.adSets.map((s) => entity(s.id, s.name, "adSet", c.id, status(s.on, setRows.get(s.id)), setRows.get(s.id) ?? []));
  const ads = c.adSets.flatMap((s) => s.ads.map((a) => entity(a.id, a.name, "ad", s.id, status(a.on && s.on, adRows.get(a.id)), adRows.get(a.id) ?? [])));
  const rows: DayRow[] = [];
  for (let day = 1; day <= days; day++) {
    const sum = adSets.reduce((a, s) => addM(a, s.days[day - 1] ?? ZERO), { ...ZERO });
    rows.push({ ...sum, day, date: addDays(firstDate, day - 1), frequency: 0 });
  }
  const campaign = entity(c.id, c.name, "campaign", null, adSets.some((s) => s.delivery === "active") ? "active" : c.on ? "not_delivering" : "off", rows);
  return { days, campaign, adSets, ads, profit: campaign.total.revenue * margin - campaign.total.spend };
}

/** Udział wolumenu zapytań bez wartości (praca, za darmo, zrób to sam…), na które kampania może się wyświetlić: 0..1. */
export function junkExposure(c: Campaign, m: Market): number {
  const t = termMatches(c, m);
  const junk = m.search.queries.filter(isJunk).reduce((a, q) => a + q.volume, 0) || 1;
  return t.filter((x) => x.keyword && isJunk(x.query)).reduce((a, x) => a + x.query.volume, 0) / junk;
}
