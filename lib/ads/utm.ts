/** Parametry UTM reklamy: z pola „Parametry adresu URL” i z samego adresu. Puste wartości się nie liczą. */
import type { PlatformId } from "./model";

const NEEDED = ["utm_source", "utm_medium", "utm_campaign"] as const;

/** Nazwy źródła, które jednoznacznie wskazują inną platformę niż ta, na której leci reklama. */
const SOURCES: Record<PlatformId, RegExp> = {
  meta: /^(facebook|fb|instagram|ig|meta)\b/i,
  tiktok: /^(tiktok|tt)\b/i,
  google: /^(google|adwords|gads)\b/i,
  reddit: /^reddit\b/i,
  linkedin: /^(linkedin|li)\b/i,
};

/** Surowe wartości utm_* (makra platform, np. {{campaign.name}} albo __CAMPAIGN_NAME__, zostają bez zmian). */
export function utmOf(url: string, params: string): Map<string, string> {
  const out = new Map<string, string>();
  const query = url.split("#")[0].split("?").slice(1).join("&");
  for (const part of `${query}&${params.replace(/^[?&]/, "")}`.split("&")) {
    const i = part.indexOf("=");
    const key = (i < 0 ? part : part.slice(0, i)).trim().toLowerCase();
    const value = i < 0 ? "" : part.slice(i + 1).trim();
    if (key.startsWith("utm_") && value) out.set(key, value);
  }
  return out;
}

export const hasAnyUtm = (url: string, params: string): boolean => utmOf(url, params).size > 0;

export const hasFullUtm = (url: string, params: string): boolean => {
  const u = utmOf(url, params);
  return NEEDED.every((k) => u.has(k));
};

/** Źródło skopiowane z innej platformy (np. utm_source=facebook na TikToku): raport przypisze ruch nie temu kanałowi. */
export function foreignSource(url: string, params: string, platform: PlatformId): string | null {
  const s = utmOf(url, params).get("utm_source");
  if (!s || SOURCES[platform].test(s)) return null;
  return (Object.keys(SOURCES) as PlatformId[]).some((p) => p !== platform && SOURCES[p].test(s)) ? s : null;
}
