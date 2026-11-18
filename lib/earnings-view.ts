import { computeEarnings, type EarningsRow } from "./teaching";
import { earningsInputs } from "./data";

export async function earningsForYear(ownerId: number, year: number) {
  const inputs = await earningsInputs(ownerId);
  const { rows, missingRate } = computeEarnings(inputs.sessions, inputs.groups, inputs.rates);
  const prefix = `${year}-`;
  return {
    rows: rows.filter((r) => r.month.startsWith(prefix)),
    missingRate: missingRate.filter((s) => s.startsAt.getUTCFullYear() === year),
    years: [...new Set(rows.map((r) => Number(r.month.slice(0, 4))))].sort(),
  };
}

export function sumRows(rows: EarningsRow[]) {
  return rows.reduce(
    (acc, r) => ({
      doneHours: acc.doneHours + r.doneHours,
      doneAmount: acc.doneAmount + r.doneAmount,
      plannedHours: acc.plannedHours + r.plannedHours,
      plannedAmount: acc.plannedAmount + r.plannedAmount,
    }),
    { doneHours: 0, doneAmount: 0, plannedHours: 0, plannedAmount: 0 },
  );
}
