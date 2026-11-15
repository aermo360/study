/**
 * Dane rynku dla symulatora: lokalizacje, rozkład wieku i zainteresowania.
 * Liczby są przybliżeniami dydaktycznymi (rzędy wielkości jak w Polsce), nie danymi platform.
 * `users` = szacowana liczba użytkowników platform Meta w wieku 13+ w danej lokalizacji.
 */

export type Geo = {
  id: string;
  label: string;
  /** Podpis w wyszukiwarce lokalizacji („Miasto · dolnośląskie, Polska”). */
  hint: string;
  kind: "world" | "country" | "region" | "city" | "address";
  parent: string | null;
  users: number;
  /** Powierzchnia w km² (miasta: do liczenia promienia). */
  areaKm2?: number;
};

export const GEOS: Geo[] = [
  { id: "WORLD", label: "Cały świat", hint: "Wszystkie kraje", kind: "world", parent: null, users: 3_000_000_000 },
  { id: "PL", label: "Polska", hint: "Kraj", kind: "country", parent: "WORLD", users: 24_000_000 },
  { id: "DE", label: "Niemcy", hint: "Kraj", kind: "country", parent: "WORLD", users: 52_000_000 },
  { id: "CZ", label: "Czechy", hint: "Kraj", kind: "country", parent: "WORLD", users: 7_000_000 },
  { id: "UA", label: "Ukraina", hint: "Kraj", kind: "country", parent: "WORLD", users: 24_000_000 },
  { id: "PL-DS", label: "Dolnośląskie", hint: "Województwo · Polska", kind: "region", parent: "PL", users: 1_850_000 },
  { id: "PL-MZ", label: "Mazowieckie", hint: "Województwo · Polska", kind: "region", parent: "PL", users: 3_500_000 },
  { id: "PL-MA", label: "Małopolskie", hint: "Województwo · Polska", kind: "region", parent: "PL", users: 2_100_000 },
  { id: "PL-WP", label: "Wielkopolskie", hint: "Województwo · Polska", kind: "region", parent: "PL", users: 2_200_000 },
  { id: "PL-PM", label: "Pomorskie", hint: "Województwo · Polska", kind: "region", parent: "PL", users: 1_450_000 },
  { id: "PL-SL", label: "Śląskie", hint: "Województwo · Polska", kind: "region", parent: "PL", users: 2_800_000 },
  { id: "PL-LD", label: "Łódzkie", hint: "Województwo · Polska", kind: "region", parent: "PL", users: 1_500_000 },
  { id: "PL-WAW", label: "Warszawa", hint: "Miasto · mazowieckie, Polska", kind: "city", parent: "PL-MZ", users: 1_500_000, areaKm2: 517 },
  { id: "PL-KRK", label: "Kraków", hint: "Miasto · małopolskie, Polska", kind: "city", parent: "PL-MA", users: 680_000, areaKm2: 327 },
  { id: "PL-WRO", label: "Wrocław", hint: "Miasto · dolnośląskie, Polska", kind: "city", parent: "PL-DS", users: 560_000, areaKm2: 293 },
  { id: "PL-POZ", label: "Poznań", hint: "Miasto · wielkopolskie, Polska", kind: "city", parent: "PL-WP", users: 440_000, areaKm2: 262 },
  { id: "PL-GDA", label: "Gdańsk", hint: "Miasto · pomorskie, Polska", kind: "city", parent: "PL-PM", users: 400_000, areaKm2: 262 },
  { id: "PL-LDZ", label: "Łódź", hint: "Miasto · łódzkie, Polska", kind: "city", parent: "PL-LD", users: 520_000, areaKm2: 293 },
  { id: "PL-KAT", label: "Katowice", hint: "Miasto · śląskie, Polska", kind: "city", parent: "PL-SL", users: 230_000, areaKm2: 165 },
];

/**
 * Adresy firm ze scenariuszy: pinezka z promieniem (jak „Upuść pinezkę” w Meta i lokalizacja z promieniem w Google).
 * Gęstość jak w mieście, w którym leżą; bez promienia liczymy 1 km.
 */
