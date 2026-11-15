/**
 * Krótki brief Reddit (ok. 10 min, nadaje się na klienta „Wojny agencji”): „Smocza Kość”, ręcznie robione kości do gier
 * fabularnych. Mało decyzji: cel „Conversions” z pikselem, budżet całkowity na tydzień, społeczności RPG zamiast
 * szerokiej grupy, natywne kreacje. Haczyk: klient nie ma kiedy odpowiadać, więc komentarze lepiej wyłączyć.
 * Warianty: budżet i kod rabatowy.
 */
import { emptyCampaign } from "../draft";
import { zl } from "../format";
import type { Scenario } from "../scenario-types";
import { ad, adSet, audience, campaign, lib, UTM_RD } from "./build";

const VARIANTS = [
  { budget: 560, code: "NAT20" },
  { budget: 700, code: "SMOK10" },
  { budget: 840, code: "KRYTYK10" },
];

const DOMAIN = "smoczakosc.pl";

export function koscBrief(variant: number): Scenario {
  const v = VARIANTS[variant % VARIANTS.length];
  const page = "u/SmoczaKosc";
  const url = `https://${DOMAIN}/komplety`;
  return {
    id: "reddit-brief-kosc",
    platform: "reddit",
    kind: "brief",
    title: "Smocza Kość: kości do RPG na Reddicie",
    lead: "Rękodzielniczka robi kości z żywicy i chce sprzedać je graczom, którzy grają w D&D.",
    minutes: 10,
    maxPoints: 100,
    ready: true,
    client: { name: "Smocza Kość", industry: "Kości do gier fabularnych (rękodzieło)", page, about: "Ręcznie odlewane komplety kości z żywicy do gier fabularnych. Sklep smoczakosc.pl, wysyłka w całej Polsce." },
    today: "2027-01-08",
    brief: {
      goal: "sales",
      paragraphs: [
        "Odlewam kości z żywicy do gier fabularnych: komplet 7 kości do D&D, każdy inny. Sprzedaję tylko w sklepie smoczakosc.pl, wysyłka w całej Polsce.",
        `Na tydzień 11–17 stycznia mam ${zl(v.budget)}. Chcę sprzedaży, a nie zasięgu. Reddit Pixel jest na stronie i mierzy zakupy. Kod dla graczy: ${v.code}.`,
        "Robię wszystko sama i nie mam kiedy odpowiadać na komentarze pod reklamą. Moi klienci grają w D&D i inne RPG, często zbierają kości.",
      ],
      facts: [
        { label: "Cel", value: "Sprzedaż w smoczakosc.pl" },
        { label: "Budżet", value: `${zl(v.budget)} na cały okres` },
        { label: "Termin", value: "11–17 stycznia 2027" },
        { label: "Rynek", value: "Cała Polska (wysyłka)" },
        { label: "Klienci", value: "Gracze RPG, kolekcjonerzy kości" },
        { label: "Średni koszyk", value: "160 zł" },
        { label: "Marża", value: "60%" },
        { label: "Komentarze", value: "Nie ma kto odpowiadać" },
        { label: "Strona", value: url },
      ],
      domain: DOMAIN,
      aov: 160,
      margin: 0.6,
      budget: { kind: "lifetime", amount: v.budget },
      start: "2027-01-11",
      end: "2027-01-17",
      cpa: 30,
      outcome: "Zamówienia",
    },
    truth: {
      geo: [{ id: "PL" }],
      ageMin: 18,
      ageMax: 65,
      gender: "all",
      interests: ["rd-tabletop", "rd-gaming"],
      cvr: 0.045,
      objectives: ["conversions"],
      goals: ["conversions"],
      event: "purchase",
      ctas: ["shop_now", "learn_more", "order_now"],
      special: [],
      bestCreatives: ["dc-roll", "dc-session"],
      communities: ["r/DnD", "r/rpg", "r/DiceGoblins"],
      topics: ["rpg", "tabletop", "dice"],
      keywords: ["kości", "kosci", "dice", "d20", "rpg", "d&d", "dnd"],
      comments: false,
    },
    creatives: ["dc-roll", "dc-session", "dc-catalog", "dc-stock"],
    start: emptyCampaign("c-start"),
    reference: campaign({
      id: "c-ref",
      name: "Smocza Kość | Conversions | 01.2027",
      objective: "conversions",
      bidStrategy: "lowest_cost",
      adSets: [
        adSet({
          id: "s-ref",
          name: "PL | RPG | społeczności",
          start: "2027-01-11",
          end: "2027-01-17",
          budget: { kind: "lifetime", amount: v.budget },
          audience: audience({ interests: ["rd-tabletop"] }),
          communities: ["r/DnD", "r/rpg", "r/DiceGoblins"],
          ads: [
            ad({ id: "a-ref-1", name: "Rzut | 1:1", identity: page, format: "video", media: [lib("dc-roll")], primaryText: `Odlewam kości z żywicy w małej pracowni. Ten komplet wyrzucił 20 za pierwszym razem. Kod ${v.code} na smoczakosc.pl.`, cta: "shop_now", url, urlParams: UTM_RD("kosci_0127") }),
            ad({ id: "a-ref-2", name: "Sesja | 4:5", identity: page, format: "single", media: [lib("dc-session")], primaryText: "Każdy komplet 7 kości jest inny, bo odlewam je ręcznie. Od 69 zł, wysyłka w całej Polsce.", cta: "shop_now", url, urlParams: UTM_RD("kosci_0127") }),
          ],
        }),
      ],
    }),
  };
}
