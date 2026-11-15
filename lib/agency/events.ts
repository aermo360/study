/**
 * Wydarzenia rynkowe „Wojny agencji”: teksty i modyfikatory z katalogu symulatora (lib/ads/market-events.ts),
 * tu tylko ikona dla mapy i rzutnika.
 */
import { marketEvent } from "@/lib/ads/market-events";
import { tx, type Lang } from "@/lib/ads/i18n";

export type AgencyEvent = { id: string; icon: string; title: string; text: string; hint: string };

const ICONS: Record<string, string> = { "black-friday": "🛍️", "google-bidding-war": "⚔️", "moderation-raid": "🚨", "vertical-trend": "📱" };

export function agencyEvent(id: string | null, lang?: Lang): AgencyEvent | null {
  const e = id ? marketEvent(id) : undefined;
  return e ? { id: e.id, icon: ICONS[e.id] ?? "📣", title: tx(lang, e.title), text: tx(lang, e.description), hint: tx(lang, e.hint) } : null;
}
