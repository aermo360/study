/**
 * Zegar sesji gry: stan „efektywny” i przejścia start/pauza/wznowienie/przedłużenie/koniec/ponowne otwarcie. Czas w UTC.
 * Gry nie kończą się same (od 0.87.0): kończy je tylko prowadzący przyciskiem „Koniec” i może je otworzyć ponownie.
 * Nowe gry są bez limitu (`durationMin = 0`). „Wojna agencji” trzyma czas jako tempo rund: gdy minie,
 * zostaje runda finałowa i gra trwa dalej z `remainingS = 0`.
 */
export type GameStatus = "lobby" | "running" | "paused" | "finished";

export type ClockFields = {
  status: GameStatus;
  durationMin: number;
  startedAt: Date | null;
  endsAt: Date | null;
  pausedRemainingS: number | null;
};

/** `durationMin = 0`: gra bez limitu czasu. Zegar liczy wtedy od 10 lat, a `formatClock` pokazuje „∞”. */
export const UNLIMITED_S = 10 * 365 * 24 * 3600;
export const isUnlimited = (s: Pick<ClockFields, "durationMin">) => s.durationMin === 0;
const limitS = (s: Pick<ClockFields, "durationMin">) => (isUnlimited(s) ? UNLIMITED_S : s.durationMin * 60);

export function effectiveClock(s: ClockFields, now: Date): { status: GameStatus; remainingS: number } {
  switch (s.status) {
    case "lobby":
      return { status: "lobby", remainingS: limitS(s) };
    case "paused":
      return { status: "paused", remainingS: Math.max(0, s.pausedRemainingS ?? 0) };
    case "finished":
      return { status: "finished", remainingS: 0 };
    case "running": {
      const left = Math.ceil(((s.endsAt?.getTime() ?? 0) - now.getTime()) / 1000);
      return { status: "running", remainingS: Math.max(0, left) };
    }
  }
}

export type ClockAction = "start" | "pause" | "resume" | "extend" | "unlimit" | "finish" | "reopen";
export const EXTEND_MIN = 10;

/** Nowe pola zegara po akcji prowadzącego albo null, gdy akcja nie ma sensu w tym stanie. */
export function applyClock(s: ClockFields, action: ClockAction, now: Date): Partial<ClockFields> | null {
  const { status, remainingS } = effectiveClock(s, now);
  const at = (seconds: number) => new Date(now.getTime() + seconds * 1000);
  switch (action) {
    case "start":
      return status === "lobby" ? { status: "running", startedAt: now, endsAt: at(limitS(s)), pausedRemainingS: null } : null;
    case "pause":
      return status === "running" ? { status: "paused", pausedRemainingS: remainingS } : null;
    case "resume":
      return status === "paused" ? { status: "running", endsAt: at(remainingS), pausedRemainingS: null } : null;
    case "extend":
      if (status === "running") return { endsAt: at(remainingS + EXTEND_MIN * 60) };
      if (status === "paused") return { pausedRemainingS: remainingS + EXTEND_MIN * 60 };
      return null;
    case "unlimit":
      // Zdejmuje limit w każdym stanie poza zakończoną grą.
      if (isUnlimited(s) || s.status === "finished") return null;
      if (s.status === "lobby") return { durationMin: 0 };
      if (s.status === "paused") return { durationMin: 0, pausedRemainingS: UNLIMITED_S };
      return { durationMin: 0, status: "running", endsAt: at(UNLIMITED_S) };
    case "finish":
      return status === "finished" && s.status === "finished" ? null : { status: "finished", endsAt: now, pausedRemainingS: null };
    case "reopen":
      // Zakończona gra wraca do działania. Bez limitu, a z limitem (tempo rund „Wojny agencji”) od razu w rundzie finałowej.
      return s.status === "finished" ? { status: "running", startedAt: s.startedAt ?? now, endsAt: isUnlimited(s) ? at(UNLIMITED_S) : now, pausedRemainingS: null } : null;
  }
}

/** Kod do dołączenia: 4 litery bez znaków łatwych do pomylenia (I/L/O/Q/0/1). */
export const CODE_ALPHABET = "ABCDEFGHJKMNPRSTUWXYZ";
export const CODE_RE = /^[ABCDEFGHJKMNPRSTUWXYZ]{4}$/;

export function randomCode(rand: () => number = Math.random): string {
  return Array.from({ length: 4 }, () => CODE_ALPHABET[Math.floor(rand() * CODE_ALPHABET.length)]).join("");
}

export function formatClock(seconds: number): string {
  if (seconds > UNLIMITED_S / 2) return "∞";
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
