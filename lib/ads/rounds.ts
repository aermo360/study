/**
 * Rundy optymalizacji: uczeń widzi wyniki po kilku dniach i decyduje (wyłącz, budżet, podmień kreację).
 * Ocena porównuje zysk z dwoma punktami odniesienia: „nic nie rób” i „decyzje wzorcowe”.
 */
import { finish } from "./grade";
import { tx, type Lang } from "./i18n";
import { parseKeyword } from "./keywords";
import type { Campaign, Decision, Grade, GradeItem } from "./model";
import type { Scenario } from "./scenario-types";
import { simulate, type SimInput, type SimResult } from "./simulate";

export type RoundsBase = Omit<SimInput, "campaign" | "decisions" | "days">;

/** Wyniki ucznia, bierne i wzorcowe do tego samego dnia. */
export function roundsComparison(
  base: RoundsBase,
  campaign: Campaign,
  decisions: Decision[],
  ideal: Decision[],
  day: number,
  run: (c: Campaign, d: Decision[], days: number) => SimResult = (c, d, days) => simulate({ ...base, campaign: c, decisions: d, days }),
): { student: SimResult; passive: SimResult; oracle: SimResult } {
  return { student: run(campaign, decisions, day), passive: run(campaign, [], day), oracle: run(campaign, ideal, day) };
}

/** Czy decyzja nie łamie zasad (np. dzień w przyszłości przy tempie prowadzącego jest dozwolony, w przeszłości nie). */
export function validDecision(d: Decision, campaign: Campaign, currentDay: number, lastDay: number, lang?: Lang): string | null {
  if (d.day !== currentDay + 1) return tx(lang, "Decyzja działa od następnego dnia.");
  if (d.day > lastDay) return tx(lang, "Kampania już się skończyła.");
  const ids = new Set([campaign.id, ...campaign.adSets.flatMap((s) => [s.id, ...s.ads.map((a) => a.id)])]);
  if (!ids.has(d.target)) return tx(lang, "Nie ma takiego elementu kampanii.");
  if (d.kind === "budget" && !(d.amount >= 5 && d.amount <= 10_000)) return tx(lang, "Budżet musi mieć od 5 do 10 000 zł.");
  if (d.kind === "bid" && !(d.amount >= 0.1 && d.amount <= 1000)) return tx(lang, "Stawka musi mieć od 0,10 do 1000 zł.");
  if ((d.kind === "negative" || d.kind === "keyword") && !parseKeyword(d.text)) return tx(lang, "Nieprawidłowe słowo kluczowe.");
  return null;
}

