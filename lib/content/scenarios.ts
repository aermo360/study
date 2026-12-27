/**
 * Zadania symulatora SEO i treści (Szprycha). Wzorce i prawda o frazach zostają na serwerze;
 * do przeglądarki trafia publicContentScenario (bez wzorca i sprawdzeń).
 */
import type { SlideRef } from "../ads/model";
import { meaningful } from "./analyze";
import { ARTICLE_KEYWORD, PAA, auditArticle, auditPage, PROFILE } from "./audit";
import { GROUP_LABELS, GROUP_PAGES, KEYWORDS, KEYWORD_ROWS } from "./keywords";
import type { ContentDoc, DecideSection, KeywordDoc, KeywordRow, SnippetPage } from "./model";
import { ARTICLE_REFERENCE_BODY, ARTICLE_START_BODY, PAGE_REFERENCE_BODY, PAGE_START_BODY } from "./texts";

export type ContentStep = { title: string; detail: string[]; hint: string; checks: string[]; where?: string };

export type ContentCheck = {
  id: string;
  label: string;
  points: number;
  why: string;
  fix: string;
  where: string;
  slide?: SlideRef;
  test: (doc: ContentDoc) => number;
  /** Dopisek do podpowiedzi, gdy sprawdzenie nie przechodzi (np. które karty poprawić). */
  detail?: (doc: ContentDoc) => string;
};

export type ContentScenario = {
  id: string;
  kind: "keywords" | "page" | "article" | "decide" | "snippets" | "upload";
  title: string;
  lead: string;
  minutes: number;
  maxPoints: number;
  ready: boolean;
  client: { name: string; about: string };
  brief: { paragraphs: string[]; requirements: string[]; tips: string[] };
  steps: ContentStep[];
  /** Dane widoczne w zadaniu z frazami. */
  keywords?: KeywordRow[];
  /** Pytania „Ludzie pytają też” w zadaniu z artykułem. */
  paa?: string[];
  /** Karty z decyzjami (zadania typu „decide”). Bez odpowiedzi: klucz zostaje w sprawdzeniach. */
  decide?: DecideSection[];
  /** Podstrony do zadania z wynikami w Google (typ „snippets”). */
  snippetPages?: SnippetPage[];
  start: ContentDoc;
  reference: ContentDoc;
  checks: ContentCheck[];
  /** Zadania na kartach: wszystkie poprawne odpowiedzi (tylko serwer i panel prowadzącego). */
  accepted?: Record<string, string[]>;
};

export type PublicContentScenario = Omit<ContentScenario, "reference" | "checks" | "accepted">;
export type ContentScenarioSummary = { id: string; title: string; lead: string; kind: ContentScenario["kind"]; minutes: number; maxPoints: number; /** Blok dnia (= „Ćwiczenie N” na slajdach). */ block?: number; /** Dodatek dla szybszych. */ extra?: boolean; /** Własny numer ćwiczenia, np. „Ćwiczenie 1b”. */ label?: string };

export function publicContentScenario(s: ContentScenario): PublicContentScenario {
  const p: Partial<ContentScenario> = { ...s };
  delete p.reference;
  delete p.checks;
  delete p.accepted;
  return p as PublicContentScenario;
}

const CLIENT = {
  name: "Szprycha · serwis i sklep rowerowy",
  about: "Serwis i sklep rowerowy na wrocławskich Krzykach (ul. Powstańców Śląskich 95). Naprawy wszystkich rowerów, w tym elektrycznych, sklep z rowerami gravel i akcesoriami. Strona ma 6 podstron i pusty blog.",
};

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

/* ------------------------------------------------------------------ A: frazy i intencje */

