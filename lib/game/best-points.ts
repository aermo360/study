/** Punkty z symulatorów (kampanie, tagi, automatyzacje, treści): przy kolejnych publikacjach liczy się najlepszy wynik. */
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { gameAnswers } from "@/db/schema";
import { invalidateStandings } from "./data";

export async function recordBestPoints(sessionId: number, playerId: number, taskId: string, grade: { points: number; pct: number }, attempts: number): Promise<void> {
  const now = new Date();
  // Słabsza poprawka nie odbiera punktów: wynik i ocena zmieniają się razem, tylko gdy jest lepiej (jedno zapytanie, bez wyścigu dwóch kart).
  const better = sql`${gameAnswers.points} < ${grade.points}`;
  await db
    .insert(gameAnswers)
    .values({ playerId, taskId, status: "solved", points: grade.points, score: grade.pct, attempts, finishedAt: now })
    .onConflictDoUpdate({
      target: [gameAnswers.playerId, gameAnswers.taskId],
      set: {
        status: "solved",
        points: sql`GREATEST(${gameAnswers.points}, ${grade.points})`,
        score: sql`CASE WHEN ${better} OR ${gameAnswers.score} IS NULL THEN ${grade.pct} ELSE ${gameAnswers.score} END`,
        attempts,
        finishedAt: now,
      },
    });
  invalidateStandings(sessionId);
}
