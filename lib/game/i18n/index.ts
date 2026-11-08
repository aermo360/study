/**
 * Języki gry. Polski jest językiem źródłowym: teksty w kodzie są po polsku, a tłumaczenia to słowniki
 * „polski tekst → przekład” (interfejs) i nakładki na treść (zadania, mapy) w paczkach, które je mają.
 * Brak przekładu = polski tekst, więc nic nie znika, najwyżej zostaje po polsku.
 */
export const LANGS = ["pl", "uk", "ru"] as const;
export type Lang = (typeof LANGS)[number];

/** Etykieta w przełączniku i pełna nazwa (w swoim języku). Bez flag: język to nie państwo. */
export const LANG_INFO: Record<Lang, { label: string; name: string; html: string }> = {
  pl: { label: "PL", name: "Polski", html: "pl" },
  uk: { label: "UA", name: "Українська", html: "uk" },
  ru: { label: "RU", name: "Русский", html: "ru" },
};

export function isLang(x: unknown): x is Lang {
  return typeof x === "string" && (LANGS as readonly string[]).includes(x);
}

/** Język przeglądarki → domyślny język gry (uk/ru, inaczej polski). */
export function langFromNavigator(langs: readonly string[]): Lang {
  for (const l of langs) {
    const code = l.toLowerCase().slice(0, 2);
    if (code === "uk" || code === "ru" || code === "pl") return code;
  }
  return "pl";
}

export type Vars = Record<string, string | number>;

/** Podstawia `{nazwa}` wartościami. Nieznane zmienne zostają, żeby błąd było widać. */
export function fill(text: string, vars?: Vars): string {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}