const ADDRESSES: { city: string; street: string }[] = [
  { city: "PL-WRO", street: "ul. Ruska 12" },
  { city: "PL-WRO", street: "ul. Ruska 46" },
  { city: "PL-KRK", street: "ul. Józefińska 8" },
  { city: "PL-POZ", street: "ul. Półwiejska 20" },
  { city: "PL-LDZ", street: "ul. Piotrkowska 140" },
  { city: "PL-KAT", street: "ul. Mariacka 9" },
  { city: "PL-GDA", street: "ul. Grunwaldzka 60" },
];
// Id krótkie (schemat kampanii: do 20 znaków), stałe: miasto + numer na liście. Nowe adresy dopisuj na końcu.
ADDRESSES.forEach((a, i) => {
  const city = GEOS.find((g) => g.id === a.city)!;
  GEOS.push({ id: `${a.city}@${i + 1}`, label: `${a.street}, ${city.label}`, hint: `Adres · ${city.label}`, kind: "address", parent: a.city, users: 0 });
});

/** Promień pinezki bez wybranej wartości (km). */
export const DEFAULT_PIN_KM = 1;
/** Poza granicą miasta (okolice) gęstość użytkowników to ok. 1/5 gęstości miasta. */
const SUBURB_DENSITY = 0.2;

const BY_ID = new Map(GEOS.map((g) => [g.id, g]));

export function geoOf(id: string): Geo | undefined {
  return BY_ID.get(id);
}

/** Czy lokalizacja `inner` leży w `outer` (lub to ta sama). */
export function within(inner: string, outer: string): boolean {
  for (let g = BY_ID.get(inner); g; g = g.parent ? BY_ID.get(g.parent) : undefined) {
    if (g.id === outer) return true;
  }
  return false;
}

/** Użytkownicy w lokalizacji z promieniem (miasto + km: gęstość × πr², nie więcej niż całe miasto). */
export function usersIn(t: { id: string; radiusKm?: number }): number {
  const g = BY_ID.get(t.id);
  if (!g) return 0;
  if (g.kind === "address") {
    const city = g.parent ? BY_ID.get(g.parent) : undefined;
    return city ? radiusUsers(city, t.radiusKm ?? DEFAULT_PIN_KM) : 0;
  }
  if (g.kind === "city" && t.radiusKm && g.areaKm2) return radiusUsers(g, t.radiusKm);
  return g.users;
}

/**
 * Użytkownicy w kole o promieniu r wokół punktu w mieście: w granicach miasta gęstość miasta, a gdy koło jest
 * większe od miasta, dochodzą okolice z mniejszą gęstością (Poznań +15 km to więcej ludzi niż sam Poznań).
 */
function radiusUsers(city: Geo, r: number): number {
  if (!city.areaKm2) return city.users;
  const density = city.users / city.areaKm2;
  const disc = Math.PI * r * r;
  if (disc <= city.areaKm2) return Math.round(density * disc);
  return Math.round(city.users + (disc - city.areaKm2) * density * SUBURB_DENSITY);
}

/** Czy przy tej lokalizacji wybiera się promień (miasto albo adres). */
export const hasRadius = (id: string) => {
  const k = BY_ID.get(id)?.kind;
  return k === "city" || k === "address";
};

/** Wspólna część dwóch lokalizacji w użytkownikach (hierarchia: świat ⊃ kraj ⊃ województwo ⊃ miasto ⊃ promień). */
export function overlapUsers(a: { id: string; radiusKm?: number }, b: { id: string; radiusKm?: number }): number {
  // Węższa lokalizacja w szerszej: liczymy węższą, ale nie więcej niż szersza (pinezka z dużym promieniem w mieście).
  if (within(a.id, b.id)) return a.id === b.id || BY_ID.get(a.id)?.kind === "address" ? Math.min(usersIn(a), usersIn(b)) : usersIn(a);
  if (within(b.id, a.id)) return BY_ID.get(b.id)?.kind === "address" ? Math.min(usersIn(a), usersIn(b)) : usersIn(b);
  return 0;
}

/** Przedziały wieku i ich udział wśród użytkowników 13+. */
export const AGE_BANDS: { min: number; max: number; share: number }[] = [
  { min: 13, max: 17, share: 0.05 },
  { min: 18, max: 24, share: 0.12 },
  { min: 25, max: 34, share: 0.21 },
  { min: 35, max: 44, share: 0.22 },
  { min: 45, max: 54, share: 0.17 },
  { min: 55, max: 64, share: 0.12 },
  { min: 65, max: 120, share: 0.11 },
];

