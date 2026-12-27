/**
 * Silnik symulacji kampanii: dzień po dniu, zestaw po zestawie, reklama po reklamie.
 * Deterministyczny (ziarno), bez zależności od bazy i zegara: czysta funkcja.
 *
 * Łańcuch na każdy dzień i zestaw: budżet → CPM → wyświetlenia (limit wielkości grupy) → podział na reklamy
 * (lepsze kreacje dostają więcej) → CTR → kliknięcia → wejścia na stronę → prawdziwe zakupy → co widzi piksel.
 */
import { dailyAmount, estimateAudience } from "./estimate";
import {
  audienceFit,
  creativeQualityFor,
  daypartFactor,
  deviceShare,
  fatigue,
  GOAL_CTR,
  GOAL_CVR,
  LEARNING_EFFECT,
  learningState,
  narrowness,
  placementCpm,
  placementFit,
  placementQuality,
  seasonality,
  sparkFactor,
  type LearningState,
} from "./factors";
import { addDays, scheduleDays, type Ad, type Aspect, type Campaign, type Decision, type MediaRef } from "./model";
import { goalOf, type PlatformDef, type ResultKind } from "./platforms/types";
import { aspectCtr, marketFor, type MarketInput } from "./market";
import { hashSeed, mulberry32, noise } from "./rng";
import type { SearchReport } from "./search";
import type { Scenario } from "./scenario-types";

export type CreativeTraits = { hook: number; native: number; text: number; relevance: number };

export type SimInput = {
  platform: PlatformDef;
  scenario: Pick<Scenario, "brief" | "truth">;
  campaign: Campaign;
  decisions: Decision[];
  /** Ile dni symulować (od dnia 1). */
  days: number;
  seed: number;
  traits: (m: MediaRef) => CreativeTraits;
  aspectOf: (m: MediaRef) => Aspect;
  rejected: Set<string>;
  /** Zdarzenia rynkowe (market.ts). Brak = warunki jak zawsze, wynik identyczny jak bez tego pola. */
  market?: MarketInput;
};

/** Sumowalne liczby (wskaźniki liczymy z nich przy wyświetlaniu). */
export type Metrics = {
  spend: number;
  impressions: number;
  reach: number;
  clicks: number;
  lpv: number;
  /** Prawdziwe zakupy / wizyty (nawet gdy piksel ich nie widzi). */
  outcomes: number;
  revenue: number;
  /** Zdarzenia zarejestrowane przez piksel i ich wartość. */
  tracked: number;
  trackedValue: number;
  /** Kolumna „Wyniki” (zależna od celu skuteczności). */
  results: number;
};

export type Delivery = "active" | "learning" | "learning_limited" | "rejected" | "off" | "not_delivering" | "completed" | "scheduled" | "limited_audience" | "limited_bid";

export type DayRow = Metrics & { day: number; date: string; frequency: number };

export type EntityResult = {
  id: string;
  name: string;
  level: "campaign" | "adSet" | "ad";
  parentId: string | null;
  /** Status na ostatni dzień. */
  delivery: Delivery;
  resultKind: ResultKind | null;
  days: DayRow[];
  total: Metrics & { frequency: number };
};

export type SimResult = {
  days: number;
  campaign: EntityResult;
  adSets: EntityResult[];
  ads: EntityResult[];
  profit: number;
  /** Google: słowa kluczowe z Wynikiem jakości, wyszukiwane hasła i udział w wyświetleniach. */
  search?: SearchReport;
};

const ZERO: Metrics = { spend: 0, impressions: 0, reach: 0, clicks: 0, lpv: 0, outcomes: 0, revenue: 0, tracked: 0, trackedValue: 0, results: 0 };

function add(a: Metrics, b: Metrics): Metrics {
  return {
    spend: a.spend + b.spend,
    impressions: a.impressions + b.impressions,
    reach: a.reach + b.reach,
    clicks: a.clicks + b.clicks,
    lpv: a.lpv + b.lpv,
    outcomes: a.outcomes + b.outcomes,
    revenue: a.revenue + b.revenue,
    tracked: a.tracked + b.tracked,
    trackedValue: a.trackedValue + b.trackedValue,
    results: a.results + b.results,
  };
}

function clone<T>(x: T): T {
  return JSON.parse(JSON.stringify(x)) as T;
}

