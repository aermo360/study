import type { Lang } from "./i18n";
/**
 * Ocena kampanii. Liczona WYŁĄCZNIE z konfiguracji (nie z wyników symulacji), żeby nie było w niej losowości:
 * dobra kampania dostaje punkty, nawet jeśli w symulacji miała „pecha”.
 */
import { estimateAudience } from "./estimate";
import { plural } from "./format";
import { ageShare, overlapUsers, usersIn } from "./geo";
import { daypartFactor } from "./factors";
import { GOOGLE_CHECKS } from "./grade-google";
import type { Aspect, Campaign, Grade, GradeItem, MediaRef, PlatformId, SlideRef } from "./model";
import { allAds, isLive, scheduleDays } from "./model";
import { reviewAd } from "./policy";
import { goalOf, type PlatformDef } from "./platforms/types";
import type { Scenario } from "./scenario-types";
import type { CreativeTraits } from "./simulate";

export type GradeCtx = {
  platform: PlatformDef;
  scenario: Scenario;
  traits: (m: MediaRef) => CreativeTraits;
  aspectOf: (m: MediaRef) => Aspect;
  /** Zaostrzona weryfikacja tekstów (zdarzenie rynkowe „nalot moderacji”); jedyny element rynku, który wpływa na ocenę. */
  strictPolicy?: boolean;
  /** Język tekstów oceny (lib/ads/i18n; brak = polski). Punkty od języka nie zależą. */
  lang?: Lang;
};

const S = {
  structure: { deck: "sma-cw-1", slide: 14 },
  objective: { deck: "sma-cw-1", slide: 15 },
  audience: { deck: "sma-cw-1", slide: 19 },
  creative: { deck: "sma-cw-1", slide: 20 },
  budget: { deck: "sma-cw-1", slide: 26 },
  policy: { deck: "sma-cw-1", slide: 28 },
  pixel: { deck: "paid-ads", slide: 31 },
  utm: { deck: "paid-ads", slide: 32 },
} satisfies Record<string, SlideRef>;

export const SLIDES = S;

export type Check = {
  id: string;
  /** Etykieta albo funkcja platformy (różne nazwy poziomów: zestaw reklam / grupa reklam). */
  label: string | ((p: PlatformDef) => string);
  max: number;
  slide?: SlideRef;
  /** Tylko na tych platformach (brak = wszystkie). */
  only?: PlatformId[];
  run: (c: Campaign, ctx: GradeCtx) => { score: number; why: string; fix?: string } | null;
};

const share = (n: number, d: number) => (d === 0 ? 1 : n / d);

/** Dzienny budżet kampanii (suma zestawów albo budżet kampanii), budżet całkowity dzielony przez dni. */
export function totalDaily(c: Campaign): number {
  const daily = (b: Campaign["budget"], start: string, end: string | null) => {
    if (!b) return 0;
    if (b.kind === "daily") return b.amount;
    const days = scheduleDays(start, end);
    return days ? b.amount / days : 0;
  };
  if (c.campaignBudget) {
    const start = c.adSets.map((s) => s.start).sort()[0] ?? "";
    const ends = c.adSets.map((s) => s.end);
    const end = ends.every(Boolean) ? (ends as string[]).sort().at(-1)! : null;
    return daily(c.budget, start, end);
  }
  return c.adSets.filter((s) => s.on).reduce((sum, s) => sum + daily(s.budget, s.start, s.end), 0);
}

/**
 * Ile kampania wyda w okresie z briefu: budżet całkowity liczy się w całości, dzienny razy liczba dni emisji
 * (bez daty końca: do końca briefu). Do oceny briefów z budżetem całkowitym, gdzie liczy się suma, a nie stawka dzienna.
 */
export function totalInBrief(c: Campaign, s: Scenario): number {
  const days = (start: string, end: string | null) => scheduleDays(start < s.brief.start ? s.brief.start : start, end ?? s.brief.end) ?? 0;
  const amount = (b: Campaign["budget"], start: string, end: string | null) => (!b ? 0 : b.kind === "lifetime" ? b.amount : b.amount * Math.max(0, days(start, end)));
  if (c.campaignBudget) {
    const start = c.adSets.map((x) => x.start).sort()[0] ?? s.brief.start;
    const ends = c.adSets.map((x) => x.end);
    const end = ends.every(Boolean) ? (ends as string[]).sort().at(-1)! : null;
    return amount(c.budget, start, end);
  }
  return c.adSets.filter((x) => x.on).reduce((sum, x) => sum + amount(x.budget, x.start, x.end), 0);
}

