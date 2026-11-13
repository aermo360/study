/**
 * Paczka „Symulator kampanii”: konfiguratory reklam (Social media Ads).
 * To nie gra z zadaniami w światach, tylko symulator: uczeń dostaje własny klient (components/ads),
 * scenariusze są w lib/ads/scenarios (tylko serwer), a punkty wpadają do game_answers jako „ads:<scenariusz>”.
 */
import type { PackMeta } from "./types";

export const adsPack: PackMeta = {
  id: "ads",
  kind: "sim",
  name: "Symulator kampanii",
  logo: ["Symulator ", "kampanii"],
  subtitle: "Konfiguratory reklam bez karty płatniczej",
  course: "Social media Ads",
  defaultTitle: "Symulator kampanii: Meta",
  defaultMinutes: 90,
  worlds: [],
  bossWorld: 0,
  primers: {},
  regions: {},
  // Symulator nie ma rywalizacji drużyn, ale sesja wymaga co najmniej 2 drużyn (po 12 osób), więc to po prostu grupy.
  teamNames: ["Zespół A", "Zespół B", "Zespół C"],
  startMessage: "▶️ Start! Konta reklamowe są otwarte. Budżety są wirtualne, decyzje prawdziwe.",
  bossMessage: "",
  censorTheme: "seo",
  duelLang: "html",
  languages: ["pl"],
  sandbox: false,
  rules: { minMinutes: 0, codeEvery: 0, minMechanics: 0 },
};
