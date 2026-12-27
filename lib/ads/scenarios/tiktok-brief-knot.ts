/**
 * Krótki brief TikTok (ok. 10 min, gra „Wojna agencji”): świece sojowe „Knot”, sklep internetowy, cała Polska.
 * Mało decyzji: cel „Sprzedaż” z pikselem, budżet całkowity na tydzień, pionowe filmy z hookiem zamiast spotu z logo
 * i poziomego filmu z YouTube. Warianty: budżet i kod rabatowy.
 */
import { emptyCampaign } from "../draft";
import { zl } from "../format";
import { tx, type Lang } from "../i18n";
import type { Scenario } from "../scenario-types";
import { ad, adSet, audience, campaign, lib, UTM_TT } from "./build";

const VARIANTS = [
  { budget: 700, code: "KNOT10" },
  { budget: 840, code: "CIEPLO10" },
  { budget: 980, code: "WIECZOR10" },
];

const DOMAIN = "knot-swiece.pl";

export function knotBrief(variant: number, lang?: Lang): Scenario {
  const v = VARIANTS[variant % VARIANTS.length];
  const page = "Knot";
  const url = `https://${DOMAIN}/zimowa`;
  return {
    id: "tiktok-brief-knot",
    platform: "tiktok",
    kind: "brief",
    title: tx(lang, "Knot: świece na TikToku"),
    lead: tx(lang, "Mała manufaktura świec chce sprzedać zimową kolekcję w sklepie internetowym."),
    minutes: 10,
    maxPoints: 100,
    ready: true,
    client: { name: "Knot", industry: tx(lang, "Świece sojowe (manufaktura)"), page, about: tx(lang, "Ręcznie robione świece sojowe z drewnianym knotem. Sklep internetowy knot-swiece.pl, wysyłka w całej Polsce."), accounts: ["@knot.swiece"] },
    today: "2027-01-08",
    brief: {
      goal: "sales",
      paragraphs: [
        tx(lang, "Robimy świece sojowe z drewnianym knotem, który trzaska jak kominek. Sprzedajemy tylko w sklepie knot-swiece.pl, wysyłka w całej Polsce."),
        tx(lang, "Na tydzień 11–17 stycznia mamy {budget}. Chcemy sprzedaży zimowej kolekcji, a nie wyświetleń. Piksel TikTok jest na stronie i mierzy płatności. Kod dla widzów: {code}.", { budget: zl(v.budget), code: v.code }),
        tx(lang, "Kupują głównie osoby 18–44 lata, które urządzają mieszkanie. W bibliotece są nasze filmy i zdjęcia. Wybierzcie te, które zatrzymają kciuk."),
      ],
      facts: [
        { label: tx(lang, "Cel"), value: tx(lang, "Sprzedaż w {domain}", { domain: DOMAIN }) },
        { label: tx(lang, "Budżet"), value: tx(lang, "{budget} na cały okres", { budget: zl(v.budget) }) },
        { label: tx(lang, "Termin"), value: tx(lang, "11–17 stycznia 2027") },
        { label: tx(lang, "Rynek"), value: tx(lang, "Cała Polska (wysyłka)") },
        { label: tx(lang, "Grupa"), value: tx(lang, "{ages} lata", { ages: "18–44" }) },
        { label: tx(lang, "Średni koszyk"), value: "110 zł" },
        { label: tx(lang, "Marża"), value: "55%" },
        { label: tx(lang, "Strona"), value: url },
        { label: tx(lang, "Analityka"), value: tx(lang, "Google Analytics: linki z parametrami UTM") },
      ],
      domain: DOMAIN,
      aov: 110,
      margin: 0.55,
      budget: { kind: "lifetime", amount: v.budget },
      start: "2027-01-11",
      end: "2027-01-17",
      cpa: 35,
      outcome: tx(lang, "Zamówienia"),
    },
    truth: {
      geo: [{ id: "PL" }],
      ageMin: 18,
      ageMax: 44,
      gender: "all",
      interests: ["home-decor", "gifts", "video-home"],
      cvr: 0.03,
      objectives: ["sales"],
      goals: ["conversions", "value"],
      event: "purchase",
      ctas: ["shop_now", "order_now", "learn_more"],
      special: [],
      bestCreatives: ["kn-pour", "kn-unbox"],
    },
    creatives: ["kn-pour", "kn-unbox", "kn-spot", "kn-catalog", "kn-lifestyle"],
    start: emptyCampaign("c-start"),
    reference: campaign({
      id: "c-ref",
      name: "Knot | Sprzedaż | Zimowa 01.2027",
      objective: "sales",
      adSets: [
        adSet({
          id: "s-ref",
          name: "PL | 18–44 | automatyczne",
          start: "2027-01-11",
          end: "2027-01-17",
          budget: { kind: "lifetime", amount: v.budget },
          audience: audience({ advantagePlus: true, ageMin: 18, ageMax: 44, interests: ["home-decor"] }),
          ads: [
            ad({ id: "a-ref-1", name: "Nalewanie wosku | 9:16", identity: page, format: "video", media: [lib("kn-pour")], primaryText: `Drewniany knot trzaska jak kominek. Zimowa kolekcja, kod ${v.code}.`, cta: "shop_now", url, urlParams: UTM_TT("zimowa_0127") }),
            ad({ id: "a-ref-2", name: "Rozpakowanie | 9:16", identity: page, format: "video", media: [lib("kn-unbox")], primaryText: "Trzy świece sojowe w zestawie za 129 zł. Wysyłka w całej Polsce.", cta: "shop_now", url, urlParams: UTM_TT("zimowa_0127") }),
          ],
        }),
      ],
    }),
  };
}
