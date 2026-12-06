/**
 * „Każde zadanie da się rozwiązać”: kampania startowa i wzorcowa każdego scenariusza (wszystkie warianty) przechodzą
 * przez schemat autozapisu, a wzorzec używa wyłącznie wartości, które student może wybrać w interfejsie platformy.
 */
import { describe, expect, it } from "vitest";
import { all } from "./scenarios/registry";
import { campaignSchema } from "./schema";
import { geoOf, interestOf } from "./geo";
import { platformOf } from "./platforms";
import { GOOGLE_CITY_RADII, GOOGLE_PIN_RADII, LINKEDIN_LOCATION_KINDS, META_RADII, REDDIT_LOCATION_KINDS } from "./ui-options";
import { LI_FORM_FIELDS, LI_FUNCTIONS, LI_INDUSTRIES, LI_MAX_FIELDS, LI_MAX_QUESTIONS, LI_SENIORITIES, LI_SIZES, LI_TITLES } from "./linkedin-audience";
import { COMMUNITIES, communityOf } from "./communities";
import { INTERESTS } from "./geo";
import type { Campaign, LocationTarget } from "./model";
import type { Scenario } from "./scenario-types";

function problems(s: Scenario, c: Campaign): string[] {
  const out: string[] = [];
  const p = platformOf(s.platform);
  const loc = (where: string, l: LocationTarget, radii: readonly number[] | null) => {
    const g = geoOf(l.id);
    if (!g) return out.push(`${where}: nieznana lokalizacja ${l.id}`);
    if (s.platform === "tiktok" && g.kind === "address") out.push(`${where}: TikTok nie ma adresów`);
    if (s.platform === "reddit" && !REDDIT_LOCATION_KINDS.includes(g.kind)) out.push(`${where}: Reddit nie ma lokalizacji typu ${g.kind}`);
    if (s.platform === "linkedin" && !LINKEDIN_LOCATION_KINDS.includes(g.kind)) out.push(`${where}: LinkedIn nie ma lokalizacji typu ${g.kind}`);
    if (l.radiusKm !== undefined) {
      if (!radii) out.push(`${where}: ${s.platform} nie ma promienia`);
      else if (!radii.includes(l.radiusKm)) out.push(`${where}: promienia ${l.radiusKm} km nie da się wybrać (${radii.join(", ")})`);
      if (g.kind !== "city" && g.kind !== "address") out.push(`${where}: promień przy ${g.kind}`);
    }
  };
  if (c.objective && !p.objectives.some((o) => o.id === c.objective)) out.push(`cel ${c.objective}`);
  if (!p.bidStrategies.some((b) => b.id === c.bidStrategy)) out.push(`strategia ${c.bidStrategy}`);
  for (const l of c.google?.locations ?? []) loc("google.locations", l, geoOf(l.id)?.kind === "address" ? GOOGLE_PIN_RADII : GOOGLE_CITY_RADII);
  const objective = p.objectives.find((o) => o.id === c.objective);
  for (const set of c.adSets) {
    const where = set.name;
    if (objective) {
      const location = objective.locations.find((l) => l.id === set.conversionLocation);
      if (!location) out.push(`${where}: lokalizacja konwersji ${set.conversionLocation}`);
      else if (!location.goals.some((g) => g.id === set.performanceGoal)) out.push(`${where}: cel skuteczności ${set.performanceGoal}`);
    }
    if (set.pixel && set.event && !p.events.some((e) => e.id === set.event)) out.push(`${where}: zdarzenie ${set.event}`);
    for (const l of set.audience.locations) loc(where, l, s.platform === "meta" ? META_RADII : s.platform === "google" ? GOOGLE_CITY_RADII : null);
    for (const i of set.audience.interests) {
      const def = interestOf(i);
      if (!def) out.push(`${where}: nieznane zainteresowanie ${i}`);
      else if (def.only && def.only !== s.platform) out.push(`${where}: zainteresowanie ${i} tylko na ${def.only}`);
      // Reddit ma własną listę zainteresowań (w interfejsie widać tylko pozycje z `only: "reddit"`).
      else if (s.platform === "reddit" && def.only !== "reddit") out.push(`${where}: zainteresowania ${i} nie ma na liście Reddita`);
    }
    for (const id of set.communities ?? []) if (s.platform !== "reddit" || !communityOf(id)) out.push(`${where}: społeczności ${id} nie da się wybrać`);
    if ((set.keywords?.length ?? 0) > 0 && s.platform !== "reddit" && s.platform !== "google") out.push(`${where}: słowa kluczowe tylko w Google i Reddicie`);
    // LinkedIn: atrybuty odbiorców tylko z list w formularzu; w innych platformach pola nie ma.
    if (set.linkedin && s.platform !== "linkedin") out.push(`${where}: atrybuty LinkedIn poza LinkedIn`);
    if (set.linkedin) {
      const li = set.linkedin;
      const lists: [string, string[], { id: string }[]][] = [["funkcja", li.functions, LI_FUNCTIONS], ["poziom", li.seniorities, LI_SENIORITIES], ["rozmiar", li.sizes, LI_SIZES], ["branża", li.industries, LI_INDUSTRIES], ["stanowisko", li.titles, LI_TITLES]];
      for (const [name, ids, list] of lists) for (const id of ids) if (!list.some((x) => x.id === id)) out.push(`${where}: ${name} ${id} nie da się wybrać`);
    }
    for (const pl of set.placements.selected) if (!p.placements.some((x) => x.id === pl)) out.push(`${where}: umiejscowienie ${pl}`);
    for (const ad of set.ads) {
      if (ad.cta && !p.ctas.some((x) => x.id === ad.cta)) out.push(`${ad.name}: CTA ${ad.cta}`);
      if ((ad.format === "text" || ad.body !== undefined || ad.allowComments !== undefined) && s.platform !== "reddit") out.push(`${ad.name}: post tekstowy i komentarze tylko na Reddicie`);
      for (const m of ad.media) if (m.kind === "library" && !s.creatives.includes(m.id)) out.push(`${ad.name}: kreacji ${m.id} nie ma w bibliotece klienta`);
      if (ad.leadForm) {
        if (s.platform !== "linkedin") out.push(`${ad.name}: formularz LinkedIn poza LinkedIn`);
        for (const f of ad.leadForm.fields) if (!LI_FORM_FIELDS.some((x) => x.id === f)) out.push(`${ad.name}: pola ${f} nie ma w formularzu`);
        if (ad.leadForm.questions.length > LI_MAX_QUESTIONS || ad.leadForm.fields.length + ad.leadForm.questions.length > LI_MAX_FIELDS) out.push(`${ad.name}: za dużo pól formularza`);
      }
    }
  }
  return out;
}

