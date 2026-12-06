/**
 * Ukryte cechy kreacji: od nich zależy CTR w symulacji i ocena doboru kreacji. Tylko serwer: uczeń ma to ocenić sam.
 * hook = czy pierwsza sekunda zatrzymuje kciuk; native = czy wygląda jak treść, a nie reklama;
 * text = ile kadru zajmuje tekst; relevance = czy pokazuje to, co sprzedajemy w briefie.
 */
import "server-only";
import type { CreativeStyle, MediaRef } from "../model";
import { creativeQualityFor } from "../factors";
import { creativeOf } from "./library";

export type Hidden = { hook: number; native: number; text: number; relevance: number };

const HIDDEN: Record<string, Hidden> = {
  "sz-bf-product": { hook: 0.6, native: 0.35, text: 0.2, relevance: 1 },
  "sz-ugc-reel": { hook: 0.9, native: 0.9, text: 0.1, relevance: 0.85 },
  "sz-bf-text": { hook: 0.35, native: 0.1, text: 0.85, relevance: 0.6 },
  "sz-lifestyle": { hook: 0.45, native: 0.5, text: 0, relevance: 0.5 },
  "sz-spot": { hook: 0.3, native: 0.15, text: 0.15, relevance: 0.6 },
  "sz-catalog": { hook: 0.5, native: 0.3, text: 0.15, relevance: 0.95 },
  "sz-ugc-photo": { hook: 0.65, native: 0.85, text: 0.05, relevance: 0.85 },
  "kw-latte": { hook: 0.55, native: 0.55, text: 0, relevance: 0.95 },
  "kw-barista": { hook: 0.85, native: 0.9, text: 0.1, relevance: 1 },
  "kw-menu": { hook: 0.25, native: 0.2, text: 0.75, relevance: 0.7 },
  "kw-interior": { hook: 0.4, native: 0.5, text: 0, relevance: 0.75 },
  "kw-stock": { hook: 0.2, native: 0.1, text: 0, relevance: 0.35 },
  "kf-bouquet-sq": { hook: 0.55, native: 0.45, text: 0, relevance: 1 },
  "kf-unboxing": { hook: 0.85, native: 0.85, text: 0.05, relevance: 0.95 },
  "kf-bouquet-45": { hook: 0.6, native: 0.5, text: 0.1, relevance: 1 },
  "kf-sale": { hook: 0.35, native: 0.1, text: 0.8, relevance: 0.6 },
  "kr-creator-spark": { hook: 0.92, native: 0.95, text: 0.1, relevance: 0.9 },
  "kr-drop-test": { hook: 0.88, native: 0.85, text: 0.1, relevance: 0.95 },
  "kr-spot": { hook: 0.15, native: 0.1, text: 0.15, relevance: 0.6 },
  "kr-lifestyle": { hook: 0.35, native: 0.5, text: 0, relevance: 0.55 },
  "kr-product-sq": { hook: 0.5, native: 0.3, text: 0.15, relevance: 0.9 },
  "kr-banner": { hook: 0.3, native: 0.1, text: 0.55, relevance: 0.6 },
  "sn-unbox": { hook: 0.9, native: 0.9, text: 0.1, relevance: 1 },
  "sn-legit": { hook: 0.8, native: 0.85, text: 0.1, relevance: 0.9 },
  "sn-yt": { hook: 0.4, native: 0.3, text: 0.05, relevance: 0.75 },
  "sn-square": { hook: 0.5, native: 0.3, text: 0.15, relevance: 0.9 },
  "sn-logo": { hook: 0.15, native: 0.1, text: 0.2, relevance: 0.55 },
  "pz-reel": { hook: 0.86, native: 0.9, text: 0.05, relevance: 1 },
  "pz-photo": { hook: 0.62, native: 0.55, text: 0.1, relevance: 0.95 },
  "pz-price": { hook: 0.25, native: 0.15, text: 0.8, relevance: 0.7 },
  "pz-stock": { hook: 0.25, native: 0.2, text: 0, relevance: 0.35 },
  "kn-pour": { hook: 0.9, native: 0.9, text: 0.05, relevance: 0.95 },
  "kn-unbox": { hook: 0.8, native: 0.9, text: 0.05, relevance: 1 },
  "kn-spot": { hook: 0.15, native: 0.1, text: 0.1, relevance: 0.6 },
  "kn-catalog": { hook: 0.45, native: 0.3, text: 0.15, relevance: 0.9 },
  "kn-lifestyle": { hook: 0.3, native: 0.45, text: 0, relevance: 0.5 },
  "sk-try": { hook: 0.88, native: 0.9, text: 0.1, relevance: 1 },
  "sk-gift": { hook: 0.8, native: 0.85, text: 0.1, relevance: 0.9 },
  "sk-tv": { hook: 0.3, native: 0.1, text: 0.15, relevance: 0.65 },
  "sk-flat": { hook: 0.5, native: 0.3, text: 0.15, relevance: 0.9 },
  "zm-reaction": { hook: 0.9, native: 0.9, text: 0.05, relevance: 0.95 },
  "zm-pov": { hook: 0.92, native: 0.95, text: 0.1, relevance: 0.9 },
  "zm-group": { hook: 0.68, native: 0.85, text: 0.05, relevance: 0.9 },
  "zm-trailer": { hook: 0.4, native: 0.2, text: 0.05, relevance: 0.7 },
  "zm-text": { hook: 0.3, native: 0.1, text: 0.85, relevance: 0.55 },
  "zm-logo": { hook: 0.15, native: 0.1, text: 0.2, relevance: 0.55 },
  "zm-stock": { hook: 0.2, native: 0.15, text: 0, relevance: 0.3 },
  // Reddit: liczy się natywność (wygląda jak post użytkownika), stock i grafika z krzykiem przegrywają.
  "kl-desk": { hook: 0.72, native: 0.95, text: 0.05, relevance: 0.95 },
  "kl-sound": { hook: 0.85, native: 0.9, text: 0.1, relevance: 0.95 },
  "kl-product": { hook: 0.55, native: 0.35, text: 0.1, relevance: 0.9 },
  "kl-promo": { hook: 0.35, native: 0.1, text: 0.85, relevance: 0.55 },
  "kl-stock": { hook: 0.2, native: 0.1, text: 0, relevance: 0.25 },
  "kl-tiktok": { hook: 0.6, native: 0.35, text: 0.1, relevance: 0.7 },
  "fl-benchy": { hook: 0.8, native: 0.95, text: 0.1, relevance: 0.95 },
  "fl-timelapse": { hook: 0.85, native: 0.9, text: 0.05, relevance: 0.9 },
  "fl-spools": { hook: 0.6, native: 0.7, text: 0, relevance: 1 },
  "fl-sale": { hook: 0.3, native: 0.1, text: 0.9, relevance: 0.6 },
  "fl-stock": { hook: 0.25, native: 0.1, text: 0, relevance: 0.25 },
  "dc-roll": { hook: 0.88, native: 0.9, text: 0.05, relevance: 1 },
  "dc-session": { hook: 0.7, native: 0.92, text: 0.05, relevance: 0.9 },
  "dc-catalog": { hook: 0.45, native: 0.3, text: 0.15, relevance: 0.9 },
  "dc-stock": { hook: 0.25, native: 0.15, text: 0, relevance: 0.3 },
  // LinkedIn: wygrywa konkret i wiarygodność (klient, liczby, produkt w działaniu); mem i trend z TikToka nie pasują do roli zawodowej.
  "kd-dashboard": { hook: 0.7, native: 0.65, text: 0.25, relevance: 1 },
  "kd-quote": { hook: 0.75, native: 0.9, text: 0.15, relevance: 0.95 },
  "kd-report": { hook: 0.65, native: 0.7, text: 0.3, relevance: 0.9 },
  "kd-demo": { hook: 0.7, native: 0.85, text: 0.1, relevance: 0.95 },
  "kd-stock": { hook: 0.2, native: 0.15, text: 0, relevance: 0.2 },
  "kd-meme": { hook: 0.55, native: 0.2, text: 0.85, relevance: 0.35 },
  "kd-tiktok": { hook: 0.55, native: 0.15, text: 0.1, relevance: 0.3 },
  "bl-team": { hook: 0.7, native: 0.9, text: 0.1, relevance: 0.9 },
  "bl-calc": { hook: 0.72, native: 0.6, text: 0.3, relevance: 1 },
  "bl-guide": { hook: 0.6, native: 0.65, text: 0.3, relevance: 0.85 },
  "bl-stock": { hook: 0.2, native: 0.15, text: 0, relevance: 0.25 },
};

