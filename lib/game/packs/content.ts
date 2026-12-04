/**
 * Paczka „SEO i treści”: symulator fraz, podstrony i artykułu (SEO i content marketing).
 * Jak Automatyzacje z AI: własny klient (components/content), zadania w lib/content (tylko serwer),
 * punkty z oddania pracy trafiają do game_answers jako „content:<zadanie>”. Tylko po polsku.
 */
import type { PackMeta } from "./types";

export const contentPack: PackMeta = {
  id: "content",
  kind: "content",
  name: "SEO i treści",
  logo: ["SEO ", "i treści"],
  subtitle: "Frazy, podstrona i artykuł: SEO i content marketing w praktyce",
  course: "SEO i content marketing",
  defaultTitle: "SEO i treści",
  defaultMinutes: 480,
  worlds: [],
  bossWorld: 0,
  primers: {},
  regions: {},
  // Bez rywalizacji drużyn; sesja wymaga co najmniej 2 grup (po maks. 12 osób).
  teamNames: ["Grupa A", "Grupa B", "Grupa C"],
  startMessage: "▶️ Start! Zadania są otwarte. Audyt liczy się na żywo, oddaj, gdy wynik Cię zadowala.",
  bossMessage: "",
  censorTheme: "seo",
  duelLang: "html",
  languages: ["pl"],
  sandbox: false,
  rules: { minMinutes: 0, codeEvery: 0, minMechanics: 0 },
};
