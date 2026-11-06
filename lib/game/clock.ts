/**
 * Zegar sesji gry: stan „efektywny” (sesja, której czas minął, jest skończona, nawet jeśli w bazie
 * nadal ma `running`) i przejścia start/pauza/wznowienie/przedłużenie/koniec. Czas w UTC.
 */
export type GameStatus = "lobby" | "running" | "paused" | "finished";

export type ClockFields = {
  status: GameStatus;
  durationMin: number;
  startedAt: Date | null;
  endsAt: Date | null;
  pausedRemainingS: number | null;
};

export function effectiveClock(s: ClockFields, now: Date): { status: GameStatus; remainingS: number } {
  switch (s.status) {
    case "lobby":
      return { status: "lobby", remainingS: s.durationMin * 60 };
    case "paused":
      return { status: "paused", remainingS: Math.max(0, s.pausedRemainingS ?? 0) };
    case "finished":
      return { status: "finished", remainingS: 0 };
    case "running": {
      const left = Math.ceil(((s.endsAt?.getTime() ?? 0) - now.getTime()) / 1000);
      return left > 0 ? { status: "running", remainingS: left } : { status: "finished", remainingS: 0 };
    }
  }
}

export type ClockAction = "start" | "pause" | "resume" | "extend" | "finish";
export const EXTEND_MIN = 10;

/** Nowe pola zegara po akcji prowadzącego albo null, gdy akcja nie ma sensu w tym stanie. */
export function applyClock(s: ClockFields, action: ClockAction, now: Date): Partial<ClockFields> | null {
  const { status, remainingS } = effectiveClock(s, now);
  const at = (seconds: number) => new Date(now.getTime() + seconds * 1000);
  switch (action) {
    case "start":
      return status === "lobby" ? { status: "running", startedAt: now, endsAt: at(s.durationMin * 60), pausedRemainingS: null } : null;
    case "pause":
      return status === "running" ? { status: "paused", pausedRemainingS: remainingS } : null;
    case "resume":
      return status === "paused" ? { status: "running", endsAt: at(remainingS), pausedRemainingS: null } : null;
    case "extend":
      if (status === "running") return { endsAt: at(remainingS + EXTEND_MIN * 60) };
      if (status === "paused") return { pausedRemainingS: remainingS + EXTEND_MIN * 60 };
      // Czas minął (ale nikt nie kliknął „Koniec”): dogrywka od teraz.
      if (s.status === "running" && status === "finished") return { endsAt: at(EXTEND_MIN * 60) };
      return null;
    case "finish":
      return status === "finished" && s.status === "finished" ? null : { status: "finished", endsAt: now, pausedRemainingS: null };
  }
}

/** Kod do dołączenia: 4 litery bez znaków łatwych do pomylenia (I/L/O/Q/0/1). */
export const CODE_ALPHABET = "ABCDEFGHJKMNPRSTUWXYZ";
export const CODE_RE = /^[ABCDEFGHJKMNPRSTUWXYZ]{4}$/;

export function randomCode(rand: () => number = Math.random): string {
  return Array.from({ length: 4 }, () => CODE_ALPHABET[Math.floor(rand() * CODE_ALPHABET.length)]).join("");
}

export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
