/**
 * Brief Reddit (ok. 25 min): „KlawiszLab”, mała krakowska pracownia klawiatur mechanicznych, sklep internetowy.
 * Uczy tego, co na Reddicie najważniejsze: społeczności zamiast szerokiej grupy, natywny post zamiast reklamy
 * (stock, krzykliwa grafika i pionowy film z TikToka przegrywają), ton człowieka z firmy i komentarze, na które
 * zespół odpowiada. Warianty gracza: budżet dzienny i kod rabatowy.
 */
import { emptyCampaign } from "../draft";
import { zl } from "../format";
import { tx, type Lang } from "../i18n";
import type { Scenario } from "../scenario-types";
import { ad, adSet, audience, campaign, lib, UTM_RD } from "./build";

const VARIANTS = [
  { budget: 120, code: "KLAWISZ10" },
  { budget: 150, code: "SOUNDTEST10" },
  { budget: 180, code: "K65-10" },
];

const DOMAIN = "klawiszlab.pl";
const START = "2027-01-11";
const END = "2027-01-24";

export function klawiszBrief(variant: number, lang?: Lang): Scenario {
  const v = VARIANTS[variant % VARIANTS.length];
  const page = "u/KlawiszLab";
  const url = `https://${DOMAIN}/k65`;
  return {
    id: "reddit-brief-klawisz",
    platform: "reddit",
    kind: "brief",
    title: tx(lang, "KlawiszLab: klawiatury na Reddicie"),
    lead: tx(lang, "Pracownia klawiatur mechanicznych chce sprzedawać entuzjastom. Gdzie ich szukać i jak do nich mówić?"),
    minutes: 25,
    maxPoints: 100,
    ready: true,
    client: { name: "KlawiszLab", industry: tx(lang, "Klawiatury mechaniczne (pracownia)"), page, about: tx(lang, "Krakowska pracownia, która składa i smaruje klawiatury mechaniczne. Sklep internetowy klawiszlab.pl, wysyłka w całej Polsce.") },
    today: "2027-01-08",
    brief: {
      goal: "sales",
      paragraphs: [
        tx(lang, "Cześć! Jesteśmy trzyosobową pracownią z Krakowa: składamy klawiatury mechaniczne, sami smarujemy przełączniki i nagrywamy sound testy. Sprzedajemy tylko w sklepie klawiszlab.pl, wysyłka w całej Polsce."),
        tx(lang, "Instagram i TikTok dają nam lajki, ale nie zamówienia. Klienci to entuzjaści, którzy siedzą na Reddicie i czytają r/MechanicalKeyboards, często po angielsku. Chcemy spróbować reklam na Reddicie: {budget} dziennie przez dwa tygodnie, od 11 do 24 stycznia.", { budget: zl(v.budget) }),
        tx(lang, "Liczy się sprzedaż modelu K65 (od 549 zł). Reddit Pixel jest na stronie i mierzy zakupy. Kod dla Redditorów: {code}. Ktoś z nas codziennie odpowiada na pytania, więc komentarzy się nie boimy, ale reklama nie może brzmieć jak ulotka: ta społeczność tego nie znosi.", { code: v.code }),
        tx(lang, "W bibliotece są nasze zdjęcia i filmy, grafika od agencji i film, który zrobiliśmy na TikToka. Wybierzcie, co zadziała na Reddicie."),
      ],
      facts: [
        { label: tx(lang, "Cel"), value: tx(lang, "Sprzedaż K65 w {domain}", { domain: DOMAIN }) },
        { label: tx(lang, "Budżet"), value: tx(lang, "{amount} dziennie", { amount: zl(v.budget) }) },
        { label: tx(lang, "Termin"), value: tx(lang, "11–24 stycznia 2027") },
        { label: tx(lang, "Rynek"), value: tx(lang, "Cała Polska (wysyłka)") },
        { label: tx(lang, "Klienci"), value: tx(lang, "Entuzjaści klawiatur, gracze, programiści") },
        { label: tx(lang, "Średni koszyk"), value: "620 zł" },
        { label: tx(lang, "Marża"), value: "35%" },
        { label: tx(lang, "Koszt zakupu (szacunek)"), value: tx(lang, "ok. {amount}", { amount: "60 zł" }) },
        { label: tx(lang, "Komentarze"), value: tx(lang, "Zespół odpowiada codziennie") },
        { label: tx(lang, "Strona"), value: url },
      ],
      domain: DOMAIN,
      aov: 620,
      margin: 0.35,
      budget: { kind: "daily", amount: v.budget },
      start: START,
      end: END,
      cpa: 60,
      outcome: tx(lang, "Zamówienia"),
    },
    truth: {
      geo: [{ id: "PL" }],
      ageMin: 18,
      ageMax: 65,
      gender: "all",
      interests: ["rd-pc", "rd-tech"],
      cvr: 0.02,
      objectives: ["conversions"],
      goals: ["conversions"],
      event: "purchase",
      ctas: ["shop_now", "learn_more", "order_now"],
      special: [],
      bestCreatives: ["kl-sound", "kl-desk"],
      communities: ["r/MechanicalKeyboards", "r/keyboards", "r/ErgoMechKeyboards", "r/battlestations"],
      topics: ["keyboards", "desk", "pc"],
      keywords: ["klawiatur", "keyboard", "przełącznik", "switch", "keycap"],
      comments: true,
    },
    creatives: ["kl-sound", "kl-desk", "kl-product", "kl-promo", "kl-stock", "kl-tiktok"],
    start: emptyCampaign("c-start"),
    reference: campaign({
      id: "c-ref",
      name: "KlawiszLab | Conversions | K65 01.2027",
      objective: "conversions",
      bidStrategy: "lowest_cost",
      adSets: [
        adSet({
          id: "s-ref",
          name: "PL | klawiatury | społeczności",
          start: START,
          end: END,
          budget: { kind: "daily", amount: v.budget },
          audience: audience({ interests: ["rd-pc"] }),
          communities: ["r/MechanicalKeyboards", "r/keyboards", "r/ErgoMechKeyboards", "r/battlestations"],
          keywords: ["klawiatura mechaniczna", "mechanical keyboard"],
          ads: [
            ad({
              id: "a-ref-1",
              name: "Sound test | 1:1",
              identity: page,
              format: "video",
              media: [lib("kl-sound")],
              primaryText: "Zbudowaliśmy w Krakowie klawiaturę K65 z ręcznie smarowanymi przełącznikami. Posłuchajcie sound testu i pytajcie o szczegóły.",
              body: `Przełączniki Tactile 62 g, aluminiowa obudowa, keycapy PBT. Od 549 zł, wysyłka w 24 h. Kod dla Redditorów: ${v.code}.`,
              cta: "shop_now",
              url,
              urlParams: UTM_RD("k65_0127"),
              allowComments: true,
            }),
            ad({
              id: "a-ref-2",
              name: "Biurko | 4:5",
              identity: page,
              format: "single",
              media: [lib("kl-desk")],
              primaryText: "Od dwóch lat składamy klawiatury w trzy osoby. K65 od 549 zł, przełączniki do wyboru. Co myślicie o tym układzie?",
              cta: "shop_now",
              url,
              urlParams: UTM_RD("k65_0127"),
              allowComments: true,
            }),
          ],
        }),
      ],
    }),
  };
}
