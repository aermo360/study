/**
 * Paczka „Automatyzacje z AI”: symulator scenariuszy w stylu Make z symulowanym modelem Gemini (AI w marketingu).
 * Jak Menedżer tagów: własny klient (components/auto), zadania w lib/auto/scenarios (tylko serwer),
 * punkty z włączenia scenariusza trafiają do game_answers jako „auto:<scenariusz>”. Tylko po polsku.
 */
import type { PackMeta } from "./types";

export const autoPack: PackMeta = {
  id: "auto",
  kind: "auto",
  name: "Automatyzacje z AI",
  logo: ["Automatyzacje ", "z AI"],
  subtitle: "Scenariusze w stylu Make z modelem Gemini: formularze, router, arkusze, Slack i Gmail",
  course: "AI w marketingu",
  defaultTitle: "Automatyzacje z AI",
  defaultMinutes: 165,
  worlds: [],
  bossWorld: 0,
  primers: {},
  regions: {},
  // Bez rywalizacji drużyn; sesja wymaga co najmniej 2 grup (po maks. 12 osób).
  teamNames: ["Grupa A", "Grupa B", "Grupa C"],
  startMessage: "▶️ Start! Scenariusze są otwarte. Testuj „Uruchom raz”, włączaj, gdy działa.",
  bossMessage: "",
  censorTheme: "seo",
  duelLang: "html",
  languages: ["pl"],
  sandbox: false,
  rules: { minMinutes: 0, codeEvery: 0, minMechanics: 0 },
};
