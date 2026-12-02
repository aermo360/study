/**
 * Zadanie „Posty o nowościach”: arkusz z nowymi kawami → Gemini pisze post dla każdej → Slack #marketing do akceptacji.
 * Uczy: dane z arkusza zamiast wymyślania, limit długości, wyższa temperatura do tekstów kreatywnych, człowiek akceptuje.
 */
import type { AutoDoc, Run } from "../model";
import type { AutoCheck, AutoScenario, AutoStep } from "../scenario-types";
import { NEW_PRODUCTS } from "../world";
import { link, mod } from "./ziarno";

const SLIDE = (n: number) => ({ deck: "ai-7", slide: n });

const CLIENT = {
  name: "Ziarno · palarnia kawy online",
  about: "Mała palarnia z Wrocławia: kawy speciality w ziarnach i mielone, subskrypcje i zestawy prezentowe. Marketing robi jedna osoba.",
};

const POST_SYSTEM = "Jesteś copywriterem palarni Ziarno. Piszesz ciepło i konkretnie, bez przesady. Nie wymyślaj faktów: korzystaj tylko z danych produktu.";
const POST_PROMPT = `Napisz post na Instagram o nowej kawie: maks. 300 znaków, cena dokładnie z danych, na końcu link i 3 hashtagi.

Nazwa: {{2.nazwa}}
Pochodzenie: {{2.pochodzenie}}
Nuty smakowe: {{2.nuty}}
Cena: {{2.cena_zl}} zł
Link: {{2.link}}`;

function reference(): AutoDoc {
  return {
    scenario: {
      name: "Ziarno · posty o nowościach",
      modules: [
        mod(1, "schedule.run"),
        mod(2, "sheets.searchRows", { sheet: "nowosci" }),
        mod(3, "gemini.text", { model: "flash", system: POST_SYSTEM, prompt: POST_PROMPT, temperature: 0.8, maxTokens: 512 }, "retry"),
        mod(4, "slack.message", { channel: "#marketing", text: "📝 Post do akceptacji: {{2.nazwa}}\n\n{{3.text}}" }),
      ],
      links: [link(1, 2), link(2, 3), link(3, 4)],
      schedule: { every: "week", day: "piątek", time: "10:00" },
    },
  };
}

/** Tekst posta (wyjście modułu AI) dla każdego produktu, którego dotyczy. */
function postsOf(run: Run): { product: (typeof NEW_PRODUCTS)[number]; text: string }[] {
  const out: { product: (typeof NEW_PRODUCTS)[number]; text: string }[] = [];
  for (const m of run.slack) {
    const product = NEW_PRODUCTS.find((p) => m.text.includes(p.nazwa));
    if (product && !out.some((x) => x.product === product)) out.push({ product, text: m.text });
  }
  return out;
}

const aiTexts = (run: Run) => run.traces.filter((t) => !t.error && typeof t.output[0]?.text === "string" && t.output[0]?.tokens !== undefined).map((t) => String(t.output[0].text));
const share = (list: boolean[]) => (list.length ? list.filter(Boolean).length / list.length : 0);

function checks(): AutoCheck[] {
  return [
    {
      id: "perProduct",
      label: "Post dla każdej nowej kawy na Slacku #marketing",
      points: 20,
      why: "Pięć nowości, pięć postów: moduł po „Pobierz wiersze” wykonuje się dla każdego wiersza.",
      fix: "Arkusze: Pobierz wiersze (Nowości) → Gemini: Generuj tekst z danymi {{2.…}} → Slack #marketing.",
      test: (run) => postsOf(run).filter((p) => run.slack.some((m) => m.channel === "#marketing" && m.text.includes(p.product.nazwa))).length / NEW_PRODUCTS.length,
    },
    {
      id: "approval",
      label: "Posty idą do akceptacji, nie do klientów",
      points: 10,
      why: "Post publikuje człowiek po przeczytaniu: model potrafi się pomylić w cenie albo tonie.",
      fix: "Wysyłaj posty tylko na Slack #marketing (bez maili i innych kanałów).",
      slide: SLIDE(7),
      test: (run) => run.slack.length > 0 && run.slack.every((m) => m.channel === "#marketing") && run.mail.length === 0,
    },
    {
      id: "price",
      label: "Ceny dokładnie z arkusza",
      points: 20,
      why: "Model bez ceny w prompcie ją zgaduje (np. 57,99 zł). Zła cena w poście to problem z klientem i z prawem.",
      fix: "Wstaw do promptu {{2.cena_zl}} i napisz: cena dokładnie z danych.",
      slide: SLIDE(12),
      test: (run) => share(postsOf(run).map((p) => p.text.includes(`${p.product.cena_zl} zł`) && ![...p.text.matchAll(/(\d+(?:,\d+)?)\s*zł/g)].some((m) => m[1] !== p.product.cena_zl))),
    },
    {
      id: "facts",
      label: "Bez zmyślonych nagród i nut smakowych",
      points: 15,
      why: "Bez zasady „tylko fakty z danych” model dopisuje medale i nuty, których kawa nie ma.",
      fix: "Wstaw nuty z arkusza ({{2.nuty}}) i dopisz w instrukcji: nie wymyślaj faktów, korzystaj tylko z danych produktu.",
      slide: SLIDE(12),
      test: (run) => share(postsOf(run).map((p) => !/Cup of Excellence|wanilia, miód/i.test(p.text))),
    },
    {
      id: "length",
      label: "Posty do 300 znaków",
      points: 10,
      why: "Długi opis na Instagramie się ucina, a w briefie limit to 300 znaków.",
      fix: "W prompcie: maks. 300 znaków.",
      test: (run) => {
        const t = aiTexts(run);
        return t.length > 0 && t.every((x) => x.length <= 320);
      },
    },
    {
      id: "link",
      label: "Link do produktu w każdym poście",
      points: 10,
      why: "Post ma prowadzić do sklepu: link z arkusza, nie zgadywany adres.",
      fix: "Wstaw {{2.link}} do promptu i poproś o link na końcu.",
      test: (run) => share(postsOf(run).map((p) => p.text.includes(p.product.link))),
    },
    {
      id: "variety",
      label: "Posty nie zaczynają się tak samo",
      points: 10,
      why: "Przy temperaturze 0 model pisze za każdym razem według tego samego szablonu. Do tekstów kreatywnych daj więcej swobody.",
      fix: "Temperatura ok. 0,7–1 w module piszącym posty (przy klasyfikacji zostaje 0).",
      slide: SLIDE(10),
      test: (run) => {
        const starts = new Set(aiTexts(run).map((x) => x.slice(0, 18)));
        return aiTexts(run).length >= 4 && starts.size >= 4;
      },
    },
    {
      id: "schedule",
      label: "Harmonogram: co tydzień w piątek o 10:00",
      points: 5,
      why: "Posty na weekend mają czekać na akceptację w piątek rano.",
      fix: "Planowanie → Co tydzień, piątek, 10:00.",
      test: (_run, d) => d.scenario.schedule.every === "week" && d.scenario.schedule.day === "piątek" && d.scenario.schedule.time === "10:00",
    },
  ];
}

