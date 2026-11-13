/** Konstruktory do scenariuszy Google Ads: kampania w sieci wyszukiwania, grupa reklam ze słowami, reklama RSA. */
import type { Ad, AdSet, Campaign, GoogleSettings } from "../model";
import { defaultGoogleSettings, emptyAdGroup } from "../platforms/google";
import type { Scenario } from "../scenario-types";

/** Nagłówki: tekst albo [tekst, pozycja przypięcia]. */
type Line = string | [string, number];

const line = (l: Line) => (typeof l === "string" ? { text: l, pin: null } : { text: l[0], pin: l[1] });

export function rsaAd(p: { id: string; name?: string; url: string; headlines: Line[]; descriptions: Line[]; path1?: string; path2?: string; on?: boolean }): Ad {
  return {
    id: p.id,
    name: p.name ?? "Elastyczna reklama w wyszukiwarce",
    on: p.on ?? true,
    identity: "",
    format: "single",
    media: [],
    primaryText: "",
    headline: "",
    description: "",
    cta: "",
    url: p.url,
    urlParams: "",
    rsa: { headlines: p.headlines.map(line), descriptions: p.descriptions.map(line), path1: p.path1 ?? "", path2: p.path2 ?? "" },
  };
}

export function adGroup(p: { id: string; name: string; start: string; keywords: string[]; ads: Ad[]; bid?: number | null; on?: boolean }): AdSet {
  return { ...emptyAdGroup(p.id, p.start, p.ads[0], p.name), ads: p.ads, keywords: p.keywords, bidAmount: p.bid ?? null, on: p.on ?? true };
}

export function searchCampaign(p: { id: string; name: string; objective: string; budget: number; adSets: AdSet[]; google: Partial<GoogleSettings> & { start: string } }): Campaign {
  return {
    id: p.id,
    name: p.name,
    on: true,
    objective: p.objective,
    specialCategories: [],
    campaignBudget: true,
    budget: { kind: "daily", amount: p.budget },
    bidStrategy: p.google.focus ?? "conversions",
    adSets: p.adSets,
    google: { ...defaultGoogleSettings(p.google.start), ...p.google },
  };
}

/** Prawda o rynku dla usług lokalnych (pola z feedu, których wyszukiwarka nie używa, mają wartości obojętne). */
export function searchTruth(p: { geo: Scenario["truth"]["geo"]; cvr: number; objectives: string[] }): Scenario["truth"] {
  return { geo: p.geo, ageMin: 18, ageMax: 65, gender: "all", interests: [], cvr: p.cvr, objectives: p.objectives, goals: ["conversions"], ctas: [], special: [], bestCreatives: [] };
}
