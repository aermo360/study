/**
 * Feed „Na żywo” jest zapisywany po polsku (ten sam wpis widzą wszyscy i rzutnik). Gracz w innym języku
 * dostaje go przetłumaczonego tutaj: rozpoznajemy polski szablon, a zmienne (nick, drużyna) zostają.
 * Nierozpoznany wpis zostaje po polsku.
 */
import { ACHIEVEMENTS } from "../adventure/achievements";
import { CARDS } from "../cards";
import type { PackMeta } from "../packs/types";
import { CLOCK_MESSAGES } from "./dynamic";
import type { Lang } from "./index";
import { tr } from "./ui";

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const achievementTitle = (l: Lang, pl: string) => (Object.values(ACHIEVEMENTS).some((a) => a.title === pl) ? tr(l, pl) : pl);
const cardName = (l: Lang, pl: string) => (Object.values(CARDS).some((c) => c.name === pl) ? tr(l, pl) : pl);

type Rule = [RegExp, (m: RegExpMatchArray, l: Lang) => string];

const RULES: Rule[] = [
  [/^(.+) zakłada drużynę (.+)$/, (m, l) => tr(l, "{who} zakłada drużynę {team}", { who: m[1], team: m[2] })],
  [/^(.+) przechodzi do drużyny (.+)$/, (m, l) => tr(l, "{who} przechodzi do drużyny {team}", { who: m[1], team: m[2] })],
  [/^(.+) dołącza do drużyny (.+)$/, (m, l) => tr(l, "{who} dołącza do drużyny {team}", { who: m[1], team: m[2] })],
  [/^(.+): osiągnięcie „(.+)”$/, (m, l) => tr(l, "{who}: osiągnięcie „{title}”", { who: m[1], title: achievementTitle(l, m[2]) })],
  [/^🔥 (.+): (\d+) poprawnych z rzędu!$/, (m, l) => tr(l, "🔥 {who}: {n} poprawnych z rzędu!", { who: m[1], n: m[2] })],
  [/^🃏 (.+) zdobywa dla drużyny kartę (\S+) (.+)$/, (m, l) => tr(l, "🃏 {who} zdobywa dla drużyny kartę {emoji} {card}", { who: m[1], emoji: m[2], card: cardName(l, m[3]) })],
  [/^⚔️ (.+) kończy walkę z bossem\.$/, (m, l) => tr(l, "⚔️ {who} kończy walkę z bossem.", { who: m[1] })],
  [/^🆘 (.+) prosi o pomoc: zadanie (\S+) \((.*)\)$/, (m, l) => tr(l, "🆘 {who} prosi o pomoc: zadanie {n} ({concepts})", { who: m[1], n: m[2], concepts: m[3] })],
  [/^🛡️ Tarcza (.+) blokuje (\S+) (.+) od (.+)$/, (m, l) => tr(l, "🛡️ Tarcza {team} blokuje {emoji} {card} od {from}", { team: m[1], emoji: m[2], card: cardName(l, m[3]), from: m[4] })],
  [/^🛡️ (.+) stawia tarczę `display: none`$/, (m, l) => tr(l, "🛡️ {team} stawia tarczę `display: none`", { team: m[1] })],
  [/^(\S+) (.+) gra (.+): następne zadanie ×2$/, (m, l) => tr(l, "{emoji} {who} gra {card}: następne zadanie ×2", { emoji: m[1], who: m[2], card: cardName(l, m[3]) })],
  [/^(\S+) (.+) gra (.+) na (.+)$/, (m, l) => tr(l, "{emoji} {team} gra {card} na {target}", { emoji: m[1], team: m[2], card: cardName(l, m[3]), target: m[4] })],
];

/**
 * @param pl paczka po polsku (szablony z zapisu), @param loc ta sama paczka w języku gracza.
 */
export function translateFeed(message: string, lang: Lang, pl: PackMeta, loc: PackMeta): string {
  if (lang === "pl") return message;
  if (message === pl.startMessage) return loc.startMessage;
  for (const fixed of Object.values(CLOCK_MESSAGES)) if (message === fixed) return tr(lang, fixed);
  // Boss: szablon paczki z {who}.
  const [before, after] = pl.bossMessage.split("{who}");
  const boss = new RegExp(`^${esc(before)}(.+)${esc(after ?? "")}$`).exec(message);
  if (boss) return loc.bossMessage.replace("{who}", boss[1]);
  // Koniec świata: nazwa świata z paczki.
  const world = /^(\S+) (.+) kończy świat „(.+)”$/.exec(message);
  if (world) {
    const w = pl.worlds.find((x) => x.name === world[3]);
    const name = w ? (loc.worlds.find((x) => x.id === w.id)?.name ?? w.name) : world[3];
    return tr(lang, "{emoji} {who} kończy świat „{world}”", { emoji: world[1], who: world[2], world: name });
  }
  for (const [re, fn] of RULES) {
    const m = re.exec(message);
    if (m) return fn(m, lang);
  }
  return message;
}
