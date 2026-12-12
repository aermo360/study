/**
 * Paczka „Wyścig wariantów”: gra o testach A/B kreacji i stron w social media (Analityka social media).
 * Własny klient (components/abtest), rundy i ukryta prawda w lib/abtest (prawda tylko na serwerze),
 * punkty z rundy trafiają do game_answers jako „ab:<runda>”, ranking drużyn jak w innych grach. Tylko po polsku.
 */
import type { PackMeta } from "./types";

export const abtestPack: PackMeta = {
  id: "abtest",
  kind: "abtest",
  name: "Wyścig wariantów",
  logo: ["Wyścig ", "wariantów"],
  subtitle: "Testy A/B reklam, rolek i stron: typuj, obserwuj dane dzień po dniu, zatrzymaj test i podejmij decyzję",
  course: "Analityka social media",
  defaultTitle: "Wyścig wariantów",
  defaultMinutes: 90,
  worlds: [],
  bossWorld: 0,
  primers: {},
  regions: {},
  teamNames: ["Zespół Alfa", "Zespół Beta", "Zespół Gamma", "Zespół Delta"],
  startMessage: "▶️ Start! Runda 1 jest otwarta. Najpierw typ na oko, potem dane.",
  bossMessage: "",
  censorTheme: "seo",
  duelLang: "html",
  languages: ["pl"],
  sandbox: false,
  rules: { minMinutes: 0, codeEvery: 0, minMechanics: 0 },
};