/** Zastosuj decyzje z dnia `day`; zwraca id zestawów, w których była istotna zmiana (restart nauki). */
function applyDecisions(c: Campaign, decisions: Decision[], day: number): Set<string> {
  const reset = new Set<string>();
  for (const d of decisions.filter((x) => x.day === day)) {
    if (d.kind === "toggle") {
      if (c.id === d.target) c.on = d.on;
      for (const s of c.adSets) {
        if (s.id === d.target) s.on = d.on;
        for (const ad of s.ads) if (ad.id === d.target) ad.on = d.on;
      }
    } else if (d.kind === "budget") {
      const change = (old: number) => Math.abs(d.amount - old) / Math.max(old, 1) > 0.2;
      if (c.id === d.target && c.budget) {
        if (change(c.budget.amount)) c.adSets.forEach((s) => reset.add(s.id));
        c.budget = { ...c.budget, amount: d.amount };
      }
      for (const s of c.adSets) {
        if (s.id === d.target && s.budget) {
          if (change(s.budget.amount)) reset.add(s.id);
          s.budget = { ...s.budget, amount: d.amount };
        }
      }
    } else if (d.kind === "swap") {
      for (const s of c.adSets) {
        for (const ad of s.ads) {
          if (ad.id === d.target) {
            ad.media = [{ kind: "library", id: d.mediaId }];
            reset.add(s.id);
          }
        }
      }
    }
  }
  return reset;
}

type AdState = { impressions: number; swappedAt: number };
type SetState = { impressions: number; resetDay: number; events: number[] };