function keywordReference(): KeywordDoc {
  const groups = [...new Set(KEYWORDS.map((k) => k.group))];
  return {
    intents: Object.fromEntries(KEYWORDS.map((k) => [k.keyword, k.intents[0]])),
    clusters: groups.map((g) => ({ id: g, name: GROUP_LABELS[g], page: GROUP_PAGES[g][0] })),
    assign: Object.fromEntries(KEYWORDS.map((k) => [k.keyword, k.group])),
    priorities: [
      { keyword: "serwis rowerowy wrocław", why: "Główna usługa i lokalna intencja: ludzie gotowi oddać rower dziś. Trudność umiarkowana." },
      { keyword: "przegląd roweru cena", why: "Szukają ceny tuż przed decyzją; konkurencja niska, mamy gotowy cennik." },
      { keyword: "jak przygotować rower na zimę", why: "Sezonowy poradnik z niską trudnością, który prowadzi do przeglądu zimowego w serwisie." },
    ],
  };
}

function keywordChecks(): ContentCheck[] {
  const kw = (d: ContentDoc) => d.keywords ?? { intents: {}, clusters: [], assign: {}, priorities: [] };
  return [
    {
      id: "intents",
      label: "Intencje fraz",
      points: 30,
      why: "Intencja mówi, jakiej strony szuka człowiek: poradnika, porównania, sklepu czy serwisu w pobliżu. Zła intencja = zły typ strony.",
      fix: "Patrz na miniaturę wyników Google: poradniki i wideo = informacyjna, rankingi i porównania = komercyjna, sklepy = transakcyjna, mapa = lokalna, nazwa marki = nawigacyjna.",
      where: "intents",
      test: (d) => KEYWORDS.filter((k) => k.intents.includes(kw(d).intents[k.keyword] as never)).length / KEYWORDS.length,
    },
    {
      id: "grouping",
      label: "Klastry: frazy o tej samej potrzebie razem",
      points: 25,
      why: "Jedna potrzeba = jedna podstrona. Frazy, na które odpowiada ta sama treść, trzymamy w jednym klastrze.",
      fix: "Połącz w klaster frazy, na które odpowiedziałaby ta sama strona (np. wszystkie „serwis … wrocław”), a rozdziel poradniki od sklepu.",
      where: "clusters",
      test: (d) => {
        const a = kw(d).assign;
        let tp = 0;
        let fp = 0;
        let fn = 0;
        for (let i = 0; i < KEYWORDS.length; i++)
          for (let j = i + 1; j < KEYWORDS.length; j++) {
            const x = KEYWORDS[i];
            const y = KEYWORDS[j];
            const truth = x.group === y.group;
            const mine = !!a[x.keyword] && a[x.keyword] === a[y.keyword];
            if (truth && mine) tp++;
            else if (mine) fp++;
            else if (truth) fn++;
          }
        if (!tp) return 0;
        const p = tp / (tp + fp);
        const r = tp / (tp + fn);
        return (2 * p * r) / (p + r);
      },
    },
    {
      id: "pages",
      label: "Klaster przypisany do właściwej podstrony",
      points: 20,
      why: "Fraza lokalna o serwisie trafia na stronę serwisu, fraza „jak…” na poradnik, model roweru do sklepu.",
      fix: "Dla każdego klastra wybierz podstronę: usługi → /serwis-rowerowy-wroclaw, ceny → /cennik, zakupy → sklep, poradniki → nowy artykuł.",
      where: "clusters",
      test: (d) => {
        const k = kw(d);
        return KEYWORDS.filter((x) => {
          const c = k.clusters.find((cl) => cl.id === k.assign[x.keyword]);
          return !!c && GROUP_PAGES[x.group].includes(c.page);
        }).length / KEYWORDS.length;
      },
    },
    {
      id: "cannibal",
      label: "Bez kanibalizacji (dwa klastry na jedną podstronę)",
      points: 10,
      why: "Dwa klastry na tej samej podstronie to dwie potrzeby na jednej stronie albo ta sama potrzeba rozbita na dwa klastry: Google nie wie, którą stronę pokazać.",
      fix: "Każda istniejąca podstrona może mieć tylko jeden klaster. Połącz klastry albo przypisz jeden z nich do nowego artykułu.",
      where: "clusters",
      test: (d) => {
        const used = kw(d).clusters.filter((c) => c.page && c.page !== "new" && Object.values(kw(d).assign).includes(c.id)).map((c) => c.page);
        return used.length > 0 && new Set(used).size === used.length ? 1 : 0;
      },
    },
    {
      id: "priorities",
      label: "Trzy priorytety z uzasadnieniem",
      points: 15,
      why: "Nie zaczyna się od frazy z największym wolumenem, tylko od tej, która przynosi klientów i jest w zasięgu (trudność).",
      fix: "Wybierz 3 frazy z wysoką wartością dla biznesu i trudnością do ok. 40; w uzasadnieniu napisz: kto szuka, dlaczego zarobimy, jak trudno.",
      where: "priorities",
      test: (d) => {
        const pr = kw(d).priorities.slice(0, 3);
        const score = pr.map((p, i) => {
          const k = KEYWORDS.find((x) => x.keyword === p.keyword);
          if (!k || pr.findIndex((x) => x.keyword === p.keyword) < i) return 0;
          const base = k.value === 3 && k.kd <= 40 ? 1 : k.value >= 2 && k.kd <= 40 ? 0.6 : 0.2;
          return p.why.trim().length >= 20 && meaningful(p.why) ? base : base / 2;
        });
        return score.reduce((a, b) => a + b, 0) / 3;
      },
    },
  ];
}

