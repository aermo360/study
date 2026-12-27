import "server-only";
import vm from "node:vm";
import { GRADING_TIMEOUT_MESSAGE } from "./guarded-message";

/**
 * Ocena pracy ucznia z twardym limitem czasu. Praca może zawierać np. wyrażenie regularne, które liczy się wykładniczo,
 * a Node ma jeden wątek: bez limitu jedno żądanie zatrzymuje wszystkie gry, panel i slajdy.
 * Limit `vm` przerywa cały synchroniczny kod wywołany ze środka, także silnik wyrażeń regularnych.
 * Nie chroni przed brakiem pamięci: tego pilnują limity w silnikach.
 */
export class GradingTimeout extends Error {
  constructor() {
    super("Ocena przekroczyła limit czasu.");
    this.name = "GradingTimeout";
  }
}

export const GRADING_LIMIT_MS = 1500;
const COOLDOWN_MS = 60_000;

const script = new vm.Script("run()");
const context = vm.createContext({ run: null });
const blockedUntil = new Map<string, number>();

/** `who`: gracz albo konto. Po przekroczeniu limitu kolejna ocena tej osoby rusza dopiero po minucie. */
export function guarded<T>(who: string, run: () => T, limitMs = GRADING_LIMIT_MS, now = Date.now()): T {
  if ((blockedUntil.get(who) ?? 0) > now) throw new GradingTimeout();
  blockedUntil.delete(who);
  try {
    context.run = run;
    return script.runInContext(context, { timeout: limitMs }) as T;
  } catch (e) {
    if ((e as { code?: string } | null)?.code !== "ERR_SCRIPT_EXECUTION_TIMEOUT") throw e;
    if (blockedUntil.size > 1000) blockedUntil.clear();
    blockedUntil.set(who, Date.now() + COOLDOWN_MS);
    throw new GradingTimeout();
  } finally {
    context.run = null;
  }
}

/** Wersja dla server actions: `null` zamiast wyjątku, gdy ocena trwała za długo. */
export function tryGuarded<T>(who: string, run: () => T): { ok: true; value: T } | { ok: false; message: string } {
  try {
    return { ok: true, value: guarded(who, run) };
  } catch (e) {
    if (e instanceof GradingTimeout) return { ok: false, message: GRADING_TIMEOUT_MESSAGE };
    throw e;
  }
}
