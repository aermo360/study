/**
 * Klocki do sprawdzeń w scenariuszach: strony w przebiegu, trafienia na stronie, kanał GA4 z UTM.
 */
import { gtx, type Lang } from "./i18n";
import type { DlValue, GtmEvent, Hit, Platform, Run, UtmLink } from "./model";

export type PageLoad = { index: number; url: string; path: string; consentAtLoad: Record<string, string>; events: GtmEvent[] };

/** Strony wczytane w przebiegu (po zdarzeniu „Kontener wczytany”). */
export function pages(run: Run): PageLoad[] {
  const out: PageLoad[] = [];
  for (const e of run.events) {
    if (e.event === "gtm.js") out.push({ index: e.pageIndex, url: e.url, path: new URL(e.url).pathname, consentAtLoad: e.consent, events: [] });
  }
  for (const p of out) p.events = run.events.filter((e) => e.pageIndex === p.index);
  return out;
}

/** Trafienia z przeglądarki (bez serwera sklepu). */
export function browserHits(run: Run, platform: Platform, event?: string | RegExp): Hit[] {
  return run.hits.filter((h) => !h.server && h.platform === platform && (event === undefined || (typeof event === "string" ? h.event === event : event.test(h.event))));
}

export function onPage(hits: Hit[], p: PageLoad): Hit[] {
  return hits.filter((h) => h.pageIndex === p.index);
}

/** Zdarzenia warstwy danych o danej nazwie (np. add_to_cart) w przebiegu. */
export function dlEvents(run: Run, name: string): GtmEvent[] {
  return run.events.filter((e) => e.event === name);
}

export function num(v: DlValue | undefined): number {
  if (typeof v === "number") return v;
  if (typeof v === "string") {
    const n = Number(v.replace(",", "."));
    return Number.isFinite(n) ? n : NaN;
  }
  return NaN;
}

/** Wartość zamówienia i identyfikator z wypchnięcia purchase na stronie. */
export function purchaseOn(run: Run, p: PageLoad): { value: number; id: string; currency: string; items: number } | null {
  const e = run.events.find((x) => x.pageIndex === p.index && x.event === "purchase");
  const ec = e?.push.ecommerce as Record<string, DlValue> | undefined;
  if (!ec) return null;
  return { value: num(ec.value), id: String(ec.transaction_id), currency: String(ec.currency), items: Array.isArray(ec.items) ? ec.items.length : 0 };
}

export function productPrice(run: Run, p: PageLoad): number | null {
  const e = run.events.find((x) => x.pageIndex === p.index && x.event === "view_item");
  const ec = e?.push.ecommerce as Record<string, DlValue> | undefined;
  return ec ? num(ec.value) : null;
}

/** Ułamek spełnionych warunków (do ocen częściowych). */
export function share(list: boolean[]): number {
  if (!list.length) return 0;
  return list.filter(Boolean).length / list.length;
}

/** Ile trafień z listy wypadło na stronie z daną ścieżką. */
export function countWhere(hits: Hit[], run: Run, pred: (p: PageLoad) => boolean): number {
  const ps = pages(run);
  return hits.filter((h) => {
    const p = ps.find((x) => x.index === h.pageIndex);
    return p ? pred(p) : false;
  }).length;
}

/* ------------------------------------------------------------------ UTM i kanały GA4 */

const SOCIAL = [
  "instagram",
  "instagram.com",
  "l.instagram.com",
  "ig",
  "facebook",
  "facebook.com",
  "m.facebook.com",
  "l.facebook.com",
  "fb",
  "tiktok",
  "tiktok.com",
  "pinterest",
  "pinterest.com",
  "pl.pinterest.com",
  "linkedin",
  "linkedin.com",
  "lnkd.in",
  "youtube",
  "youtube.com",
  "twitter",
  "twitter.com",
  "x",
  "x.com",
  "t.co",
  "reddit",
  "reddit.com",
  "snapchat",
  "threads",
  "threads.net",
];
const SEARCH = ["google", "bing", "duckduckgo", "yahoo", "ecosia", "yandex", "baidu", "google.com", "google.pl", "bing.com"];
const EMAIL = ["email", "e-mail", "e_mail", "e mail"];