/** Nazwy celów skuteczności/optymalizacji, które pasują do briefu (w ramach wybranego celu kampanii, jeśli to możliwe). */
function wantedGoals(p: PlatformDef, c: Campaign, goals: string[]): string {
  const all = p.objectives.flatMap((o) => o.locations.flatMap((l) => l.goals.map((g) => ({ o: o.id, g }))));
  const pick = all.filter((x) => goals.includes(x.g.id));
  const inObjective = pick.filter((x) => x.o === c.objective);
  const labels = [...new Set((inObjective.length ? inObjective : pick).map((x) => `„${x.g.label}”`))];
  return labels.join(" albo ") || "pod to, co klient mierzy";
}

/** Zestaw reklam (Meta) albo grupa reklam (TikTok, Google) w odmianie po liczebniku. */
function setNoun(p: PlatformDef): { one: string; few: string; many: string; none: string } {
  return p.id === "meta" ? { one: "zestaw reklam", few: "zestawy reklam", many: "zestawów reklam", none: "żaden" } : { one: "grupa reklam", few: "grupy reklam", many: "grup reklam", none: "żadna" };
}

function briefDaily(s: Scenario): number {
  const b = s.brief.budget;
  if (b.kind === "daily") return b.amount;
  return b.amount / (scheduleDays(s.brief.start, s.brief.end) ?? 1);
}

