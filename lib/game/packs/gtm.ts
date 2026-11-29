/**
 * Paczka „Menedżer tagów”: symulator Google Tag Managera (Social media Ads, Analityka social media).
 * Jak symulator kampanii: własny klient (components/gtm), scenariusze w lib/gtm/scenarios (tylko serwer),
 * punkty z publikacji kontenera trafiają do game_answers jako „gtm:<scenariusz>”.
 */
import type { PackMeta } from "./types";

export const gtmPack: PackMeta = {
  id: "gtm",
  kind: "gtm",
  name: "Menedżer tagów",
  logo: ["Menedżer ", "tagów"],
  subtitle: "Piksele, konwersje i GA4 bez dostępu do prawdziwej strony",
  course: "Social media Ads · Analityka social media",
  defaultTitle: "Menedżer tagów: piksele i konwersje",
  defaultMinutes: 90,
  worlds: [],
  bossWorld: 0,
  primers: {},
  regions: {},
  // Bez rywalizacji drużyn; sesja wymaga co najmniej 2 grup (po maks. 12 osób).
  teamNames: ["Grupa A", "Grupa B", "Grupa C"],
  startMessage: "▶️ Start! Kontenery są otwarte. Testuj w podglądzie, publikuj, gdy działa.",
  bossMessage: "",
  censorTheme: "seo",
  duelLang: "html",
  languages: ["pl", "uk", "ru"],
  sandbox: false,
  rules: { minMinutes: 0, codeEvery: 0, minMechanics: 0 },
};