export function simulate(input: SimInput): SimResult {
  const { platform, scenario, decisions, days, seed } = input;
  const c = clone(input.campaign);
  const mk = marketFor(input.market, platform.id);
  const firstDate = c.adSets.map((s) => s.start).sort()[0] ?? scenario.brief.start;
  // Kara za cel liczona względem najlepszego celu dla tego biznesu (kawiarni nie karzemy za „wyświetlenia strony”).
  const bestCvr = Math.max(
    0.01,
    ...platform.objectives.flatMap((o) => o.locations.flatMap((l) => l.goals.filter((g) => scenario.truth.goals.includes(g.id)).map((g) => GOAL_CVR[g.result]))),
  );
  const adStates = new Map<string, AdState>();
  const setStates = new Map<string, SetState>();
  const adRows = new Map<string, DayRow[]>();
  const setRows = new Map<string, DayRow[]>();
  const setDelivery = new Map<string, Delivery>();
  const adDelivery = new Map<string, Delivery>();

  for (let day = 1; day <= days; day++) {
    const date = addDays(firstDate, day - 1);
    const resets = applyDecisions(c, decisions, day);
    // Podmiana kreacji zeruje jej zmęczenie.
    for (const d of decisions) if (d.day === day && d.kind === "swap") adStates.set(d.target, { impressions: 0, swappedAt: day });

    // Które zestawy w ogóle mogą dziś emitować i z jaką jakością (do podziału budżetu kampanii Advantage+).
    const plans = c.adSets.map((s) => {
      const ads = s.ads.filter((ad) => ad.on && c.on && !input.rejected.has(ad.id));
      const inSchedule = date >= s.start && (!s.end || date <= s.end);
      const live = c.on && s.on && inSchedule && ads.length > 0;
      const baseFit = audienceFit(s.audience, scenario.truth);
      // Reddit: trafność społeczności i słów kluczowych (hak platformy; inne platformy liczą jak dotąd).
      const fit = platform.targetingFit ? Math.min(1.3, baseFit * platform.targetingFit(s, scenario.truth)) : baseFit;
      const ids = s.placements.advantage ? platform.placements.map((p) => p.id) : s.placements.selected;
      const placements = platform.placements.filter((p) => ids.includes(p.id));
      const scores = ads.map((ad) => adScore(ad, input, placements, s.placements.advantage));
      const quality = scores.length ? Math.max(...scores) : 0;
      return { s, ads, live, inSchedule, fit, ids, placements, scores, quality };
    });
    const liveWeights = plans.map((p) => (p.live ? Math.pow(Math.max(p.quality * (0.4 + p.fit), 0.05), 1.5) : 0));
    const weightSum = liveWeights.reduce((a, b) => a + b, 0);
    const campaignDaily = c.campaignBudget ? dailyAmount(c.budget, campaignDays(c)) : 0;

    plans.forEach((plan, i) => {
      const { s } = plan;
      const st = setStates.get(s.id) ?? { impressions: 0, resetDay: 1, events: [] };
      if (resets.has(s.id)) {
        st.resetDay = day;
        st.events = [];
      }
      const rows = setRows.get(s.id) ?? [];
      const rand = mulberry32(hashSeed(seed, day, s.id));

      if (!plan.live) {
        const why: Delivery = !c.on || !s.on ? "off" : date < s.start ? "scheduled" : s.end && date > s.end ? "completed" : plan.ads.length === 0 && s.ads.some((ad) => input.rejected.has(ad.id)) ? "rejected" : "not_delivering";
        setDelivery.set(s.id, why);
        rows.push({ ...ZERO, day, date, frequency: 0 });
        setRows.set(s.id, rows);
        for (const ad of s.ads) pushAdRow(adRows, ad.id, { ...ZERO, day, date, frequency: 0 });
        for (const ad of s.ads) adDelivery.set(ad.id, input.rejected.has(ad.id) ? "rejected" : !ad.on || !s.on || !c.on ? "off" : why);
        setStates.set(s.id, st);
        return;
      }

      const budget = c.campaignBudget ? (weightSum > 0 ? (campaignDaily * liveWeights[i]) / weightSum : 0) : dailyAmount(s.budget, scheduleDays(s.start, s.end));
      const users = Math.max(platform.audienceUsers ? platform.audienceUsers(s) : estimateAudience(s.audience).users * (s.audience.advantagePlus ? 1.25 : deviceShare(s.devices)), 50);
      const daypart = daypartFactor(s.dayparting);
      const freq = st.impressions / Math.max(users * (1 - Math.exp(-st.impressions / users)), 1);
      const goal = goalOf(platform, c.objective, s.conversionLocation, s.performanceGoal);
      const kind = goal?.result ?? "link_click";
      const daysSinceReset = day - st.resetDay;
      const events7 = st.events.slice(-7).reduce((a, b) => a + b, 0);
      const learning: LearningState = learningState(daysSinceReset, events7, platform.bench.learningEvents);

      const baseCpm =
        platform.bench.cpm *
        seasonality(date) *
        narrowness(users) *
        placementCpm(plan.ids, s.placements.advantage) *
        (1.25 - 0.5 * Math.min(plan.quality, 1)) *
        LEARNING_EFFECT[learning].cpm *
        daypart.cpm *
        (1 + 0.06 * Math.max(0, freq - 3)) *
        noise(rand, 0.08) *
        mk.cpm;
      const pressure = bidPressure(c.bidStrategy, s.bidAmount, platform, {
        cpm: baseCpm,
        clickRate: platform.bench.ctr * plan.quality * (0.6 + 0.4 * Math.min(plan.fit, 1)) * GOAL_CTR[kind] * mk.ctr,
        customerRate: scenario.truth.cvr * plan.fit * daypart.cvr * Math.min(1.05, GOAL_CVR[kind] / bestCvr) * mk.cvr,
        pq: placementQuality(plan.ids, s.placements.advantage),
        kind,
        event: s.event,
        aov: scenario.brief.aov,
        leadsPerCustomer: scenario.truth.leadsPerCustomer,
        leadRate: platform.leadRate && plan.ads[0] ? platform.leadRate(plan.ads[0]) : undefined,
      });
      const cpm = baseCpm * pressure.cpm;
      let impressions = (budget / cpm) * 1000 * pressure.volume;
      const cap = users * 1.2 * daypart.volume;
      const limited = impressions > cap;
      if (limited) impressions = cap;
      const spend = (impressions * cpm) / 1000;

      // Podział wyświetleń między reklamy: system faworyzuje lepsze kreacje (co najmniej 10% dla każdej).
      const raw = plan.scores.map((x) => x * x);
      const sumRaw = raw.reduce((a, b) => a + b, 0) || 1;
      const shares = raw.map((x) => Math.max(0.1, x / sumRaw));
      const shareSum = shares.reduce((a, b) => a + b, 0);

      const pixelOk = s.pixel && !!s.event;
      const pq = placementQuality(plan.ids, s.placements.advantage);
      let setMetrics: Metrics = { ...ZERO };
      let setEvents = 0;
      plan.ads.forEach((ad, j) => {
        const as = adStates.get(ad.id) ?? { impressions: 0, swappedAt: 0 };
        const share = shares[j] / shareSum;
        const imp = impressions * share;
        const adFreq = 1 + as.impressions / users;
        const ctr = platform.bench.ctr * plan.scores[j] * (0.6 + 0.4 * Math.min(plan.fit, 1)) * GOAL_CTR[kind] * fatigue(adFreq, platform.bench.fatigue) * noise(rand, 0.1) * mk.ctr * aspectCtr(mk, ad.media.map(input.aspectOf));
        const clicks = imp * ctr;
        const landingOk = landingWorks(ad, scenario.brief.domain);
        const lpv = landingOk ? clicks * 0.78 * pq : 0;
        let outcomes = lpv * scenario.truth.cvr * plan.fit * daypart.cvr * Math.min(1.05, GOAL_CVR[kind] / bestCvr) * eventFit(kind, s.event, scenario.truth.event) * LEARNING_EFFECT[learning].cvr * noise(rand, 0.12) * mk.cvr;
        if (platform.adCvr) outcomes *= platform.adCvr(ad, adTraits(ad, input));
        const revenue = outcomes * scenario.brief.aov;
        const tracked = pixelOk ? trackedEvents(s.event, outcomes, lpv, scenario.truth.leadsPerCustomer) : 0;
        const trackedValue = pixelOk && s.event === "purchase" ? revenue : 0;
        const reach = imp > 0 ? users * (1 - Math.exp(-(as.impressions + imp) / users)) - users * (1 - Math.exp(-as.impressions / users)) : 0;
        const leadRate = platform.leadRate ? platform.leadRate(ad) * pq : undefined;
        const results = resultsFor(kind, { impressions: imp, reach, clicks, lpv, tracked, ctrScore: plan.scores[j], leadRate });
        const m: Metrics = { spend: spend * share, impressions: imp, reach, clicks, lpv, outcomes, revenue, tracked, trackedValue, results };
        as.impressions += imp;
        adStates.set(ad.id, as);
        pushAdRow(adRows, ad.id, { ...m, day, date, frequency: 0 });
        adDelivery.set(ad.id, "active");
        setMetrics = add(setMetrics, m);
        setEvents += kind === "conversion" || kind === "value" ? tracked : results;
      });
      for (const ad of s.ads) {
        if (!plan.ads.includes(ad)) {
          pushAdRow(adRows, ad.id, { ...ZERO, day, date, frequency: 0 });
          adDelivery.set(ad.id, input.rejected.has(ad.id) ? "rejected" : "off");
        }
      }
      // Zasięg zestawu liczony z łącznych wyświetleń (osoby się powtarzają).
      const before = users * (1 - Math.exp(-st.impressions / users));
      st.impressions += impressions;
      const after = users * (1 - Math.exp(-st.impressions / users));
      setMetrics.reach = after - before;
      st.events.push(setEvents);
      setStates.set(s.id, st);
      rows.push({ ...setMetrics, day, date, frequency: 0 });
      setRows.set(s.id, rows);
      const nextLearning = learningState(day + 1 - st.resetDay, st.events.slice(-7).reduce((a, b) => a + b, 0), platform.bench.learningEvents);
      setDelivery.set(s.id, pressure.volume < 0.5 ? "limited_bid" : limited && nextLearning === "active" ? "limited_audience" : nextLearning === "active" ? "active" : nextLearning);
    });
  }

  const adSets: EntityResult[] = input.campaign.adSets.map((s) => {
    const goal = goalOf(platform, input.campaign.objective, s.conversionLocation, s.performanceGoal);
    return entity(s.id, s.name, "adSet", input.campaign.id, setDelivery.get(s.id) ?? "not_delivering", goal?.result ?? null, setRows.get(s.id) ?? []);
  });
  const ads: EntityResult[] = input.campaign.adSets.flatMap((s) => {
    const goal = goalOf(platform, input.campaign.objective, s.conversionLocation, s.performanceGoal);
    return s.ads.map((ad) => entity(ad.id, ad.name, "ad", s.id, adDelivery.get(ad.id) ?? "not_delivering", goal?.result ?? null, adRows.get(ad.id) ?? []));
  });
  const campaignRows: DayRow[] = [];
  for (let day = 1; day <= days; day++) {
    const sum = adSets.reduce((acc, s) => add(acc, s.days[day - 1] ?? ZERO), { ...ZERO });
    campaignRows.push({ ...sum, reach: sum.reach * 0.92, day, date: addDays(firstDate, day - 1), frequency: 0 });
  }
  const kinds = new Set(adSets.map((s) => s.resultKind));
  const campaign = entity(input.campaign.id, input.campaign.name, "campaign", null, campaignDelivery(adSets), kinds.size === 1 ? adSets[0]?.resultKind ?? null : null, campaignRows);
  const profit = campaign.total.revenue * scenario.brief.margin - campaign.total.spend;
  return { days, campaign, adSets, ads, profit };
}

