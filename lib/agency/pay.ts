/** Osobny plik, bo rules.ts trafia do przeglądarki, a ocena kampanii (lib/ads/grade) nie powinna. */
import { publishFactor } from "@/lib/ads/grade";

/** Ocena, od której liczy się honorarium: po karze za poprawki (jak punkty w symulatorze; „Druga szansa” = próba 1). */
export function paidPct(grade: { pct: number; attempt?: number }, publishes: number): number {
  return grade.pct * publishFactor(grade.attempt ?? publishes);
}