export function keywordsTask(): ContentScenario {
  return {
    id: "seo-keywords",
    kind: "keywords",
    title: "Frazy i intencje",
    lead: "30 fraz Szprychy: intencje, klastry, podstrony i trzy priorytety na start.",
    minutes: 45,
    maxPoints: 100,
    ready: true,
    client: CLIENT,
    brief: {
      paragraphs: [
        "Szprycha ma stronę, ale prawie nikt nie trafia na nią z Google. Właściciel dostał z narzędzia listę 30 fraz z wolumenem i trudnością i nie wie, od czego zacząć.",
        "Uporządkuj frazy: oznacz intencję, połącz w klastry (jedna potrzeba = jedna podstrona), przypisz klastrom podstrony i wybierz trzy priorytety na najbliższy miesiąc.",
      ],
      requirements: ["Intencja dla każdej frazy.", "Klastry z nazwą i podstroną; bez dwóch klastrów na jednej istniejącej podstronie.", "Trzy priorytety z uzasadnieniem (kto szuka, dlaczego zarobimy, jak trudno)."],
      tips: ["Kliknij frazę: miniatura wyników Google podpowiada intencję lepiej niż samo brzmienie frazy.", "Wolumen to nie wszystko: „rower gravel” ma 9900 wyszukiwań i trudność 72."],
    },
    steps: [
      { title: "Przejrzyj frazy i wyniki Google", detail: ["Kliknij kilka fraz i zobacz miniaturę wyników: mapa, sklepy, poradniki, wideo."], hint: "Mapa w wynikach = intencja lokalna. Same sklepy = transakcyjna.", checks: [], where: "table" },
      { title: "Oznacz intencję każdej frazy", detail: ["Kolumna „Intencja”: informacyjna, komercyjna, transakcyjna, lokalna albo nawigacyjna."], hint: "„jak…”, „czy…” = informacyjna. „ranking”, „czy X czy Y”, „do 5000 zł” = komercyjna. Nazwa marki = nawigacyjna.", checks: ["intents"], where: "intents" },
      { title: "Utwórz klastry", detail: ["„+ Nowy klaster”, nazwa (np. „Serwis we Wrocławiu”), potem przypisz frazy w kolumnie „Klaster”."], hint: "Pytaj: czy ta sama strona odpowie na obie frazy? Jeśli tak, ten sam klaster.", checks: ["grouping"], where: "clusters" },
      { title: "Przypisz klastrom podstrony", detail: ["Przy każdym klastrze wybierz podstronę albo „Nowy artykuł na blogu”."], hint: "Poradniki „jak…” nie pasują do strony serwisu ani do sklepu: to nowe artykuły.", checks: ["pages", "cannibal"], where: "clusters" },
      { title: "Wybierz trzy priorytety", detail: ["Gwiazdka ★ przy frazie, potem uzasadnienie: kto szuka, dlaczego zarobimy, jak trudno."], hint: "Najlepsze na start: wysoka wartość dla biznesu i trudność do ok. 40.", checks: ["priorities"], where: "priorities" },
      { title: "Sprawdź i oddaj", detail: ["„Sprawdź postęp”, potem „Oddaj do oceny”."], hint: "Kolejne oddanie obniża punkty o 10%.", checks: [], where: "publish" },
    ],
    keywords: KEYWORD_ROWS,
    start: { keywords: { intents: {}, clusters: [], assign: {}, priorities: [] } },
    reference: { keywords: keywordReference() },
    checks: keywordChecks(),
  };
}

