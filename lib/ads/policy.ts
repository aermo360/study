/**
 * Weryfikacja reklamy (uproszczone zasady reklamowe Meta i TikToka, w tych punktach zgodne). Odrzucona reklama nie emituje się w symulacji.
 * Reguły są po polsku i celowo wyłapują typowe błędy studentów, a nie wszystkie przypadki z regulaminu
 * (teksty reklam są po polsku, bo kampanie są na polski rynek); tytuły i wyjaśnienia uwag są w języku gracza.
 */
import { tx, type Lang } from "./i18n";
import type { Ad, Campaign, PlatformId, SlideRef } from "./model";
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

// ── Zaostrzona weryfikacja (zdarzenie „nalot moderacji”, MarketMods.strictPolicy) ──
// Bez trybu zaostrzonego te reguły nic nie zgłaszają: zwykła weryfikacja zostaje bez zmian.

/** „Gwarantujemy”, „gwarantowany efekt”… (zwykła „gwarancja 2 lata” przechodzi: to warunek sprzedaży, nie obietnica efektu). */
const STRICT_GUARANTEE = /gwarant\p{L}*/iu;
/** „100%” jako obietnica; skład materiału („100% bawełny”) przechodzi. */
const STRICT_HUNDRED = /(?<![\d,.])100\s?%(?!\s*(bawełn|wełn|lnu|lnian|jedwab|kaszmir|merino|poliest|wiskoz|skór))/iu;
/** Stopień najwyższy i „numer 1” (np. „najlepszy w Polsce”), dozwolone tylko ze źródłem w tekście. */
const STRICT_BEST = /(najlepsz|najtańsz|najszybsz|najskuteczniejsz|najwyższ\p{L}*\s+jakoś|bezkonkurencyjn|niezrównan|nr\s?1(?!\d)|numer\s?(1|jeden)(?!\d)|#1(?!\d)|lider\p{L}*\s+rynku)/iu;
/** Wskazanie dowodu przy stopniu najwyższym: źródło, ranking, badanie albo przypis. */
const PROOF = /(według|wg[.\s]|źródł|ranking|badani|plebiscyt|\*)/iu;
/** „Za darmo”, „gratis”, „bezpłatny”: wolno tylko, gdy klient naprawdę coś rozdaje (truth.free). */
const STRICT_FREE = /(za darmo|darmow\p{L}*|gratis\p{L}*|bezpłatn\p{L}*)/iu;

// ── Reddit (zasady reklamowe Reddita; tylko scenariusze z platform: "reddit") ──

/** Sugerowanie poparcia Reddita albo moderatorów społeczności (Reddit zabrania używać marki Reddit jako rekomendacji). */
const REDDIT_ENDORSE = /(reddit (poleca|rekomenduje)|polecan\p{L}* przez reddit|oficjaln\p{L}* partner\p{L}* reddit|moderatorzy (r\/\S+ )?polecaj|zatwierdzon\p{L}* przez moderator)/iu;
/** Prośba o głosy i karmę (manipulowanie głosowaniem). */
const REDDIT_VOTES = /(daj(cie)? upvote|zostaw(cie)? upvote|upvote('?uj|ujcie)|łapk\p{L}* w górę|dajcie plusa|za upvote|karm[aęy] za)/iu;
/** Udawanie zwykłego użytkownika (reklama nie może ukrywać, że jest reklamą). */
const REDDIT_UNDERCOVER = /(nie jestem (z|pracownikiem) (firmy|tej firmy)|to nie (jest )?reklama|niesponsorowan|zwykły użytkownik,? polecam|nikt mi nie płaci)/iu;
const REDDIT_POLICY_SLIDE: SlideRef = { deck: "sma-cw-5", slide: 8 };

function redditFindings(text: string, lang: Lang | undefined): PolicyFinding[] {
  const out: PolicyFinding[] = [];
  if (REDDIT_ENDORSE.test(text)) {
    out.push({
      code: "reddit_endorse",
      level: "reject",
      title: tx(lang, "Sugerowanie poparcia Reddita"),
      why: tx(lang, "Reklama nie może sugerować, że poleca ją Reddit albo moderatorzy społeczności. Marka Reddit i nazwy subredditów to nie Twoja rekomendacja."),
      slide: REDDIT_POLICY_SLIDE,
    });
  }
  if (REDDIT_VOTES.test(text)) {
    out.push({
      code: "reddit_votes",
      level: "reject",
      title: tx(lang, "Prośba o upvote’y"),
      why: tx(lang, "Proszenie o głosy (upvote) i karmę to manipulowanie głosowaniem: Reddit odrzuca takie reklamy. Zaproś do pytań w komentarzach, nie do klikania strzałki."),
      slide: REDDIT_POLICY_SLIDE,
    });
  }
  if (REDDIT_UNDERCOVER.test(text)) {
    out.push({
      code: "reddit_undercover",
      level: "reject",
      title: tx(lang, "Reklama udaje zwykły post"),
      why: tx(lang, "Reklama musi być rozpoznawalna jako reklama (ma etykietę „Promoted”). Tekst „nie jestem z firmy”, „to nie reklama” wprowadza w błąd i zostanie odrzucony."),
      slide: REDDIT_POLICY_SLIDE,
    });
  }
  return out;
}

export type ReviewOptions = {
  /** Zaostrzona weryfikacja (nalot moderacji): dodatkowe reguły „strict_*” odrzucają reklamę. */
  strict?: boolean;
  /** Język tytułów i wyjaśnień (lib/ads/i18n; brak = polski). */
  lang?: Lang;
};

function strictFindings(text: string, scenario: Pick<Scenario, "truth">, lang: Lang | undefined): PolicyFinding[] {
  const out: PolicyFinding[] = [];
  if (STRICT_GUARANTEE.test(text)) {
    out.push({
      code: "strict_guarantee",
      level: "reject",
      title: tx(lang, "Gwarancja efektu"),
      why: tx(lang, "W czasie zaostrzonej weryfikacji każde „gwarantujemy” i „gwarantowany” jest odrzucane: reklamodawca nie może obiecać wyniku, którego nie kontroluje. Opisz, co klient dostaje (np. „zwrot do 30 dni”), zamiast obiecywać efekt."),
      slide: POLICY_SLIDE,
    });
  }
  if (STRICT_HUNDRED.test(text)) {
    out.push({
      code: "strict_hundred",
      level: "reject",
      title: tx(lang, "Obietnica „100%”"),
      why: tx(lang, "„100% skuteczności”, „100% zadowolenia” to obietnica bez pokrycia, więc przy zaostrzonej weryfikacji reklama jest odrzucana. Skład materiału („100% bawełny”) jest w porządku."),
      slide: POLICY_SLIDE,
    });
  }
  if (STRICT_BEST.test(text) && !PROOF.test(text)) {
    out.push({
      code: "strict_best",
      level: "reject",
      title: tx(lang, "Stopień najwyższy bez dowodu"),
      why: tx(lang, "„Najlepszy w Polsce”, „najtańszy”, „nr 1” wymagają źródła (ranking, badanie, przypis). Bez niego przy zaostrzonej weryfikacji reklama jest odrzucana jako wprowadzająca w błąd. Napisz konkret: cenę, czas dostawy, liczbę opinii."),
      slide: POLICY_SLIDE,
    });
  }
  if (!scenario.truth.free && STRICT_FREE.test(text)) {
    out.push({
      code: "strict_free",
      level: "reject",
      title: tx(lang, "„Za darmo”, choć oferta nie jest darmowa"),
      why: tx(lang, "Klient niczego nie rozdaje, a reklama obiecuje „darmowe” albo „gratis”. Przy zaostrzonej weryfikacji to odrzucenie za wprowadzanie w błąd. Pisz tylko o tym, co jest w ofercie z briefu."),
      slide: POLICY_SLIDE,
    });
  }
  return out;
}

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
export function reviewAd(ad: Ad, campaign: Campaign, scenario: Pick<Scenario, "brief" | "truth"> & { platform?: PlatformId }, opts: ReviewOptions = {}): PolicyFinding[] {
  const out: PolicyFinding[] = [];
  const lang = opts.lang;
  const rsa = ad.rsa ? [...ad.rsa.headlines, ...ad.rsa.descriptions].map((x) => x.text) : [];
  // Treść posta (Reddit) dopisujemy tylko, gdy jest: inne platformy sprawdzają dokładnie ten sam tekst co wcześniej.
  const text = [ad.primaryText, ad.headline, ad.description, ...rsa, ...(ad.body ? [ad.body] : [])].join(" ");

  if (HEALTH.test(text) || GUARANTEE.test(text)) {
    out.push({
      code: "health",
      level: "reject",
      title: tx(lang, "Obietnice zdrowotne lub nierealne efekty"),
      why: tx(lang, "Reklama nie może obiecywać efektów zdrowotnych ani „gwarantowanych” rezultatów. Platformy odrzucają takie teksty automatycznie."),
      slide: POLICY_SLIDE,
    });
  }
  if (PERSONAL.test(text)) {
    out.push({
      code: "personal",
      level: "reject",
      title: tx(lang, "Sugerowanie cech osobistych"),
      why: tx(lang, "Nie wolno pisać tak, jakby reklama wiedziała coś o zdrowiu, finansach czy sytuacji życiowej odbiorcy („Masz depresję?”). Zamiast tego mów o produkcie."),
      slide: POLICY_SLIDE,
    });
  }
  if (ad.media.some((m) => m.kind === "upload" && m.declared.style === "beforeAfter") && /(skór|wag|odchud|zmarszcz|trądzik)/i.test(text)) {
    out.push({
      code: "before_after",
      level: "reject",
      title: tx(lang, "Zdjęcia „przed i po”"),
      why: tx(lang, "Zestawienia „przed i po” przy wyglądzie lub zdrowiu są zakazane: sugerują nierealne efekty."),
      slide: POLICY_SLIDE,
    });
  }
  if (scenario.truth.special.some((s) => !campaign.specialCategories.includes(s))) {
    out.push({
      code: "special",
      level: "reject",
      title: tx(lang, "Niezadeklarowana kategoria reklam specjalnych"),
      why: tx(lang, "Reklamy ofert pracy, kredytów i mieszkań muszą być oznaczone jako kategoria specjalna. Bez tego zostaną odrzucone."),
      slide: POLICY_SLIDE,
    });
  }
  const host = ad.url ? hostOf(ad.url) : null;
  if (ad.url && host !== null && host !== scenario.brief.domain && !host.endsWith(`.${scenario.brief.domain}`)) {
    out.push({
      code: "landing",
      level: "reject",
      title: tx(lang, "Niedziałająca strona docelowa"),
      why: tx(lang, "Adres prowadzi do {host}, a strona klienta to {domain}. Literówka w domenie = odrzucenie albo płacenie za kliknięcia w błąd 404.", { host, domain: scenario.brief.domain }),
    });
  }
  const l = letters(text);
  if (l.all >= 15 && l.upper / l.all > 0.5) {
    out.push({
      code: "caps",
      level: "warn",
      title: tx(lang, "Nadmiar wielkich liter"),
      why: tx(lang, "Tekst pisany WIELKIMI LITERAMI wygląda jak spam i może zostać ograniczony."),
    });
  }
  if (/[!?]{3,}/.test(text)) {
    out.push({ code: "punctuation", level: "warn", title: tx(lang, "Nadmiar wykrzykników"), why: tx(lang, "„!!!” obniża ocenę jakości reklamy i wygląda jak spam.") });
  }
  if (scenario.platform === "reddit") out.push(...redditFindings(text, lang));
  if (opts.strict) out.push(...strictFindings(text, scenario, lang));
  return out;
}

/** Id reklam odrzuconych w weryfikacji. */
export function rejectedAds(c: Campaign, scenario: Pick<Scenario, "brief" | "truth"> & { platform?: PlatformId }, opts: ReviewOptions = {}): Set<string> {
  const out = new Set<string>();
  for (const s of c.adSets) for (const ad of s.ads) if (reviewAd(ad, c, scenario, opts).some((f) => f.level === "reject")) out.add(ad.id);
  return out;
}
