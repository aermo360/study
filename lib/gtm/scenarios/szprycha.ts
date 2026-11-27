/**
 * Scenariusze dla sklepu rowerowego „Szprycha” (Social media Ads): piksel Meta od zera, naprawa kontenera, trzy platformy.
 */
import { browserHits, num, onPage, pages, purchaseOn, productPrice, share, type PageLoad } from "../checks";
import type { Hit, Run } from "../model";
import type { GtmCheck, GtmScenario, Journey, Runs } from "../scenario-types";
import { clone, container, doc, rows, tag, trig, v } from "./build";

export const SZ = {
  container: "GTM-SZPR7RQ",
  meta: "1847263950183746",
  tiktok: "CQ8TSZPRYCHA2026ABCD",
  adsId: "1083746529",
  adsLabel: "kZq3CJb8x-sZEN",
  ga4: "G-SZPR7Q4K2D",
};

const HOME = "https://szprycha.pl/";

/* ------------------------------------------------------------------ ścieżki oceny */

export const J_A: Journey = {
  id: "a",
  label: "Reklama Meta → rower → zakup (4 299 zł)",
  steps: [
    { kind: "visit", url: `${HOME}?utm_source=facebook&utm_medium=paid_social&utm_campaign=black_friday&fbclid=IwAR0szprycha` },
    { kind: "click", key: "consent-all" },
    { kind: "click", key: "home-product-gravel-szuter-2" },
    { kind: "click", key: "wishlist" },
    { kind: "click", key: "add-to-cart" },
    { kind: "click", key: "go-cart" },
    { kind: "click", key: "checkout" },
    { kind: "submit", key: "checkout" },
  ],
};

export const J_B: Journey = {
  id: "b",
  label: "Lista → kask i lampka → zakup (338 zł)",
  init: { orderSeq: 16 },
  steps: [
    { kind: "visit", url: `${HOME}rowery` },
    { kind: "click", key: "consent-all" },
    { kind: "click", key: "list-kask-lekki-mips" },
    { kind: "click", key: "add-to-cart" },
    { kind: "click", key: "nav-list" },
    { kind: "click", key: "list-lampka-swietlik-800" },
    { kind: "click", key: "add-to-cart" },
    { kind: "click", key: "nav-cart" },
    { kind: "click", key: "checkout" },
    { kind: "click", key: "pay" },
  ],
};

export const J_REJECT: Journey = {
  id: "odmowa",
  label: "Odmowa zgody → zakup lampki",
  init: { orderSeq: 23 },
  steps: [
    { kind: "visit", url: HOME },
    { kind: "click", key: "consent-reject" },
    { kind: "click", key: "home-product-lampka-swietlik-800" },
    { kind: "click", key: "add-to-cart" },
    { kind: "click", key: "go-cart" },
    { kind: "click", key: "checkout" },
    { kind: "submit", key: "checkout" },
  ],
};

export const J_GCLID: Journey = {
  id: "gclid",
  label: "Powracający klient z reklamy Google (gclid) → kask",
  init: { orderSeq: 30, consent: "all" },
  steps: [
    { kind: "visit", url: `${HOME}produkt/kask-lekki-mips?gclid=Cj0KCQszprycha` },
    { kind: "click", key: "add-to-cart" },
    { kind: "click", key: "go-cart" },
    { kind: "click", key: "checkout" },
    { kind: "submit", key: "checkout" },
  ],
};

/* ------------------------------------------------------------------ sprawdzenia */

function consentAt(run: Run, h: Hit) {
  return run.events[h.eventN - 1]?.consent ?? run.events[run.events.length - 1]?.consent;
}

const adOk = (p: PageLoad) => p.consentAtLoad.ad_storage === "granted";
const isProduct = (p: PageLoad) => p.path.startsWith("/produkt/");
const isCheckout = (p: PageLoad) => p.path === "/zamowienie";
const isThanks = (p: PageLoad) => p.path === "/dziekujemy";

/** Zdarzenie dokładnie raz na każdej stronie danego typu (po zgodzie); trafienia na innych stronach obcinają wynik o połowę. */
function oncePerPageType(runs: Runs, ids: string[], hitsOf: (r: Run) => Hit[], pred: (p: PageLoad) => boolean): number {
  const ok: boolean[] = [];
  let extra = false;
  for (const id of ids) {
    const r = runs[id];
    const hits = hitsOf(r);
    for (const p of pages(r)) {
      const n = onPage(hits, p).length;
      if (pred(p) && adOk(p)) ok.push(n === 1);
      else if (!pred(p) && n > 0) extra = true;
    }
  }
  return share(ok) * (extra ? 0.5 : 1);
}