/* ------------------------------------------------------------------ B: podstrona */

const fromAudit = (kind: "page" | "article", id: string): ((d: ContentDoc) => number) => (d) => {
  const items = kind === "page" ? (d.page ? auditPage(d.page) : []) : d.article ? auditArticle(d.article) : [];
  return items.find((i) => i.id === id)?.score ?? 0;
};

function auditChecks(kind: "page" | "article", sample: ContentDoc): ContentCheck[] {
  const items = kind === "page" ? auditPage(sample.page!) : auditArticle(sample.article!);
  return items.map((i) => ({ id: i.id, label: i.label, points: i.points, why: i.why, fix: i.fix, where: i.where, test: fromAudit(kind, i.id) }));
}

const PAGE_START: ContentDoc = {
  page: { title: "Strona główna", meta: "", slug: "/strona-glowna-serwis-oferta-1", body: PAGE_START_BODY, schema: { enabled: false, name: "", street: "", postal: "", city: "", phone: "" } },
};

const PAGE_REFERENCE: ContentDoc = {
  page: {
    title: "Serwis rowerowy Wrocław – przegląd od 99 zł | Szprycha",
    meta: "Przegląd roweru od 99 zł, naprawa w 48 h i odbiór z domu na Krzykach. Serwis rowerowy Szprycha we Wrocławiu. Umów wizytę online lub zadzwoń.",
    slug: "/serwis-rowerowy-wroclaw",
    body: PAGE_REFERENCE_BODY,
    schema: { enabled: true, ...PROFILE },
  },
};

