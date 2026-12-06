/**
 * Słownik symulatora i „Wojny agencji” złożony z plików per obszar. Każdy obszar ma osobny plik, żeby równoległe
 * prace (Meta, TikTok, Google, Reddit, treść scenariuszy, ocena) nie wchodziły sobie w drogę.
 * Format pliku: `export const UK: Record<string, string>` i `export const RU: Record<string, string>`.
 */
import * as agency from "./agency";
import * as common from "./common";
import * as content from "./content";
import * as google from "./google";
import * as grade from "./grade";
import * as linkedin from "./linkedin";
import * as meta from "./meta";
import * as reddit from "./reddit";
import * as tiktok from "./tiktok";

const AREAS = [agency, common, content, google, grade, linkedin, meta, reddit, tiktok];

export const AREA_NAMES = ["agency", "common", "content", "google", "grade", "linkedin", "meta", "reddit", "tiktok"] as const;

export const DICT: Record<"uk" | "ru", Record<string, string>> = {
  uk: Object.assign({}, ...AREAS.map((a) => a.UK)),
  ru: Object.assign({}, ...AREAS.map((a) => a.RU)),
};

/** Do testu: wpisy per obszar (wykrywanie duplikatów między plikami). */
export const BY_AREA = Object.fromEntries(AREAS.map((a, i) => [AREA_NAMES[i], a])) as Record<(typeof AREA_NAMES)[number], { UK: Record<string, string>; RU: Record<string, string> }>;
