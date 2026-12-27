/**
 * Ocena kampanii. Liczona WYŁĄCZNIE z konfiguracji (nie z wyników symulacji), żeby nie było w niej losowości:
 * dobra kampania dostaje punkty, nawet jeśli w symulacji miała „pecha”.
 */
import { communityOf, communityPrecision, communityRelevance } from "./communities";
import { LI_DEFAULT_FIELDS, liField, linkedinPrecision, narrowedByBrief, liFunction, liSeniority, liSize } from "./linkedin-audience";
import { estimateAudience } from "./estimate";
import { plural, tx, type Lang } from "./i18n";
import { ageShare, overlapUsers, usersIn } from "./geo";
import { daypartFactor } from "./factors";
import { GOOGLE_CHECKS } from "./grade-google";
import { GUARDS } from "./grade-guards";
import { none, orList, quote } from "./grade-text";
import type { Aspect, Campaign, Grade, GradeItem, MediaRef, PlatformId, SlideRef } from "./model";
import { foreignSource, hasFullUtm } from "./utm";
import { allAds, isLive, scheduleDays } from "./model";
import { reviewAd } from "./policy";
import { LI_NETWORK } from "./platforms/linkedin";
import { redditTone } from "./platforms/reddit";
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
  /** Etykieta (polski tekst, tłumaczony przy ocenie) albo funkcja platformy (różne nazwy poziomów: zestaw reklam / grupa reklam). */
  label: string | ((p: PlatformDef, lang?: Lang) => string);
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
function wantedGoals(p: PlatformDef, c: Campaign, goals: string[], lang: Lang | undefined): string {
  const all = p.objectives.flatMap((o) => o.locations.flatMap((l) => l.goals.map((g) => ({ o: o.id, g }))));
  const pick = all.filter((x) => goals.includes(x.g.id));
  const inObjective = pick.filter((x) => x.o === c.objective);
  const labels = [...new Set((inObjective.length ? inObjective : pick).map((x) => quote(lang, tx(lang, x.g.label))))];
  return orList(lang, labels) || tx(lang, "pod to, co klient mierzy");
}