function valueMatches(runs: Runs, ids: string[], hitsOf: (r: Run) => Hit[], pred: (p: PageLoad) => boolean, expected: (r: Run, p: PageLoad) => number | null): boolean[] {
  const out: boolean[] = [];
  for (const id of ids) {
    const r = runs[id];
    for (const p of pages(r).filter((x) => pred(x) && adOk(x))) {
      const exp = expected(r, p);
      const hs = onPage(hitsOf(r), p);
      out.push(exp !== null && hs.length > 0 && hs.every((h) => num(h.params.value) === exp && String(h.params.currency) === "PLN"));
    }
  }
  return out;
}

const SLIDE = (n: number) => ({ deck: "sma-cw-6", slide: n });

export function metaChecks(weights: Partial<Record<string, number>> = {}, labels: Partial<Record<string, string>> = {}): GtmCheck[] {
  const w = (id: string, d: number) => weights[id] ?? d;
  const L = (id: string, d: string) => labels[id] ?? d;
  const meta = (ev?: string) => (r: Run) => browserHits(r, "meta", ev);
  return [
    {
      id: "meta-pageview",
      label: L("meta-pageview", "PageView raz na każdej stronie"),
      points: w("meta-pageview", 15),
      why: "PageView to podstawa piksela: buduje grupy odbiorców z odwiedzających. Dwa PageView na stronie podwajają ruch w Menedżerze zdarzeń.",
      fix: "Jeden tag Meta PageView na regule „Wszystkie strony” (plus zdarzenie consent_update, jeśli chcesz liczyć pierwszą stronę). Usuń zdublowane tagi z tym samym pikselem.",
      slide: SLIDE(10),
      test: (runs) => {
        const out: boolean[] = [];
        for (const id of ["a", "b"]) {
          const r = runs[id];
          const pv = meta("PageView")(r);
          for (const p of pages(r)) {
            const n = onPage(pv, p).length;
            out.push(adOk(p) ? n === 1 : n <= 1);
          }
        }
        if (!["a", "b"].some((id) => meta("PageView")(runs[id]).length)) return 0;
        return share(out) === 1 ? 1 : share(out) * 0.6;
      },
    },
    {
      id: "meta-id",
      label: L("meta-id", "Właściwy identyfikator piksela"),
      points: w("meta-id", 5),
      why: "Zdarzenia z błędnym identyfikatorem trafiają do cudzego albo nieistniejącego zbioru danych.",
      fix: `Wpisz identyfikator ${SZ.meta} raz, w zmiennej typu „Stała”, i używaj jej we wszystkich tagach Meta.`,
      test: (runs) => {
        const hs = ["a", "b"].flatMap((id) => browserHits(runs[id], "meta"));
        return hs.length > 0 && hs.every((h) => h.account === SZ.meta);
      },
    },
    {
      id: "meta-viewcontent",
      label: L("meta-viewcontent", "ViewContent na stronie produktu, z wartością"),
      points: w("meta-viewcontent", 10),
      why: "ViewContent pozwala docierać ponownie do osób, które oglądały konkretny produkt.",
      fix: "Tag Meta ViewContent na zdarzeniu niestandardowym view_item, z value i currency ze zmiennych warstwy danych.",
      slide: SLIDE(10),
      test: (runs) => {
        const once = oncePerPageType(runs, ["a", "b"], meta("ViewContent"), isProduct);
        const val = valueMatches(runs, ["a", "b"], meta("ViewContent"), isProduct, (r, p) => productPrice(r, p));
        return once * 0.6 + share(val) * 0.4;
      },
    },
    {
      id: "meta-addtocart",
      label: L("meta-addtocart", "AddToCart tylko po „Dodaj do koszyka”"),
      points: w("meta-addtocart", 15),
      why: "AddToCart po każdym kliknięciu (np. w „Do ulubionych”) zawyża dodania do koszyka i psuje optymalizację.",
      fix: "Reguła: zdarzenie niestandardowe add_to_cart (albo kliknięcie z warunkiem Click ID równa się add-to-cart). Wartość z ecommerce.value.",
      slide: SLIDE(10),
      test: (runs) => {
        const counts: boolean[] = [];
        const vals: boolean[] = [];
        for (const id of ["a", "b"]) {
          const r = runs[id];
          const atc = meta("AddToCart")(r);
          counts.push(atc.length === r.events.filter((e) => e.event === "add_to_cart").length);
          for (const h of atc) {
            const p = pages(r).find((x) => x.index === h.pageIndex);
            const price = p ? productPrice(r, p) : null;
            vals.push(price !== null && num(h.params.value) === price && String(h.params.currency) === "PLN");
          }
        }
        const c = share(counts);
        return c * 0.6 + share(vals) * 0.4 * (c === 1 ? 1 : 0.5);
      },
    },
    {
      id: "meta-checkout",
      label: L("meta-checkout", "InitiateCheckout na stronie zamówienia"),
      points: w("meta-checkout", 10),
      why: "Rozpoczęcie zamówienia to sygnał bliski zakupu: przydaje się do optymalizacji, gdy zakupów jest jeszcze mało.",
      fix: "Tag Meta InitiateCheckout na zdarzeniu niestandardowym begin_checkout, z value i currency z warstwy danych.",
      test: (runs) => {
        const once = oncePerPageType(runs, ["a", "b"], meta("InitiateCheckout"), isCheckout);
        const val = valueMatches(runs, ["a", "b"], meta("InitiateCheckout"), isCheckout, (r, p) => {
          const e = r.events.find((x) => x.pageIndex === p.index && x.event === "begin_checkout");
          const ec = e?.push.ecommerce as Record<string, unknown> | undefined;
          return ec ? num(ec.value as number) : null;
        });
        return once * 0.6 + share(val) * 0.4;
      },
    },
    {
      id: "meta-purchase-once",
      label: L("meta-purchase-once", "Purchase raz, tylko po złożeniu zamówienia"),
      points: w("meta-purchase-once", 15),
      why: "Purchase na każdej stronie albo dwa razy na stronie podziękowania mnoży zakupy, a algorytm uczy się na fałszywych konwersjach.",
      fix: "Tag Meta Purchase tylko na zdarzeniu niestandardowym purchase (wypychanym na stronie podziękowania).",
      slide: SLIDE(12),
      test: (runs) => oncePerPageType(runs, ["a", "b"], meta("Purchase"), isThanks),
    },
    {
      id: "meta-purchase-value",
      label: L("meta-purchase-value", "Wartość i waluta zakupu z warstwy danych"),
      points: w("meta-purchase-value", 15),
      why: "Bez prawdziwej wartości nie policzysz ROAS, a kampanie z celem „wartość” nie zadziałają. Wartość wpisana na sztywno pasuje tylko do jednego zamówienia.",
      fix: "Zmienna warstwy danych ecommerce.value jako value i ecommerce.currency (albo stałe PLN) jako currency.",
      slide: SLIDE(12),
      test: (runs) => share(valueMatches(runs, ["a", "b"], meta("Purchase"), isThanks, (r, p) => purchaseOn(r, p)?.value ?? null)),
    },
    {
      id: "meta-event-id",
      label: L("meta-event-id", "Event ID zakupu do deduplikacji z Conversions API"),
      points: w("meta-event-id", 10),
      why: "Sklep wysyła ten sam zakup z serwera (Conversions API). Meta usuwa duplikat tylko wtedy, gdy oba zdarzenia mają ten sam identyfikator.",
      fix: "W tagu Purchase pole Event ID = {{zmienna z ecommerce.transaction_id}}.",
      slide: SLIDE(13),
      test: (runs) => {
        const out: boolean[] = [];
        for (const id of ["a", "b"]) {
          const r = runs[id];
          for (const p of pages(r).filter(isThanks)) {
            const order = purchaseOn(r, p);
            const hs = onPage(meta("Purchase")(r), p);
            out.push(!!order && hs.length > 0 && hs.every((h) => String(h.params.event_id) === order.id));
          }
        }
        return share(out);
      },
    },
    {
      id: "meta-consent",
      label: L("meta-consent", "Piksel Meta tylko po zgodzie na reklamy"),
      points: w("meta-consent", 15),
      why: "Bez zgody na ad_storage piksel nie może się uruchomić (RODO, Consent Mode). Szablon Meta nie ma wbudowanych mechanizmów sprawdzania zgody (Consent Mode), więc wymóg zgody ustawiasz w tagu.",
      fix: "W każdym tagu Meta: Ustawienia zaawansowane → Ustawienia dotyczące wyrażania zgody → „Wymagaj dodatkowej zgody na uruchomienie tagu”: ad_storage.",
      slide: SLIDE(14),
      test: (runs) => {
        const rejected = browserHits(runs.odmowa, "meta").length === 0;
        const before = ["a", "b"].every((id) => browserHits(runs[id], "meta").every((h) => consentAt(runs[id], h)?.ad_storage === "granted"));
        const any = browserHits(runs.a, "meta").length > 0;
        return any && rejected && before ? 1 : any && (rejected || before) ? 0.4 : 0;
      },
    },
  ];
}