const CHECKS: Check[] = [
  {
    id: "objective",
    label: "Cel kampanii pasuje do celu biznesowego",
    max: 15,
    slide: S.objective,
    run: (c, { scenario, platform }) => {
      const ok = !!c.objective && scenario.truth.objectives.includes(c.objective);
      const chosen = platform.objectives.find((o) => o.id === c.objective)?.label ?? "brak";
      const wanted = scenario.truth.objectives.map((id) => platform.objectives.find((o) => o.id === id)?.label ?? id).join(" albo ");
      return ok
        ? { score: 1, why: `„${chosen}” to instrukcja dla systemu zgodna z tym, czego chce klient.` }
        : { score: 0, why: `Wybrany cel „${chosen}” każe systemowi szukać innych ludzi niż ci, na których zarabia klient. System przyprowadza dokładnie to, o co go poprosisz.`, fix: `Wybierz cel: ${wanted}.` };
    },
  },
  {
    id: "goal",
    label: (p) => (p.id === "tiktok" ? "Cel optymalizacji w grupach reklam" : "Cel skuteczności w zestawach reklam"),
    max: 10,
    slide: S.objective,
    run: (c, { scenario, platform }) => {
      const sets = c.adSets.filter((s) => s.on);
      const good = sets.filter((s) => scenario.truth.goals.includes(s.performanceGoal)).length;
      const sample = sets.find((s) => !scenario.truth.goals.includes(s.performanceGoal));
      const label = sample ? goalOf(platform, c.objective, sample.conversionLocation, sample.performanceGoal)?.label ?? "brak" : "";
      return good === sets.length && sets.length > 0
        ? { score: 1, why: `${platform.levels.adSets} optymalizują pod wynik, który ma dla klienta wartość.` }
        : {
            score: share(good, sets.length),
            why: `„${label}” każe systemowi szukać innego wyniku niż ten, który ma dla klienta wartość: ${scenario.brief.goal === "sales" ? "znajdzie ludzi, którzy klikają albo oglądają, a nie kupują" : "wyniki będą tańsze, ale nie przełożą się na to, czego chce klient"}.`,
            fix: `Ustaw ${platform.id === "tiktok" ? "cel optymalizacji" : "cel skuteczności"}: ${wantedGoals(platform, c, scenario.truth.goals)}.`,
          };
    },
  },
  {
    id: "tracking",
    label: "Piksel i zdarzenie konwersji",
    max: 10,
    slide: S.pixel,
    run: (c, { scenario, platform }) => {
      if (!scenario.truth.event) return null;
      const sets = c.adSets.filter((s) => s.on);
      const good = sets.filter((s) => s.pixel && s.event === scenario.truth.event).length;
      return good === sets.length && sets.length > 0
        ? { score: 1, why: "Piksel mierzy zakupy, więc system wie, kogo szukać, a Ty widzisz prawdziwy koszt zakupu." }
        : { score: share(good, sets.length), why: "Bez piksela (albo z innym zdarzeniem) system optymalizuje „na ślepo”, a kolumna „Wyniki” nie pokaże sprzedaży.", fix: `Wybierz ${platform.terms.pixel} i zdarzenie „${platform.terms.purchase}”.` };
    },
  },
  {
    id: "utm",
    label: "Parametry UTM w adresie",
    max: 5,
    slide: S.utm,
    run: (c) => {
      const ads = allAds(c).filter((x) => x.ad.on && x.ad.url);
      if (ads.length === 0) return null;
      const good = ads.filter(({ ad }) => ["utm_source", "utm_medium", "utm_campaign"].every((k) => ad.urlParams.includes(`${k}=`))).length;
      return good === ads.length
        ? { score: 1, why: "W Google Analytics ruch z kampanii będzie podpisany." }
        : { score: share(good, ads.length), why: "Bez utm_source, utm_medium i utm_campaign ruch z reklam zleje się z innym w analityce.", fix: "W „Parametrach adresu URL” dodaj utm_source, utm_medium i utm_campaign." };
    },
  },
  {
    id: "special",
    label: "Kategoria reklam specjalnych",
    max: 5,
    slide: S.policy,
    run: (c, { scenario, platform }) => {
      const need = scenario.truth.special;
      const missing = need.filter((x) => !c.specialCategories.includes(x));
      const extra = c.specialCategories.filter((x) => !need.includes(x));
      if (missing.length) return { score: 0, why: "Ta oferta należy do kategorii specjalnej. Bez jej zaznaczenia reklamy zostaną odrzucone.", fix: "Zaznacz właściwą kategorię reklam specjalnych." };
      if (extra.length) return { score: 0.4, why: `Zaznaczona kategoria specjalna niepotrzebnie blokuje targetowanie wieku i płci${platform.id === "meta" ? " oraz zawęża promień" : ""}.`, fix: "Odznacz kategorię, która nie dotyczy oferty." };
      return { score: 1, why: need.length ? "Kategoria zaznaczona, reklamy przejdą weryfikację." : "Oferta nie wymaga kategorii specjalnej i słusznie jej nie zaznaczono." };
    },
  },
  {
    id: "budget",
    label: "Budżet zgodny z briefem i z fazą nauki",
    max: 10,
    slide: S.budget,
    run: (c, { scenario, platform }) => {
      const want = briefDaily(scenario);
      const have = totalDaily(c);
      // Budżet całkowity w briefie: porównujemy sumę w okresie akcji (rozłożenie kwoty na inną liczbę dni to też dobra odpowiedź).
      const lifetime = scenario.brief.budget.kind === "lifetime" && scenario.brief.end;
      const total = lifetime ? totalInBrief(c, scenario) : 0;
      const match = lifetime ? Math.abs(total - scenario.brief.budget.amount) <= scenario.brief.budget.amount * 0.1 : Math.abs(have - want) <= want * 0.1;
      const sets = c.adSets.filter((s) => s.on).length;
      const cpa = scenario.brief.cpa;
      const perSetNeeded = cpa ? (cpa * platform.bench.learningEvents) / 7 : 0;
      const maxSets = cpa ? Math.max(1, Math.floor(want / perSetNeeded)) : 2;
      const consolidated = sets <= Math.max(maxSets, 1) || (c.campaignBudget && sets <= 2);
      const score = (match ? 0.5 : 0) + (consolidated ? 0.5 : 0);
      const n = setNoun(platform);
      const budgetWhy = lifetime
        ? match
          ? `Budżet na całą akcję: ok. ${Math.round(total)} zł, tak jak w briefie.`
          : `W okresie akcji kampania wyda ok. ${Math.round(total)} zł, a klient przeznaczył ${Math.round(scenario.brief.budget.amount)} zł na całość.`
        : match
          ? `Budżet ok. ${Math.round(have)} zł dziennie, tak jak w briefie.`
          : `Budżet to ok. ${Math.round(have)} zł dziennie, a klient przeznaczył ok. ${Math.round(want)} zł.`;
      const why = [
        budgetWhy,
        consolidated ? "Budżet nie jest rozdrobniony." : `${sets} ${plural(sets, n.one, n.few, n.many)} ${sets >= 2 && sets <= 4 ? "dzielą" : "dzieli"} mały budżet: ${n.none} nie zbierze ~${platform.bench.learningEvents} konwersji w tydzień, więc wszystkie utkną w fazie nauki.`,
      ].join(" ");
      return { score, why, fix: score < 1 ? `Trzymaj się budżetu z briefu i połącz ${n.few} (mniej = szybsze wyjście z fazy nauki).` : undefined };
    },
  },
  {
    id: "schedule",
    label: "Daty emisji z briefu",
    max: 5,
    run: (c, { scenario }) => {
      const sets = c.adSets.filter((s) => s.on);
      const good = sets.filter((s) => s.start >= scenario.brief.start && (!scenario.brief.end || (s.end !== null && s.end <= scenario.brief.end))).length;
      return good === sets.length && sets.length > 0
        ? { score: 1, why: "Kampania startuje i kończy się wtedy, kiedy chce klient." }
        : { score: share(good, sets.length), why: "Daty emisji wychodzą poza okres z briefu (np. brak daty końca przy akcji, która się kończy).", fix: `Ustaw start od ${scenario.brief.start}${scenario.brief.end ? ` i koniec najpóźniej ${scenario.brief.end}` : ""}.` };
    },
  },
  {
    id: "geo",
    label: "Lokalizacja: tam, gdzie są klienci",
    max: 10,
    slide: S.audience,
    run: (c, { scenario }) => {
      const sets = c.adSets.filter((s) => s.on);
      let sum = 0;
      for (const s of sets) {
        const total = s.audience.locations.reduce((a, l) => a + usersIn(l), 0);
        const inside = s.audience.locations.reduce((a, l) => a + Math.max(0, ...scenario.truth.geo.map((g) => overlapUsers(l, g))), 0);
        const truthUsers = scenario.truth.geo.reduce((a, g) => a + usersIn(g), 0);
        const precision = total ? inside / total : 0;
        const coverage = truthUsers ? Math.min(1, inside / truthUsers) : 0;
        sum += (precision >= 0.85 ? 0.6 : precision * 0.6) + (coverage >= 0.5 ? 0.4 : coverage * 0.4);
      }
      const score = sets.length ? sum / sets.length : 0;
      return score >= 0.95
        ? { score: 1, why: "Reklama trafia tam, gdzie klient może kupić." }
        : { score, why: "Część budżetu idzie do ludzi, którzy nie mogą zostać klientami (za szeroko), albo pomijasz dużą część rynku (za wąsko).", fix: "Ustaw lokalizację zgodnie z zasięgiem działania firmy z briefu." };
    },
  },
  {
    id: "demo",
    label: "Wiek i płeć",
    max: 5,
    slide: S.audience,
    run: (c, { scenario, platform }) => {
      const t = scenario.truth;
      const sets = c.adSets.filter((s) => s.on);
      let sum = 0;
      for (const s of sets) {
        const a = s.audience;
        if (a.ageMin < 18 && t.ageMin >= 18) continue;
        const lo = Math.max(a.ageMin, t.ageMin);
        const hi = Math.min(a.ageMax, t.ageMax);
        const covered = hi >= lo ? ageShare(lo, hi) / ageShare(t.ageMin, t.ageMax) : 0;
        const gender = t.gender === "all" ? (a.gender === "all" ? 1 : 0.4) : a.gender === t.gender || a.gender === "all" ? 1 : 0;
        sum += (a.advantagePlus ? 1 : Math.min(1, covered / 0.8)) * gender;
      }
      const score = sets.length ? sum / sets.length : 0;
      return score >= 0.95
        ? { score: 1, why: "Wiek i płeć nie odcinają prawdziwych klientów (a automatyczne kierowanie i tak traktuje je jako sugestie)." }
        : { score, why: "Ustawienia wieku lub płci wycinają klientów z briefu albo obejmują niepełnoletnich.", fix: `Zostaw szerzej (od 18 lat) albo włącz ${platform.terms.autoAudience} i podaj wiek jako sugestię.` };
    },
  },
  {
    id: "breadth",
    label: "Grupa nie jest zawężona na siłę",
    max: 5,
    slide: S.audience,
    run: (c) => {
      const sets = c.adSets.filter((s) => s.on);
      const good = sets.filter((s) => estimateAudience(s.audience).users >= 30_000).length;
      return good === sets.length && sets.length > 0
        ? { score: 1, why: "System ma wystarczająco dużo ludzi, wśród których szuka kupujących." }
        : { score: share(good, sets.length), why: "Bardzo mała grupa: drogie wyświetlenia, szybkie wypalenie reklamy, mało danych dla algorytmu.", fix: "Usuń zawężające zainteresowania albo poszerz lokalizację." };
    },
  },
  {
    id: "placements",
    label: "Kreacje pasują do umiejscowień",
    max: 5,
    slide: S.creative,
    run: (c, { platform, aspectOf }) => {
      const items = allAds(c).filter((x) => x.ad.on && x.adSet.on);
      if (items.length === 0) return { score: 0, why: "Brak reklam.", fix: "Dodaj reklamę." };
      let sum = 0;
      for (const { adSet, ad } of items) {
        const ids = adSet.placements.advantage ? platform.placements.map((p) => p.id) : adSet.placements.selected;
        const list = platform.placements.filter((p) => ids.includes(p.id));
        const fits = ad.media.map((m) => {
          const vals = list.map((p) => p.aspects[aspectOf(m)] ?? 0.5);
          return vals.length ? (adSet.placements.advantage ? Math.max(...vals) : vals.reduce((a, b) => a + b, 0) / vals.length) : 0;
        });
        sum += fits.length ? fits.reduce((a, b) => a + b, 0) / fits.length : 0;
      }
      const avg = sum / items.length;
      return avg >= 0.85
        ? { score: 1, why: "Format kreacji pasuje do miejsc, w których się wyświetli." }
        : { score: Math.max(0, (avg - 0.4) / 0.45), why: `Kreacja kwadratowa lub pozioma w ${platform.terms.verticalPlaces} wyświetla się z pasami: wygląda jak reklama i gorzej działa.`, fix: `Zostaw ${platform.terms.autoPlacements} albo w pionowych miejscach używaj tylko kreacji 9:16 (podmień kwadrat, a nie tylko dodaj pion).` };
    },
  },
  {
    id: "creative",
    label: "Dobór kreacji",
    max: 10,
    slide: S.creative,
    run: (c, { scenario, traits }) => {
      const ads = allAds(c).filter((x) => x.ad.on && x.adSet.on).map((x) => x.ad);
      const media = ads.flatMap((a) => a.media);
      if (media.length === 0) return { score: 0, why: "Brak kreacji.", fix: "Dodaj kreację z biblioteki." };
      const best = media.some((m) => m.kind === "library" && scenario.truth.bestCreatives.includes(m.id));
      const q = Math.max(...media.map((m) => {
        const t = traits(m);
        return 0.45 * t.hook + 0.25 * t.native + 0.3 * t.relevance;
      }));
      const variety = ads.length >= 2 || media.length >= 2;
      const score = Math.min(1, (best ? 0.6 : q * 0.6) + (variety ? 0.2 : 0) + (q >= 0.7 ? 0.2 : q * 0.2));
      return score >= 0.95
        ? { score: 1, why: "Mocny pierwszy kadr, natywny styl i kilka wariantów: system ma z czego wybierać." }
        : { score, why: `${best ? "" : "Wybrane kreacje słabo zatrzymują kciuk albo nie pokazują tego, co sprzedajemy. "}${variety ? "" : "Jedna kreacja to brak wyboru dla systemu."}`.trim(), fix: "Wybierz kreację z mocnym początkiem i natywnym stylem, dodaj drugi wariant." };
    },
  },
  {
    id: "copy",
    label: "Tekst i przycisk przechodzą weryfikację",
    max: 5,
    slide: S.policy,
    run: (c, { scenario, platform, strictPolicy }) => {
      const ads = allAds(c).filter((x) => x.ad.on && x.adSet.on).map((x) => x.ad);
      if (ads.length === 0) return null;
      let sum = 0;
      const problems = new Set<string>();
      for (const ad of ads) {
        const findings = reviewAd(ad, c, scenario, { strict: strictPolicy });
        let s = 1;
        if (findings.some((f) => f.level === "reject")) s = 0;
        else if (findings.length) s = 0.5;
        if (s > 0 && !scenario.truth.ctas.includes(ad.cta)) s -= 0.3;
        if (ad.primaryText.length > platform.limits.primaryText) s -= 0.2;
        findings.forEach((f) => problems.add(f.title));
        sum += Math.max(0, s);
      }
      const score = sum / ads.length;
      return score >= 0.95
        ? { score: 1, why: "Tekst jest czytelny, przycisk pasuje do celu, reklama przejdzie weryfikację." }
        : { score, why: problems.size ? `Uwagi z weryfikacji: ${[...problems].join(", ")}.` : "Przycisk nie pasuje do celu albo tekst jest za długi.", fix: "Popraw tekst (bez obietnic i krzyku), dobierz przycisk do tego, co ma zrobić odbiorca." };
    },
  },
  {
    id: "hook",
    label: "Hook w pierwszych 2 sekundach",
    max: 10,
    only: ["tiktok"],
    run: (c, { traits }) => {
      const media = allAds(c).filter((x) => x.ad.on && x.adSet.on).flatMap((x) => x.ad.media);
      if (media.length === 0) return null;
      const good = media.filter((m) => traits(m).hook >= 0.6).length;
      return good === media.length
        ? { score: 1, why: "Każda kreacja zaczyna się od czegoś, co zatrzymuje kciuk: pytania, ruchu, twarzy, efektu." }
        : { score: share(good, media.length), why: "Część kreacji zaczyna się od logo, planszy albo powolnego ujęcia. Na TikToku decydują 2 pierwsze sekundy: bez hooka widz przewija, a system pokazuje reklamę drożej i rzadziej.", fix: "Wybierz kreacje, które od pierwszej sekundy pokazują problem, efekt albo twarz, i wyłącz reklamy ze „spotem”." };
    },
  },
  {
    id: "spark",
    label: "Spark Ads z postem twórcy",
    max: 5,
    only: ["tiktok"],
    run: (c, { scenario, aspectOf }) => {
      if (!scenario.truth.spark) return null;
      const ok = allAds(c).some(({ ad, adSet }) => ad.on && adSet.on && ad.spark && ad.media.some((m) => aspectOf(m) === "9:16"));
      return ok
        ? { score: 1, why: "Spark Ads wyświetla prawdziwy post z konta: polubienia i komentarze zostają przy filmie, a reklama wygląda jak zwykły TikTok." }
        : { score: 0, why: "Klient ma autoryzację Spark Ads od twórcy, a kampania używa tylko własnej tożsamości. Reklama wygląda jak reklama i traci społeczny dowód słuszności.", fix: "W reklamie włącz „Użyj konta TikTok do wyświetlania reklam Spark Ads” i wybierz post twórcy." };
    },
  },
  {
    id: "network",
    label: "Umiejscowienia przy sprzedaży",
    max: 5,
    only: ["tiktok"],
    run: (c, { scenario }) => {
      if (!scenario.truth.event) return null;
      const sets = c.adSets.filter((s) => s.on);
      const bad = sets.filter((s) => !s.placements.advantage && s.placements.selected.some((p) => p === "pangle" || p === "global_app_bundle")).length;
      return bad === 0
        ? { score: 1, why: "Budżet idzie głównie do kanału TikToka, gdzie ludzie kupują, a nie do przypadkowych kliknięć w aplikacjach partnerskich." }
        : { score: 1 - share(bad, sets.length), why: "Ręcznie wybrane Pangle (sieć aplikacji partnerskich) daje tanie wyświetlenia, ale dużo przypadkowych kliknięć w grach i aplikacjach. Przy sprzedaży w sklepie to przepalony budżet.", fix: "Zostaw tylko TikTok albo automatyczne umiejscowienie, które samo ogranicza słabe miejsca." };
    },
  },
  {
    id: "daypart",
    label: "Godziny emisji (dayparting)",
    max: 5,
    only: ["tiktok"],
    run: (c) => {
      const sets = c.adSets.filter((s) => s.on && s.dayparting);
      if (sets.length === 0) return null;
      const volume = Math.min(...sets.map((s) => daypartFactor(s.dayparting).volume));
      return volume >= 0.6
        ? { score: 1, why: "Wybrane godziny obejmują większość ruchu w aplikacji." }
        : { score: volume / 0.6, why: `Wybrane godziny to tylko ok. ${Math.round(volume * 100)}% ruchu w aplikacji (najwięcej osób ogląda wieczorem). Budżet jest wydawany drożej, w porach, gdy mało kto kupuje.`, fix: "Ustaw „Cały dzień” albo zostaw co najmniej popołudnie i wieczór." };
    },
  },
];