/** Ile klient daje na tyle dni, ile pokazuje symulacja. */
export function briefBudget(s: Scenario, days: number): number {
  const full = s.brief.budget.kind === "lifetime" ? s.brief.budget.amount : Infinity;
  return Math.min(full, briefDaily(s) * days);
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
    run: (c, { scenario, platform, lang }) => {
      const ok = !!c.objective && scenario.truth.objectives.includes(c.objective);
      const obj = platform.objectives.find((o) => o.id === c.objective);
      const chosen = obj ? tx(lang, obj.label) : none(lang);
      const wanted = orList(
        lang,
        scenario.truth.objectives.map((id) => {
          const o = platform.objectives.find((x) => x.id === id);
          return o ? tx(lang, o.label) : id;
        }),
      );
      return ok
        ? { score: 1, why: tx(lang, "„{chosen}” to instrukcja dla systemu zgodna z tym, czego chce klient.", { chosen }) }
        : {
            score: 0,
            why: tx(lang, "Wybrany cel „{chosen}” każe systemowi szukać innych ludzi niż ci, na których zarabia klient. System przyprowadza dokładnie to, o co go poprosisz.", { chosen }),
            fix: tx(lang, "Wybierz cel: {wanted}.", { wanted }),
          };
    },
  },
  {
    id: "goal",
    label: (p, lang) => (p.id === "tiktok" || p.id === "reddit" || p.id === "linkedin" ? tx(lang, "Cel optymalizacji w grupach reklam") : tx(lang, "Cel skuteczności w zestawach reklam")),
    max: 10,
    slide: S.objective,
    run: (c, { scenario, platform, lang }) => {
      const sets = c.adSets.filter((s) => s.on);
      const good = sets.filter((s) => scenario.truth.goals.includes(s.performanceGoal)).length;
      const sample = sets.find((s) => !scenario.truth.goals.includes(s.performanceGoal));
      const goal = sample ? goalOf(platform, c.objective, sample.conversionLocation, sample.performanceGoal) : undefined;
      const label = sample ? (goal ? tx(lang, goal.label) : none(lang)) : "";
      const wanted = wantedGoals(platform, c, scenario.truth.goals, lang);
      return good === sets.length && sets.length > 0
        ? { score: 1, why: tx(lang, "{sets} optymalizują pod wynik, który ma dla klienta wartość.", { sets: tx(lang, platform.levels.adSets) }) }
        : {
            score: share(good, sets.length),
            why:
              scenario.brief.goal === "sales"
                ? tx(lang, "„{label}” każe systemowi szukać innego wyniku niż ten, który ma dla klienta wartość: znajdzie ludzi, którzy klikają albo oglądają, a nie kupują.", { label })
                : tx(lang, "„{label}” każe systemowi szukać innego wyniku niż ten, który ma dla klienta wartość: wyniki będą tańsze, ale nie przełożą się na to, czego chce klient.", { label }),
            fix: platform.id === "tiktok" || platform.id === "reddit" || platform.id === "linkedin" ? tx(lang, "Ustaw cel optymalizacji: {wanted}.", { wanted }) : tx(lang, "Ustaw cel skuteczności: {wanted}.", { wanted }),
          };
    },
  },
  {
    id: "tracking",
    label: "Piksel i zdarzenie konwersji",
    max: 10,
    slide: S.pixel,
    run: (c, { scenario, platform, lang }) => {
      if (!scenario.truth.event) return null;
      const sets = c.adSets.filter((s) => s.on);
      const good = sets.filter((s) => s.pixel && s.event === scenario.truth.event).length;
      return good === sets.length && sets.length > 0
        ? { score: 1, why: tx(lang, "Piksel mierzy zakupy, więc system wie, kogo szukać, a Ty widzisz prawdziwy koszt zakupu.") }
        : {
            score: share(good, sets.length),
            why: tx(lang, "Bez piksela (albo z innym zdarzeniem) system optymalizuje „na ślepo”, a kolumna „Wyniki” nie pokaże sprzedaży."),
            fix: tx(lang, "Wybierz {pixel} i zdarzenie „{purchase}”.", { pixel: tx(lang, platform.terms.pixel), purchase: tx(lang, platform.terms.purchase) }),
          };
    },
  },
  {
    id: "utm",
    label: "Parametry UTM w adresie",
    max: 5,
    slide: S.utm,
    run: (c, { platform, lang }) => {
      const ads = allAds(c).filter((x) => x.adSet.on && x.ad.on && x.ad.url);
      if (ads.length === 0) return null;
      const good = ads.filter(({ ad }) => hasFullUtm(ad.url, ad.urlParams)).length;
      const foreign = ads.map(({ ad }) => foreignSource(ad.url, ad.urlParams, platform.id)).find(Boolean);
      if (good === ads.length && foreign)
        return {
          score: 0.5,
          why: tx(lang, "utm_source={source} wskazuje inną platformę: w Google Analytics ta kampania zostanie policzona jako inny kanał.", { source: foreign }),
          fix: tx(lang, "Wpisz utm_source={source}.", { source: platform.terms.utmSource }),
        };
      return good === ads.length
        ? { score: 1, why: tx(lang, "W Google Analytics ruch z kampanii będzie podpisany.") }
        : {
            score: share(good, ads.length),
            why: tx(lang, "Bez utm_source, utm_medium i utm_campaign ruch z reklam zleje się z innym w analityce."),
            fix: tx(lang, "W „Parametrach adresu URL” dodaj utm_source, utm_medium i utm_campaign."),
          };
    },
  },
  {
    id: "special",
    label: "Kategoria reklam specjalnych",
    max: 5,
    slide: S.policy,
    run: (c, { scenario, platform, lang }) => {
      // Platforma bez kategorii reklam specjalnych w kreatorze (Reddit): nie ma czego oceniać.
      if (platform.specialCategories.length === 0) return null;
      const need = scenario.truth.special;
      const missing = need.filter((x) => !c.specialCategories.includes(x));
      const extra = c.specialCategories.filter((x) => !need.includes(x));
      if (missing.length) return { score: 0, why: tx(lang, "Ta oferta należy do kategorii specjalnej. Bez jej zaznaczenia reklamy zostaną odrzucone."), fix: tx(lang, "Zaznacz właściwą kategorię reklam specjalnych.") };
      if (extra.length)
        return {
          score: 0.4,
          why:
            platform.id === "meta"
              ? tx(lang, "Zaznaczona kategoria specjalna niepotrzebnie blokuje targetowanie wieku i płci oraz zawęża promień.")
              : tx(lang, "Zaznaczona kategoria specjalna niepotrzebnie blokuje targetowanie wieku i płci."),
          fix: tx(lang, "Odznacz kategorię, która nie dotyczy oferty."),
        };
      return { score: 1, why: need.length ? tx(lang, "Kategoria zaznaczona, reklamy przejdą weryfikację.") : tx(lang, "Oferta nie wymaga kategorii specjalnej i słusznie jej nie zaznaczono.") };
    },
  },
  {
    id: "budget",
    label: "Budżet zgodny z briefem i z fazą nauki",
    max: 10,
    slide: S.budget,
    run: (c, { scenario, platform, lang }) => {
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
      const meta = platform.id === "meta";
      const budgetWhy = lifetime
        ? match
          ? tx(lang, "Budżet na całą akcję: ok. {total} zł, tak jak w briefie.", { total: Math.round(total) })
          : tx(lang, "W okresie akcji kampania wyda ok. {total} zł, a klient przeznaczył {amount} zł na całość.", { total: Math.round(total), amount: Math.round(scenario.brief.budget.amount) })
        : match
          ? tx(lang, "Budżet ok. {have} zł dziennie, tak jak w briefie.", { have: Math.round(have) })
          : tx(lang, "Budżet to ok. {have} zł dziennie, a klient przeznaczył ok. {want} zł.", { have: Math.round(have), want: Math.round(want) });
      const head = meta
        ? plural(lang, sets, "{n} zestaw reklam dzieli", "{n} zestawy reklam dzielą", "{n} zestawów reklam dzieli")
        : plural(lang, sets, "{n} grupa reklam dzieli", "{n} grupy reklam dzielą", "{n} grup reklam dzieli");
      const events = platform.bench.learningEvents;
      const why = [
        budgetWhy,
        consolidated
          ? tx(lang, "Budżet nie jest rozdrobniony.")
          : meta
            ? tx(lang, "{head} mały budżet: żaden nie zbierze ~{events} konwersji w tydzień, więc wszystkie utkną w fazie nauki.", { head, events })
            : tx(lang, "{head} mały budżet: żadna nie zbierze ~{events} konwersji w tydzień, więc wszystkie utkną w fazie nauki.", { head, events }),
      ].join(" ");
      const fix = meta
        ? tx(lang, "Trzymaj się budżetu z briefu i połącz zestawy reklam (mniej = szybsze wyjście z fazy nauki).")
        : tx(lang, "Trzymaj się budżetu z briefu i połącz grupy reklam (mniej = szybsze wyjście z fazy nauki).");
      return { score, why, fix: score < 1 ? fix : undefined };
    },
  },
  {
    id: "schedule",
    label: "Daty emisji z briefu",
    max: 5,
    run: (c, { scenario, lang }) => {
      const sets = c.adSets.filter((s) => s.on);
      const good = sets.filter((s) => s.start >= scenario.brief.start && (!scenario.brief.end || (s.end !== null && s.end <= scenario.brief.end))).length;
      const { start, end } = scenario.brief;
      return good === sets.length && sets.length > 0
        ? { score: 1, why: tx(lang, "Kampania startuje i kończy się wtedy, kiedy chce klient.") }
        : {
            score: share(good, sets.length),
            why: tx(lang, "Daty emisji wychodzą poza okres z briefu (np. brak daty końca przy akcji, która się kończy)."),
            fix: end ? tx(lang, "Ustaw start od {start} i koniec najpóźniej {end}.", { start, end }) : tx(lang, "Ustaw start od {start}.", { start }),
          };
    },
  },
  {
    id: "geo",
    label: "Lokalizacja: tam, gdzie są klienci",
    max: 10,
    slide: S.audience,
    run: (c, { scenario, lang }) => {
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
        ? { score: 1, why: tx(lang, "Reklama trafia tam, gdzie klient może kupić.") }
        : {
            score,
            why: tx(lang, "Część budżetu idzie do ludzi, którzy nie mogą zostać klientami (za szeroko), albo pomijasz dużą część rynku (za wąsko)."),
            fix: tx(lang, "Ustaw lokalizację zgodnie z zasięgiem działania firmy z briefu."),
          };
    },
  },
  {
    id: "demo",
    label: "Wiek i płeć",
    max: 5,
    slide: S.audience,
    run: (c, { scenario, platform, lang }) => {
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
        ? { score: 1, why: tx(lang, "Wiek i płeć nie odcinają prawdziwych klientów (a automatyczne kierowanie i tak traktuje je jako sugestie).") }
        : {
            score,
            why: tx(lang, "Ustawienia wieku lub płci wycinają klientów z briefu albo obejmują niepełnoletnich."),
            fix: tx(lang, "Zostaw szerzej (od 18 lat) albo włącz {auto} i podaj wiek jako sugestię.", { auto: tx(lang, platform.terms.autoAudience) }),
          };
    },
  },
  {
    id: "breadth",
    label: "Grupa nie jest zawężona na siłę",
    max: 5,
    slide: S.audience,
    run: (c, { platform, scenario, lang }) => {
      const sets = c.adSets.filter((s) => s.on);
      const users = (s: Campaign["adSets"][number]) => (platform.audienceUsers ? platform.audienceUsers(s) : estimateAudience(s.audience).users);
      // LinkedIn: mała grupa dokładnie z briefu to dobra decyzja (B2B), dopóki jest kogo pokazać.
      // Lokal, do którego się przychodzi (brief: kilka km): mała okolica jest celem, a nie błędem.
      const local = scenario.truth.geo.length > 0 && scenario.truth.geo.every((g) => (g.radiusKm ?? 99) <= 5);
      const enough = (s: Campaign["adSets"][number]) => (platform.id === "linkedin" && narrowedByBrief(s, scenario.truth) ? 2_000 : local ? 5_000 : (platform.bench.minAudience ?? 30_000));
      const good = sets.filter((s) => users(s) >= enough(s)).length;
      const fix =
        platform.id === "reddit"
          ? tx(lang, "Dodaj więcej trafnych społeczności (albo zainteresowanie), poszerz lokalizację albo włącz „Automated targeting”.")
          : platform.id === "linkedin"
            ? tx(lang, "Usuń atrybut, który zawęża grupę bez powodu z briefu (np. branżę albo pojedyncze stanowiska), albo poszerz lokalizację.")
            : tx(lang, "Usuń zawężające zainteresowania albo poszerz lokalizację.");
      return good === sets.length && sets.length > 0
        ? { score: 1, why: tx(lang, "System ma wystarczająco dużo ludzi, wśród których szuka kupujących.") }
        : {
            score: share(good, sets.length),
            why: tx(lang, "Bardzo mała grupa: drogie wyświetlenia, szybkie wypalenie reklamy, mało danych dla algorytmu."),
            fix,
          };
    },
  },
  {
    id: "placements",
    label: "Kreacje pasują do umiejscowień",
    max: 5,
    slide: S.creative,
    run: (c, { platform, aspectOf, lang }) => {
      const items = allAds(c).filter((x) => x.ad.on && x.adSet.on);
      if (items.length === 0) return { score: 0, why: tx(lang, "Brak reklam."), fix: tx(lang, "Dodaj reklamę.") };
      let sum = 0;
      for (const { adSet, ad } of items) {
        const ids = adSet.placements.advantage ? platform.placements.map((p) => p.id) : adSet.placements.selected;
        const list = platform.placements.filter((p) => ids.includes(p.id));
        const fits = ad.media.map((m) => {
          const vals = list.map((p) => p.aspects[aspectOf(m)] ?? 0.5);
          return vals.length ? (adSet.placements.advantage ? Math.max(...vals) : vals.reduce((a, b) => a + b, 0) / vals.length) : 0;
        });
        // Post tekstowy (Reddit) nie ma kreacji, więc pasuje do każdego miejsca.
        sum += fits.length ? fits.reduce((a, b) => a + b, 0) / fits.length : platform.textPost && ad.format === "text" && list.length ? 1 : 0;
      }
      const avg = sum / items.length;
      if (platform.id === "reddit")
        return avg >= 0.85
          ? { score: 1, why: tx(lang, "Format kreacji pasuje do kanału i wątków Reddita.") }
          : {
              score: Math.max(0, (avg - 0.4) / 0.45),
              why: tx(lang, "Pionowy film 9:16 w kanale Reddita jest przycinany, a w wątku wygląda jak wąski pasek: widać, że to reklama przeniesiona z TikToka."),
              fix: tx(lang, "Użyj kwadratu (1:1) albo 4:5; pion zostaw na TikToka."),
            };
      return avg >= 0.85
        ? { score: 1, why: tx(lang, "Format kreacji pasuje do miejsc, w których się wyświetli.") }
        : {
            score: Math.max(0, (avg - 0.4) / 0.45),
            why: tx(lang, "Kreacja kwadratowa lub pozioma w {places} wyświetla się z pasami: wygląda jak reklama i gorzej działa.", { places: tx(lang, platform.terms.verticalPlaces) }),
            fix: tx(lang, "Zostaw {auto} albo w pionowych miejscach używaj tylko kreacji 9:16 (podmień kwadrat, a nie tylko dodaj pion).", { auto: tx(lang, platform.terms.autoPlacements) }),
          };
    },
  },
  {
    id: "creative",
    label: "Dobór kreacji",
    max: 10,
    slide: S.creative,
    run: (c, { scenario, traits, platform, lang }) => {
      const ads = allAds(c).filter((x) => x.ad.on && x.adSet.on).map((x) => x.ad);
      const media = ads.flatMap((a) => a.media);
      // Posty tekstowe (Reddit) liczą się jak kreacja o cechach posta tekstowego platformy.
      const texts = platform.textPost ? ads.filter((a) => a.format === "text" && a.media.length === 0).map(() => platform.textPost!) : [];
      if (media.length === 0 && texts.length === 0) return { score: 0, why: tx(lang, "Brak kreacji."), fix: tx(lang, "Dodaj kreację z biblioteki.") };
      const best = media.some((m) => m.kind === "library" && scenario.truth.bestCreatives.includes(m.id));
      const q = Math.max(...[...media.map((m) => traits(m)), ...texts].map((t) => 0.45 * t.hook + 0.25 * t.native + 0.3 * t.relevance));
      const variety = ads.length >= 2 || media.length >= 2;
      const score = Math.min(1, (best ? 0.6 : q * 0.6) + (variety ? 0.2 : 0) + (q >= 0.7 ? 0.2 : q * 0.2));
      return score >= 0.95
        ? { score: 1, why: tx(lang, "Mocny pierwszy kadr, natywny styl i kilka wariantów: system ma z czego wybierać.") }
        : {
            score,
            why: [best ? "" : tx(lang, "Wybrane kreacje słabo zatrzymują kciuk albo nie pokazują tego, co sprzedajemy."), variety ? "" : tx(lang, "Jedna kreacja to brak wyboru dla systemu.")].filter(Boolean).join(" "),
            fix: tx(lang, "Wybierz kreację z mocnym początkiem i natywnym stylem, dodaj drugi wariant."),
          };
    },
  },
  {
    id: "copy",
    label: "Tekst i przycisk przechodzą weryfikację",
    max: 5,
    slide: S.policy,
    run: (c, { scenario, platform, strictPolicy, lang }) => {
      const ads = allAds(c).filter((x) => x.ad.on && x.adSet.on).map((x) => x.ad);
      if (ads.length === 0) return null;
      let sum = 0;
      const problems = new Set<string>();
      for (const ad of ads) {
        const findings = reviewAd(ad, c, scenario, { strict: strictPolicy, lang });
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
        ? { score: 1, why: tx(lang, "Tekst jest czytelny, przycisk pasuje do celu, reklama przejdzie weryfikację.") }
        : {
            score,
            why: problems.size ? tx(lang, "Uwagi z weryfikacji: {list}.", { list: [...problems].join(", ") }) : tx(lang, "Przycisk nie pasuje do celu albo tekst jest za długi."),
            fix: tx(lang, "Popraw tekst (bez obietnic i krzyku), dobierz przycisk do tego, co ma zrobić odbiorca."),
          };
    },
  },
  {
    id: "hook",
    label: "Hook w pierwszych 2 sekundach",
    max: 10,
    only: ["tiktok"],
    run: (c, { traits, lang }) => {
      const media = allAds(c).filter((x) => x.ad.on && x.adSet.on).flatMap((x) => x.ad.media);
      if (media.length === 0) return null;
      const good = media.filter((m) => traits(m).hook >= 0.6).length;
      return good === media.length
        ? { score: 1, why: tx(lang, "Każda kreacja zaczyna się od czegoś, co zatrzymuje kciuk: pytania, ruchu, twarzy, efektu.") }
        : {
            score: share(good, media.length),
            why: tx(lang, "Część kreacji zaczyna się od logo, planszy albo powolnego ujęcia. Na TikToku decydują 2 pierwsze sekundy: bez hooka widz przewija, a system pokazuje reklamę drożej i rzadziej."),
            fix: tx(lang, "Wybierz kreacje, które od pierwszej sekundy pokazują problem, efekt albo twarz, i wyłącz reklamy ze „spotem”."),
          };
    },
  },
  {
    id: "spark",
    label: "Spark Ads z postem twórcy",
    max: 5,
    only: ["tiktok"],
    run: (c, { scenario, aspectOf, lang }) => {
      if (!scenario.truth.spark) return null;
      const sparkAds = allAds(c).filter(({ ad, adSet }) => ad.on && adSet.on && ad.spark && ad.media.some((m) => aspectOf(m) === "9:16"));
      const creators = Object.keys(scenario.client.posts ?? {});
      const ok = sparkAds.some(({ ad }) => creators.length === 0 || creators.includes(ad.identity ?? ""));
      if (!ok && sparkAds.length)
        return {
          score: 0.5,
          why: tx(lang, "To Spark Ads z konta marki, a klient ma autoryzację posta twórcy. Film twórcy ma jej obserwujących, polubienia i wiarygodność, której konto marki nie da."),
          fix: tx(lang, "W reklamie Spark wybierz konto twórcy ({account}) i jego post.", { account: creators.join(", ") }),
        };
      return ok
        ? { score: 1, why: tx(lang, "Spark Ads wyświetla prawdziwy post z konta: polubienia i komentarze zostają przy filmie, a reklama wygląda jak zwykły TikTok.") }
        : {
            score: 0,
            why: tx(lang, "Klient ma autoryzację Spark Ads od twórcy, a kampania używa tylko własnej tożsamości. Reklama wygląda jak reklama i traci społeczny dowód słuszności."),
            fix: tx(lang, "W reklamie włącz „Użyj konta TikTok do wyświetlania reklam Spark Ads” i wybierz post twórcy."),
          };
    },
  },
  {
    id: "network",
    label: "Umiejscowienia przy sprzedaży",
    max: 5,
    only: ["tiktok"],
    run: (c, { scenario, lang }) => {
      if (!scenario.truth.event) return null;
      const sets = c.adSets.filter((s) => s.on);
      const bad = sets.filter((s) => !s.placements.advantage && s.placements.selected.some((p) => p === "pangle" || p === "global_app_bundle")).length;
      return bad === 0
        ? { score: 1, why: tx(lang, "Budżet idzie głównie do kanału TikToka, gdzie ludzie kupują, a nie do przypadkowych kliknięć w aplikacjach partnerskich.") }
        : {
            score: 1 - share(bad, sets.length),
            why: tx(lang, "Ręcznie wybrana TikTok Ad Network (dawniej Pangle, sieć aplikacji partnerskich) daje tanie wyświetlenia, ale dużo przypadkowych kliknięć w grach i aplikacjach. Przy sprzedaży w sklepie to przepalony budżet, a przy kierowaniu na UE ta sieć i tak nie działa."),
            fix: tx(lang, "Zostaw tylko TikTok albo automatyczne umiejscowienie, które samo ogranicza słabe miejsca."),
          };
    },
  },
  {
    id: "daypart",
    label: "Godziny emisji (dayparting)",
    max: 5,
    only: ["tiktok"],
    run: (c, { lang }) => {
      const sets = c.adSets.filter((s) => s.on && s.dayparting);
      if (sets.length === 0) return null;
      const volume = Math.min(...sets.map((s) => daypartFactor(s.dayparting).volume));
      return volume >= 0.43
        ? { score: 1, why: tx(lang, "Wybrane godziny obejmują dużą część ruchu w aplikacji. Najwięcej osób ogląda wieczorem.") }
        : {
            score: volume / 0.43,
            why: tx(lang, "Wybrane godziny to tylko ok. {pct}% ruchu w aplikacji (najwięcej osób ogląda wieczorem, ale to nie cały ruch). Im węższe godziny, tym drożej wydaje się budżet.", { pct: Math.round(volume * 100) }),
            fix: tx(lang, "Ustaw „Cały dzień” albo zostaw co najmniej popołudnie i wieczór."),
          };
    },
  },
  {
    id: "communities",
    label: "Społeczności (subreddity) pasują do klienta",
    max: 15,
    only: ["reddit"],
    run: (c, { scenario, lang }) => {
      const sets = c.adSets.filter((s) => s.on);
      if (sets.length === 0) return null;
      let sum = 0;
      const off = new Set<string>();
      let single = false;
      for (const s of sets) {
        const ids = s.communities ?? [];
        const p = communityPrecision(ids, scenario.truth);
        // Bez społeczności: Reddit szuka po zainteresowaniach albo szeroko, więc trafia obok rozmów o produkcie.
        const fit = p === null ? 0.25 : p >= 0.8 ? 1 : p;
        // Jedna społeczność szybko się opatrzy: przy kilku trafnych do wyboru to jeszcze nie pełne punkty.
        const lonely = ids.length === 1 && (scenario.truth.communities?.length ?? 0) > 1 && !s.audience.interests.length;
        if (lonely) single = true;
        sum += lonely ? Math.min(fit, 0.9) : fit;
        ids.filter((id) => communityRelevance(id, scenario.truth) < 0.5).forEach((id) => off.add(communityOf(id)?.id ?? id));
      }
      const score = sum / sets.length;
      const wanted = (scenario.truth.communities ?? []).slice(0, 3).join(", ");
      if (score >= 0.95) return { score: 1, why: tx(lang, "Reklama trafia do społeczności, w których ludzie rozmawiają o tym, co sprzedaje klient. Na Reddicie to najważniejsza decyzja w targetowaniu.") };
      if (single && !off.size)
        return {
          score,
          why: tx(lang, "Społeczność jest trafna, ale tylko jedna: te same osoby szybko zobaczą post wiele razy i przestaną klikać."),
          fix: tx(lang, "Dodaj jeszcze 2–3 trafne społeczności (np. {wanted}).", { wanted }),
        };
      return {
        score,
        why: off.size
          ? tx(lang, "Część budżetu idzie do społeczności niezwiązanych z produktem ({list}): ogromny zasięg, ale nikt tam nie szuka tego produktu, a post wygląda jak intruz.", { list: [...off].slice(0, 3).join(", ") })
          : tx(lang, "Grupa reklam nie ma wybranych społeczności, więc Reddit pokazuje reklamę szeroko, obok rozmów o czymś innym."),
        fix: tx(lang, "W „Communities” wybierz subreddity, w których są klienci (np. {wanted}) i usuń ogólne, memowe.", { wanted }),
      };
    },
  },
  {
    id: "tone",
    label: "Ton posta pasuje do Reddita",
    max: 10,
    only: ["reddit"],
    run: (c, { lang }) => {
      const ads = allAds(c).filter((x) => x.ad.on && x.adSet.on).map((x) => x.ad);
      if (ads.length === 0) return null;
      const tones = ads.map((a) => redditTone(a));
      const pushy = tones.filter((t) => t.salesy.length > 0 || t.caps);
      const authentic = tones.filter((t) => t.authentic).length;
      const score = (ads.length - pushy.length) / ads.length - (authentic === 0 ? 0.3 : 0);
      if (score >= 0.95) return { score: 1, why: tx(lang, "Posty brzmią jak człowiek z firmy: konkret, pierwsza osoba, zaproszenie do pytań. Redditorzy to nagradzają.") };
      // Hasła sprzedażowe to cytaty z (polskiego) tekstu reklamy; tłumaczony jest tylko opis wielkich liter.
      const words = [...new Set(pushy.flatMap((t) => [...t.salesy, ...(t.caps ? [tx(lang, "WIELKIE LITERY")] : [])]))].slice(0, 4);
      return {
        score,
        why: words.length
          ? tx(lang, "Język jak z ulotki ({list}): na Reddicie taki post zbiera minusy i drwiny w komentarzach, a algorytm pokazuje go drożej.", { list: words.map((w) => quote(lang, w)).join(", ") })
          : tx(lang, "Tekst jest poprawny, ale bezosobowy. Na Reddicie lepiej działa głos człowieka z firmy: kim jesteście, co zrobiliście, zaproszenie do pytań."),
        fix: tx(lang, "Napisz nagłówek jak post użytkownika: konkret (co, dla kogo, cena), pierwsza osoba („zrobiliśmy”, „pytajcie”), bez wykrzykników i haseł sprzedażowych."),
      };
    },
  },
  {
    id: "comments",
    label: "Komentarze pod reklamą (Allow comments on Reddit post)",
    max: 5,
    only: ["reddit"],
    run: (c, { scenario, lang }) => {
      const ads = allAds(c).filter((x) => x.ad.on && x.adSet.on).map((x) => x.ad);
      if (ads.length === 0 || scenario.truth.comments === undefined) return null;
      const risky = ads.filter((a) => a.allowComments && (redditTone(a).salesy.length > 0 || redditTone(a).caps)).length;
      if (risky)
        return {
          score: 0,
          why: tx(lang, "Komentarze są włączone pod nachalną reklamą: pierwsze, co zobaczą ludzie, to drwiny z posta. To obniża klikalność i zaufanie do marki."),
          fix: tx(lang, "Najpierw popraw ton posta; komentarze włączaj tylko tam, gdzie marka odpowiada na pytania."),
        };
      const on = ads.filter((a) => a.allowComments).length;
      if (scenario.truth.comments) {
        return on === ads.length
          ? { score: 1, why: tx(lang, "Komentarze włączone, a klient odpowiada na pytania: rozmowa pod postem działa jak opinie i buduje zaufanie.") }
          : {
              score: 0.4 + (0.6 * on) / ads.length,
              why: tx(lang, "Klient obiecał odpowiadać w komentarzach, a reklamy mają je wyłączone. Na Reddicie post bez komentarzy wygląda podejrzanie i traci najlepszy dowód społeczny."),
              fix: tx(lang, "W reklamach zaznacz „Allow comments on Reddit post” i odpowiadajcie na pytania."),
            };
      }
      return on === 0
        ? { score: 1, why: tx(lang, "Klient nie ma kto odpowiadać, więc komentarze są wyłączone: pytania bez odpowiedzi szkodzą bardziej niż ich brak.") }
        : {
            score: 0.4,
            why: tx(lang, "Komentarze są włączone, ale nikt w firmie nie będzie na nie odpowiadał. Pytania bez odpowiedzi i krytyka bez reakcji szkodzą marce."),
            fix: tx(lang, "Odznacz „Allow comments on Reddit post” albo ustal, kto odpowiada."),
          };
    },
  },
  {
    id: "professional",
    label: "Odbiorcy: stanowisko, poziom i firma z briefu",
    max: 15,
    only: ["linkedin"],
    run: (c, { scenario, lang }) => {
      const t = scenario.truth.li;
      const sets = c.adSets.filter((s) => s.on);
      if (!t || sets.length === 0) return null;
      const fits = sets.map((s) => linkedinPrecision(s, scenario.truth)!);
      // Każdy atrybut: precyzja 0,8+ to pełne trafienie (LinkedIn i tak nie trafia w 100%).
      const part = (x: number) => Math.min(1, x / 0.8);
      // Bez stanowisk i bez poziomu reklama trafia do wszystkich członków LinkedIn: nie ma za co dać punktów.
      const open = sets.filter((s) => !s.linkedin || (!s.linkedin.functions.length && !s.linkedin.titles.length && !s.linkedin.seniorities.length)).length;
      const score = (1 - open / sets.length) * fits.reduce((a, f) => a + (part(f.job) * 0.4 + part(f.seniority) * 0.3 + part(f.size) * 0.2 + part(f.industry) * 0.1), 0) / fits.length;
      if (score >= 0.95) return { score: 1, why: tx(lang, "Reklama trafia do osób, które podejmują decyzję o zakupie: właściwe stanowiska, poziom w hierarchii i wielkość firmy. Na LinkedIn to najważniejsza decyzja, bo każde wyświetlenie jest drogie.") };
      const worst = fits.reduce((a, f) => (f.all < a.all ? f : a));
      const missing = [
        part(worst.job) < 0.95 ? tx(lang, "funkcja stanowiska pracy") : "",
        part(worst.seniority) < 0.95 ? tx(lang, "poziom w hierarchii") : "",
        part(worst.size) < 0.95 ? tx(lang, "rozmiar firmy") : "",
        part(worst.industry) < 0.95 ? tx(lang, "branża firmy") : "",
      ].filter(Boolean);
      const hint = [
        t.functions.map((id) => tx(lang, liFunction(id)?.label ?? id)).join(", "),
        t.seniorities.map((id) => tx(lang, liSeniority(id)?.label ?? id)).join(", "),
        t.sizes.map((id) => tx(lang, liSize(id)?.label ?? id)).join(", "),
      ]
        .filter(Boolean)
        .join("; ");
      return {
        score,
        why: tx(lang, "Część budżetu idzie do osób, które nie kupują tej usługi. Nie pasuje: {list}. Na LinkedIn płacisz ok. 125 zł za tysiąc wyświetleń, więc każda przypadkowa osoba jest droga.", { list: missing.join(", ") }),
        fix: tx(lang, "W „Kto jest Twoją grupą docelową?” ustaw atrybuty z briefu ({hint}) i połącz je przyciskiem „Zawęź”.", { hint }),
      };
    },
  },
  {
    id: "expansion",
    label: "Rozszerzenie grupy odbiorców",
    max: 5,
    only: ["linkedin"],
    run: (c, { scenario, lang }) => {
      const sets = c.adSets.filter((s) => s.on);
      if (!scenario.truth.li || sets.length === 0) return null;
      const on = sets.filter((s) => s.audience.advantagePlus).length;
      return on === 0
        ? { score: 1, why: tx(lang, "Rozszerzenie grupy odbiorców jest wyłączone, więc reklama trafia tylko do wybranych stanowisk i firm.") }
        : {
            score: 1 - share(on, sets.length),
            why: tx(lang, "„Włącz rozszerzenie grupy odbiorców” jest domyślnie zaznaczone. LinkedIn pokazuje wtedy reklamę także osobom „podobnym” spoza Twojego wyboru: przy wąskiej grupie B2B to zwykle ludzie, którzy nie kupują."),
            fix: tx(lang, "W grupie reklam odznacz „Włącz rozszerzenie grupy odbiorców”."),
          };
    },
  },
  {
    id: "network",
    label: "Sieć odbiorców LinkedIn",
    max: 5,
    only: ["linkedin"],
    run: (c, { scenario, lang }) => {
      const sets = c.adSets.filter((s) => s.on);
      if (!scenario.truth.li || sets.length === 0) return null;
      const on = sets.filter((s) => s.placements.selected.includes(LI_NETWORK)).length;
      return on === 0
        ? { score: 1, why: tx(lang, "Reklama wyświetla się tylko w kanale LinkedIn, gdzie ludzie są w roli zawodowej i zostawiają prawdziwe dane.") }
        : {
            score: 1 - share(on, sets.length),
            why: tx(lang, "Sieć odbiorców LinkedIn (aplikacje i strony partnerów) jest domyślnie włączona. Daje tanie wyświetlenia, ale dużo przypadkowych kliknięć poza LinkedIn: przy leadach B2B to przepalony budżet, dopóki nie sprawdzisz jakości."),
            fix: tx(lang, "W „Umiejscowieniach” grupy reklam odznacz „Sieć odbiorców LinkedIn”."),
          };
    },
  },
  {
    id: "leadform",
    label: "Formularz: krótki i z tym, czego potrzebuje sprzedaż",
    max: 10,
    only: ["linkedin"],
    run: (c, { scenario, lang }) => {
      const ads = allAds(c).filter((x) => x.ad.on && x.adSet.on && x.adSet.conversionLocation === "lead_form").map((x) => x.ad);
      if (ads.length === 0) return null;
      const need = scenario.truth.li?.formFields ?? [];
      let sum = 0;
      const notes = new Set<string>();
      for (const ad of ads) {
        const f = ad.leadForm;
        if (!f) continue;
        let s = 1;
        const extra = f.fields.filter((id) => !LI_DEFAULT_FIELDS.includes(id) && !need.includes(id)).length + f.questions.filter((q) => q.trim()).length;
        const missing = [...LI_DEFAULT_FIELDS, ...need].filter((id) => !f.fields.includes(id));
        if (missing.length) {
          s -= Math.min(0.6, 0.3 * missing.length);
          missing.forEach((id) => notes.add(tx(lang, "brakuje pola „{field}”", { field: tx(lang, liField(id)?.label ?? id) })));
        }
        if (extra > 1) {
          s -= Math.min(0.4, 0.1 * extra);
          notes.add(tx(lang, "zbędne pola i pytania ({n})", { n: extra }));
        }
        if (!f.privacyUrl.trim()) {
          s -= 0.3;
          notes.add(tx(lang, "brak polityki prywatności"));
        }
        if (!f.thankYou.trim()) {
          s -= 0.1;
          notes.add(tx(lang, "brak wiadomości z podziękowaniem"));
        }
        sum += Math.max(0, s);
      }
      const score = sum / ads.length;
      return score >= 0.95
        ? { score: 1, why: tx(lang, "Formularz ma tylko pola, których potrzebuje dział sprzedaży: wypełnia się jednym kliknięciem danymi z profilu, więc dużo osób go wysyła.") }
        : {
            score,
            why: tx(lang, "Formularz: {list}. Każde dodatkowe pole i pytanie zmniejsza liczbę wysłanych formularzy, a brak pola, którego potrzebuje sprzedaż, oznacza telefon z pytaniem po fakcie.", { list: [...notes].join(", ") }),
            fix: tx(lang, "Zostaw imię, nazwisko i e-mail oraz tylko te pola, o które prosi brief. Dodaj adres polityki prywatności i podziękowanie z informacją, co dalej."),
          };
    },
  },
];