/* ------------------------------------------------------------------ wzorce */

function metaReference() {
  const c = container(SZ.container, "szprycha.pl", {
    variables: [
      v.constant("v1", "Meta Pixel ID", SZ.meta),
      v.dlv("v2", "DLV - ecommerce.value", "ecommerce.value"),
      v.dlv("v3", "DLV - ecommerce.currency", "ecommerce.currency"),
      v.dlv("v4", "DLV - ecommerce.transaction_id", "ecommerce.transaction_id"),
    ],
    triggers: [
      trig.allPages("t1", "Wszystkie strony"),
      trig.custom("t2", "CE - consent_update", "consent_update"),
      trig.custom("t3", "CE - view_item", "view_item"),
      trig.custom("t4", "CE - add_to_cart", "add_to_cart"),
      trig.custom("t5", "CE - begin_checkout", "begin_checkout"),
      trig.custom("t6", "CE - purchase", "purchase"),
    ],
  });
  const ad = ["ad_storage"] as ("ad_storage")[];
  const money = rows(["value", "{{DLV - ecommerce.value}}"], ["currency", "{{DLV - ecommerce.currency}}"]);
  c.tags = [
    tag("g1", "Meta - PageView", "metaPixel", { pixelId: "{{Meta Pixel ID}}", eventName: "PageView" }, ["t1", "t2"], { consent: ad }),
    tag("g2", "Meta - ViewContent", "metaPixel", { pixelId: "{{Meta Pixel ID}}", eventName: "ViewContent", objectProps: money }, ["t3"], { consent: ad }),
    tag("g3", "Meta - AddToCart", "metaPixel", { pixelId: "{{Meta Pixel ID}}", eventName: "AddToCart", objectProps: money }, ["t4"], { consent: ad }),
    tag("g4", "Meta - InitiateCheckout", "metaPixel", { pixelId: "{{Meta Pixel ID}}", eventName: "InitiateCheckout", objectProps: money }, ["t5"], { consent: ad }),
    tag(
      "g5",
      "Meta - Purchase",
      "metaPixel",
      { pixelId: "{{Meta Pixel ID}}", eventName: "Purchase", objectProps: money, eventId: "{{DLV - ecommerce.transaction_id}}" },
      ["t6"],
      { consent: ad },
    ),
  ];
  return c;
}