export function pageTask(): ContentScenario {
  return {
    id: "seo-page",
    kind: "page",
    title: "Optymalizacja podstrony",
    lead: "Podstrona „Serwis rowerowy Wrocław”: ze ściany tekstu do strony, którą czyta się w 5 sekund i rozumie Google.",
    minutes: 25,
    maxPoints: 100,
    ready: true,
    client: CLIENT,
    brief: {
      paragraphs: [
        "Najważniejsza podstrona Szprychy wygląda jak notatka z telefonu: jeden długi akapit, dwa nagłówki H1, tytuł „Strona główna”, bez opisu, obrazy bez opisów, fraza powtórzona pięć razy.",
        "Popraw ją tak, żeby wynik w Google zachęcał do kliknięcia, a człowiek w telefonie w 5 sekund wiedział: co, za ile, gdzie i jak się umówić.",
      ],
      requirements: [
        "Title z frazą „serwis rowerowy Wrocław” z przodu i marką, mieszczący się w wyniku.",
        "Opis 120–155 znaków z konkretem i wezwaniem do działania.",
        "Krótki adres URL z frazą.",
        "Jeden H1, co najmniej trzy śródtytuły H2, krótkie akapity, cennik jako lista.",
        "Linki do /cennik i /kontakt, opisy obrazów (alt).",
        `Dane LocalBusiness zgodne z Profilem Firmy: ${PROFILE.name}, ${PROFILE.street}, ${PROFILE.postal} ${PROFILE.city}, tel. ${PROFILE.phone}.`,
      ],
      tips: ["Włącz „Przed / Po” i „Test 5 sekund”: od razu widać, co oko łapie na stronie.", "Audyt po prawej liczy się na żywo."],
    },
    steps: [
      { title: "Title, który klikają", detail: ["Pole „Title”: fraza z przodu, konkret, marka na końcu. Patrz na podgląd wyniku w Google."], hint: "Jeśli w podglądzie widać „…”, tytuł jest za długi.", checks: ["title"], where: "field-title" },
      { title: "Opis i adres", detail: ["Opis 120–155 znaków: co, za ile, gdzie, wezwanie.", "Adres: /serwis-rowerowy-wroclaw."], hint: "Opis nie podnosi pozycji, ale decyduje o kliknięciu.", checks: ["meta", "slug"], where: "field-meta" },
      { title: "Jeden H1 i śródtytuły", detail: ["Zostaw jeden „# …” z frazą, dodaj „## Cennik”, „## Jak wygląda wizyta”, „## Dojazd i godziny”."], hint: "Przycisk „H2” na pasku edytora wstawia śródtytuł.", checks: ["h1", "headings"], where: "editor" },
      { title: "Krótkie akapity i lista", detail: ["Potnij ścianę tekstu na akapity po 2–4 zdania.", "Ceny jako lista („Lista” na pasku)."], hint: "Uruchom „Test 5 sekund”: lista i pogrubione ceny zostają widoczne.", checks: ["paragraphs", "list", "facts"], where: "editor" },
      { title: "Linki i obrazy", detail: ["Dodaj [Pełny cennik](/cennik) i [Umów wizytę](/kontakt).", "Opisz obrazy: ![co widać](/warsztat.jpg)."], hint: "Alt opisuje, co jest na obrazku, a nie „zdjęcie1”.", checks: ["links", "alt"], where: "editor" },
      { title: "Dane LocalBusiness", detail: ["Włącz dane strukturalne i przepisz NAP z Profilu Firmy."], hint: "NAP = Name, Address, Phone: wszędzie ten sam zapis.", checks: ["schema"], where: "schema" },
      { title: "Bez upychania i oddanie", detail: ["Fraza w title, H1 i raz w treści, dalej naturalnie.", "„Sprawdź postęp” i „Oddaj do oceny”."], hint: "Licznik frazy jest w audycie.", checks: ["stuffing"], where: "publish" },
    ],
    start: clone(PAGE_START),
    reference: clone(PAGE_REFERENCE),
    checks: auditChecks("page", PAGE_REFERENCE),
  };
}

/* ------------------------------------------------------------------ C: brief i artykuł */

const ARTICLE_START: ContentDoc = {
  article: { brief: { keyword: "", intent: "", angle: "", outline: "", eeat: "", cta: "" }, title: "Rower na zimę", meta: "", body: ARTICLE_START_BODY },
};

const ARTICLE_REFERENCE: ContentDoc = {
  article: {
    brief: {
      keyword: "jak przygotować rower na zimę",
      intent: "info",
      angle: "Praktyczna lista od mechaników Szprychy: co zrobić samemu w 30 minut, a z czym przyjść do serwisu.",
      outline: ["Krok po kroku w 30 minut (lista)", "Czy można jeździć rowerem zimą?", "Jak zabezpieczyć łańcuch przed solą?", "Jak przechowywać rower zimą?", "Jakie opony na zimę?", "Kiedy oddać rower do serwisu?"].join("\n"),
      eeat: "Autor: Marek, mechanik Szprychy od 10 lat; obserwacje z warsztatu; data aktualizacji; link do zaleceń producenta.",
      cta: "Umów przegląd zimowy (/kontakt)",
    },
    title: "Jak przygotować rower na zimę? 7 kroków od mechaników | Szprycha",
    meta: "Rower na zimę w 30 minut: mycie, smar, opony, światła i przechowywanie. Sprawdzone porady mechaników Szprychy z Wrocławia.",
    body: ARTICLE_REFERENCE_BODY,
  },
};

