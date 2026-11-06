/** Osiągnięcia trybu przygodowego: tylko chwała i feed, bez punktów. */
export const ACHIEVEMENTS = {
  "first-kill": { emoji: "⚔️", title: "Pacyfista? Nie tutaj", text: "Pierwszy pokonany bug." },
  "touch-grass": { emoji: "🌱", title: "Touch grass", text: "Cały region odkryty. Trawa dotknięta." },
  konami: { emoji: "🕹️", title: "↑↑↓↓←→←→BA", text: "Kod Konami w 2026. Szacun dla klasyki." },
  "all-npcs": { emoji: "🗣️", title: "Ten jeden NPC", text: "Pogadane z każdym NPC w regionie." },
  "six-seven": { emoji: "🤷", title: "Six seven", text: "67. krok. Sześć… siedem." },
  secret: { emoji: "🎓", title: "Sekretna polana", text: "Znaleziony ukryty skarb." },
  "quest-done": { emoji: "📜", title: "Questowy", text: "Pierwszy ukończony quest." },
  "region-done": { emoji: "🏅", title: "Bambik już nie", text: "Wszystkie potwory regionu pokonane." },
  speedrun: { emoji: "⏱️", title: "Speedrun any%", text: "Quest ukończony w niecałe 4 minuty od przyjęcia." },
} as const;

export type AchievementKey = keyof typeof ACHIEVEMENTS;

export function isAchievement(key: string): key is AchievementKey {
  return Object.hasOwn(ACHIEVEMENTS, key);
}