/** Udział użytkowników w wieku [min, max] (65 = „65+”). Przedziały liczone proporcjonalnie do lat. */
export function ageShare(min: number, max: number): number {
  const hi = max >= 65 ? 120 : max;
  let sum = 0;
  for (const b of AGE_BANDS) {
    const lo = Math.max(min, b.min);
    const up = Math.min(hi, b.max);
    if (up >= lo) sum += (b.share * (up - lo + 1)) / (b.max - b.min + 1);
  }
  return Math.min(1, sum);
}

export function genderShare(g: "all" | "male" | "female"): number {
  return g === "all" ? 1 : g === "female" ? 0.52 : 0.48;
}

export type Interest = {
  id: string;
  label: string;
  path: string;
  share: number;
  /** Tylko na tej platformie (np. zachowania TikToka: interakcje z filmami i twórcami, zainteresowania Reddita). */
  only?: "tiktok" | "reddit";
};

/** Szczegółowe opcje targetowania (udział użytkowników z tym zainteresowaniem). */
export const INTERESTS: Interest[] = [
  { id: "cycling", label: "Kolarstwo", path: "Zainteresowania › Sport i rekreacja", share: 0.1 },
  { id: "mtb", label: "Kolarstwo górskie", path: "Zainteresowania › Sport i rekreacja", share: 0.035 },
  { id: "bike-touring", label: "Turystyka rowerowa", path: "Zainteresowania › Podróże", share: 0.04 },
  { id: "outdoor", label: "Rekreacja na świeżym powietrzu", path: "Zainteresowania › Sport i rekreacja", share: 0.22 },
  { id: "fitness", label: "Fitness i wellness", path: "Zainteresowania › Fitness i wellness", share: 0.25 },
  { id: "sport", label: "Sport", path: "Zainteresowania › Sport i rekreacja", share: 0.4 },
  { id: "coffee", label: "Kawa", path: "Zainteresowania › Jedzenie i napoje", share: 0.3 },
  { id: "cafes", label: "Kawiarnie", path: "Zainteresowania › Jedzenie i napoje", share: 0.14 },
  { id: "breakfast", label: "Śniadanie", path: "Zainteresowania › Jedzenie i napoje", share: 0.12 },
  { id: "flowers", label: "Kwiaty", path: "Zainteresowania › Dom i ogród", share: 0.12 },
  { id: "gardening", label: "Ogrodnictwo", path: "Zainteresowania › Dom i ogród", share: 0.15 },
  { id: "weddings", label: "Śluby", path: "Zainteresowania › Rodzina i związki", share: 0.07 },
  { id: "gifts", label: "Prezenty", path: "Zainteresowania › Zakupy i moda", share: 0.24 },
  { id: "online-shopping", label: "Zakupy online", path: "Zachowania › Aktywność zakupowa", share: 0.45 },
  { id: "parents", label: "Rodzice", path: "Dane demograficzne › Rodzice", share: 0.2 },
  { id: "students", label: "Studenci", path: "Dane demograficzne › Wykształcenie", share: 0.07 },
  { id: "fashion", label: "Moda", path: "Zainteresowania › Zakupy i moda", share: 0.33 },
  { id: "tech", label: "Technologia", path: "Zainteresowania › Technologia", share: 0.3 },
  { id: "travel", label: "Podróże", path: "Zainteresowania › Podróże", share: 0.38 },
  { id: "job-search", label: "Poszukiwanie pracy", path: "Zainteresowania › Biznes i branże", share: 0.08 },
  { id: "sneakers", label: "Sneakersy", path: "Zainteresowania › Moda i akcesoria", share: 0.03 },
  { id: "streetwear", label: "Streetwear", path: "Zainteresowania › Moda i akcesoria", share: 0.08 },
  { id: "phone-accessories", label: "Akcesoria do telefonów", path: "Zainteresowania › Technologia", share: 0.09 },
  { id: "gaming", label: "Gry", path: "Zainteresowania › Gry", share: 0.3 },
  { id: "music", label: "Muzyka", path: "Zainteresowania › Muzyka", share: 0.5 },
  { id: "pets", label: "Zwierzęta domowe", path: "Zainteresowania › Hobby i zajęcia", share: 0.28 },
  { id: "dogs", label: "Psy", path: "Zainteresowania › Hobby i zajęcia › Zwierzęta domowe", share: 0.16 },
  { id: "home-decor", label: "Wystrój wnętrz", path: "Zainteresowania › Dom i ogród", share: 0.22 },
  { id: "board-games", label: "Gry planszowe", path: "Zainteresowania › Hobby i zajęcia", share: 0.05 },
  { id: "entertainment", label: "Wyjścia i rozrywka", path: "Zainteresowania › Rozrywka", share: 0.35 },
  { id: "video-tech", label: "Technologia", path: "Zachowania › Interakcje z filmami (15 dni)", share: 0.12, only: "tiktok" },
  { id: "video-fashion", label: "Moda", path: "Zachowania › Interakcje z filmami (15 dni)", share: 0.15, only: "tiktok" },
  { id: "creator-unboxing", label: "Unboxing i recenzje", path: "Zachowania › Interakcje z twórcami (30 dni)", share: 0.06, only: "tiktok" },
  { id: "video-home", label: "Dom i wnętrza", path: "Zachowania › Interakcje z filmami (15 dni)", share: 0.1, only: "tiktok" },
  { id: "video-entertainment", label: "Rozrywka", path: "Zachowania › Interakcje z filmami (15 dni)", share: 0.25, only: "tiktok" },
  // Reddit: kategorie zainteresowań po angielsku, jak w Ads Manager (Reddit nie ma polskiego panelu). Udział wśród użytkowników Reddita.
  { id: "rd-tech", label: "Technology & Computing", path: "Interests", share: 0.32, only: "reddit" },
  { id: "rd-pc", label: "Computer Hardware", path: "Interests › Technology & Computing", share: 0.1, only: "reddit" },
  { id: "rd-gaming", label: "Gaming", path: "Interests", share: 0.38, only: "reddit" },
  { id: "rd-tabletop", label: "Tabletop & Board Games", path: "Interests › Gaming", share: 0.05, only: "reddit" },
  { id: "rd-diy", label: "DIY & Crafts", path: "Interests › Hobbies", share: 0.08, only: "reddit" },
  { id: "rd-maker", label: "3D Printing & Making", path: "Interests › Technology & Computing", share: 0.03, only: "reddit" },
  { id: "rd-shopping", label: "Shopping", path: "Interests", share: 0.3, only: "reddit" },
  { id: "rd-humor", label: "Humor & Memes", path: "Interests › Entertainment", share: 0.45, only: "reddit" },
  { id: "rd-sports", label: "Sports", path: "Interests", share: 0.28, only: "reddit" },
  { id: "rd-music", label: "Music", path: "Interests › Entertainment", share: 0.3, only: "reddit" },
];

