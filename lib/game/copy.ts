/**
 * Teksty gry: reakcje na dobre i złe odpowiedzi, propozycje nazw drużyn, emoji graczy.
 * Ton: lekki, memiczny, bez przesady. Żart zawsze idzie przed wyjaśnieniem, nigdy zamiast.
 */
export const WIN_LINES = [
  "Slay. 💅",
  "No cap, czysta robota.",
  "Przeglądarka jest z Ciebie dumna.",
  "W3C właśnie uroniło łezkę szczęścia.",
  "Główna postać tego zadania. ✨",
  "Kod tak czysty, że aż błyszczy.",
  "Szef kuchni poleca. 👨‍🍳",
  "Zero błędów, zero stresu.",
];

export const LOSE_LINES = [
  "💀 Bywa. Zobacz dlaczego.",
  "Ojej. Ale to nic, właśnie po to jest gra.",
  "Plot twist: nie ta odpowiedź.",
  "Przeglądarka robi „hmm”. 🤔",
  "Nie tym razem, bestie.",
  "To było blisko. Albo i nie. Czytaj niżej. 👇",
  "Kod się obraził. Przeprośmy go wiedzą.",
];

export const RETRY_LINES = [
  "Jeszcze nie. Spróbuj ponownie.",
  "Prawie! Coś tu jeszcze nie gra.",
  "Hmm, przeglądarka się nie zgadza.",
  "Nope. Ale jesteś na dobrej drodze.",
];

export const STREAK_LINES: Record<number, string> = {
  3: "🔥 3 z rzędu! Punkty ×1,2",
  5: "🔥🔥 5 z rzędu! Punkty ×1,5 i karta chaosu dla drużyny",
  10: "🔥🔥🔥 10 z rzędu. Jesteś legendą selektorów.",
};

export const TEAM_NAME_IDEAS = [
  "Divy bez klasy",
  "Margines Błędu",
  "404 Mózg Not Found",
  "Flex Offenders",
  "Zagnieżdżeni",
  "Pudełkowi",
  "Comic Sans Squad",
  "Kaskadowi",
];

export const TEAM_EMOJIS = ["🦊", "🐸", "🐙", "🦄", "🐝", "🦖", "🐧", "🦈"];

export const PLAYER_EMOJIS = ["😎", "🤓", "👾", "🐱", "🐶", "🦉", "🐼", "🍕", "🌵", "🚀", "🎧", "🧃", "🍩", "⚡", "🌈", "🐢"];

/** Wybór tekstu bez losowości po stronie klienta (stabilny przy odświeżeniu). */
export function pick<T>(list: readonly T[], seed: string): T {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 33 + seed.charCodeAt(i)) | 0;
  return list[Math.abs(h) % list.length];
}