/** Kampania, w której nic się nie wyświetla, nie dostaje punktów (inaczej „wyłącz wszystko” zaliczałoby błędy). */
function notLive(maxPoints: number): Grade {
  return finish(
    [{ id: "live", label: "Kampania się wyświetla", earned: 0, max: 100, ok: false, why: "Kampania, wszystkie zestawy albo wszystkie reklamy są wyłączone: nic się nie wyświetli i nic nie sprzeda.", fix: "Włącz kampanię oraz co najmniej jeden zestaw (grupę) i reklamę." }],
    maxPoints,
  );
}

/** Ocena kampanii w scenariuszu „brief”. */
export function gradeCampaign(c: Campaign, ctx: GradeCtx): Grade {
  if (!isLive(c)) return notLive(ctx.scenario.maxPoints);
  const items: GradeItem[] = [];
  for (const check of ctx.platform.id === "google" ? GOOGLE_CHECKS : CHECKS) {
    if (check.only && !check.only.includes(ctx.platform.id)) continue;
    const r = check.run(c, ctx);
    if (!r) continue;
    const score = Math.max(0, Math.min(1, r.score));
    const earned = Math.round(score * check.max * 10) / 10;
    const slide = ctx.platform.slides?.[check.id] ?? check.slide;
    const label = typeof check.label === "string" ? check.label : check.label(ctx.platform);
    items.push({ id: check.id, label, earned, max: check.max, ok: score >= 0.95, why: r.why, fix: score >= 0.95 ? undefined : r.fix, slide });
  }
  return finish(items, ctx.scenario.maxPoints);
}