const INTEREST_BY_ID = new Map(INTERESTS.map((i) => [i.id, i]));

export function interestOf(id: string): Interest | undefined {
  return INTEREST_BY_ID.get(id);
}

/** Udział osób z co najmniej jednym z zainteresowań (OR, zakładamy niezależność). Puste = 1. */
export function interestShare(ids: string[]): number {
  const known = ids.map((id) => INTEREST_BY_ID.get(id)?.share).filter((s): s is number => s !== undefined);
  if (known.length === 0) return 1;
  return 1 - known.reduce((acc, s) => acc * (1 - s), 1);
}

/** Języki odbiorców (TikTok „Języki”): udział użytkowników w Polsce, którzy mają ustawiony dany język. */
export const LANGUAGES: { id: string; label: string; share: number }[] = [
  { id: "pl", label: "polski", share: 1 },
  { id: "en", label: "angielski", share: 0.08 },
  { id: "uk", label: "ukraiński", share: 0.05 },
  { id: "de", label: "niemiecki", share: 0.01 },
];

/** Udział grupy po zawężeniu językami (brak wyboru = wszystkie języki). */
export function languageShare(languages: string[] | undefined): number {
  if (!languages?.length) return 1;
  return Math.min(1, languages.reduce((sum, id) => sum + (LANGUAGES.find((l) => l.id === id)?.share ?? 0), 0));
}