export function articleTask(): ContentScenario {
  return {
    id: "seo-article",
    kind: "article",
    title: "Brief i artykuł",
    lead: "„Jak przygotować rower na zimę”: brief z pytań ludzi, potem artykuł (możesz z AI), który odpowiada na wszystko i prowadzi do serwisu.",
    minutes: 45,
    maxPoints: 100,
    ready: true,
    client: CLIENT,
    brief: {
      paragraphs: [
        "Fraza „jak przygotować rower na zimę” ma 1300 wyszukiwań miesięcznie, trudność 14 i jest idealna przed sezonem zimowych przeglądów. Na blogu Szprychy jest na razie jeden akapit „lania wody”.",
        "Napisz brief (fraza, intencja, kąt, konspekt z pytań „Ludzie pytają też”, elementy E-E-A-T, wezwanie do działania), a potem artykuł zgodny z briefem. Możesz pisać z pomocą AI, ale fakty i doświadczenie mają być Szprychy.",
      ],
      requirements: [
        "Brief: wszystkie pola, konspekt min. 4 punkty.",
        "Artykuł: jeden H1, co najmniej 4 H2, kroki (lista numerowana), krótkie akapity i zdania.",
        "Pokrycie tematu: mycie, łańcuch, sól, przechowywanie, opony, światła, hamulce, błotniki, serwis.",
        "E-E-A-T: autor, własne doświadczenie, data albo źródło.",
        "Link wewnętrzny i wezwanie do umówienia przeglądu.",
        `Fraza „${ARTICLE_KEYWORD}” naturalnie, bez upychania; 400–1500 słów.`,
      ],
      tips: ["Pytania „Ludzie pytają też” to gotowe śródtytuły.", "AI pisze szybko, ale nie zna warsztatu Szprychy: dopisz własne doświadczenie."],
    },
    steps: [
      { title: "Brief", detail: ["Uzupełnij pola briefu: fraza, intencja, kąt, konspekt (z pytań obok), E-E-A-T i CTA."], hint: "Kąt = czym ten tekst różni się od dziesięciu innych poradników.", checks: ["brief"], where: "brief" },
      { title: "Pokrycie tematu", detail: ["Napisz sekcje, które odpowiadają na pytania i podtematy z listy „Pokrycie tematu”."], hint: "Brakujące podtematy świecą na szaro.", checks: ["coverage"], where: "coverage" },
      { title: "Struktura i kroki", detail: ["Jeden „# …”, sekcje „## …”, lista numerowana kroków."], hint: "Na pytanie „jak” najlepiej odpowiada lista kroków.", checks: ["structure", "steps"], where: "editor" },
      { title: "Czytelność", detail: ["Krótkie zdania (do ok. 18 słów), proste słowa. Patrz na FOG-PL w audycie."], hint: "Włącz „Test 5 sekund” i „Przed / Po”.", checks: ["readability"], where: "readability" },
      { title: "E-E-A-T", detail: ["Dopisz autora, zdanie z doświadczenia serwisu i datę aktualizacji albo link do źródła."], hint: "„W naszym serwisie widzimy…” to doświadczenie, którego AI nie ma.", checks: ["eeat"], where: "editor" },
      { title: "Linki i CTA", detail: ["Link do strony serwisu i „Umów przegląd zimowy” (/kontakt)."], hint: "Poradnik ma prowadzić do usługi.", checks: ["cta", "internal"], where: "editor" },
      { title: "Długość, fraza i oddanie", detail: ["400–1500 słów, fraza bez upychania.", "„Sprawdź postęp” i „Oddaj do oceny”."], hint: "Licznik słów i frazy jest w audycie.", checks: ["length", "stuffing"], where: "publish" },
    ],
    paa: PAA,
    start: clone(ARTICLE_START),
    reference: clone(ARTICLE_REFERENCE),
    checks: auditChecks("article", ARTICLE_REFERENCE),
  };
}

export const CLIENT_INFO = CLIENT;

export const CONTENT_BUILDERS: (() => ContentScenario)[] = [keywordsTask, pageTask, articleTask];
