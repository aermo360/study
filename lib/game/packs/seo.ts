/** Paczka „Bitwa o TOP 1”: SEO (wykład seo-wyklad). */
import { SEO_PRIMERS } from "../seo/primers";
import { SEO_REGIONS } from "../seo/regions";
import type { World } from "../types";
import type { PackMeta } from "./types";

const deck = "seo-wyklad";

const worlds: World[] = [
  { id: 1, name: "Wioska Robotów", emoji: "🤖", deck, tagline: "Googlebot puka do drzwi. Otworzysz?" },
  { id: 2, name: "Bagna Intencji", emoji: "🐸", deck, tagline: "Czego człowiek naprawdę szuka?" },
  { id: 3, name: "Kuchnia On-page", emoji: "🍳", deck, tagline: "Title, nagłówki i sos JSON-LD." },
  { id: 4, name: "Kopalnia Techniczna", emoji: "⛏️", deck, tagline: "robots.txt, statusy i Core Web Vitals." },
  { id: 5, name: "Miasto Linków i Map", emoji: "🏙️", deck, tagline: "Linki to głosy, wizytówka to adres." },
  { id: 6, name: "Boss: Wieża AI", emoji: "🗼", deck, tagline: "Czarny Kapelusz czeka na szczycie." },
];

export const seoPack: PackMeta = {
  id: "seo",
  kind: "quest",
  name: "Bitwa o TOP 1",
  logo: ["Bitwa o ", "TOP 1"],
  subtitle: "Drużynowa gra z SEO",
  course: "SEO",
  defaultTitle: "Bitwa o TOP 1: powtórka z SEO",
  defaultMinutes: 75,
  worlds,
  bossWorld: 6,
  primers: SEO_PRIMERS,
  regions: SEO_REGIONS,
  teamNames: ["Pozycja Zero", "Noindex Nation", "Kanibale Fraz", "Six Seven CTR", "Sigma Snippety", "Crawl Budget Gang", "Linki z Ohio", "Top 1 albo nic"],
  startMessage: "▶️ Start! Googlebot właśnie wyszedł z domu. Gońcie go.",
  bossMessage: "🏆 {who} zdejmuje Czarny Kapelusz! TOP 1 jest wasze.",
  censorTheme: "seo",
  typeLabels: { duel: "Pojedynek", numeric: "Kalkulator", order: "Ułóż kolejność", spot: "Złap błąd", "code:fix": "Napraw kod strony" },
  duelLang: "html",
  languages: ["pl", "uk", "ru"],
  sandbox: false,
  rules: { minMinutes: 75, codeEvery: 7, minMechanics: 5 },
};