export function gradeRounds(s: Scenario, results: { student: SimResult; passive: SimResult; oracle: SimResult }, decisions: Decision[], campaign: Campaign, lang?: Lang): Grade {
  const { student, passive, oracle } = results;
  const span = Math.max(oracle.profit - passive.profit, 50);
  const rel = Math.max(0, Math.min(1, (student.profit - passive.profit) / span));
  const items: GradeItem[] = [
    {
      id: "profit",
      label: tx(lang, "Zysk z kampanii po decyzjach"),
      earned: Math.round(rel * 70 * 10) / 10,
      max: 70,
      ok: rel >= 0.8,
      why: tx(lang, "Zysk po marży: {student} zł. Bez żadnych decyzji byłoby {passive} zł, z decyzjami wzorcowymi {oracle} zł.", {
        student: Math.round(student.profit),
        passive: Math.round(passive.profit),
        oracle: Math.round(oracle.profit),
      }),
      fix:
        rel >= 0.8
          ? undefined
          : s.platform === "google"
            ? tx(lang, "W „Wyszukiwanych hasłach” wykluczaj zapytania, które kosztują i nie dają konwersji (praca, porady, „jak samemu”), a te z konwersjami dodawaj jako słowa w dopasowaniu ścisłym.")
            : tx(lang, "Szukaj zestawów, które wydają budżet bez wyników, i reklam, którym spada CTR przy rosnącej częstotliwości."),
    },
  ];

  // Higiena sama nie zarabia: 30 punktów za spokojne zmiany rośnie razem z zyskiem (decyzja z 27.12.2026).
  const withProfit = (max: number, ok: boolean) => Math.round((ok ? max : 0) * rel * 10) / 10;
  const profitNote = decisions.length > 0 && rel < 0.95 ? ` ${tx(lang, "Te punkty rosną razem z zyskiem: na razie masz {pct}% możliwej poprawy.", { pct: Math.round(rel * 100) })}` : "";

  // Higiena: skoki budżetu i zbyt częste zmiany w jednym zestawie restartują fazę nauki.
  const budgetOf = new Map<string, number>();
  budgetOf.set(campaign.id, campaign.budget?.amount ?? 0);
  for (const set of campaign.adSets) budgetOf.set(set.id, set.budget?.amount ?? 0);
  let jumps = 0;
  for (const d of [...decisions].sort((a, b) => a.day - b.day)) {
    if (d.kind !== "budget") continue;
    const old = budgetOf.get(d.target) ?? d.amount;
    if (old > 0 && Math.abs(d.amount - old) / old > 0.5) jumps++;
    budgetOf.set(d.target, d.amount);
  }
  items.push({
    id: "jumps",
    label: tx(lang, "Budżet zmieniany stopniowo"),
    earned: withProfit(15, decisions.length > 0 && jumps === 0),
    max: 15,
    ok: decisions.length > 0 && jumps === 0 && rel >= 0.5,
    why: decisions.length === 0 ? tx(lang, "Nie było żadnej decyzji, więc nie ma czego ocenić.") : jumps === 0 ? tx(lang, "Zmiany budżetu nie wywróciły nauki algorytmu.") + profitNote : tx(lang, "{jumps} razy budżet zmienił się o ponad 50% naraz. Każda duża zmiana restartuje fazę nauki.", { jumps }),
    fix: jumps === 0 ? undefined : tx(lang, "Zwiększaj budżet najwyżej o 20% na raz, co kilka dni."),
    slide: s.platform === "google" ? { deck: "rec-2", slide: 36 } : { deck: "sma-cw-1", slide: 26 },
  });

  const perSetDay = new Map<string, number>();
  const setOf = (target: string) => campaign.adSets.find((x) => x.id === target || x.ads.some((a) => a.id === target))?.id ?? target;
  for (const d of decisions) {
    if (d.kind === "toggle" && !campaign.adSets.some((x) => x.id === d.target)) continue;
    // Słowa kluczowe i wykluczenia z raportu wyszukiwanych haseł to porządki, nie „nerwowe klikanie”.
    if (d.kind === "negative" || d.kind === "keyword") continue;
    const key = `${setOf(d.target)}:${d.day}`;
    perSetDay.set(key, (perSetDay.get(key) ?? 0) + 1);
  }
  const busy = [...perSetDay.values()].filter((n) => n > 2).length;
  const meta = s.platform === "meta";
  items.push({
    id: "calm",
    label: tx(lang, "Bez nerwowego klikania"),
    earned: withProfit(busy === 0 ? 15 : 5, decisions.length > 0),
    max: 15,
    ok: decisions.length > 0 && busy === 0 && rel >= 0.5,
    why:
      busy === 0
        ? (meta
            ? tx(lang, "Decyzje były przemyślane, nie kilka zmian naraz w jednym zestawie.")
            : tx(lang, "Decyzje były przemyślane, nie kilka zmian naraz w jednej grupie reklam.")) + profitNote
        : meta
          ? tx(lang, "W jednym zestawie było kilka zmian jednego dnia: trudno potem ocenić, co zadziałało.")
          : tx(lang, "W jednej grupie reklam było kilka zmian jednego dnia: trudno potem ocenić, co zadziałało."),
    fix:
      busy === 0
        ? undefined
        : meta
          ? tx(lang, "Jedna zmiana budżetu albo stawki na zestaw na rundę, potem obserwacja.")
          : tx(lang, "Jedna zmiana budżetu albo stawki na grupę reklam na rundę, potem obserwacja."),
  });
  return finish(items, s.maxPoints);
}
