/** Brief: sklep i serwis rowerowy „Szprycha”, sprzedaż w tygodniu Black Friday, wysyłka w całej Polsce. */
import { emptyCampaign } from "../draft";
import { zl } from "../format";
import type { Scenario } from "../scenario-types";
import { ad, adSet, audience, campaign, lib, UTM } from "./build";

const BUDGETS = [800, 960, 1120];

export function szprychaBrief(variant: number): Scenario {
  const total = BUDGETS[variant % BUDGETS.length];
  const page = "Szprycha Rowery";
  return {
    id: "meta-brief-szprycha",
    platform: "meta",
    kind: "brief",
    title: "Szprycha: Black Friday",
    lead: "Sklep rowerowy chce sprzedać akcesoria i rowery w tygodniu Black Friday.",
    minutes: 35,
    maxPoints: 100,
    ready: true,
    client: { name: "Szprycha", industry: "Sklep i serwis rowerowy", page, about: "Sklep internetowy z rowerami, częściami i akcesoriami oraz serwis we Wrocławiu. Wysyłka w całej Polsce." },
    today: "2026-11-20",
    brief: {
      goal: "sales",
      paragraphs: [
        "Cześć! Na Black Friday robimy -30% na akcesoria i -15% na rowery w sklepie internetowym szprycha.pl. Wysyłamy w całej Polsce.",
        `Mamy ${zl(total)} na całą akcję, czyli 8 dni (od poniedziałku 23 do poniedziałku 30 listopada włącznie). Chodzi nam o sprzedaż w sklepie, nie o polubienia.`,
        "Piksel mamy założony od dawna i mierzy zakupy. Najwięcej kupują osoby, które jeżdżą rekreacyjnie i dojeżdżają rowerem do pracy, w wieku mniej więcej 25–54 lata, kobiety i mężczyźni.",
        "W bibliotece są nasze materiały: zdjęcia, grafiki i nagranie, które mechanik zrobił telefonem. Wybierzcie, co zadziała najlepiej.",
      ],
      facts: [
        { label: "Cel", value: "Sprzedaż w sklepie internetowym" },
        { label: "Budżet", value: `${zl(total)} na cały okres` },
        { label: "Termin", value: "23–30 listopada 2026 (8 dni)" },
        { label: "Rynek", value: "Cała Polska (wysyłka)" },
        { label: "Średni koszyk", value: "260 zł" },
        { label: "Marża", value: "35%" },
        { label: "Koszt zakupu w zeszłym roku", value: "ok. 45 zł" },
        { label: "Strona", value: "https://szprycha.pl/black-friday" },
      ],
      domain: "szprycha.pl",
      aov: 260,
      margin: 0.35,
      budget: { kind: "lifetime", amount: total },
      start: "2026-11-23",
      end: "2026-11-30",
      cpa: 45,
      outcome: "Zakupy",
    },
    truth: {
      geo: [{ id: "PL" }],
      ageMin: 25,
      ageMax: 54,
      gender: "all",
      interests: ["cycling", "mtb", "bike-touring", "outdoor"],
      cvr: 0.04,
      objectives: ["sales"],
      goals: ["conversions", "value"],
      event: "purchase",
      ctas: ["shop_now", "order_now", "learn_more"],
      special: [],
      bestCreatives: ["sz-ugc-reel", "sz-ugc-photo", "sz-bf-product", "sz-catalog"],
    },
    creatives: ["sz-bf-product", "sz-ugc-reel", "sz-bf-text", "sz-lifestyle", "sz-spot", "sz-catalog", "sz-ugc-photo"],
    start: emptyCampaign("c-start"),
    reference: campaign({
      id: "c-ref",
      name: "Szprycha | Sprzedaż | Black Friday 2026",
      objective: "sales",
      adSets: [
        adSet({
          id: "s-ref",
          name: "PL | 25–54 | Advantage+",
          start: "2026-11-23",
          end: "2026-11-30",
          budget: { kind: "lifetime", amount: total },
          audience: audience({ advantagePlus: true, ageMin: 25, ageMax: 54, interests: ["cycling"] }),
          ads: [
            ad({ id: "a-ref-1", name: "Mechanik | 9:16", identity: page, format: "video", media: [lib("sz-ugc-reel")], primaryText: "Do niedzieli przegląd zimowy i akcesoria taniej o 30%. Wysyłamy w całej Polsce.", headline: "Black Friday w Szprysze", cta: "shop_now", url: "https://szprycha.pl/black-friday", urlParams: UTM("bf2026") }),
            ad({ id: "a-ref-2", name: "Produkt | 4:5", identity: page, media: [lib("sz-bf-product")], primaryText: "Akcesoria -30%, rowery -15%. Tylko do 30 listopada.", headline: "Rowery i akcesoria taniej", cta: "shop_now", url: "https://szprycha.pl/black-friday", urlParams: UTM("bf2026") }),
          ],
        }),
      ],
    }),
  };
}
