/**
 * Paczka „Detektyw z mapą cieplną”: gra o analizie zachowań użytkowników w panelu w stylu Microsoft Clarity (sklep Lumi).
 * Własny klient (components/clarity), rundy w lib/clarity (klucz tylko na serwerze, lib/clarity/truth.ts),
 * punkty z rundy trafiają do game_answers jako „cl:<runda>”, ranking drużyn jak w innych grach. Tylko po polsku.
 */
import type { PackMeta } from "./types";

export const clarityPack: PackMeta = {
  id: "clarity",
  kind: "clarity",
  name: "Detektyw z mapą cieplną",
  logo: ["Detektyw z ", "mapą cieplną"],
  subtitle: "Mapy kliknięć i przewijania, sygnały frustracji i nagrania sesji: znajdź problem na stronie, postaw hipotezę i wybierz zmianę do testu A/B",
  course: "Analityka social media",
  defaultTitle: "Detektyw z mapą cieplną",
  defaultMinutes: 75,
  worlds: [],
  bossWorld: 0,
  primers: {},
  regions: {},
  teamNames: ["Zespół Alfa", "Zespół Beta", "Zespół Gamma", "Zespół Delta"],
  startMessage: "▶️ Start! Runda 1 jest otwarta. Obejrzyj dowody, zanim postawisz diagnozę.",
  bossMessage: "",
  censorTheme: "seo",
  duelLang: "html",
  languages: ["pl"],
  sandbox: false,
  rules: { minMinutes: 0, codeEvery: 0, minMechanics: 0 },
};
