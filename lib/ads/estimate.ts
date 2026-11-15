/** Szacowanie wielkości grupy odbiorców i dziennego zasięgu (jak wskaźnik po prawej w zestawie reklam). */
import { ageShare, genderShare, interestShare, languageShare, usersIn } from "./geo";
import { scheduleDays, type AdSet, type Audience, type Budget, type Campaign } from "./model";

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
  // Język to twarde zawężenie także przy targetowaniu automatycznym.
  const users =
    (a.advantagePlus ? geo * ageShare(a.ageMin, 65) : geo * ageShare(a.ageMin, a.ageMax) * genderShare(a.gender) * interestShare(a.interests)) * languageShare(a.languages);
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

/**
 * Dzienny budżet na zestaw/grupę do szacunków: budżet kampanii (dzienny albo całkowity rozłożony na dni od
 * najwcześniejszego startu do najpóźniejszego końca zestawów) dzielony między włączone zestawy, albo budżet zestawu.
 */
export function adSetDailyBudget(c: Campaign, s: AdSet): number {
  if (!c.campaignBudget) return dailyAmount(s.budget, scheduleDays(s.start, s.end));
  const sets = c.adSets.filter((x) => x.on);
  const start = c.adSets.map((x) => x.start).sort()[0] ?? s.start;
  const ends = c.adSets.map((x) => x.end);
  const end = ends.every(Boolean) ? (ends as string[]).sort().at(-1)! : null;
  return dailyAmount(c.budget, scheduleDays(start, end)) / Math.max(1, sets.length);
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
