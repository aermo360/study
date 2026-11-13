/** Paczka „Bitwa o <body>”: Podstawy HTML i CSS. */
import { HTML_REGIONS } from "../adventure/index";
import { PRIMERS } from "../primers";
import type { World } from "../types";
import type { PackMeta } from "./types";

const worlds: World[] = [
  { id: 1, name: "Szkielet", emoji: "🦴", deck: "html-cw-1", tagline: "Bez szkieletu strona to galareta." },
  { id: 2, name: "Linki i obrazy", emoji: "🔗", deck: "html-cw-2", tagline: "Klikalne, widoczne, z alt-em." },
  { id: 3, name: "Pierwszy CSS", emoji: "🎨", deck: "html-w-1", tagline: "Od gołego HTML do czegoś, co da się pokazać." },
  { id: 4, name: "Pudełka", emoji: "📦", deck: "html-cw-5", tagline: "Wszystko jest pudełkiem. Wszystko." },
  { id: 5, name: "Flex i telefon", emoji: "📱", deck: "html-cw-6", tagline: "Układ, który nie rozpada się na telefonie." },
  { id: 6, name: "Dla ludzi i Google", emoji: "🧑‍🦯", deck: "html-w-3", tagline: "Strona dla czytnika ekranu, Google i człowieka." },
  { id: 7, name: "Boss: Zupa z divów", emoji: "🍲", deck: "html-w-3", tagline: "Jedna strona, sto divów, zero litości." },
];

export const htmlPack: PackMeta = {
  id: "html",
  kind: "quest",
  name: "Bitwa o <body>",
  logo: ["Bitwa o ", "<body>"],
  subtitle: "Drużynowa gra z HTML i CSS",
  course: "Podstawy HTML i CSS",
  defaultTitle: "Bitwa o <body>: powtórka HTML i CSS",
  defaultMinutes: 90,
  worlds,
  bossWorld: 7,
  primers: PRIMERS,
  regions: HTML_REGIONS,
  teamNames: ["Skibidi Divy", "Six Seven Squad", "Margines Błędu", "Sigma Selektory", "404 Mózg Not Found", "Flex Offenders", "Divy bez klasy", "Bambiki z Ohio"],
  startMessage: "▶️ Start! Powodzenia, nie zapomnijcie zamykać tagów.",
  bossMessage: "🏆 {who} pokonuje bossa! Zupa z divów wylana.",
  censorTheme: "html",
  duelLang: "css",
  languages: ["pl"],
  sandbox: true,
  rules: { minMinutes: 90, codeEvery: 4, minMechanics: 7, testPool: "rozwiazania/html-css/test-pula.md" },
};
