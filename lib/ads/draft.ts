/** Tworzenie i edycja szkicu kampanii (czyste funkcje, używane w edytorze i w scenariuszach). */
import type { Ad, AdSet, Campaign, Decision } from "./model";
import { objectiveOf, type PlatformDef } from "./platforms/types";

let counter = 0;

/** Krótkie id elementu kampanii (unikalne w obrębie szkicu). */
export function newId(prefix: string): string {
  counter = (counter + 1) % 1_000_000;
  return `${prefix}${Date.now().toString(36)}${counter.toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
}

export function emptyAd(id: string, identity: string, name = "Nowa reklama"): Ad {
  return { id, name, on: true, identity, format: "single", media: [], primaryText: "", headline: "", description: "", cta: "learn_more", url: "", urlParams: "" };
}

export function emptyAdSet(id: string, start: string, ad: Ad, name = "Nowy zestaw reklam"): AdSet {
  return {
    id,
    name,
    on: true,
    conversionLocation: "website",
    performanceGoal: "",
    pixel: false,
    event: "",
    budget: { kind: "daily", amount: 20 },
    bidAmount: null,
    start,
    end: null,
    audience: { advantagePlus: true, locations: [{ id: "PL" }], ageMin: 18, ageMax: 65, gender: "all", interests: [] },
    placements: { advantage: true, selected: [] },
    ads: [ad],
  };
}

export function emptyCampaign(id: string): Campaign {
  return { id, name: "", on: true, objective: null, specialCategories: [], campaignBudget: false, budget: null, bidStrategy: "highest_volume", adSets: [] };
}

/** Kampania po wybraniu celu w oknie „Utwórz”: domyślne lokalizacja konwersji i cel skuteczności. */
export function createWithObjective(p: PlatformDef, objective: string, today: string, identity: string, ids: { campaign: string; adSet: string; ad: string }): Campaign {
  const o = objectiveOf(p, objective);
  const location = o?.locations[0];
  const set = emptyAdSet(ids.adSet, today, emptyAd(ids.ad, identity, `Nowa reklama ${o?.label ?? ""}`.trim()), `Nowy zestaw reklam ${o?.label ?? ""}`.trim());
  set.conversionLocation = location?.id ?? "website";
  set.performanceGoal = location?.goals[0]?.id ?? "";
  set.pixel = !!location?.goals[0]?.needsPixel;
  return { ...emptyCampaign(ids.campaign), name: `Nowa kampania ${o?.label ?? ""}`.trim(), objective, adSets: [set] };
}

/** Zmiana celu: zestawy dostają domyślną lokalizację i cel skuteczności nowego celu, jeśli stare nie pasują. */
export function changeObjective(p: PlatformDef, c: Campaign, objective: string): Campaign {
  const o = objectiveOf(p, objective);
  if (!o) return c;
  return {
    ...c,
    objective,
    adSets: c.adSets.map((s) => {
      const loc = o.locations.find((l) => l.id === s.conversionLocation) ?? o.locations[0];
      const goal = loc.goals.find((g) => g.id === s.performanceGoal) ?? loc.goals[0];
      return { ...s, conversionLocation: loc.id, performanceGoal: goal.id };
    }),
  };
}

/** Kopia zestawu lub reklamy z nowymi id. */
export function duplicateAdSet(s: AdSet, newIdFn: (p: string) => string): AdSet {
  return { ...structuredClone(s), id: newIdFn("s"), name: copyName(s.name), ads: s.ads.map((a) => ({ ...structuredClone(a), id: newIdFn("a") })) };
}

export function duplicateAd(a: Ad, newIdFn: (p: string) => string): Ad {
  return { ...structuredClone(a), id: newIdFn("a"), name: copyName(a.name) };
}

/** Kampania po decyzjach do danego dnia (do pokazania aktualnych budżetów i statusów w rundach). */
export function applyAll(c: Campaign, decisions: Decision[], upToDay: number): Campaign {
  const out = structuredClone(c);
  for (const d of [...decisions].sort((a, b) => a.day - b.day)) {
    if (d.day > upToDay) continue;
    if (d.kind === "toggle") {
      if (out.id === d.target) out.on = d.on;
      for (const s of out.adSets) {
        if (s.id === d.target) s.on = d.on;
        for (const a of s.ads) if (a.id === d.target) a.on = d.on;
      }
    } else if (d.kind === "budget") {
      if (out.id === d.target && out.budget) out.budget = { ...out.budget, amount: d.amount };
      for (const s of out.adSets) if (s.id === d.target && s.budget) s.budget = { ...s.budget, amount: d.amount };
    } else if (d.kind === "swap") {
      for (const s of out.adSets) for (const a of s.ads) if (a.id === d.target) a.media = [{ kind: "library", id: d.mediaId }];
    } else if (d.kind === "negative") {
      if (out.id === d.target && out.google && !out.google.negatives.includes(d.text)) out.google.negatives = [...out.google.negatives, d.text];
    } else if (d.kind === "keyword") {
      for (const s of out.adSets) if (s.id === d.target && !(s.keywords ?? []).includes(d.text)) s.keywords = [...(s.keywords ?? []), d.text];
    } else {
      if (out.id === d.target && out.google) out.google.target = d.amount;
      for (const s of out.adSets) if (s.id === d.target) s.bidAmount = d.amount;
    }
  }
  return out;
}

/** Nazwa kopii mieści się w limicie schematu (200 znaków) nawet po wielokrotnym kopiowaniu. */
function copyName(name: string): string {
  const suffix = " — kopia";
  return name.slice(0, 200 - suffix.length) + suffix;
}
