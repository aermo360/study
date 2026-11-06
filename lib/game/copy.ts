/**
 * Teksty gry: reakcje na dobre i złe odpowiedzi, propozycje nazw drużyn, emoji graczy.
 * Ton: polska popkultura młodych i gamingowy slang (essa, aura, skill issue, six seven). Żart zawsze idzie
 * przed wyjaśnieniem, nigdy zamiast.
 */
export const WIN_LINES = [
  "Slay. 💅",
  "Essa! Czysta robota.",
  "Aura +100. ✨",
  "No cap, przeglądarka jest z Ciebie dumna.",
  "GG. Bug odinstalowany.",
  "Kodziulo daje 10/10. Nawet sos się zgadza.",
  "Rel. Tak się to robi.",
  "Sigma move. Bez podpowiedzi.",
  "W3C właśnie uroniło łezkę szczęścia.",
  "Główna postać tego zadania. ✨",
];

export const LOSE_LINES = [
  "Skill issue 💀. Ale spokojnie, zaraz to naprawimy.",
  "Press F. Zobacz niżej, dlaczego.",
  "Ten kod jest trochę z Ohio. Czytaj wyjaśnienie. 👇",
  "Cringe? Nie, nauka. Zobacz, co poszło nie tak.",
  "Plot twist: nie ta odpowiedź.",
  "Bambik moment. Każdy kiedyś był bambikiem.",
  "Sześć… siedem… źle. 🤷 Zobacz dlaczego.",
];

export const RETRY_LINES = [
  "Jeszcze nie. Spróbuj ponownie, dasz radę fr.",
  "Prawie! Coś tu jeszcze nie gra.",
  "Hmm, przeglądarka się nie zgadza. Druga runda.",
  "Nope. Ale aura nadal rośnie.",
  "Blisko. Jak Skrolim do górnego C.",
];

export const STREAK_LINES: Record<number, string> = {
  3: "🔥 3 z rzędu! Punkty ×1,2",
  5: "🔥🔥 5 z rzędu! Punkty ×1,5 i karta chaosu dla drużyny",
  10: "🔥🔥🔥 10 z rzędu. Aura +1000. Jesteś legendą selektorów.",
};

export const TEAM_NAME_IDEAS = [
  "Skibidi Divy",
  "Six Seven Squad",
  "Margines Błędu",
  "Sigma Selektory",
  "404 Mózg Not Found",
  "Flex Offenders",
  "Divy bez klasy",
  "Bambiki z Ohio",
];

export const TEAM_EMOJIS = ["🦊", "🐸", "🐙", "🦄", "🐝", "🦖", "🐧", "🦈"];

export const PLAYER_EMOJIS = ["😎", "🤓", "👾", "🐱", "🐶", "🦉", "🐼", "🍕", "🌵", "🚀", "🎧", "🧃", "🍩", "⚡", "🌈", "🐢"];

/** Wybór tekstu bez losowości po stronie klienta (stabilny przy odświeżeniu). */
export function pick<T>(list: readonly T[], seed: string): T {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 33 + seed.charCodeAt(i)) | 0;
  return list[Math.abs(h) % list.length];
}