const DECLARED: Record<CreativeStyle, Omit<Hidden, "hook">> = {
  product: { native: 0.4, text: 0.1, relevance: 0.75 },
  ugc: { native: 0.85, text: 0.05, relevance: 0.7 },
  lifestyle: { native: 0.5, text: 0, relevance: 0.55 },
  text: { native: 0.15, text: 0.75, relevance: 0.6 },
  spot: { native: 0.2, text: 0.1, relevance: 0.6 },
  beforeAfter: { native: 0.5, text: 0.1, relevance: 0.7 },
};

/** Cechy kreacji z biblioteki albo wyliczone z deklaracji ucznia przy własnym pliku. */
export function hiddenOf(m: MediaRef): Hidden {
  if (m.kind === "upload") return { hook: m.declared.hook ? 0.7 : 0.4, ...DECLARED[m.declared.style] };
  return HIDDEN[m.id] ?? { hook: 0.4, native: 0.3, text: 0.2, relevance: 0.5 };
}

/** Czy wszystkie kreacje z biblioteki mają cechy (test spójności). */
export function hasHidden(id: string): boolean {
  return id in HIDDEN && !!creativeOf(id);
}

/** Jakość kreacji 0..1 (wagi Meta, bez dopasowania do umiejscowienia). */
export function creativeQuality(h: Hidden): number {
  return creativeQualityFor(h);
}
