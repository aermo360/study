/**
 * Weryfikacja reklamy (uproszczone zasady reklamowe Meta i TikToka, w tych punktach zgodne). Odrzucona reklama nie emituje się w symulacji.
 * Reguły są po polsku i celowo wyłapują typowe błędy studentów, a nie wszystkie przypadki z regulaminu.
 */
import type { Ad, Campaign, SlideRef } from "./model";
import type { Scenario } from "./scenario-types";

export type PolicyFinding = {
  code: string;
  level: "reject" | "warn";
  title: string;
  why: string;
  slide?: SlideRef;
};

const POLICY_SLIDE: SlideRef = { deck: "sma-cw-1", slide: 28 };

const HEALTH = /(schudnij|schudniesz|odchudz|wylecz|uleczy|działa(ją)? lepiej niż leki|\d+\s?kg w \d+\s?(dni|tyg)|bez diety|cudown\w* efekt)/i;
const PERSONAL =
  /\b(masz|jesteś|czy jesteś|cierpisz na)\s+(nadwag\w*|otyło\w*|cukrzyc\w*|depresj\w*|długi|zadłużon\w*|bezrobotn\w*|chor\w*|łysy|łysiejesz|samotn\w*|po rozwodzie)/i;
const GUARANTEE = /gwarantujemy\s+(efekt|wynik|zdrow|szczęś)/i;

function letters(text: string): { all: number; upper: number } {
  let all = 0;
  let upper = 0;
  for (const ch of text) {
    if (ch.toLowerCase() !== ch.toUpperCase()) {
      all++;
      if (ch === ch.toUpperCase()) upper++;
    }
  }
  return { all, upper };
}

function hostOf(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

/** Wszystkie uwagi do jednej reklamy. */
export function reviewAd(ad: Ad, campaign: Campaign, scenario: Pick<Scenario, "brief" | "truth">): PolicyFinding[] {
  const out: PolicyFinding[] = [];
  const rsa = ad.rsa ? [...ad.rsa.headlines, ...ad.rsa.descriptions].map((x) => x.text) : [];
  const text = [ad.primaryText, ad.headline, ad.description, ...rsa].join(" ");

  if (HEALTH.test(text) || GUARANTEE.test(text)) {
    out.push({
      code: "health",
      level: "reject",
      title: "Obietnice zdrowotne lub nierealne efekty",
      why: "Reklama nie może obiecywać efektów zdrowotnych ani „gwarantowanych” rezultatów. Platformy odrzucają takie teksty automatycznie.",
      slide: POLICY_SLIDE,
    });
  }
  if (PERSONAL.test(text)) {
    out.push({
      code: "personal",
      level: "reject",
      title: "Sugerowanie cech osobistych",
      why: "Nie wolno pisać tak, jakby reklama wiedziała coś o zdrowiu, finansach czy sytuacji życiowej odbiorcy („Masz depresję?”). Zamiast tego mów o produkcie.",
      slide: POLICY_SLIDE,
    });
  }
  if (ad.media.some((m) => m.kind === "upload" && m.declared.style === "beforeAfter") && /(skór|wag|odchud|zmarszcz|trądzik)/i.test(text)) {
    out.push({
      code: "before_after",
      level: "reject",
      title: "Zdjęcia „przed i po”",
      why: "Zestawienia „przed i po” przy wyglądzie lub zdrowiu są zakazane: sugerują nierealne efekty.",
      slide: POLICY_SLIDE,
    });
  }
  if (scenario.truth.special.some((s) => !campaign.specialCategories.includes(s))) {
    out.push({
      code: "special",
      level: "reject",
      title: "Niezadeklarowana kategoria reklam specjalnych",
      why: "Reklamy ofert pracy, kredytów i mieszkań muszą być oznaczone jako kategoria specjalna. Bez tego zostaną odrzucone.",
      slide: POLICY_SLIDE,
    });
  }
  const host = ad.url ? hostOf(ad.url) : null;
  if (ad.url && host !== null && host !== scenario.brief.domain && !host.endsWith(`.${scenario.brief.domain}`)) {
    out.push({
      code: "landing",
      level: "reject",
      title: "Niedziałająca strona docelowa",
      why: `Adres prowadzi do ${host}, a strona klienta to ${scenario.brief.domain}. Literówka w domenie = odrzucenie albo płacenie za kliknięcia w błąd 404.`,
    });
  }
  const l = letters(text);
  if (l.all >= 15 && l.upper / l.all > 0.5) {
    out.push({
      code: "caps",
      level: "warn",
      title: "Nadmiar wielkich liter",
      why: "Tekst pisany WIELKIMI LITERAMI wygląda jak spam i może zostać ograniczony.",
    });
  }
  if (/[!?]{3,}/.test(text)) {
    out.push({ code: "punctuation", level: "warn", title: "Nadmiar wykrzykników", why: "„!!!” obniża ocenę jakości reklamy i wygląda jak spam." });
  }
  return out;
}

/** Id reklam odrzuconych w weryfikacji. */
export function rejectedAds(c: Campaign, scenario: Pick<Scenario, "brief" | "truth">): Set<string> {
  const out = new Set<string>();
  for (const s of c.adSets) for (const ad of s.ads) if (reviewAd(ad, c, scenario).some((f) => f.level === "reject")) out.add(ad.id);
  return out;
}
