/**
 * Brief TikTok: marka etui „Kropka” dla grupy 18–34, premiera linii Shield i współpraca z twórczynią (Spark Ads).
 * Warianty gracza różnią się budżetem i kodem rabatowym twórczyni.
 */
import { emptyCampaign } from "../draft";
import { zl } from "../format";
import { tx, type Lang } from "../i18n";
import type { Scenario } from "../scenario-types";
import { ad, adSet, audience, campaign, lib, UTM_TT } from "./build";

const VARIANTS = [
  { budget: 840, code: "OLA15" },
  { budget: 980, code: "OLA20" },
  { budget: 1120, code: "KROPKA15" },
];

export function kropkaBrief(variant: number, lang?: Lang): Scenario {
  const v = VARIANTS[variant % VARIANTS.length];
  const page = "Kropka";
  return {
    id: "tiktok-brief-kropka",
    platform: "tiktok",
    kind: "brief",
    title: tx(lang, "Kropka: premiera na TikToku"),
    lead: tx(lang, "Marka etui chce sprzedać nową linię młodym klientom. Twórczyni dała dostęp do swojego filmu (Spark Ads)."),
    minutes: 35,
    maxPoints: 100,
    ready: true,
    client: { name: "Kropka", industry: tx(lang, "Etui i akcesoria do telefonów"), page, about: tx(lang, "Polska marka etui i akcesoriów do telefonów. Sklep internetowy kropkacase.pl, wysyłka w całej Polsce."), accounts: ["@kropka.case", "@ola.vibes"], posts: { "@ola.vibes": ["kr-creator-spark"] } },
    today: "2027-01-08",
    brief: {
      goal: "sales",
      paragraphs: [
        tx(lang, "Hej! Od poniedziałku 11 stycznia startujemy z nową linią etui Kropka Shield (wytrzymują upadek z 2 metrów). Sprzedajemy tylko w sklepie kropkacase.pl, wysyłka w całej Polsce."),
        tx(lang, "Na tydzień kampanii (11–17 stycznia) mamy {budget}. Liczy się sprzedaż, nie wyświetlenia. Piksel TikTok jest na stronie i mierzy płatności.", { budget: zl(v.budget) }),
        tx(lang, "Kupują głównie osoby 18–34 lata, dziewczyny i chłopaki. Twórczyni @ola.vibes nagrała film, w którym upuszcza telefon ze schodów, i dała nam kod autoryzacji Spark Ads. Kod rabatowy dla jej widzów: {code}.", { code: v.code }),
        tx(lang, "W bibliotece są też nasze materiały: spot z agencji, poziomy film z telewizji, zdjęcie produktu i nagranie testu upadku. Wybierzcie, co zadziała na TikToku."),
      ],
      facts: [
        { label: tx(lang, "Cel"), value: tx(lang, "Sprzedaż w {domain}", { domain: "kropkacase.pl" }) },
        { label: tx(lang, "Budżet"), value: tx(lang, "{budget} na cały okres", { budget: zl(v.budget) }) },
        { label: tx(lang, "Termin"), value: tx(lang, "11–17 stycznia 2027") },
        { label: tx(lang, "Rynek"), value: tx(lang, "Cała Polska (wysyłka)") },
        { label: tx(lang, "Grupa"), value: tx(lang, "{ages} lata", { ages: "18–34" }) },
        { label: tx(lang, "Średni koszyk"), value: "89 zł" },
        { label: tx(lang, "Marża"), value: "60%" },
        { label: tx(lang, "Koszt zakupu w poprzedniej kampanii"), value: tx(lang, "ok. {amount}", { amount: "30 zł" }) },
        { label: "Spark Ads", value: tx(lang, "Post {account} (autoryzacja aktywna)", { account: "@ola.vibes" }) },
        { label: tx(lang, "Strona"), value: "https://kropkacase.pl/shield" },
        { label: tx(lang, "Analityka"), value: tx(lang, "Google Analytics: linki z parametrami UTM") },
      ],
      domain: "kropkacase.pl",
      aov: 89,
      margin: 0.6,
      budget: { kind: "lifetime", amount: v.budget },
      start: "2027-01-11",
      end: "2027-01-17",
      cpa: 30,
      outcome: tx(lang, "Zamówienia"),
    },
    truth: {
      geo: [{ id: "PL" }],
      ageMin: 18,
      ageMax: 34,
      gender: "all",
      interests: ["phone-accessories", "tech", "fashion", "video-tech", "creator-unboxing"],
      cvr: 0.03,
      objectives: ["sales"],
      goals: ["conversions", "value"],
      event: "purchase",
      ctas: ["shop_now", "order_now", "learn_more"],
      special: [],
      bestCreatives: ["kr-creator-spark", "kr-drop-test"],
      spark: true,
    },
    creatives: ["kr-creator-spark", "kr-drop-test", "kr-spot", "kr-lifestyle", "kr-product-sq", "kr-banner"],
    start: emptyCampaign("c-start"),
    reference: campaign({
      id: "c-ref",
      name: "Kropka | Sprzedaż | Shield 01.2027",
      objective: "sales",
      adSets: [
        adSet({
          id: "s-ref",
          name: "PL | 18–34 | automatyczne",
          start: "2027-01-11",
          end: "2027-01-17",
          budget: { kind: "lifetime", amount: v.budget },
          audience: audience({ advantagePlus: true, ageMin: 18, ageMax: 34, interests: ["phone-accessories"] }),
          ads: [
            ad({
              id: "a-ref-1",
              name: "Spark | @ola.vibes",
              identity: "@ola.vibes",
              spark: true,
              format: "video",
              media: [lib("kr-creator-spark")],
              primaryText: `Telefon spadł ze schodów i zero rys. Kod ${v.code} na Kropka Shield.`,
              cta: "shop_now",
              url: "https://kropkacase.pl/shield",
              urlParams: UTM_TT("shield_0127"),
            }),
            ad({
              id: "a-ref-2",
              name: "Test upadku | 9:16",
              identity: page,
              format: "video",
              media: [lib("kr-drop-test")],
              primaryText: "3 etui, 2 metry. Zobacz, które przeżyło. Kropka Shield.",
              cta: "shop_now",
              url: "https://kropkacase.pl/shield",
              urlParams: UTM_TT("shield_0127"),
            }),
          ],
        }),
      ],
    }),
  };
}