const CLIENT = {
  name: "Szprycha",
  about: "Sklep rowerowy z Wrocławia: rowery gravel i akcesoria. Sprzedaje online, reklamuje się na Facebooku, Instagramie i TikToku.",
};

const META_PLAN = [
  { event: "PageView", when: "Każde wyświetlenie strony (po zgodzie)", params: "–", where: "Meta" },
  { event: "ViewContent", when: "Strona produktu (view_item w warstwie danych)", params: "value, currency", where: "Meta" },
  { event: "AddToCart", when: "Kliknięcie „Dodaj do koszyka” (add_to_cart)", params: "value, currency", where: "Meta" },
  { event: "InitiateCheckout", when: "Strona zamówienia (begin_checkout)", params: "value, currency", where: "Meta" },
  { event: "Purchase", when: "Strona podziękowania (purchase)", params: "value, currency, Event ID = numer zamówienia", where: "Meta" },
];

const DL_TIP =
  "Sklep wypycha do warstwy danych zdarzenia view_item, add_to_cart, begin_checkout i purchase z obiektem ecommerce (value, currency, transaction_id, items). Zobacz je w podglądzie, w zakładce „Warstwa danych”.";

export function metaBrief(): GtmScenario {
  const reference = metaReference();
  return {
    id: "gtm-meta-szprycha",
    course: "sma",
    kind: "brief",
    title: "Piksel Meta dla Szprychy",
    lead: "Wdróż piksel Meta przez Tag Managera: pięć zdarzeń lejka zakupowego, wartość zakupu i deduplikacja z Conversions API.",
    minutes: 30,
    maxPoints: 100,
    ready: true,
    site: "szprycha",
    client: CLIENT,
    previewUrl: HOME,
    brief: {
      paragraphs: [
        "Przed Black Friday Szprycha chce kampanię Meta z celem „Sprzedaż” i optymalizacją pod zakup. Algorytm potrzebuje zdarzeń z piksela, a dziś na stronie nie ma żadnego kodu Meta.",
        "Kontener GTM jest już zainstalowany na stronie, ale pusty. Wdróż piksel zgodnie z planem pomiaru. Piksel może działać tylko po zgodzie na pliki cookie reklamowe (ad_storage).",
        "Sklep wysyła zakupy także z serwera (Conversions API) z identyfikatorem równym numerowi zamówienia. Zadbaj, żeby Meta nie liczyła zakupu dwa razy.",
      ],
      plan: META_PLAN,
      ids: [
        { label: "Identyfikator piksela Meta", value: SZ.meta },
        { label: "Kontener", value: SZ.container },
      ],
      tips: [
        DL_TIP,
        "Zacznij od zmiennych: stała z identyfikatorem piksela i zmienne warstwy danych (ecommerce.value, ecommerce.currency, ecommerce.transaction_id).",
        "Po kliknięciu w baner zgody strona wypycha zdarzenie consent_update.",
        "Zanim opublikujesz, przejdź ścieżkę zakupu w podglądzie i sprawdź Menedżera zdarzeń Meta.",
      ],
    },
    start: doc(container(SZ.container, "szprycha.pl", {})),
    reference: doc(reference),
    journeys: [J_A, J_B, J_REJECT],
    checks: metaChecks(),
  };
}

