/** Szacowanie wielkości grupy odbiorców i dziennego zasięgu (jak wskaźnik po prawej w zestawie reklam). */
import { ageShare, genderShare, interestShare, usersIn } from "./geo";
import type { Audience, Budget } from "./model";

export type AudienceEstimate = {
  users: number;
  low: number;
  high: number;
  /** 0 = bardzo konkretna, 1 = bardzo szeroka (do wskaźnika). */
  breadth: number;
  label: "Konkretna" | "Wąska" | "Szeroka" | "Bardzo szeroka";
};

/** Suma użytkowników w lokalizacjach (bez podwójnego liczenia: lokalizacja wewnątrz innej z listy jest pomijana). */
export function locationUsers(a: Audience): number {
  return a.locations.reduce((sum, l) => sum + usersIn(l), 0);
}

export function estimateAudience(a: Audience): AudienceEstimate {
  const geo = locationUsers(a);
  // Advantage+: wiek (poza minimalnym), płeć i zainteresowania to tylko sugestie, więc grupa jest szersza.
  const users = a.advantagePlus
    ? geo * ageShare(a.ageMin, 65)
    : geo * ageShare(a.ageMin, a.ageMax) * genderShare(a.gender) * interestShare(a.interests);
  const rounded = Math.round(users);
  const breadth = Math.max(0, Math.min(1, (Math.log10(Math.max(rounded, 1)) - 4) / 3.5));
  const label = breadth < 0.25 ? "Konkretna" : breadth < 0.5 ? "Wąska" : breadth < 0.85 ? "Szeroka" : "Bardzo szeroka";
  return { users: rounded, low: roundNice(rounded * 0.85), high: roundNice(rounded * 1.15), breadth, label };
}

/** Dzienny budżet zestawu w zł (całkowity dzielony przez liczbę dni). */
export function dailyAmount(budget: Budget | null, days: number | null): number {
  if (!budget) return 0;
  if (budget.kind === "daily") return budget.amount;
  return days && days > 0 ? budget.amount / days : 0;
}

/** Szacowany dzienny zasięg dla budżetu (przy bazowym CPM platformy). */
export function estimateDailyReach(dailyBudget: number, users: number, cpm: number): { low: number; high: number } {
  const impressions = (dailyBudget / cpm) * 1000;
  const reach = Math.min(users, users * (1 - Math.exp(-impressions / Math.max(users, 1))));
  return { low: roundNice(reach * 0.7), high: roundNice(reach * 1.25) };
}

/** Zaokrąglenie „po ludzku” jak w szacunkach Meta (2 cyfry znaczące). */
export function roundNice(n: number): number {
  if (n < 100) return Math.round(n);
  const mag = 10 ** (Math.floor(Math.log10(n)) - 1);
  return Math.round(n / mag) * mag;
}