function campaignDays(c: Campaign): number | null {
  const starts = c.adSets.map((s) => s.start).sort();
  const ends = c.adSets.map((s) => s.end);
  if (ends.some((e) => !e) || starts.length === 0) return null;
  return scheduleDays(starts[0], (ends as string[]).sort().at(-1) ?? null);
}

/** Jakość reklamy w danych umiejscowieniach (0,2..1,6). */
function adScore(ad: Ad, input: SimInput, placements: PlatformDef["placements"], advantage: boolean): number {
  const text = input.platform.textPost;
  // Post tekstowy (Reddit) nie ma obrazu: jego jakość wynika z cech posta tekstowego platformy.
  if (ad.media.length === 0 && !(text && ad.format === "text")) return 0.2;
  const per = ad.media.length
    ? ad.media.map((m) => {
        const t = input.traits(m);
        const quality = creativeQualityFor(t, input.platform.bench.creative);
        return (0.55 + quality) * placementFit(input.aspectOf(m), placements, advantage) * sparkFactor(!!ad.spark, t.native);
      })
    : [0.55 + creativeQualityFor(text!, input.platform.bench.creative)];
  // Karuzela: średnia kart z małym bonusem za wybór; pojedyncza kreacja: ona sama.
  const avg = per.reduce((a, b) => a + b, 0) / per.length;
  const copy = copyScore(ad, input.platform);
  const score = avg * copy * (ad.format === "carousel" && per.length > 1 ? 1.05 : 1);
  return Math.max(0.2, input.platform.adCtr ? score * input.platform.adCtr(ad, adTraits(ad, input)) : score);
}