export function metaFix(): GtmScenario {
  const start = container(SZ.container, "szprycha.pl", {
    variables: [v.constant("v1", "Meta Pixel ID", SZ.meta), v.dlv("v4", "DLV - transaction_id", "ecommerce.transaction_id")],
    triggers: [
      trig.allPages("t1", "All Pages"),
      trig.custom("t2", "view_item", "view_item"),
      trig.clickAll("t3", "Kliknięcia"),
      trig.custom("t4", "begin_checkout", "begin_checkout"),
    ],
  });
  start.tags = [
    tag("g1", "Meta - PageView", "metaPixel", { pixelId: "{{Meta Pixel ID}}", eventName: "PageView" }, ["t1"]),
    tag("g2", "FB Pixel (stary)", "metaPixel", { pixelId: SZ.meta, eventName: "PageView" }, ["t1"]),
    tag("g3", "Meta - ViewContent", "metaPixel", { pixelId: "{{Meta Pixel ID}}", eventName: "ViewContent", objectProps: rows(["value", "{{Ecommerce Value}}"], ["currency", "PLN"]) }, ["t2"]),
    tag("g4", "Meta - AddToCart", "metaPixel", { pixelId: "{{Meta Pixel ID}}", eventName: "AddToCart", objectProps: rows(["value", "{{Ecommerce Value}}"], ["currency", "PLN"]) }, ["t3"]),
    tag("g5", "Meta - InitiateCheckout", "metaPixel", { pixelId: "{{Meta Pixel ID}}", eventName: "InitiateCheckout", objectProps: rows(["value", "{{Ecommerce Value}}"], ["currency", "PLN"]) }, ["t4"]),
    tag(
      "g6",
      "Meta - Purchase",
      "metaPixel",
      { pixelId: "{{Meta Pixel ID}}", eventName: "Purchase", objectProps: rows(["value", "4299"], ["currency", "PLN"]), eventId: "{{DLV - transaction_id}}" },
      ["t1"],
    ),
  ];
  start.variables.push(v.dlv("v2", "Ecommerce Value", "ecommerce.value"));

  const reference = clone(start);
  const ad = { mode: "require" as const, types: ["ad_storage" as const] };
  reference.triggers.push(trig.custom("t5", "purchase", "purchase"), trig.custom("t6", "add_to_cart", "add_to_cart"));
  reference.tags = reference.tags.filter((t) => t.id !== "g2");
  for (const t of reference.tags) t.consent = ad;
  const purchase = reference.tags.find((t) => t.id === "g6")!;
  purchase.firing = ["t5"];
  purchase.params.objectProps = rows(["value", "{{Ecommerce Value}}"], ["currency", "PLN"]);
  reference.tags.find((t) => t.id === "g4")!.firing = ["t6"];

  return {
    id: "gtm-meta-fix-szprycha",
    course: "sma",
    kind: "fix",
    title: "Napraw kontener Szprychy",
    lead: "Poprzednia agencja wdrożyła piksel Meta, ale liczby się nie zgadzają. Znajdź pięć błędów w kontenerze i je popraw.",
    minutes: 20,
    maxPoints: 100,
    ready: true,
    site: "szprycha",
    client: CLIENT,
    previewUrl: HOME,
    brief: {
      paragraphs: [
        "Szprycha przejęła konto od poprzedniej agencji. W Menedżerze zdarzeń Meta jest dwa razy więcej wyświetleń strony niż w GA4, zakupów jest więcej niż zamówień w sklepie, a każdy zakup ma wartość 4 299 zł.",
        "Dodań do koszyka jest tyle, ile kliknięć na stronie. Prawnik zwrócił też uwagę, że piksel działa, zanim użytkownik kliknie w baner zgody.",
        "Popraw kontener tak, żeby zgadzał się z planem pomiaru. Nie zaczynaj od zera: znajdź i napraw błędy, a resztę zostaw.",
      ],
      plan: META_PLAN,
      ids: [
        { label: "Identyfikator piksela Meta", value: SZ.meta },
        { label: "Kontener", value: SZ.container },
      ],
      tips: [
        "Otwórz podgląd i przejdź ścieżkę zakupu: zakładka „Tagi” przy każdym zdarzeniu pokaże, które tagi się uruchomiły i dlaczego.",
        "Szukaj pięciu błędów: zdublowany piksel, zakup na każdej stronie, wartość wpisana na sztywno, dodanie do koszyka przy każdym kliknięciu, brak wymogu zgody.",
        DL_TIP,
      ],
    },
    start: doc(start),
    reference: doc(reference),
    journeys: [J_A, J_B, J_REJECT],
    checks: metaChecks(
      { "meta-pageview": 15, "meta-id": 4, "meta-viewcontent": 4, "meta-addtocart": 15, "meta-checkout": 4, "meta-purchase-once": 15, "meta-purchase-value": 15, "meta-event-id": 4, "meta-consent": 15 },
      {
        "meta-pageview": "Błąd: zdublowany piksel (PageView dwa razy)",
        "meta-addtocart": "Błąd: AddToCart przy każdym kliknięciu",
        "meta-purchase-once": "Błąd: Purchase na każdej stronie",
        "meta-purchase-value": "Błąd: wartość zakupu wpisana na sztywno",
        "meta-consent": "Błąd: piksel działa bez zgody",
      },
    ),
  };
}