export function finish(items: GradeItem[], maxPoints: number): Grade {
  const max = items.reduce((s, i) => s + i.max, 0);
  const earned = items.reduce((s, i) => s + i.earned, 0);
  const pct = max ? Math.round((earned / max) * 100) : 0;
  return { pct, points: Math.round((pct / 100) * maxPoints), items };
}

/** Ocena „napraw konto”: 70% za wykryte błędy, 30% za ogólną jakość (nowe błędy obniżają tę część). */
export function gradeFix(c: Campaign, ctx: GradeCtx): Grade {
  if (!isLive(c)) return notLive(ctx.scenario.maxPoints);
  const seeds = ctx.scenario.seeds ?? [];
  const per = seeds.length ? 70 / seeds.length : 0;
  const items: GradeItem[] = seeds.map((s) => {
    const fixed = !s.present(c);
    return { id: `seed:${s.id}`, label: s.label, earned: fixed ? Math.round(per * 10) / 10 : 0, max: Math.round(per * 10) / 10, ok: fixed, why: s.why, fix: fixed ? undefined : s.fix, slide: s.slide };
  });
  const general = gradeCampaign(c, ctx);
  items.push({
    id: "general",
    label: "Jakość całej kampanii po poprawkach",
    earned: Math.round(general.pct * 0.3 * 10) / 10,
    max: 30,
    ok: general.pct >= 90,
    why: general.pct >= 90 ? "Po poprawkach kampania jest zgodna z dobrymi praktykami." : `Ogólna ocena konfiguracji: ${general.pct}%. ${general.items.filter((i) => !i.ok).map((i) => i.label).slice(0, 3).join(", ")}.`,
  });
  return finish(items, ctx.scenario.maxPoints);
}

