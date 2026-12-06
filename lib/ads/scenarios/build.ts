/** Pomocnicze konstruktory do pisania scenariuszy (wzorcowe kampanie i zepsute konta). */
import type { Ad, AdSet, Audience, Campaign, MediaRef } from "../model";

export function lib(id: string): MediaRef {
  return { kind: "library", id };
}

export function ad(p: Partial<Ad> & Pick<Ad, "id" | "name" | "identity">): Ad {
  return { on: true, format: "single", media: [], primaryText: "", headline: "", description: "", cta: "learn_more", url: "", urlParams: "", ...p };
}

export function audience(p: Partial<Audience>): Audience {
  return { advantagePlus: false, locations: [{ id: "PL" }], ageMin: 18, ageMax: 65, gender: "all", interests: [], ...p };
}

export function adSet(p: Partial<AdSet> & Pick<AdSet, "id" | "name" | "start">): AdSet {
  return {
    on: true,
    conversionLocation: "website",
    performanceGoal: "conversions",
    pixel: true,
    event: "purchase",
    budget: null,
    bidAmount: null,
    end: null,
    audience: audience({}),
    placements: { advantage: true, selected: [] },
    ads: [],
    ...p,
  };
}

export function campaign(p: Partial<Campaign> & Pick<Campaign, "id" | "name">): Campaign {
  return { on: true, objective: "sales", specialCategories: [], campaignBudget: false, budget: null, bidStrategy: "highest_volume", adSets: [], ...p };
}

export const UTM = (campaignName: string) => `utm_source=facebook&utm_medium=paid_social&utm_campaign=${campaignName}`;

export const UTM_TT = (campaignName: string) => `utm_source=tiktok&utm_medium=paid_social&utm_campaign=${campaignName}`;

export const UTM_RD = (campaignName: string) => `utm_source=reddit&utm_medium=paid_social&utm_campaign=${campaignName}`;
export const UTM_LI = (campaignName: string) => `utm_source=linkedin&utm_medium=paid_social&utm_campaign=${campaignName}`;
