/**
 * Paczka „Wojna agencji”: drużynowa gra na konfiguratorach reklam (Meta, TikTok, Google) na ok. 70 minut.
 * Drużyny to agencje, klienci pojawiają się na mapie miasta (lib/agency/clients.ts), kampanie robi się w symulatorze
 * (components/ads), a ranking liczy przychód agencji (lib/agency/rules.ts). Własny klient: components/agency.
 */
import type { PackMeta } from "./types";

export const agencjePack: PackMeta = {
  id: "agencje",
  kind: "agency",
  name: "Wojna agencji",
  logo: ["Wojna ", "agencji"],
  subtitle: "Drużynowa gra na konfiguratorach reklam",
  course: "Social media Ads",
  defaultTitle: "Wojna agencji",
  defaultMinutes: 70,
  worlds: [],
  bossWorld: 0,
  primers: {},
  regions: {},
  teamNames: ["Agencja Lis", "Pod Lupą", "Klik&Co", "Nocne Marki", "Zasięg", "Konwersja"],
  startMessage: "▶️ Start! Miasto się budzi, pierwsi klienci czekają na mapie. Powodzenia, agencje!",
  bossMessage: "",
  censorTheme: "seo",
  duelLang: "html",
  languages: ["pl", "uk", "ru"],
  sandbox: false,
  rules: { minMinutes: 0, codeEvery: 0, minMechanics: 0 },
};