describe("każde zadanie da się rozwiązać w interfejsie", () => {
  for (const s of all().filter((x) => x.ready)) {
    it(`${s.id} (${s.client.name ?? ""} ${s.brief.facts.find((f) => /Budżet|Gdzie|Rynek/.test(f.label))?.value ?? ""})`, () => {
      expect(campaignSchema.safeParse(s.start).success, "start przechodzi przez autozapis").toBe(true);
      const ref = campaignSchema.safeParse(s.reference);
      expect(ref.success ? [] : ref.error.issues.map((i) => i.path.join(".") + ": " + i.message), "wzorzec przechodzi przez autozapis").toEqual([]);
      if (s.kind !== "rounds") expect(problems(s, s.reference)).toEqual([]);
    });
  }
});

describe("listy opcji Reddita", () => {
  it("zainteresowania mają unikalne id, a każda społeczność przechodzi przez schemat i ma użytkowników w Polsce nie więcej niż członków", () => {
    const ids = INTERESTS.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(INTERESTS.filter((i) => i.only === "reddit").length).toBeGreaterThan(5);
    for (const c of COMMUNITIES) {
      expect(/^r\/[A-Za-z0-9_]{2,21}$/.test(c.id), c.id).toBe(true);
      expect(c.pl, c.id).toBeLessThanOrEqual(c.members);
      expect(communityOf(c.id.toLowerCase()), c.id).toBe(c);
    }
  });
});
