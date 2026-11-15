import { TEAM_EMOJIS } from "./copy";
import { isOffensive } from "./censor";

/** Drużyny zakładane przez studentów: czyste reguły (walidacja nazwy, wybór emoji, limit). */

export const TEAM_NAME_MIN = 2;
export const TEAM_NAME_MAX = 24;
export const TEAM_MODES = ["fixed", "open"] as const;
export type TeamMode = (typeof TEAM_MODES)[number];

const NAME_RE = /^[\p{L}\p{N} ._&!'-]+$/u;

/** Komunikaty (polskie klucze słownika; przekłady UA/RU w ui-uk/ui-ru, lista w i18n/dynamic.ts). */
export const TEAM_MESSAGES = {
  short: "Nazwa drużyny: co najmniej 2 znaki.",
  long: "Nazwa drużyny: najwyżej 24 znaki.",
  chars: "Nazwa drużyny: litery, cyfry, spacja i znaki . _ & ! ' -",
  offensive: "Wybierz inną nazwę.",
  taken: "Taka drużyna już jest. Dołącz do niej albo wymyśl inną nazwę.",
  fixed: "W tej grze drużyny ustala prowadzący.",
  limit: "Limit drużyn w tej grze jest wyczerpany. Dołącz do istniejącej.",
} as const;

/** Powód odrzucenia nazwy drużyny (polski klucz do `tr`) albo null, gdy nazwa jest dobra. */
export function teamNameProblem(raw: string, taken: string[]): string | null {
  const name = normalizeTeamName(raw);
  if (name.length < TEAM_NAME_MIN) return TEAM_MESSAGES.short;
  if (name.length > TEAM_NAME_MAX) return TEAM_MESSAGES.long;
  if (!NAME_RE.test(name)) return TEAM_MESSAGES.chars;
  if (isOffensive(name)) return TEAM_MESSAGES.offensive;
  if (taken.some((t) => t.toLocaleLowerCase("pl") === name.toLocaleLowerCase("pl"))) return TEAM_MESSAGES.taken;
  return null;
}

/** Spacje na brzegach i podwójne w środku znikają. */
export function normalizeTeamName(raw: string): string {
  return String(raw ?? "").trim().replace(/\s+/g, " ");
}

/** Emoji drużyny: wybrane, jeśli wolne; inaczej pierwsze wolne; gdy wszystkie zajęte, po kolei od początku. */
export function pickTeamEmoji(used: string[], wanted?: string): string {
  if (wanted && TEAM_EMOJIS.includes(wanted) && !used.includes(wanted)) return wanted;
  return TEAM_EMOJIS.find((e) => !used.includes(e)) ?? TEAM_EMOJIS[used.length % TEAM_EMOJIS.length];
}

/** Czy można dołożyć drużynę: tryb otwarty i limit liczby drużyn. */
export function canCreateTeam(mode: string, teamCount: number, maxTeams: number): boolean {
  return mode === "open" && teamCount < maxTeams;
}