/**
 * Kanał wg domyślnego grupowania GA4, w kolejności reguł z pomocy GA4 (2026), w wersji uproszczonej:
 * bez list zakupowych i wideo; YouTube liczymy jako social.
 */
export function channelGroup(source: string, medium: string): string {
  const s = source.trim().toLowerCase();
  const m = medium.trim().toLowerCase();
  if ((!s || s === "(direct)") && (!m || m === "(none)" || m === "(not set)")) return "Direct";
  const social = SOCIAL.includes(s);
  const search = SEARCH.includes(s);
  const paid = /^(.*cp.*|ppc|retargeting|paid.*)$/.test(m);
  if (search && paid) return "Paid Search";
  if (social && paid) return "Paid Social";
  if (["display", "banner", "expandable", "interstitial", "cpm"].includes(m)) return "Display";
  if (paid) return "Paid Other";
  if (social || ["social", "social-network", "social-media", "sm", "social network", "social media"].includes(m)) return "Organic Social";
  if (search || m === "organic") return "Organic Search";
  if (["referral", "app", "link"].includes(m)) return "Referral";
  if (EMAIL.includes(s) || EMAIL.includes(m)) return "Email";
  if (m === "affiliate") return "Affiliates";
  return "Unassigned";
}

export const CHANNEL_LABELS: Record<string, string> = {
  Direct: "Bezpośrednie (Direct)",
  Email: "E-mail (Email)",
  "Paid Social": "Płatne social media (Paid Social)",
  "Organic Social": "Bezpłatne social media (Organic Social)",
  "Paid Search": "Płatne wyszukiwanie (Paid Search)",
  "Organic Search": "Bezpłatne wyszukiwanie (Organic Search)",
  Display: "Display",
  "Paid Other": "Inne płatne (Paid Other)",
  Affiliates: "Afilianci (Affiliates)",
  Referral: "Witryny odsyłające (Referral)",
  Unassigned: "Nieprzypisane (Unassigned)",
};

/** Pełny adres z parametrami UTM (jak w Campaign URL Builder). */
export function buildUtmUrl(l: UtmLink): string {
  const base = l.url.trim();
  if (!base) return "";
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(base) ? base : `https://${base}`);
  } catch {
    return "";
  }
  const set = (k: string, v: string) => {
    if (v.trim()) u.searchParams.set(k, v.trim());
  };
  set("utm_source", l.source);
  set("utm_medium", l.medium);
  set("utm_campaign", l.campaign);
  set("utm_content", l.content);
  set("utm_term", l.term);
  return u.toString();
}

/** Źródło i medium sesji z adresu wejścia (UTM, gclid, odsyłacz). `lang` tylko dla opisu kampanii z gclid. */
export function sessionSource(url: string, referrer: string, lang: Lang = "pl"): { source: string; medium: string; campaign: string } {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return { source: "(direct)", medium: "(none)", campaign: "(direct)" };
  }
  const q = u.searchParams;
  if (q.get("utm_source") || q.get("utm_medium")) return { source: q.get("utm_source") ?? "(not set)", medium: q.get("utm_medium") ?? "(not set)", campaign: q.get("utm_campaign") ?? "(not set)" };
  if (q.get("gclid")) return { source: "google", medium: "cpc", campaign: gtx(lang, "(automatyczne tagowanie)") };
  if (referrer) {
    try {
      const r = new URL(referrer);
      if (r.hostname !== u.hostname) return { source: r.hostname.replace(/^www\./, ""), medium: "referral", campaign: "(referral)" };
    } catch {
      /* pusty odsyłacz */
    }
  }
  return { source: "(direct)", medium: "(none)", campaign: "(direct)" };
}

export function isCleanUtm(v: string): boolean {
  return v.trim() !== "" && v === v.toLowerCase() && !/\s/.test(v) && !/[ąćęłńóśźż]/.test(v);
}