/* ------------------------------------------------------------------ trzy platformy */

function threeChecks(): GtmCheck[] {
  const tt = (ev?: string | RegExp) => (r: Run) => browserHits(r, "tiktok", ev);
  const ttPurchase = /^(CompletePayment|Purchase)$/;
  const ads = (r: Run) => browserHits(r, "ads", "conversion");
  return [
    {
      id: "tt-pageview",
      label: "TikTok: PageView raz na każdej stronie",
      points: 10,
      why: "Wyświetlenia strony budują odbiorców do retargetingu na TikToku.",
      fix: "Tag TikTok Pixel ze zdarzeniem PageView na regule „Wszystkie strony”, z wymogiem zgody ad_storage.",
      test: (runs) => {
        const out: boolean[] = [];
        for (const id of ["a", "b"]) {
          const r = runs[id];
          const pv = tt("PageView")(r);
          for (const p of pages(r)) out.push(adOk(p) ? onPage(pv, p).length === 1 : onPage(pv, p).length <= 1);
        }
        if (!["a", "b"].some((id) => tt("PageView")(runs[id]).length)) return 0;
        return share(out);
      },
    },
    {
      id: "tt-id",
      label: "TikTok: właściwy identyfikator piksela",
      points: 5,
      why: "Zły identyfikator to zdarzenia w cudzym albo nieistniejącym pikselu.",
      fix: `Identyfikator ${SZ.tiktok} w zmiennej typu „Stała”.`,
      test: (runs) => {
        const hs = ["a", "b"].flatMap((id) => tt()(runs[id]));
        return hs.length > 0 && hs.every((h) => h.account === SZ.tiktok);
      },
    },
    {
      id: "tt-purchase",
      label: "TikTok: zakup raz, z wartością i walutą",
      points: 15,
      why: "Kampanie TikTok z celem „Sprzedaż w witrynie” optymalizują pod zakup: zdarzenie Purchase (dawniej CompletePayment, nadal przyjmowane).",
      fix: "Tag TikTok Pixel, zdarzenie Purchase (albo starsze CompletePayment), reguła purchase, parametry value i currency z warstwy danych.",
      test: (runs) => {
        const once = oncePerPageType(runs, ["a", "b"], tt(ttPurchase), isThanks);
        const val = valueMatches(runs, ["a", "b"], tt(ttPurchase), isThanks, (r, p) => purchaseOn(r, p)?.value ?? null);
        return once * 0.5 + share(val) * 0.5;
      },
    },
    {
      id: "tt-event-id",
      label: "TikTok: Event ID zakupu",
      points: 5,
      why: "Gdy sklep wyśle zakup też przez Events API, TikTok usunie duplikat po identyfikatorze zdarzenia.",
      fix: "Event ID = {{zmienna z ecommerce.transaction_id}}.",
      test: (runs) => {
        const out: boolean[] = [];
        for (const id of ["a", "b"]) {
          const r = runs[id];
          for (const p of pages(r).filter(isThanks)) {
            const o = purchaseOn(r, p);
            const hs = onPage(tt(ttPurchase)(r), p);
            out.push(!!o && hs.length > 0 && hs.every((h) => String(h.params.event_id) === o.id));
          }
        }
        return share(out);
      },
    },
    {
      id: "ads-conversion",
      label: "Google Ads: konwersja raz na zamówienie",
      points: 15,
      why: "Konwersja na każdej stronie albo podwójna zawyża wyniki i myli inteligentne ustalanie stawek.",
      fix: "Tag „Śledzenie konwersji Google Ads” na regule purchase, identyfikator i etykieta z briefu.",
      test: (runs) => {
        const ok = oncePerPageType(runs, ["a", "b"], ads, isThanks);
        const ids = ["a", "b"].flatMap((id) => ads(runs[id])).every((h) => h.account === `AW-${SZ.adsId}` && h.params.conversion_label === SZ.adsLabel);
        return ok * (ids ? 1 : 0.5);
      },
    },
    {
      id: "ads-value",
      label: "Google Ads: wartość, waluta i identyfikator transakcji",
      points: 10,
      why: "Wartość pozwala ustawiać stawki pod ROAS, a identyfikator transakcji chroni przed podwójnym liczeniem tego samego zamówienia.",
      fix: "Pola „Wartość konwersji”, „Identyfikator transakcji” i „Kod waluty” ze zmiennych warstwy danych.",
      test: (runs) => {
        const out: boolean[] = [];
        for (const id of ["a", "b"]) {
          const r = runs[id];
          for (const p of pages(r).filter(isThanks)) {
            const o = purchaseOn(r, p);
            const hs = onPage(ads(r), p);
            out.push(!!o && hs.length > 0 && hs.every((h) => num(h.params.value) === o.value && String(h.params.currency) === "PLN" && String(h.params.transaction_id) === o.id));
          }
        }
        return share(out);
      },
    },
    {
      id: "ads-linker",
      label: "Tag łączący konwersje na wszystkich stronach",
      points: 10,
      why: "Tag łączący zapisuje gclid z adresu reklamy. Bez niego zakup kilka stron dalej nie połączy się z kliknięciem w reklamę.",
      fix: "Tag łączący konwersje na regule „Wszystkie strony”.",
      test: (runs) => ads(runs.gclid).length > 0 && ads(runs.gclid).every((h) => h.params.gclid_cookie === true),
    },
    {
      id: "tt-consent",
      label: "TikTok tylko po zgodzie na reklamy",
      points: 10,
      why: "Szablon TikTok nie sprawdza zgody sam: bez wymogu ad_storage piksel uruchomi się mimo odmowy.",
      fix: "W tagach TikTok: Wymagaj dodatkowej zgody na uruchomienie tagu → ad_storage.",
      test: (runs) => tt()(runs.a).length > 0 && tt()(runs.odmowa).length === 0,
    },
    {
      id: "meta-still",
      label: "Piksel Meta nadal działa (zakup raz, z wartością)",
      points: 10,
      why: "Nowe tagi nie mogą zepsuć tego, co już działało.",
      fix: "Sprawdź tag Meta Purchase i jego regułę.",
      test: (runs) => {
        const meta = (r: Run) => browserHits(r, "meta", "Purchase");
        return oncePerPageType(runs, ["a", "b"], meta, isThanks) * 0.5 + share(valueMatches(runs, ["a", "b"], meta, isThanks, (r, p) => purchaseOn(r, p)?.value ?? null)) * 0.5;
      },
    },
  ];
}