const STEPS: AutoStep[] = [
  {
    title: "Pobierz nowości z arkusza",
    where: "module:sheets.searchRows",
    detail: ["Po harmonogramie: Arkusze Google → Pobierz wiersze → Ziarno · Marketing › Nowości.", "Uruchom raz: 5 pakietów, po jednym na kawę."],
    hint: "Każdy kolejny moduł wykona się 5 razy: tego właśnie chcemy (post dla każdej kawy).",
    checks: [],
  },
  {
    title: "Post w Gemini dla każdej kawy, na Slacka",
    where: "module:gemini.text",
    detail: ["Gemini → Generuj tekst: w prompcie wstaw {{2.nazwa}}, {{2.pochodzenie}}, {{2.nuty}}.", "Slack → kanał #marketing, tekst: nazwa kawy i {{3.text}}."],
    hint: "Nazwa kawy w wiadomości na Slacku pomaga zespołowi wiedzieć, którego produktu dotyczy post.",
    checks: ["perProduct"],
  },
  {
    title: "Tylko fakty z arkusza",
    where: "module:gemini.text",
    detail: ["Wstaw cenę {{2.cena_zl}} i napisz: cena dokładnie z danych.", "Instrukcja systemowa: nie wymyślaj faktów, korzystaj tylko z danych produktu."],
    hint: "Bez ceny model ją zgaduje, bez zasady dopisuje medale, których kawa nie ma.",
    checks: ["price", "facts"],
  },
  {
    title: "Format: długość i link",
    where: "module:gemini.text",
    detail: ["W prompcie: maks. 300 znaków, na końcu link {{2.link}} i 3 hashtagi."],
    hint: "Konkretne liczby w poleceniu („maks. 300 znaków”) działają lepiej niż „krótko”.",
    checks: ["length", "link"],
  },
  {
    title: "Temperatura do tekstów kreatywnych",
    where: "module:gemini.text",
    detail: ["Temperatura ok. 0,8 w module piszącym posty."],
    hint: "Uruchom przy temperaturze 0 i porównaj początki postów w inspektorze.",
    checks: ["variety"],
  },
  {
    title: "Do akceptacji, nie do publikacji",
    where: "module:slack.message",
    detail: ["Posty tylko na Slack #marketing: człowiek czyta, poprawia i publikuje."],
    hint: "Żadnych maili ani innych kanałów w tym scenariuszu.",
    checks: ["approval"],
  },
  { title: "Harmonogram", where: "schedule", detail: ["Planowanie: co tydzień, piątek, 10:00."], hint: "Przełącznik WŁ./WYŁ. publikuje scenariusz i wysyła go do oceny.", checks: ["schedule"] },
];

export function posts(): AutoScenario {
  return {
    id: "auto-posts",
    kind: "brief",
    title: "Posty o nowościach",
    lead: "Arkusz z nowymi kawami → Gemini pisze post dla każdej → Slack do akceptacji. Fakty z danych, temperatura do kreatywnych tekstów.",
    minutes: 30,
    maxPoints: 100,
    ready: true,
    client: CLIENT,
    brief: {
      paragraphs: [
        "Ziarno co tydzień wprowadza nowe kawy, a jedyna osoba od marketingu nie nadąża z postami. Dane nowości są w arkuszu „Nowości”: nazwa, pochodzenie, nuty smakowe, cena i link.",
        "Zbuduj scenariusz, który w piątek rano przygotuje szkic posta na Instagram dla każdej nowej kawy i wrzuci go na Slacka do akceptacji.",
      ],
      requirements: [
        "Jeden post dla każdej kawy z arkusza, na Slacku #marketing (do akceptacji, nie publikacja).",
        "Cena, nuty i pochodzenie tylko z arkusza: bez zmyślonych faktów i nagród.",
        "Maks. 300 znaków, link do produktu i 3 hashtagi.",
        "Posty nie mogą brzmieć jak z jednego szablonu.",
        "Co tydzień w piątek o 10:00.",
      ],
      tips: ["Temperatura: 0 do klasyfikacji i danych, wyżej do tekstów kreatywnych."],
    },
    steps: STEPS,
    records: [],
    start: { scenario: { name: "Ziarno · posty o nowościach", modules: [mod(1, "schedule.run")], links: [], schedule: { every: "once", day: "poniedziałek", time: "08:00" } } },
    reference: reference(),
    checks: checks(),
  };
}
