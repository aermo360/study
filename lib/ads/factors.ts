/**
 * Czynniki symulacji: każdy efekt to osobna, testowana funkcja. Wartości są dydaktyczne (pokazują kierunek
 * i skalę zjawisk z wykładu), a nie odtworzeniem algorytmu Meta.
 */
import { ageShare, genderShare, overlapUsers, usersIn } from "./geo";
import type { Aspect, Audience } from "./model";
import type { PlacementDef, ResultKind } from "./platforms/types";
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

/** Wypalenie kreacji: powyżej częstotliwości ~2,5 CTR spada wykładniczo. */
export function fatigue(frequency: number): number {
  return Math.exp(-0.22 * Math.max(0, frequency - 2.5));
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
};

export function placementCpm(ids: string[], advantage: boolean): number {
  if (advantage) return 0.88;
  if (ids.length === 0) return 1;
  return ids.reduce((s, id) => s + (PLACEMENT_CPM[id] ?? 1), 0) / ids.length;
}

/** Jakość ruchu z umiejscowień: Audience Network i prawa kolumna dają przypadkowe kliknięcia. */
export function placementQuality(ids: string[], advantage: boolean): number {
  if (advantage || ids.length === 0) return 1;
  const q = (id: string) => (id === "an_native" ? 0.45 : id === "fb_right" ? 0.7 : 1);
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
