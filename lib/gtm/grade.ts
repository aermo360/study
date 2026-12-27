/**
 * Ocena kontenera: kontener przechodzi przez ścieżki scenariusza, a sprawdzenia patrzą na wysłane trafienia.
 * Wynik w tym samym kształcie co w symulatorze reklam (Grade z lib/ads/model), żeby panel i CSV działały tak samo.
 */
import type { Grade, GradeItem } from "../ads/model";
import { installStatus, runJourney, validateContainer } from "./engine";
import { gtx, type Lang } from "./i18n";
import type { GtmDoc } from "./model";
import type { GtmScenario, Runs } from "./scenario-types";

/** Czy kontener działa na stronie: w zadaniu z instalacją tylko po wklejeniu kodu do <head>. */
export function installedOf(s: Pick<GtmScenario, "install">, doc: GtmDoc): boolean {
  return !s.install || installStatus(doc.site?.html ?? "", doc.container.publicId).head;
}

export function runsFor(s: GtmScenario, doc: GtmDoc): Runs {
  const runs: Runs = {};
  const installed = installedOf(s, doc);
  for (const j of s.journeys) runs[j.id] = runJourney(doc.container, s.site, j.steps, j.init, { installed });
  return runs;
}

const RUN_FAILED = "Nie udało się przejść ścieżek z tym kontenerem.";

/** Szkic sprzed kroku instalacji (bez szablonu strony) dostaje szablon startowy zadania. */
export function withSite(doc: GtmDoc, s: Pick<GtmScenario, "install" | "start">): GtmDoc {
  return s.install && !doc.site && s.start.site ? { ...doc, site: s.start.site } : doc;
}

/** `lang`: język tekstów dodanych przez samą ocenę (domyślnie polski, jak ocena zapisywana w bazie). */
export function gradeDoc(s: GtmScenario, doc: GtmDoc, lang: Lang = "pl"): Grade {
  let runs: Runs;
  try {
    runs = runsFor(s, doc);
  } catch {
    // Kontener, którego nie da się przejść (np. skrajnie długie wartości): zero, zamiast błędu akcji.
    return { pct: 0, points: 0, items: s.checks.map((c) => ({ id: c.id, label: c.label, earned: 0, max: c.points, ok: false, why: gtx(lang, "Nie udało się przejść ścieżek z tym kontenerem."), fix: c.fix })) };
  }
  const items: GradeItem[] = s.checks.map((c) => {
    let r: number;
    try {
      const t = c.test(runs, doc);
      r = typeof t === "boolean" ? (t ? 1 : 0) : Math.max(0, Math.min(1, t));
    } catch {
      r = 0;
    }
    const earned = Math.round(c.points * r * 10) / 10;
    return { id: c.id, label: c.label, earned, max: c.points, ok: r >= 0.999, why: c.why, fix: r >= 0.999 ? undefined : c.fix, slide: c.slide };
  });
  const issues = validateContainer(doc.container, lang).filter((i) => i.level === "error");
  if (issues.length && s.kind !== "utm") {
    items.push({
      id: "valid",
      label: gtx(lang, "Kontener bez błędów"),
      earned: 0,
      max: 0,
      ok: false,
      why: gtx(lang, "W kontenerze są błędy: {list}.", { list: issuesList(doc, lang) }),
      fix: gtx(lang, "Popraw błędy pokazane przy „Prześlij”."),
    });
  }
  const max = items.reduce((a, i) => a + i.max, 0);
  const earned = items.reduce((a, i) => a + i.earned, 0);
  const pct = max ? Math.round((earned / max) * 100) : 0;
  return { pct, points: Math.round((pct / 100) * s.maxPoints), items };
}

/** Kara za kolejne publikacje jak w symulatorze reklam (od drugiej −10%, najwyżej −30%). */
export function publishFactor(publishes: number): number {
  return Math.max(0.7, 1 - 0.1 * Math.max(0, publishes - 1));
}

export function withPublishPenalty(g: Grade, publishes: number, maxPoints: number): Grade {
  return { ...g, points: Math.round((g.pct / 100) * maxPoints * publishFactor(publishes)), attempt: publishes };
}

function issuesList(doc: GtmDoc, lang: Lang): string {
  return validateContainer(doc.container, lang)
    .filter((i) => i.level === "error")
    .slice(0, 3)
    .map((i) => `${i.where}: ${i.message}`)
    .join("; ");
}

/**
 * Teksty oceny zapisanej w bazie (po polsku) w języku scenariusza: te same punkty, etykiety i wskazówki przełożone.
 * Pozycja „Kontener bez błędów” nie ma sprawdzenia w scenariuszu: jej teksty składamy od nowa (lista błędów z `doc`).
 */
export function localizeGrade(g: Grade, s: GtmScenario, lang: Lang = "pl", doc?: GtmDoc | null): Grade {
  return {
    ...g,
    items: g.items.map((i) => {
      if (i.id === "valid") {
        const list = doc ? issuesList(doc, lang) : "";
        return {
          ...i,
          label: gtx(lang, "Kontener bez błędów"),
          why: list ? gtx(lang, "W kontenerze są błędy: {list}.", { list }) : gtx(lang, "W kontenerze były błędy przy publikacji."),
          fix: gtx(lang, "Popraw błędy pokazane przy „Prześlij”."),
        };
      }
      const c = s.checks.find((x) => x.id === i.id);
      // Ocena, której nie dało się policzyć, zachowuje swój powód (zamiast zwykłego opisu sprawdzenia).
      const failedRun = i.why === gtx("pl", RUN_FAILED);
      return c ? { ...i, label: c.label, why: failedRun ? gtx(lang, RUN_FAILED) : c.why, fix: i.ok ? undefined : c.fix } : i;
    }),
  };
}

export type StepProgress = { done: boolean | null; tip?: string };

/** Postęp kroków na szkicu (bez punktów): krok zrobiony, gdy wszystkie jego sprawdzenia przechodzą. */
export function progressOf(s: GtmScenario, doc: GtmDoc, lang: Lang = "pl"): StepProgress[] {
  const g = gradeDoc(s, doc, lang);
  return s.steps.map((st) => {
    if (!st.checks.length) return { done: null };
    if (st.constant && doc.container.variables.some((v) => v.type === "constant" && v.value?.trim() === st.constant)) return { done: true };
    const items = g.items.filter((i) => st.checks.includes(i.id));
    const failing = items.find((i) => !i.ok);
    return failing ? { done: false, tip: failing.fix } : { done: true };
  });
}
