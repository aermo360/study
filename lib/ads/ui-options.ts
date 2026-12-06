/**
 * Wartości do wyboru w interfejsie menedżerów (wspólne dla komponentów i testu „każde zadanie da się rozwiązać”).
 * Rozwiązanie wzorcowe scenariusza może używać tylko tego, co student jest w stanie kliknąć.
 */

/** Meta: promień wokół miasta albo adresu (km). */
export const META_RADII = [1, 2, 3, 5, 10, 15, 25, 40] as const;
/** Google: promień wokół miasta (0 = tylko miasto) i wokół adresu. */
export const GOOGLE_CITY_RADII = [0, 5, 10, 20, 40] as const;
export const GOOGLE_PIN_RADII = [1, 2, 3, 5, 10, 20] as const;
/** Reddit: rodzaje lokalizacji do wyboru (bez adresu i bez promienia). */
/** Reddit: kraj i region (w USA także DMA i kody pocztowe); bez miast, adresów i promienia. */
export const REDDIT_LOCATION_KINDS: readonly string[] = ["world", "country", "region"];
/** LinkedIn: kraj, region i miasto (obszar metropolitalny); bez adresów i promienia. */
export const LINKEDIN_LOCATION_KINDS: readonly string[] = ["country", "region", "city"];
