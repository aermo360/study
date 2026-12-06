/**
 * Czynniki symulacji: każdy efekt to osobna, testowana funkcja. Wartości są dydaktyczne (pokazują kierunek
 * i skalę zjawisk z wykładu), a nie odtworzeniem algorytmu Meta czy TikToka.
 */
import { ageShare, genderShare, overlapUsers, usersIn } from "./geo";
import type { Aspect, Audience, DeviceOs } from "./model";
import type { CreativeBias, PlacementDef, ResultKind } from "./platforms/types";
import type { Truth } from "./scenario-types";

/** Mnożnik CTR zależny od celu skuteczności: optymalizacja pod kliknięcia przyprowadza „klikaczy”. */
export const GOAL_CTR: Record<ResultKind, number> = {
  link_click: 1.4,
  lpv: 1.25,
  conversion: 1,
  value: 1,
  lead: 0.95,
  message: 0.9,
  call: 0.8,
  engagement: 0.85,
  install: 0.9,
  reach: 0.6,
  impressions: 0.55,
  ad_recall: 0.6,
  thruplay: 0.6,
};

/** Mnożnik prawdziwej konwersji (zakupu) zależny od celu: system szuka tego, o co go poprosisz. */
export const GOAL_CVR: Record<ResultKind, number> = {
  conversion: 1,
  value: 1.05,
  lead: 0.55,
  message: 0.45,
  call: 0.45,
  lpv: 0.5,
  link_click: 0.35,
  engagement: 0.3,
  install: 0.2,
  reach: 0.4,
  impressions: 0.35,
  ad_recall: 0.4,
  thruplay: 0.3,
};

/**
 * Jaka część wybranych odbiorców to prawdziwi klienci (0..1, z bonusem za trafne zainteresowania do 1,15).
 * Advantage+ z dobrymi sygnałami sam znajduje właściwy wiek i płeć, ale nie wyjdzie poza lokalizację.
 */
export function audienceFit(a: Audience, truth: Truth): number {
  const total = a.locations.reduce((s, l) => s + usersIn(l), 0);
  if (total === 0) return 0;
  const inside = a.locations.reduce((s, l) => s + Math.max(0, ...truth.geo.map((g) => overlapUsers(l, g))), 0);
  const geoIn = Math.min(1, inside / total);

  const lo = Math.max(a.ageMin, truth.ageMin);
  const hi = Math.min(a.ageMax >= 65 ? 120 : a.ageMax, truth.ageMax >= 65 ? 120 : truth.ageMax);
  const rawAge = hi >= lo ? ageShare(lo, hi) / Math.max(ageShare(a.ageMin, a.ageMax), 1e-9) : 0;
  const rawGender = truth.gender === "all" || a.gender === truth.gender ? 1 : a.gender === "all" ? genderShare(truth.gender) : 0.05;

  if (a.advantagePlus) return geoIn * Math.max(0.85, rawAge) * Math.max(0.9, rawGender);
  const relevant = a.interests.some((i) => truth.interests.includes(i));
  const interest = a.interests.length === 0 ? 0.9 : relevant ? 1.15 : 0.7;
  return Math.min(1.15, geoIn * rawAge * rawGender * interest);
}

/** Dopasowanie proporcji kreacji do umiejscowień (0..1). Przy Advantage+ system wybiera najlepsze miejsca. */
export function placementFit(aspect: Aspect, placements: PlacementDef[], advantage: boolean): number {
  if (placements.length === 0) return 0;
  const fits = placements.map((p) => p.aspects[aspect] ?? 0.5);
  const avg = fits.reduce((s, x) => s + x, 0) / fits.length;
  return advantage ? 0.6 * Math.max(...fits) + 0.4 * avg : avg;
}

/** Wypalenie kreacji: powyżej częstotliwości ~2,5 CTR spada wykładniczo. TikTok męczy szybciej (start i tempo z platformy). */
export function fatigue(frequency: number, p: { start: number; rate: number } = { start: 2.5, rate: 0.22 }): number {
  return Math.exp(-p.rate * Math.max(0, frequency - p.start));
}

/** Wagi Meta: hook, natywność, trafność, mało tekstu; bez dodatkowych kar. */
export const DEFAULT_BIAS: CreativeBias = { hook: 0.4, native: 0.25, relevance: 0.25, text: 0.1, hookCut: 0, nativeCut: 0 };

/**
 * Jakość kreacji 0..1 według wag platformy. TikTok mocniej karze brak hooka w pierwszych 2 s (kciuk przewija dalej)
 * i „spot” telewizyjny zamiast natywnej treści (UGC).
 */
export function creativeQualityFor(t: { hook: number; native: number; text: number; relevance: number }, b: CreativeBias = DEFAULT_BIAS): number {
  const q = b.hook * t.hook + b.native * t.native + b.relevance * t.relevance + b.text * (1 - t.text);
  const hookPenalty = t.hook < 0.5 ? 1 - (b.hookCut * (0.5 - t.hook)) / 0.5 : 1;
  const nativePenalty = t.native < 0.3 ? 1 - (b.nativeCut * (0.3 - t.native)) / 0.3 : 1;
  return q * hookPenalty * nativePenalty;
}

/** Spark Ads: post z prawdziwego konta wygląda jak treść, więc natywna kreacja dostaje premię; „spot” nie zyskuje. */
export function sparkFactor(spark: boolean, native: number): number {
  return spark ? 1 + 0.15 * Math.max(0, Math.min(1, (native - 0.3) / 0.6)) : 1;
}

