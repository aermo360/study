/**
 * Reddit w symulatorze: społeczności (subreddity), wielkość grupy odbiorców i trafność targetowania.
 * Liczby są przybliżeniami dydaktycznymi (rzędy wielkości z 2025–2026), nie danymi Reddita:
 * `members` = członkowie na całym świecie, `pl` = ilu z nich to aktywni użytkownicy w Polsce.
 */
import { deviceShare } from "./factors";
import { genderShare, interestShare, usersIn, within } from "./geo";
import type { AdSet, LocationTarget } from "./model";
import type { Truth } from "./scenario-types";

export type Community = {
  /** Nazwa jak na Reddicie, z prefiksem „r/”. */
  id: string;
  members: number;
  pl: number;
  /** Tematy (do trafienia „pokrewnego”, pół punktu). */
  topics: string[];
  /** Język większości postów. */
  lang: "pl" | "en";
  /** Krótki opis po polsku (podpowiedź w wyszukiwarce). */
  about: string;
};

export const COMMUNITIES: Community[] = [
  // Ogólne i polskie
  { id: "r/Polska", members: 620_000, pl: 420_000, topics: ["pl", "general"], lang: "pl", about: "Największa polskojęzyczna społeczność: wszystko o Polsce" },
  { id: "r/poland", members: 760_000, pl: 160_000, topics: ["pl", "general"], lang: "en", about: "O Polsce po angielsku, dużo osób z zagranicy" },
  { id: "r/warszawa", members: 120_000, pl: 95_000, topics: ["pl", "city"], lang: "pl", about: "Warszawa: sprawy miasta, polecenia, pytania" },
  { id: "r/krakow", members: 90_000, pl: 60_000, topics: ["pl", "city"], lang: "en", about: "Kraków, po polsku i po angielsku" },
  { id: "r/wroclaw", members: 70_000, pl: 50_000, topics: ["pl", "city"], lang: "pl", about: "Wrocław: sprawy miasta, polecenia, pytania" },
  { id: "r/memes", members: 35_000_000, pl: 320_000, topics: ["humor"], lang: "en", about: "Memy: ogromny zasięg, zero intencji zakupu" },
  { id: "r/funny", members: 66_000_000, pl: 350_000, topics: ["humor"], lang: "en", about: "Śmieszne obrazki i filmy" },
  { id: "r/technology", members: 17_000_000, pl: 150_000, topics: ["tech", "news"], lang: "en", about: "Wiadomości ze świata technologii" },
  { id: "r/BuyItForLife", members: 2_600_000, pl: 14_000, topics: ["shopping", "quality"], lang: "en", about: "Rzeczy, które wytrzymują lata: polecenia i opinie" },
  { id: "r/DIY", members: 26_000_000, pl: 120_000, topics: ["diy", "maker"], lang: "en", about: "Zrób to sam: remonty, warsztat, projekty" },
  // Gry i PC
  { id: "r/gaming", members: 46_000_000, pl: 300_000, topics: ["gaming"], lang: "en", about: "Gry wideo: ogólnie, bardzo szeroko" },
  { id: "r/pcmasterrace", members: 16_000_000, pl: 160_000, topics: ["pc", "gaming", "tech"], lang: "en", about: "Komputery do gier, sprzęt, stanowiska (battlestations)" },
  { id: "r/battlestations", members: 3_200_000, pl: 30_000, topics: ["pc", "desk"], lang: "en", about: "Zdjęcia stanowisk pracy i gier" },
  // Klawiatury
  { id: "r/MechanicalKeyboards", members: 1_400_000, pl: 18_000, topics: ["keyboards", "pc", "desk"], lang: "en", about: "Klawiatury mechaniczne: przełączniki, keycapy, sound testy" },
  { id: "r/keyboards", members: 240_000, pl: 4_000, topics: ["keyboards", "pc"], lang: "en", about: "Klawiatury: pytania o zakup i porady" },
  { id: "r/ErgoMechKeyboards", members: 110_000, pl: 1_800, topics: ["keyboards", "desk"], lang: "en", about: "Ergonomiczne klawiatury dzielone i własne projekty" },
  // Druk 3D
  { id: "r/3Dprinting", members: 2_600_000, pl: 30_000, topics: ["3dprint", "maker"], lang: "en", about: "Druk 3D: wydruki, drukarki, filamenty" },
  { id: "r/prusa3d", members: 210_000, pl: 6_000, topics: ["3dprint", "maker"], lang: "en", about: "Drukarki Prusa i ich użytkownicy" },
  { id: "r/FixMyPrint", members: 260_000, pl: 5_000, topics: ["3dprint"], lang: "en", about: "Pomoc przy nieudanych wydrukach" },
  { id: "r/functionalprint", members: 900_000, pl: 9_000, topics: ["3dprint", "maker"], lang: "en", about: "Wydruki 3D do użytku, nie do ozdoby" },
  // Gry planszowe i RPG
  { id: "r/DnD", members: 4_000_000, pl: 34_000, topics: ["rpg", "tabletop"], lang: "en", about: "Dungeons & Dragons: sesje, postacie, kości" },
  { id: "r/rpg", members: 1_700_000, pl: 12_000, topics: ["rpg", "tabletop"], lang: "en", about: "Gry fabularne ogólnie" },
  { id: "r/DiceGoblins", members: 160_000, pl: 3_000, topics: ["dice", "rpg", "tabletop"], lang: "en", about: "Kolekcjonerzy kości do gier" },
  { id: "r/boardgames", members: 4_300_000, pl: 26_000, topics: ["tabletop"], lang: "en", about: "Gry planszowe: recenzje, pytania, zakupy" },
];