/** Cechy kreacji reklamy (post tekstowy: cechy platformy). */
function adTraits(ad: Ad, input: SimInput): CreativeTraits[] {
  if (ad.media.length) return ad.media.map((m) => input.traits(m));
  return input.platform.textPost && ad.format === "text" ? [input.platform.textPost] : [];
}

/** Tekst: pusty, ucięty albo krzyczący obniża skuteczność. */
function copyScore(ad: Ad, platform: PlatformDef): number {
  let s = 1;
  if (ad.primaryText.trim().length < 10) s *= 0.85;
  if (ad.primaryText.length > 300) s *= 0.92;
  if (/[!?]{3,}/.test(ad.primaryText + ad.headline)) s *= 0.9;
  const letters = (ad.primaryText.match(/\p{L}/gu) ?? []).length;
  const upper = (ad.primaryText.match(/\p{Lu}/gu) ?? []).length;
  if (letters > 15 && upper / letters > 0.5) s *= 0.85;
  if (platform.limits.headline > 0 && !ad.headline.trim()) s *= 0.95;
  if (ad.cta === "none") s *= 0.9;
  return s;
}

type BidEstimate = {
  cpm: number;
  clickRate: number;
  customerRate: number;
  pq: number;
  kind: ResultKind;
  event: string;
  aov: number;
  leadsPerCustomer?: number;
  leadRate?: number;
};

/**
 * Limit kosztu, limit stawki, stawka ręczna i docelowy ROAS. Kwota poniżej tego, ile wynik kosztuje w aukcji,
 * przegrywa większość aukcji: wydatki spadają szybciej niż koszt (jak w pomocy platform: „budżet nie zostanie wydany”).
 */
export function bidPressure(strategy: string, amount: number | null, platform: PlatformDef, e: BidEstimate): { volume: number; cpm: number } {
  const free = { volume: 1, cpm: 1 };
  if (!amount || amount <= 0 || !["cost_cap", "bid_cap", "manual", "roas_goal"].includes(strategy)) return free;
  const perImpression = e.cpm / 1000;
  const lpv = e.clickRate * 0.78 * e.pq;
  const customers = lpv * e.customerRate;
  let ratio: number;
  if (strategy === "roas_goal") ratio = (customers * e.aov) / perImpression / amount;
  else {
    const perClick = strategy === "manual" || platform.id === "reddit";
    const results = resultsFor(e.kind, { impressions: 1, reach: 0.8, clicks: e.clickRate, lpv, tracked: trackedEvents(e.event, customers, lpv, e.leadsPerCustomer), ctrScore: 1, leadRate: e.leadRate });
    const byViews = e.kind === "reach" || e.kind === "impressions" || e.kind === "ad_recall";
    const units = byViews ? 0.001 : perClick ? e.clickRate : results;
    if (units <= 0) return free;
    ratio = amount / (perImpression / units);
  }
  if (ratio >= 1) return free;
  return { volume: Math.max(0.01, ratio * ratio), cpm: Math.max(0.75, ratio) };
}