export function threePlatforms(): GtmScenario {
  const start = metaReference();
  const reference = clone(start);
  reference.variables.push(v.constant("v5", "TikTok Pixel ID", SZ.tiktok));
  const ad = ["ad_storage"] as ("ad_storage")[];
  reference.tags.push(
    tag("g6", "TikTok - PageView", "tiktokPixel", { pixelId: "{{TikTok Pixel ID}}", eventName: "PageView" }, ["t1", "t2"], { consent: ad }),
    tag(
      "g7",
      "TikTok - Purchase",
      "tiktokPixel",
      {
        pixelId: "{{TikTok Pixel ID}}",
        eventName: "Purchase",
        eventParams: rows(["value", "{{DLV - ecommerce.value}}"], ["currency", "{{DLV - ecommerce.currency}}"], ["content_type", "product"]),
        eventId: "{{DLV - ecommerce.transaction_id}}",
      },
      ["t6"],
      { consent: ad },
    ),
    tag(
      "g8",
      "Google Ads - Zakup",
      "adsConversion",
      { conversionId: SZ.adsId, conversionLabel: SZ.adsLabel, value: "{{DLV - ecommerce.value}}", transactionId: "{{DLV - ecommerce.transaction_id}}", currency: "{{DLV - ecommerce.currency}}" },
      ["t6"],
    ),
    tag("g9", "Tag łączący konwersje", "conversionLinker", {}, ["t1"]),
  );
  return {
    id: "gtm-three-szprycha",
    course: "sma",
    kind: "brief",
    title: "Trzy platformy: Meta, TikTok i Google Ads",
    lead: "Piksel Meta już działa. Dodaj piksel TikTok i konwersję Google Ads z tagiem łączącym konwersje, bez psucia tego, co jest.",
    minutes: 25,
    maxPoints: 100,
    ready: true,
    site: "szprycha",
    client: CLIENT,
    previewUrl: `${HOME}produkt/kask-lekki-mips?gclid=Cj0KCQszprycha`,
    brief: {
      paragraphs: [
        "Szprycha rusza z kampaniami na TikToku i w Google Ads. Piksel Meta jest już wdrożony poprawnie (to Twój punkt wyjścia).",
        "Dodaj piksel TikTok (wyświetlenia stron i zakup z wartością) oraz konwersję zakupu w Google Ads. Google Ads potrzebuje też tagu łączącego konwersje, żeby zakup połączył się z kliknięciem w reklamę.",
        "Piksel TikTok tak jak Meta działa tylko po zgodzie ad_storage. Tagi Google mają wbudowane sprawdzanie zgody (Consent Mode), więc ich nie blokujesz.",
      ],
      plan: [
        { event: "PageView", when: "Każde wyświetlenie strony (po zgodzie)", params: "–", where: "TikTok" },
        { event: "Purchase (dawniej CompletePayment)", when: "Strona podziękowania (purchase)", params: "value, currency, Event ID", where: "TikTok" },
        { event: "Konwersja „Zakup”", when: "Strona podziękowania (purchase)", params: "wartość, waluta, identyfikator transakcji", where: "Google Ads" },
        { event: "Tag łączący konwersje", when: "Każda strona", params: "–", where: "Google Ads" },
      ],
      ids: [
        { label: "Piksel TikTok", value: SZ.tiktok },
        { label: "Google Ads: identyfikator konwersji", value: SZ.adsId },
        { label: "Google Ads: etykieta konwersji", value: SZ.adsLabel },
        { label: "Piksel Meta (już wdrożony)", value: SZ.meta },
      ],
      tips: [
        "Wykorzystaj istniejące zmienne warstwy danych: nie twórz ich drugi raz.",
        "W podglądzie wejdź z adresu z gclid (podpowiedź w oknie połączenia) i sprawdź diagnostykę Google Ads.",
        "W prawdziwym GTM tag konwersji Google Ads pokaże ostrzeżenie „nie znaleziono tagu Google”: Google zaleca dodać tag Google z identyfikatorem AW-…. W symulatorze ocena tego nie wymaga.",
      ],
    },
    start: doc(start),
    reference: doc(reference),
    journeys: [J_A, J_B, J_REJECT, J_GCLID],
    checks: threeChecks(),
  };
}