/** Kara za kolejne publikacje: od drugiej −10% za każdą, nie mniej niż 70% punktów. */
export function publishFactor(publishes: number): number {
  return Math.max(0.7, 1 - 0.1 * Math.max(0, publishes - 1));
}

export function withPublishPenalty(g: Grade, publishes: number, maxPoints: number): Grade {
  return { ...g, points: Math.round((g.pct / 100) * maxPoints * publishFactor(publishes)) };
}

/** Najczęstsze błędy w grupie (do omówienia): pozycje oceny, które nie przeszły, od najczęstszych. */
export function commonErrors(grades: Grade[]): { id: string; label: string; failPct: number; slide?: SlideRef }[] {
  const stats = new Map<string, { label: string; fail: number; total: number; slide?: SlideRef }>();
  for (const g of grades) {
    for (const i of g.items) {
      const s = stats.get(i.id) ?? { label: i.label, fail: 0, total: 0, slide: i.slide };
      s.total++;
      if (!i.ok) s.fail++;
      stats.set(i.id, s);
    }
  }
  return [...stats.entries()]
    .map(([id, s]) => ({ id, label: s.label, failPct: Math.round((s.fail / s.total) * 100), slide: s.slide }))
    .filter((x) => x.failPct > 0)
    .sort((a, b) => b.failPct - a.failPct);
}