export function landingWorks(ad: Ad, domain: string): boolean {
  if (!ad.url) return true; // cele bez strony (zasięg, formularz) nie potrzebują adresu
  try {
    const host = new URL(ad.url).hostname.replace(/^www\./, "");
    return host === domain || host.endsWith(`.${domain}`);
  } catch {
    return false;
  }
}

/** Optymalizacja pod inne zdarzenie niż to, na którym zarabiamy (np. „Dodanie do koszyka” zamiast „Zakup”). */
function eventFit(kind: ResultKind, event: string, truthEvent: string | undefined): number {
  if (kind !== "conversion" && kind !== "value") return 1;
  if (!truthEvent || event === truthEvent) return 1;
  return event === "add_to_cart" || event === "initiate_checkout" ? 0.75 : 0.55;
}

function trackedEvents(event: string, outcomes: number, lpv: number, leadsPerCustomer = 1.6): number {
  switch (event) {
    case "purchase":
      return outcomes;
    case "add_to_cart":
      return outcomes * 3.2;
    case "initiate_checkout":
      return outcomes * 1.8;
    case "view_content":
      return lpv * 0.9;
    case "lead":
    case "complete_registration":
      // Klient to jeden z kilku leadów, więc leadów nigdy nie jest mniej niż klientów.
      return outcomes * leadsPerCustomer;
    default:
      return 0;
  }
}

function resultsFor(kind: ResultKind, m: { impressions: number; reach: number; clicks: number; lpv: number; tracked: number; ctrScore: number; leadRate?: number }): number {
  switch (kind) {
    case "conversion":
    case "value":
      return m.tracked;
    case "lpv":
      return m.lpv;
    case "link_click":
      return m.clicks;
    case "reach":
      return m.reach;
    case "impressions":
      return m.impressions;
    case "ad_recall":
      return m.reach * 0.07;
    case "thruplay":
      return m.impressions * 0.1;
    case "engagement":
      return m.impressions * 0.022 * m.ctrScore;
    case "lead":
      return m.clicks * (m.leadRate ?? 0.14);
    case "message":
      return m.clicks * 0.3;
    case "call":
      return m.clicks * 0.05;
    case "install":
      return 0;
  }
}

function pushAdRow(map: Map<string, DayRow[]>, id: string, row: DayRow): void {
  const list = map.get(id) ?? [];
  list.push(row);
  map.set(id, list);
}

function entity(id: string, name: string, level: EntityResult["level"], parentId: string | null, delivery: Delivery, resultKind: ResultKind | null, rows: DayRow[]): EntityResult {
  const total = rows.reduce((acc, r) => add(acc, r), { ...ZERO });
  // Zasięg łączny to nie suma dziennych (te same osoby wracają): przybliżamy go sumą z korektą.
  const reach = total.reach;
  const withFreq = rows.map((r) => ({ ...r, frequency: r.reach > 0 ? r.impressions / r.reach : 0 }));
  return { id, name, level, parentId, delivery, resultKind, days: withFreq, total: { ...total, reach, frequency: reach > 0 ? total.impressions / reach : 0 } };
}

function campaignDelivery(sets: EntityResult[]): Delivery {
  const order: Delivery[] = ["active", "limited_audience", "limited_bid", "learning", "learning_limited", "scheduled", "completed", "rejected", "off", "not_delivering"];
  for (const d of order) if (sets.some((s) => s.delivery === d)) return d;
  return "not_delivering";
}

/** Etykiety statusów dostarczania jak w kolumnie „Dostarczanie”. */
export const DELIVERY_LABEL: Record<Delivery, string> = {
  active: "Aktywne",
  learning: "Faza nauki",
  learning_limited: "Ograniczona faza nauki",
  rejected: "Odrzucone",
  off: "Wyłączone",
  not_delivering: "Nie wyświetla się",
  completed: "Zakończone",
  scheduled: "Zaplanowane",
  limited_audience: "Aktywne · mała grupa odbiorców",
  limited_bid: "Ograniczone przez stawkę",
};