/** Udział ruchu w ciągu doby (czas konta), od północy: noc cicha, szczyt wieczorem. Suma = 1. */
const HOUR_WEIGHT = [1.2, 0.8, 0.5, 0.35, 0.3, 0.4, 0.9, 1.8, 2.6, 3, 3.2, 3.5, 4.2, 4.3, 4, 4, 4.3, 4.8, 5.5, 6.3, 6.8, 6.6, 5.3, 3];
const HOUR_SUM = HOUR_WEIGHT.reduce((a, b) => a + b, 0);
/** Jakość ruchu w godzinach nocnych (0–5) jest niższa: przypadkowe przewijanie przed snem. */
const HOUR_QUALITY = (h: number) => (h <= 5 ? 0.55 : 1);
/** Średnia jakość ruchu przy emisji przez całą dobę (punkt odniesienia: „Cały dzień” = 1). */
const DAY_QUALITY = HOUR_WEIGHT.reduce((s, w, h) => s + w * HOUR_QUALITY(h), 0) / HOUR_SUM;

/**
 * Dayparting (godziny emisji w tygodniu): `volume` = jaka część ruchu zostaje (0..1), `cpm` = drożej, gdy cały
 * budżet trzeba wydać w kilku godzinach, `cvr` = jakość ruchu w wybranych godzinach.
 */
export function daypartFactor(hours: number[] | null | undefined): { volume: number; cpm: number; cvr: number } {
  if (!hours) return { volume: 1, cpm: 1, cvr: 1 };
  const set = new Set(hours.filter((h) => h >= 0 && h < 168));
  if (set.size === 0) return { volume: 0, cpm: 1, cvr: 1 };
  let w = 0;
  let q = 0;
  for (const h of set) {
    const weight = HOUR_WEIGHT[h % 24] / HOUR_SUM / 7;
    w += weight;
    q += weight * HOUR_QUALITY(h % 24);
  }
  const volume = Math.min(1, w);
  return { volume, cpm: 1 + 0.9 * (1 - volume), cvr: q / Math.max(w, 1e-9) / DAY_QUALITY };
}

/** Część użytkowników z wybranym systemem (TikTok w Polsce: więcej Androida). */
export function deviceShare(os: DeviceOs | undefined): number {
  return os === "android" ? 0.62 : os === "ios" ? 0.38 : 1;
}

/** Im mniejsza grupa, tym drożej (konkurencja o tych samych ludzi). */
export function narrowness(users: number): number {
  const x = (Math.log10(2_000_000) - Math.log10(Math.max(users, 1))) / 2;
  return 1 + 0.6 * Math.max(0, Math.min(1, x));
}

/** Sezonowość CPM: tydzień Black Friday i grudzień są droższe. */
export function seasonality(iso: string): number {
  const [, m, d] = iso.split("-").map(Number);
  if ((m === 11 && d >= 23) || (m === 12 && d <= 1)) return 1.35;
  if (m === 12 && d <= 20) return 1.2;
  return 1;
}

/** CPM umiejscowień względem kanału: Audience Network i prawa kolumna są tanie, ale słabe. */
export const PLACEMENT_CPM: Record<string, number> = {
  fb_feed: 1.1,
  ig_feed: 1.15,
  fb_marketplace: 0.8,
  ig_explore: 0.9,
  fb_right: 0.6,
  fb_stories: 0.95,
  ig_stories: 0.95,
  fb_reels: 0.85,
  ig_reels: 0.9,
  messenger_inbox: 0.8,
  an_native: 0.45,
  // TikTok: kanał Dla Ciebie to bazowa cena; Pangle (sieć aplikacji partnerskich) i Global App Bundle są tańsze.
  tiktok: 1,
  pangle: 0.45,
  global_app_bundle: 0.6,
  // Reddit: kanał (feed) to bazowa cena; miejsce w wątku (conversation) jest tańsze, ale ma mniej wyświetleń.
  feed: 1,
  conversation: 0.85,
  // LinkedIn: kanał to bazowa (wysoka) cena; Sieć odbiorców LinkedIn (aplikacje i strony partnerów) jest dużo tańsza.
  li_feed: 1,
  li_network: 0.5,
};

export function placementCpm(ids: string[], advantage: boolean): number {
  if (advantage) return 0.88;
  if (ids.length === 0) return 1;
  return ids.reduce((s, id) => s + (PLACEMENT_CPM[id] ?? 1), 0) / ids.length;
}

/** Jakość ruchu z umiejscowień: Audience Network, Pangle i prawa kolumna dają przypadkowe kliknięcia. */
export function placementQuality(ids: string[], advantage: boolean): number {
  if (advantage || ids.length === 0) return 1;
  const q = (id: string) => (id === "an_native" || id === "pangle" || id === "li_network" ? 0.45 : id === "fb_right" ? 0.7 : id === "global_app_bundle" ? 0.6 : 1);
  return ids.reduce((s, id) => s + q(id), 0) / ids.length;
}

export type LearningState = "learning" | "learning_limited" | "active";

/** Faza nauki: do ~50 zdarzeń w 7 dni od ostatniej istotnej zmiany. */
export function learningState(daysSinceReset: number, events7: number, needed: number): LearningState {
  if (events7 >= needed) return "active";
  return daysSinceReset < 7 ? "learning" : "learning_limited";
}

export const LEARNING_EFFECT: Record<LearningState, { cpm: number; cvr: number }> = {
  learning: { cpm: 1.1, cvr: 0.9 },
  learning_limited: { cpm: 1.15, cvr: 0.85 },
  active: { cpm: 1, cvr: 1 },
};