/** Etykiety pozycji oceny zapisane jako tekst (do słownika: lib/ads/i18n/keys-grade.ts). */
export function checkLabels(): string[] {
  return [...CHECKS, ...GOOGLE_CHECKS, ...GUARDS].flatMap((c) => (typeof c.label === "string" ? [c.label] : []));
}

/** Kampania, w której nic się nie wyświetla, nie dostaje punktów (inaczej „wyłącz wszystko” zaliczałoby błędy). */
function notLive(maxPoints: number, lang?: Lang): Grade {
  return finish(
    [
      {
        id: "live",
        label: tx(lang, "Kampania się wyświetla"),
        earned: 0,
        max: 100,
        ok: false,
        why: tx(lang, "Kampania, wszystkie zestawy albo wszystkie reklamy są wyłączone: nic się nie wyświetli i nic nie sprzeda."),
        fix: tx(lang, "Włącz kampanię oraz co najmniej jeden zestaw (grupę) i reklamę."),
      },
    ],
    maxPoints,
  );
}

/** Ocena kampanii w scenariuszu „brief”. */
export function gradeCampaign(c: Campaign, ctx: GradeCtx): Grade {
  if (!isLive(c)) return notLive(ctx.scenario.maxPoints, ctx.lang);
  const items: GradeItem[] = [];
  for (const check of ctx.platform.id === "google" ? GOOGLE_CHECKS : CHECKS) {
    if (check.only && !check.only.includes(ctx.platform.id)) continue;
    const r = check.run(c, ctx);
    if (!r) continue;
    const score = Math.max(0, Math.min(1, r.score));
    const earned = Math.round(score * check.max * 10) / 10;
    const slide = ctx.platform.slides?.[check.id] ?? check.slide;
    const label = typeof check.label === "string" ? tx(ctx.lang, check.label) : check.label(ctx.platform, ctx.lang);
    items.push({ id: check.id, label, earned, max: check.max, ok: score >= 0.95, why: r.why, fix: score >= 0.95 ? undefined : r.fix, slide });
  }
  for (const guard of GUARDS) {
    const r = guard.run(c, ctx);
    if (r) items.push({ id: guard.id, label: tx(ctx.lang, guard.label), earned: 0, max: guard.max, ok: false, ...r });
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
  if (!isLive(c)) return notLive(ctx.scenario.maxPoints, ctx.lang);
  const seeds = ctx.scenario.seeds ?? [];
  const per = seeds.length ? 70 / seeds.length : 0;
  const items: GradeItem[] = seeds.map((s) => {
    const fixed = !s.present(c);
    const done = fixed ? 1 : Math.max(0, Math.min(0.9, s.partly?.(c) ?? 0));
    return { id: `seed:${s.id}`, label: s.label, earned: Math.round(per * done * 10) / 10, max: Math.round(per * 10) / 10, ok: fixed, why: s.why, fix: fixed ? undefined : s.fix, slide: s.slide };
  });
  const general = gradeCampaign(c, ctx);
  items.push({
    id: "general",
    label: tx(ctx.lang, "Jakość całej kampanii po poprawkach"),
    earned: Math.round(general.pct * 0.3 * 10) / 10,
    max: 30,
    ok: general.pct >= 90,
    why:
      general.pct >= 90
        ? tx(ctx.lang, "Po poprawkach kampania jest zgodna z dobrymi praktykami.")
        : tx(ctx.lang, "Ogólna ocena konfiguracji: {pct}%. {list}.", { pct: general.pct, list: general.items.filter((i) => !i.ok).map((i) => i.label).slice(0, 3).join(", ") }),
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
    .map(([id, s]) => ({ id, label: s.label, // „guard:” jest w ocenie tylko wtedy, gdy błąd wystąpił, więc odsetek liczy się od wszystkich kampanii.
      failPct: Math.round((s.fail / (id.startsWith("guard:") ? grades.length : s.total)) * 100), slide: s.slide }))
    .filter((x) => x.failPct > 0)
    .sort((a, b) => b.failPct - a.failPct);
}