const BY_ID = new Map(COMMUNITIES.map((c) => [c.id.toLowerCase(), c]));

export function communityOf(id: string): Community | undefined {
  return BY_ID.get(id.toLowerCase());
}

/** Wyszukiwanie jak w Ads Manager: po nazwie (bez „r/”), temacie albo opisie. */
export function searchCommunities(q: string, skip: string[] = []): Community[] {
  const t = q.trim().toLowerCase().replace(/^r\//, "");
  return COMMUNITIES.filter((c) => !skip.includes(c.id) && (!t || c.id.toLowerCase().includes(t) || c.topics.some((x) => x.includes(t)) || c.about.toLowerCase().includes(t)));
}

/** Jaka część użytkowników platform (lib/ads/geo.ts, `users`) korzysta z Reddita. Polska: ok. 3 mln miesięcznie. */
export const REDDIT_SHARE = 0.12;

const PL_USERS = usersIn({ id: "PL" });

/** Użytkownicy społeczności w wybranych lokalizacjach: w Polsce proporcjonalnie do lokalizacji, „Cały świat” = aktywni członkowie. */
export function communityUsersIn(id: string, locations: LocationTarget[]): number {
  const c = communityOf(id);
  if (!c) return 0;
  return locations.reduce((sum, l) => {
    if (within(l.id, "PL")) return sum + (c.pl * usersIn(l)) / PL_USERS;
    if (l.id === "WORLD") return sum + c.members * 0.5;
    return sum + c.members * 0.01;
  }, 0);
}

/**
 * Wielkość grupy odbiorców grupy reklam na Reddicie. Społeczności, zainteresowania i słowa kluczowe łączą się
 * przez LUB (każde poszerza grupę), ale całość nie wyjdzie poza użytkowników Reddita w lokalizacji.
 * „Automated targeting” (w modelu `advantagePlus`) pozwala systemowi dotrzeć do podobnych osób poza wyborem.
 */
export function redditAudience(s: AdSet): number {
  const a = s.audience;
  const people = genderShare(a.gender) * deviceShare(s.devices);
  const geo = a.locations.reduce((sum, l) => sum + usersIn(l), 0) * REDDIT_SHARE * people;
  const communities = (s.communities ?? []).reduce((sum, id) => sum + communityUsersIn(id, a.locations), 0) * people;
  const interests = a.interests.length ? geo * interestShare(a.interests) : 0;
  const keywords = s.keywords?.length ? geo * Math.min(0.25, 0.012 * s.keywords.length) : 0;
  const targeted = communities + interests + keywords;
  if (targeted <= 0) return Math.round(geo);
  // Te same osoby bywają w kilku społecznościach i mają kilka zainteresowań: 10% nakładania się.
  const users = Math.min(geo, targeted * 0.9);
  return Math.round(a.advantagePlus ? Math.min(geo, users * 1.6) : users);
}

/** Trafność jednej społeczności dla klienta: 1 = tu są klienci, 0,5 = temat pokrewny, 0,1 = przypadkowa. */
export function communityRelevance(id: string, truth: Pick<Truth, "communities" | "topics">): number {
  if (truth.communities?.some((x) => x.toLowerCase() === id.toLowerCase())) return 1;
  const c = communityOf(id);
  return c && c.topics.some((t) => truth.topics?.includes(t)) ? 0.5 : 0.1;
}

/** Ważona trafność wybranych społeczności (waga: użytkownicy w Polsce). Brak społeczności = null. */
export function communityPrecision(ids: string[], truth: Pick<Truth, "communities" | "topics">): number | null {
  if (ids.length === 0) return null;
  let all = 0;
  let good = 0;
  for (const id of ids) {
    const w = Math.max(communityOf(id)?.pl ?? 0, 500);
    all += w;
    good += w * communityRelevance(id, truth);
  }
  return good / all;
}

/** Czy słowo kluczowe dotyczy produktu (zawiera rdzeń z prawdy briefu). */
export function keywordRelevant(k: string, truth: Pick<Truth, "keywords">): boolean {
  const t = k.trim().toLowerCase();
  return !!t && (truth.keywords ?? []).some((stem) => t.includes(stem.toLowerCase()));
}

/**
 * Mnożnik dopasowania odbiorców na Reddicie. Najważniejsze są społeczności: trafne dają premię (do 1,25),
 * przypadkowe (memy, ogólne) mocno obniżają wynik. Bez społeczności Reddit szuka szeroko (0,8).
 * Trafne słowa kluczowe dokładają trochę, „Automated targeting” rozmywa trafną listę.
 */
export function redditTargetingFit(s: AdSet, truth: Truth): number {
  const precision = communityPrecision(s.communities ?? [], truth);
  let f = precision === null ? 0.8 : 0.55 + 0.7 * precision;
  const kws = s.keywords ?? [];
  if (kws.length) f *= kws.some((k) => keywordRelevant(k, truth)) ? 1.05 : 0.95;
  if (s.audience.advantagePlus && precision !== null) f *= 0.95;
  return f;
}
