/**
 * Scenariusze dla sklepu rowerowego „Szprycha” (Social media Ads): piksel Meta od zera, naprawa kontenera, trzy platformy.
 */
import { browserHits, num, onPage, pages, purchaseOn, productPrice, share, type PageLoad } from "../checks";
import { installStatus } from "../engine";
import { gtx, type Lang, type Vars } from "../i18n";
import type { GtmDoc, Hit, Run } from "../model";
import type { GtmCheck, GtmScenario, GtmStep, Journey, Runs } from "../scenario-types";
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

export const J_ANALYTICS_ONLY: Journey = {
  ...J_REJECT,
  id: "analityka",
  label: "Tylko analityczne → zakup lampki",
  steps: J_REJECT.steps.map((s) => (s.kind === "click" && s.key === "consent-reject" ? { ...s, key: "consent-analytics" } : s)),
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

export function metaChecks(lang: Lang, weights: Partial<Record<string, number>> = {}, labels: Partial<Record<string, string>> = {}): GtmCheck[] {
  const t = (pl: string, vars?: Vars) => gtx(lang, pl, vars);
  const w = (id: string, d: number) => weights[id] ?? d;
  const L = (id: string, d: string) => labels[id] ?? d;
  const meta = (ev?: string) => (r: Run) => browserHits(r, "meta", ev);
  return [
    {
      id: "meta-pageview",
      label: L("meta-pageview", t("PageView raz na każdej stronie")),
      points: w("meta-pageview", 15),
      why: t("PageView to podstawa piksela: buduje grupy odbiorców z odwiedzających. Dwa PageView na stronie podwajają ruch w Menedżerze zdarzeń."),
      fix: t("Jeden tag Meta PageView na regule „Wszystkie strony” (plus zdarzenie consent_update, jeśli chcesz liczyć pierwszą stronę). Usuń zdublowane tagi z tym samym pikselem."),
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
      label: L("meta-id", t("Właściwy identyfikator piksela")),
      points: w("meta-id", 5),
      why: t("Zdarzenia z błędnym identyfikatorem trafiają do cudzego albo nieistniejącego zbioru danych."),
      fix: t("Wpisz identyfikator {id} raz, w zmiennej typu „Stała”, i używaj jej we wszystkich tagach Meta.", { id: SZ.meta }),
      test: (runs) => {
        const hs = ["a", "b"].flatMap((id) => browserHits(runs[id], "meta"));
        return hs.length > 0 && hs.every((h) => h.account === SZ.meta);
      },
    },
    {
      id: "meta-viewcontent",
      label: L("meta-viewcontent", t("ViewContent na stronie produktu, z wartością")),
      points: w("meta-viewcontent", 10),
      why: t("ViewContent pozwala docierać ponownie do osób, które oglądały konkretny produkt."),
      fix: t("Tag Meta ViewContent na zdarzeniu niestandardowym view_item, z value i currency ze zmiennych warstwy danych."),
      slide: SLIDE(10),
      test: (runs) => {
        const once = oncePerPageType(runs, ["a", "b"], meta("ViewContent"), isProduct);
        const val = valueMatches(runs, ["a", "b"], meta("ViewContent"), isProduct, (r, p) => productPrice(r, p));
        return once * 0.6 + share(val) * 0.4;
      },
    },
    {
      id: "meta-addtocart",
      label: L("meta-addtocart", t("AddToCart tylko po „Dodaj do koszyka”")),
      points: w("meta-addtocart", 15),
      why: t("AddToCart po każdym kliknięciu (np. w „Do ulubionych”) zawyża dodania do koszyka i psuje optymalizację."),
      fix: t("Reguła: zdarzenie niestandardowe add_to_cart (albo kliknięcie z warunkiem Click ID równa się add-to-cart). Wartość z ecommerce.value."),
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
      label: L("meta-checkout", t("InitiateCheckout na stronie zamówienia")),
      points: w("meta-checkout", 10),
      why: t("Rozpoczęcie zamówienia to sygnał bliski zakupu: przydaje się do optymalizacji, gdy zakupów jest jeszcze mało."),
      fix: t("Tag Meta InitiateCheckout na zdarzeniu niestandardowym begin_checkout, z value i currency z warstwy danych."),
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
      label: L("meta-purchase-once", t("Purchase raz, tylko po złożeniu zamówienia")),
      points: w("meta-purchase-once", 15),
      why: t("Purchase na każdej stronie albo dwa razy na stronie podziękowania mnoży zakupy, a algorytm uczy się na fałszywych konwersjach."),
      fix: t("Tag Meta Purchase tylko na zdarzeniu niestandardowym purchase (wypychanym na stronie podziękowania)."),
      slide: SLIDE(12),
      test: (runs) => oncePerPageType(runs, ["a", "b"], meta("Purchase"), isThanks),
    },
    {
      id: "meta-purchase-value",
      label: L("meta-purchase-value", t("Wartość i waluta zakupu z warstwy danych")),
      points: w("meta-purchase-value", 15),
      why: t("Bez prawdziwej wartości nie policzysz ROAS, a kampanie z celem „wartość” nie zadziałają. Wartość wpisana na sztywno pasuje tylko do jednego zamówienia."),
      fix: t("Zmienna warstwy danych ecommerce.value jako value i ecommerce.currency (albo stałe PLN) jako currency. Jeśli pola są ze zmiennych, a wartość wychodzi undefined, tag uruchamia się za wcześnie: użyj reguły „Zdarzenie niestandardowe: purchase”, nie wyświetlenia strony /dziekujemy."),
      slide: SLIDE(12),
      test: (runs) => share(valueMatches(runs, ["a", "b"], meta("Purchase"), isThanks, (r, p) => purchaseOn(r, p)?.value ?? null)),
    },
    {
      id: "meta-event-id",
      label: L("meta-event-id", t("Event ID zakupu do deduplikacji z Conversions API")),
      points: w("meta-event-id", 10),
      why: t("Sklep wysyła ten sam zakup z serwera (Conversions API). Meta usuwa duplikat tylko wtedy, gdy oba zdarzenia mają ten sam identyfikator."),
      fix: t("W tagu Purchase pole Event ID = {{zmienna z ecommerce.transaction_id}}."),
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
      label: L("meta-consent", t("Piksel Meta tylko po zgodzie na reklamy")),
      points: w("meta-consent", 15),
      why: t("Bez zgody na ad_storage piksel nie może się uruchomić (RODO, Consent Mode). Szablon Meta nie ma wbudowanych mechanizmów sprawdzania zgody (Consent Mode), więc wymóg zgody ustawiasz w tagu."),
      fix: t("W każdym tagu Meta: Ustawienia zaawansowane → Ustawienia dotyczące wyrażania zgody → „Wymagaj dodatkowej zgody na uruchomienie tagu”: ad_storage."),
      slide: SLIDE(14),
      test: (runs) => {
        const rejected = browserHits(runs.odmowa, "meta").length === 0 && (!runs.analityka || browserHits(runs.analityka, "meta").length === 0);
        const before = ["a", "b"].every((id) => browserHits(runs[id], "meta").every((h) => consentAt(runs[id], h)?.ad_storage === "granted"));
        const any = browserHits(runs.a, "meta").length > 0;
        return any && rejected && before ? 1 : any && (rejected || before) ? 0.4 : 0;
      },
    },
  ];
}

/* ------------------------------------------------------------------ wzorce */

function metaReference(t: (pl: string, vars?: Vars) => string) {
  const c = container(SZ.container, "szprycha.pl", {
    variables: [
      v.constant("v1", "Meta Pixel ID", SZ.meta),
      v.dlv("v2", "DLV - ecommerce.value", "ecommerce.value"),
      v.dlv("v3", "DLV - ecommerce.currency", "ecommerce.currency"),
      v.dlv("v4", "DLV - ecommerce.transaction_id", "ecommerce.transaction_id"),
    ],
    triggers: [
      trig.allPages("t1", t("Wszystkie strony")),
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

const CLIENT = (t: (pl: string, vars?: Vars) => string) => ({
  name: "Szprycha",
  about: t("Sklep rowerowy z Wrocławia: rowery gravel i akcesoria. Sprzedaje online, reklamuje się na Facebooku, Instagramie i TikToku."),
});

const META_PLAN = (t: (pl: string, vars?: Vars) => string) => [
  { event: "PageView", when: t("Każde wyświetlenie strony (po zgodzie)"), params: "–", where: "Meta" },
  { event: "ViewContent", when: t("Strona produktu (view_item w warstwie danych)"), params: "value, currency", where: "Meta" },
  { event: "AddToCart", when: t("Kliknięcie „Dodaj do koszyka” (add_to_cart)"), params: "value, currency", where: "Meta" },
  { event: "InitiateCheckout", when: t("Strona zamówienia (begin_checkout)"), params: "value, currency", where: "Meta" },
  { event: "Purchase", when: t("Strona podziękowania (purchase)"), params: t("value, currency, Event ID = numer zamówienia"), where: "Meta" },
];

const DL_TIP = (t: (pl: string, vars?: Vars) => string) =>
  t("Sklep wypycha do warstwy danych zdarzenia view_item, add_to_cart, begin_checkout i purchase z obiektem ecommerce (value, currency, transaction_id, items). Zobacz je w podglądzie, w zakładce „Warstwa danych”.");

/** Szablon strony sklepu w edytorze motywu (zadanie z instalacją kontenera). */
export function szprychaTemplate(t: (pl: string, vars?: Vars) => string, withGtm: boolean): string {
  const head = withGtm
    ? `  <!-- Google Tag Manager -->
  <script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
  new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
  j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
  'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
  })(window,document,'script','dataLayer','${SZ.container}');</script>
  <!-- End Google Tag Manager -->`
    : `  <!-- ${t("Tu wklej kod Menedżera tagów do sekcji head")} -->`;
  const body = withGtm
    ? `  <!-- Google Tag Manager (noscript) -->
  <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${SZ.container}"
  height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
  <!-- End Google Tag Manager (noscript) -->`
    : `  <!-- ${t("Tu wklej kod noscript Menedżera tagów (zaraz po otwarciu body)")} -->`;
  return `<!DOCTYPE html>
<html lang="pl">
<head>
${head}
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Szprycha · sklep rowerowy z Wrocławia</title>
  <link rel="stylesheet" href="/motyw/szprycha.css">
  <script src="/motyw/zgody.js"></script>
</head>
<body>
${body}
  <header class="naglowek">{% include "naglowek.html" %}</header>
  <main>{% block tresc %}{% endblock %}</main>
  <footer class="stopka">{% include "stopka.html" %}</footer>
</body>
</html>
`;
}

function installCheck(t: (pl: string, vars?: Vars) => string): GtmCheck {
  return {
    id: "install",
    label: t("Kontener wklejony na stronę"),
    points: 10,
    why: t("Bez kodu kontenera w szablonie strony GTM się nie wczyta i żaden tag nie zadziała: Tag Assistant nie znajdzie kontenera."),
    fix: t("Administracja → Zainstaluj Menedżera tagów: pierwszy kod jak najwyżej w sekcji head, drugi (noscript) zaraz po otwarciu body. Wklej oba w widoku „Kod strony”."),
    slide: SLIDE(9),
    test: (_r, d) => {
      const st = installStatus(d.site?.html ?? "", SZ.container);
      return (st.head ? 0.7 : 0) + (st.body ? 0.3 : 0);
    },
  };
}

function metaSteps(t: (pl: string, vars?: Vars) => string, install: boolean): GtmStep[] {
  const steps: GtmStep[] = [];
  if (install)
    steps.push({
      title: t("Wklej kontener na stronę"),
      detail: [
        t("Administracja → Zainstaluj Menedżera tagów: skopiuj pierwszy kod (script)."),
        t("Kod strony: wklej go jak najwyżej w sekcji head, w miejsce komentarza."),
        t("Drugi kod (noscript) wklej zaraz po otwarciu body."),
        t("Podgląd → Połącz: Tag Assistant powinien znaleźć kontener {id}.", { id: SZ.container }),
      ],
      hint: t("Bez kodu kontenera na stronie żaden tag nie zadziała. W prawdziwym sklepie wkleja go programista albo wtyczka; tu robisz to sam w edytorze motywu."),
      checks: ["install"],
    });
  steps.push(
    {
      title: t("Utwórz zmienne"),
      detail: [
        t("Zmienne → Nowa → Stała: identyfikator piksela {id}.", { id: SZ.meta }),
        t("Zmienne → Nowa → Zmienna warstwy danych: ecommerce.value, ecommerce.currency i ecommerce.transaction_id (trzy zmienne)."),
      ],
      hint: t("Zmienna to pudełko na wartość. Identyfikator piksela wpisany raz w stałej użyjesz we wszystkich tagach, klikając klocek obok pola."),
      checks: ["meta-id"],
    },
    {
      title: t("PageView po zgodzie"),
      detail: [
        t("Tagi → Nowy → Facebook Pixel, zdarzenie PageView, identyfikator: zmienna z pikselem."),
        t("Reguła: wbudowana „Wszystkie strony”."),
        t("Ustawienia zaawansowane → Ustawienia dotyczące wyrażania zgody → „Wymagaj dodatkowej zgody”: ad_storage."),
      ],
      hint: t("Szablon Meta nie sprawdza zgody sam. Bez wymogu ad_storage piksel uruchomi się, zanim ktoś kliknie w baner."),
      checks: ["meta-pageview", "meta-consent"],
    },
    {
      title: t("Zdarzenia lejka: produkt, koszyk, kasa"),
      detail: [
        t("Reguły → Nowa → Zdarzenie niestandardowe: view_item, add_to_cart, begin_checkout (trzy reguły)."),
        t("Tagi ViewContent, AddToCart i InitiateCheckout na tych regułach."),
        t("W każdym tagu Object Properties: value i currency ze zmiennych warstwy danych, zgoda ad_storage."),
      ],
      hint: t("Nazwy zdarzeń w regułach muszą być dokładnie takie, jak w warstwie danych sklepu. Sprawdzisz je w podglądzie w osi zdarzeń."),
      checks: ["meta-viewcontent", "meta-addtocart", "meta-checkout"],
    },
    {
      title: t("Purchase z wartością i Event ID"),
      detail: [
        t("Reguła: zdarzenie niestandardowe purchase."),
        t("Tag Purchase: value i currency ze zmiennych warstwy danych."),
        t("Event ID: zmienna z ecommerce.transaction_id (deduplikacja z Conversions API)."),
      ],
      hint: t("Nie ustawiaj zakupu na wyświetleniu strony /dziekujemy: kontener wczytuje się, zanim sklep wypchnie dane zamówienia."),
      checks: ["meta-purchase-once", "meta-purchase-value", "meta-event-id"],
    },
    {
      title: t("Sprawdź w podglądzie"),
      detail: [
        t("Podgląd → Połącz, kliknij „Akceptuję wszystkie” w banerze."),
        t("Przejdź zakup: produkt, koszyk, kasa, „Zamawiam i płacę”."),
        t("Zakładka Meta: zdarzenia z wartością, Purchase z plakietką „Deduplikowane”."),
      ],
      hint: t("Kliknij zdarzenie w osi po lewej i tag w zakładce „Tagi”: zobaczysz warunki reguły z ✓ i ✗ oraz wartości zmiennych."),
      checks: [],
    },
    {
      title: t("Opublikuj"),
      detail: [t("Prześlij → nazwa wersji → Opublikuj. Każda kolejna publikacja obniża maksimum punktów o 10%.")],
      hint: t("Przed publikacją użyj „Sprawdź postęp”: pokaże, które kroki są już zrobione."),
      checks: [],
    },
  );
  return steps;
}

export function metaBrief(lang: Lang = "pl"): GtmScenario {
  const t = (pl: string, vars?: Vars) => gtx(lang, pl, vars);
  const reference = metaReference(t);
  const start = container(SZ.container, "szprycha.pl", {});
  return {
    id: "gtm-meta-szprycha",
    course: "sma",
    kind: "brief",
    title: t("Piksel Meta dla Szprychy"),
    lead: t("Wklej kontener GTM na stronę, a potem wdróż piksel Meta: pięć zdarzeń lejka zakupowego, wartość zakupu i deduplikacja z Conversions API."),
    minutes: 35,
    maxPoints: 100,
    ready: true,
    site: "szprycha",
    client: CLIENT(t),
    previewUrl: HOME,
    install: true,
    brief: {
      paragraphs: [
        t("Przed Black Friday Szprycha chce kampanię Meta z celem „Sprzedaż” i optymalizacją pod zakup. Algorytm potrzebuje zdarzeń z piksela, a dziś na stronie nie ma żadnego kodu: ani piksela, ani Menedżera tagów."),
        t("Najpierw wklej kod kontenera GTM do szablonu strony (widok „Kod strony”). Potem wdróż piksel zgodnie z planem pomiaru. Piksel może działać tylko po zgodzie na pliki cookie reklamowe (ad_storage)."),
        t("Sklep wysyła zakupy także z serwera (Conversions API) z identyfikatorem równym numerowi zamówienia. Zadbaj, żeby Meta nie liczyła zakupu dwa razy."),
      ],
      plan: META_PLAN(t),
      ids: [
        { label: t("Identyfikator piksela Meta"), value: SZ.meta },
        { label: t("Kontener"), value: SZ.container },
      ],
      tips: [DL_TIP(t), t("Po kliknięciu w baner zgody strona wypycha zdarzenie consent_update."), t("Strona sklepu jest po polsku: teksty przycisków i linków zostają polskie.")],
    },
    steps: metaSteps(t, true),
    start: doc(start, [], { html: szprychaTemplate(t, false) }),
    reference: doc(reference, [], { html: szprychaTemplate(t, true) }),
    journeys: [J_A, J_B, J_REJECT],
    checks: [installCheck(t), ...metaChecks(lang)],
  };
}

export function metaFix(lang: Lang = "pl"): GtmScenario {
  const t = (pl: string, vars?: Vars) => gtx(lang, pl, vars);
  const start = container(SZ.container, "szprycha.pl", {
    variables: [v.constant("v1", "Meta Pixel ID", SZ.meta), v.dlv("v4", "DLV - transaction_id", "ecommerce.transaction_id")],
    triggers: [trig.allPages("t1", "All Pages"), trig.custom("t2", "view_item", "view_item"), trig.clickAll("t3", t("Kliknięcia")), trig.custom("t4", "begin_checkout", "begin_checkout")],
  });
  start.tags = [
    tag("g1", "Meta - PageView", "metaPixel", { pixelId: "{{Meta Pixel ID}}", eventName: "PageView" }, ["t1"]),
    tag("g2", t("FB Pixel (stary)"), "metaPixel", { pixelId: SZ.meta, eventName: "PageView" }, ["t1"]),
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
  reference.tags = reference.tags.filter((x) => x.id !== "g2");
  for (const x of reference.tags) x.consent = ad;
  const purchase = reference.tags.find((x) => x.id === "g6")!;
  purchase.firing = ["t5"];
  purchase.params.objectProps = rows(["value", "{{Ecommerce Value}}"], ["currency", "PLN"]);
  reference.tags.find((x) => x.id === "g4")!.firing = ["t6"];

  return {
    id: "gtm-meta-fix-szprycha",
    course: "sma",
    kind: "fix",
    title: t("Napraw kontener Szprychy"),
    lead: t("Poprzednia agencja wdrożyła piksel Meta, ale liczby się nie zgadzają. Znajdź pięć błędów w kontenerze i je popraw."),
    minutes: 20,
    maxPoints: 100,
    ready: true,
    site: "szprycha",
    client: CLIENT(t),
    previewUrl: HOME,
    brief: {
      paragraphs: [
        t("Szprycha przejęła konto od poprzedniej agencji. W Menedżerze zdarzeń Meta jest dwa razy więcej wyświetleń strony niż w GA4, zakupów jest więcej niż zamówień w sklepie, a każdy zakup ma wartość 4 299 zł."),
        t("Dodań do koszyka jest tyle, ile kliknięć na stronie. Prawnik zwrócił też uwagę, że piksel działa, zanim użytkownik kliknie w baner zgody."),
        t("Popraw kontener tak, żeby zgadzał się z planem pomiaru. Nie zaczynaj od zera: znajdź i napraw błędy, a resztę zostaw."),
      ],
      plan: META_PLAN(t),
      ids: [
        { label: t("Identyfikator piksela Meta"), value: SZ.meta },
        { label: t("Kontener"), value: SZ.container },
      ],
      tips: [t("Szukaj pięciu błędów: zdublowany piksel, zakup na każdej stronie, wartość wpisana na sztywno, dodanie do koszyka przy każdym kliknięciu, brak wymogu zgody."), DL_TIP(t)],
    },
    steps: [
      {
        title: t("Zobacz objawy w podglądzie"),
        detail: [
          t("Podgląd → Połącz. Zanim klikniesz w baner, zobacz, które tagi już się uruchomiły."),
          t("Przejdź zakup i przy każdym zdarzeniu sprawdź zakładkę „Tagi” i zakładkę „Meta”."),
        ],
        hint: t("Objaw „dwa razy więcej wyświetleń” oznacza dwa tagi PageView z tym samym pikselem na jednej stronie."),
        checks: [],
      },
      {
        title: t("Usuń zdublowany piksel"),
        detail: [t("Na stronie głównej uruchamiają się dwa tagi PageView. Zostaw jeden, drugi usuń albo wstrzymaj.")],
        hint: t("Tagi → szukaj tagów typu Facebook Pixel ze zdarzeniem PageView."),
        checks: ["meta-pageview"],
      },
      {
        title: t("Purchase tylko po zamówieniu"),
        detail: [t("Tag Purchase uruchamia się na każdej stronie. Utwórz regułę „Zdarzenie niestandardowe: purchase” i podepnij ją zamiast „All Pages”.")],
        hint: t("Reguła „All Pages” to wyświetlenie każdej strony, a zakup jest tylko na stronie podziękowania."),
        checks: ["meta-purchase-once"],
      },
      {
        title: t("Prawdziwa wartość zakupu"),
        detail: [t("W tagu Purchase value = 4299 wpisane na sztywno. Wstaw zmienną warstwy danych z ecommerce.value.")],
        hint: t("Kask kosztuje 249 zł, a z tym tagiem Meta dostanie 4 299 zł."),
        checks: ["meta-purchase-value"],
      },
      {
        title: t("AddToCart tylko po przycisku"),
        detail: [t("AddToCart jest na regule „wszystkie kliknięcia”. Zmień regułę na zdarzenie niestandardowe add_to_cart (albo kliknięcie z warunkiem Click ID).")],
        hint: t("Kliknij w podglądzie „Do ulubionych”: AddToCart nie powinien się uruchomić."),
        checks: ["meta-addtocart"],
      },
      {
        title: t("Wymóg zgody w każdym tagu Meta"),
        detail: [t("W każdym tagu Meta: Ustawienia zaawansowane → zgoda → „Wymagaj dodatkowej zgody”: ad_storage.")],
        hint: t("W podglądzie przed kliknięciem w baner tagi Meta powinny mieć status „Zablokowany: brak wymaganej zgody”."),
        checks: ["meta-consent"],
      },
      {
        title: t("Sprawdź całość i opublikuj"),
        detail: [t("Przejdź zakup jeszcze raz w podglądzie, potem Prześlij → Opublikuj.")],
        hint: t("„Sprawdź postęp” pokaże, czy któryś z pięciu błędów wciąż jest w kontenerze."),
        checks: ["meta-id", "meta-viewcontent", "meta-checkout", "meta-event-id"],
      },
    ],
    start: doc(start),
    reference: doc(reference),
    journeys: [J_A, J_B, J_REJECT],
    checks: metaChecks(
      lang,
      { "meta-pageview": 15, "meta-id": 4, "meta-viewcontent": 4, "meta-addtocart": 15, "meta-checkout": 4, "meta-purchase-once": 15, "meta-purchase-value": 15, "meta-event-id": 4, "meta-consent": 15 },
      {
        "meta-pageview": t("Błąd: zdublowany piksel (PageView dwa razy)"),
        "meta-addtocart": t("Błąd: AddToCart przy każdym kliknięciu"),
        "meta-purchase-once": t("Błąd: Purchase na każdej stronie"),
        "meta-purchase-value": t("Błąd: wartość zakupu wpisana na sztywno"),
        "meta-consent": t("Błąd: piksel działa bez zgody"),
      },
    ),
  };
}

/* ------------------------------------------------------------------ trzy platformy */

function threeChecks(lang: Lang): GtmCheck[] {
  const t = (pl: string, vars?: Vars) => gtx(lang, pl, vars);
  const tt = (ev?: string | RegExp) => (r: Run) => browserHits(r, "tiktok", ev);
  const ttPurchase = /^(CompletePayment|Purchase)$/;
  const ads = (r: Run) => browserHits(r, "ads", "conversion");
  return [
    {
      id: "tt-pageview",
      label: t("TikTok: PageView raz na każdej stronie"),
      points: 10,
      why: t("Wyświetlenia strony budują odbiorców do retargetingu na TikToku."),
      fix: t("Tag TikTok Pixel ze zdarzeniem PageView na regule „Wszystkie strony”, z wymogiem zgody ad_storage."),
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
      label: t("TikTok: właściwy identyfikator piksela"),
      points: 5,
      why: t("Zły identyfikator to zdarzenia w cudzym albo nieistniejącym pikselu."),
      fix: t("Identyfikator {id} w zmiennej typu „Stała”.", { id: SZ.tiktok }),
      test: (runs) => {
        const hs = ["a", "b"].flatMap((id) => tt()(runs[id]));
        return hs.length > 0 && hs.every((h) => h.account === SZ.tiktok);
      },
    },
    {
      id: "tt-purchase",
      label: t("TikTok: zakup raz, z wartością i walutą"),
      points: 15,
      why: t("Kampanie TikTok z celem „Sprzedaż w witrynie” optymalizują pod zakup: zdarzenie Purchase (dawniej CompletePayment, nadal przyjmowane)."),
      fix: t("Tag TikTok Pixel, zdarzenie Purchase (albo starsze CompletePayment), reguła purchase, parametry value i currency z warstwy danych."),
      test: (runs) => {
        const once = oncePerPageType(runs, ["a", "b"], tt(ttPurchase), isThanks);
        const val = valueMatches(runs, ["a", "b"], tt(ttPurchase), isThanks, (r, p) => purchaseOn(r, p)?.value ?? null);
        return once * 0.5 + share(val) * 0.5;
      },
    },
    {
      id: "tt-event-id",
      label: t("TikTok: Event ID zakupu"),
      points: 5,
      why: t("Gdy sklep wyśle zakup też przez Events API, TikTok usunie duplikat po identyfikatorze zdarzenia."),
      fix: t("Event ID = {{zmienna z ecommerce.transaction_id}}."),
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
      label: t("Google Ads: konwersja raz na zamówienie"),
      points: 15,
      why: t("Konwersja na każdej stronie albo podwójna zawyża wyniki i myli inteligentne ustalanie stawek."),
      fix: t("Tag „Śledzenie konwersji Google Ads” na regule „Zdarzenie niestandardowe” z nazwą purchase (małymi literami, dokładnie jak w warstwie danych), identyfikator i etykieta z briefu."),
      test: (runs) => {
        const ok = oncePerPageType(runs, ["a", "b"], ads, isThanks);
        const ids = ["a", "b"].flatMap((id) => ads(runs[id])).every((h) => h.account === `AW-${SZ.adsId}` && h.params.conversion_label === SZ.adsLabel);
        return ok * (ids ? 1 : 0.5);
      },
    },
    {
      id: "ads-value",
      label: t("Google Ads: wartość, waluta i identyfikator transakcji"),
      points: 10,
      why: t("Wartość pozwala ustawiać stawki pod ROAS, a identyfikator transakcji chroni przed podwójnym liczeniem tego samego zamówienia."),
      fix: t("Pola „Wartość konwersji”, „Identyfikator transakcji” i „Kod waluty” ze zmiennych warstwy danych. Jeśli pola są ze zmiennych, a wartość wychodzi undefined, tag uruchamia się za wcześnie: użyj reguły „Zdarzenie niestandardowe: purchase”, nie wyświetlenia strony /dziekujemy."),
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
      label: t("Tag łączący konwersje na wszystkich stronach"),
      points: 10,
      why: t("Tag łączący zapisuje gclid z adresu reklamy. Bez niego zakup kilka stron dalej nie połączy się z kliknięciem w reklamę."),
      fix: t("Tag łączący konwersje na regule „Wszystkie strony”."),
      test: (runs, d) => {
        const hs = ads(runs.gclid);
        if (hs.length) return hs.every((h) => h.params.gclid_cookie === true);
        return d.container.tags.some((x) => x.type === "conversionLinker" && !x.paused && x.firing.includes("_all_pages")) ? 0.5 : 0;
      },
    },
    {
      id: "tt-consent",
      label: t("TikTok tylko po zgodzie na reklamy"),
      points: 10,
      why: t("Szablon TikTok nie sprawdza zgody sam: bez wymogu ad_storage piksel uruchomi się mimo odmowy."),
      fix: t("W tagach TikTok: Wymagaj dodatkowej zgody na uruchomienie tagu → ad_storage."),
      test: (runs) => tt()(runs.a).length > 0 && tt()(runs.odmowa).length === 0,
    },
    {
      id: "meta-still",
      label: t("Piksel Meta nadal działa (zakup raz, z wartością)"),
      points: 10,
      why: t("Nowe tagi nie mogą zepsuć tego, co już działało."),
      fix: t("Sprawdź tag Meta Purchase i jego regułę."),
      test: (runs) => {
        const meta = (r: Run) => browserHits(r, "meta", "Purchase");
        return oncePerPageType(runs, ["a", "b"], meta, isThanks) * 0.5 + share(valueMatches(runs, ["a", "b"], meta, isThanks, (r, p) => purchaseOn(r, p)?.value ?? null)) * 0.5;
      },
    },
  ];
}

export function threePlatforms(lang: Lang = "pl"): GtmScenario {
  const t = (pl: string, vars?: Vars) => gtx(lang, pl, vars);
  const start = metaReference(t);
  const reference = clone(start);
  reference.variables.push(v.constant("v5", "TikTok Pixel ID", SZ.tiktok));
  const ad = ["ad_storage"] as "ad_storage"[];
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
      t("Google Ads - Zakup"),
      "adsConversion",
      { conversionId: SZ.adsId, conversionLabel: SZ.adsLabel, value: "{{DLV - ecommerce.value}}", transactionId: "{{DLV - ecommerce.transaction_id}}", currency: "{{DLV - ecommerce.currency}}" },
      ["t6"],
    ),
    tag("g9", t("Tag łączący konwersje"), "conversionLinker", {}, ["t1"]),
  );
  return {
    id: "gtm-three-szprycha",
    course: "sma",
    kind: "brief",
    title: t("Trzy platformy: Meta, TikTok i Google Ads"),
    lead: t("Piksel Meta już działa. Dodaj piksel TikTok i konwersję Google Ads z tagiem łączącym konwersje, bez psucia tego, co jest."),
    minutes: 25,
    maxPoints: 100,
    ready: true,
    site: "szprycha",
    client: CLIENT(t),
    previewUrl: `${HOME}produkt/kask-lekki-mips?gclid=Cj0KCQszprycha`,
    brief: {
      paragraphs: [
        t("Szprycha rusza z kampaniami na TikToku i w Google Ads. Piksel Meta jest już wdrożony poprawnie (to Twój punkt wyjścia)."),
        t("Dodaj piksel TikTok (wyświetlenia stron i zakup z wartością) oraz konwersję zakupu w Google Ads. Google Ads potrzebuje też tagu łączącego konwersje, żeby zakup połączył się z kliknięciem w reklamę."),
        t("Piksel TikTok tak jak Meta działa tylko po zgodzie ad_storage. Tagi Google mają wbudowane sprawdzanie zgody (Consent Mode), więc ich nie blokujesz."),
      ],
      plan: [
        { event: "PageView", when: t("Każde wyświetlenie strony (po zgodzie)"), params: "–", where: "TikTok" },
        { event: t("Purchase (dawniej CompletePayment)"), when: t("Strona podziękowania (purchase)"), params: "value, currency, Event ID", where: "TikTok" },
        { event: t("Konwersja „Zakup”"), when: t("Strona podziękowania (purchase)"), params: t("wartość, waluta, identyfikator transakcji"), where: "Google Ads" },
        { event: t("Tag łączący konwersje"), when: t("Każda strona"), params: "–", where: "Google Ads" },
      ],
      ids: [
        { label: t("Piksel TikTok"), value: SZ.tiktok },
        { label: t("Google Ads: identyfikator konwersji"), value: SZ.adsId },
        { label: t("Google Ads: etykieta konwersji"), value: SZ.adsLabel },
        { label: t("Piksel Meta (już wdrożony)"), value: SZ.meta },
      ],
      tips: [
        t("Wykorzystaj istniejące zmienne warstwy danych: nie twórz ich drugi raz."),
        t("W prawdziwym GTM tag konwersji Google Ads pokaże ostrzeżenie „nie znaleziono tagu Google”: Google zaleca dodać tag Google z identyfikatorem AW-…. W symulatorze ocena tego nie wymaga."),
      ],
    },
    steps: [
      {
        title: t("Zmienna z pikselem TikTok"),
        detail: [t("Zmienne → Nowa → Stała: {id}.", { id: SZ.tiktok })],
        hint: t("Zmienne warstwy danych na wartość, walutę i numer zamówienia już są: użyj ich ponownie."),
        checks: ["tt-id"],
      },
      {
        title: t("TikTok PageView po zgodzie"),
        detail: [t("Tag TikTok Pixel, zdarzenie PageView, reguła „Wszystkie strony”."), t("Ustawienia zaawansowane → zgoda → ad_storage.")],
        hint: t("Szablon TikTok, tak jak Meta, nie sprawdza zgody sam."),
        checks: ["tt-pageview", "tt-consent"],
      },
      {
        title: t("TikTok Purchase"),
        detail: [t("Tag TikTok Pixel, zdarzenie Purchase, reguła purchase."), t("Parameters: value i currency ze zmiennych, Event ID: numer zamówienia.")],
        hint: t("TikTok zmienił nazwę CompletePayment na Purchase; stara nazwa też działa."),
        checks: ["tt-purchase", "tt-event-id"],
      },
      {
        title: t("Konwersja Google Ads"),
        detail: [
          t("Tag „Śledzenie konwersji Google Ads”: identyfikator i etykieta z briefu."),
          t("Wartość, identyfikator transakcji i kod waluty ze zmiennych warstwy danych. Reguła purchase."),
        ],
        hint: t("Identyfikator konwersji to same cyfry, bez „AW-”."),
        checks: ["ads-conversion", "ads-value"],
      },
      {
        title: t("Tag łączący konwersje"),
        detail: [t("Tag łączący konwersje na regule „Wszystkie strony”.")],
        hint: t("Zapisuje gclid z adresu reklamy, żeby zakup kilka stron dalej połączył się z kliknięciem."),
        checks: ["ads-linker"],
      },
      {
        title: t("Meta nadal działa"),
        detail: [t("Nie zmieniaj tagów Meta. Sprawdź w podglądzie, że Purchase nadal jest raz i z wartością.")],
        hint: t("Nowe reguły i zmienne nie mogą zepsuć tego, co już działało."),
        checks: ["meta-still"],
      },
      {
        title: t("Podgląd z gclid i publikacja"),
        detail: [t("Podgląd z adresu z gclid (szybki wybór „Reklama Google”). Od razu na pierwszej stronie kliknij „Akceptuję wszystkie” w banerze, potem zakup i zakładka Google Ads."), t("Prześlij → Opublikuj.")],
        hint: t("W zakładce Google Ads przy konwersji ma być gclid_cookie: true. Jeśli jest false, zgoda przyszła za późno: tag łączący zapisuje gclid tylko na stronie z gclid w adresie i tylko po zgodzie na reklamy."),
        checks: [],
      },
    ],
    start: doc(start),
    reference: doc(reference),
    journeys: [J_A, J_B, J_REJECT, J_GCLID],
    checks: threeChecks(lang),
  };
}

/* ------------------------------------------------------------------ Szprycha od podstaw (PWr PPC, blok 5) */
// Trzy krótkie zadania po kolei, każde od pustego kontenera: tag Google (GA4), konwersja zakupu Google Ads, piksel Meta.

const ga4 = (r: Run) => browserHits(r, "ga4", "page_view");
const hasVar = (d: { container: { variables: { type: string; value?: string; dlvName?: string }[] } }, type: string, val: string) =>
  d.container.variables.some((x) => x.type === type && (type === "constant" ? x.value?.trim() === val : x.dlvName?.trim() === val));

function googleTagChecks(lang: Lang): GtmCheck[] {
  const t = (pl: string, vars?: Vars) => gtx(lang, pl, vars);
  return [
    {
      id: "gt-const",
      label: t("Identyfikator GA4 w zmiennej typu „Stała”"),
      points: 20,
      why: t("Identyfikator wpisany raz w zmiennej wstawisz w każdym tagu jednym kliknięciem i nie pomylisz się przy przepisywaniu."),
      fix: t("Zmienne → Nowa → Stała: {id}.", { id: SZ.ga4 }),
      test: (_r, d) => hasVar(d, "constant", SZ.ga4),
    },
    {
      id: "gt-pageview",
      label: t("page_view raz na każdej stronie"),
      points: 60,
      why: t("Tag Google wysyła page_view przy każdym wczytaniu. Bez niego GA4 nie widzi sesji ani źródła ruchu; dwa tagi Google podwajają odsłony."),
      fix: t("Jeden tag Google z identyfikatorem G-… na regule „Wszystkie strony” (Wyświetlenie strony)."),
      test: (runs) => {
        const ok: boolean[] = [];
        for (const id of ["a", "b"]) for (const p of pages(runs[id])) ok.push(onPage(ga4(runs[id]), p).length === 1);
        return share(ok);
      },
    },
    {
      id: "gt-id",
      label: t("Właściwy identyfikator pomiaru we wszystkich tagach"),
      points: 20,
      why: t("Zdarzenia z innym identyfikatorem trafiają do innej usługi GA4 i znikają z raportów Szprychy."),
      fix: t("Identyfikator tagu: {id} (zmienna typu „Stała”).", { id: SZ.ga4 }),
      test: (runs) => {
        const hs = ["a", "b"].flatMap((id) => browserHits(runs[id], "ga4"));
        return hs.length > 0 && hs.every((h) => h.account === SZ.ga4);
      },
    },
  ];
}

export function googleTagStart(lang: Lang = "pl"): GtmScenario {
  const t = (pl: string, vars?: Vars) => gtx(lang, pl, vars);
  const start = container(SZ.container, "szprycha.pl", {});
  const reference = container(SZ.container, "szprycha.pl", {
    variables: [v.constant("v1", "GA4 ID", SZ.ga4)],
    tags: [tag("g1", t("Tag Google - GA4"), "googleTag", { tagId: "{{GA4 ID}}" }, ["_all_pages"])],
  });
  return {
    id: "gtm-google-tag-szprycha",
    course: "sma",
    kind: "brief",
    title: t("Tag Google na każdej stronie"),
    lead: t("Pierwszy tag w pustym kontenerze Szprychy: GA4 liczy odsłony na każdej stronie."),
    minutes: 10,
    maxPoints: 100,
    ready: true,
    site: "szprycha",
    client: CLIENT(t),
    previewUrl: HOME,
    brief: {
      paragraphs: [
        t("Kontener Menedżera tagów jest już wklejony na stronę Szprychy, ale jest pusty: nic nie mierzy."),
        t("Dodaj tag Google z identyfikatorem GA4, który uruchomi się na każdej stronie. Tagi Google mają wbudowane sprawdzanie zgody (Consent Mode), więc nie ustawiasz w nich „Wymagaj dodatkowej zgody”: bez zgody tag Google sam wyśle tylko sygnał bez cookies."),
      ],
      plan: [{ event: "page_view", when: t("Każde wyświetlenie strony (tag Google wysyła sam)"), params: "–", where: "GA4" }],
      ids: [
        { label: t("Identyfikator pomiaru GA4"), value: SZ.ga4 },
        { label: t("Kontener"), value: SZ.container },
      ],
      tips: [t("Tag Google sam wysyła page_view przy każdym wczytaniu strony. Nie dodawaj drugiego tagu Google.")],
    },
    steps: [
      {
        title: t("Zmienna z identyfikatorem pomiaru"),
        detail: [t("Zmienne → Nowa → Stała: {id}.", { id: SZ.ga4 })],
        hint: t("Zmienna to pudełko na wartość. Identyfikator wpisany raz w stałej użyjesz we wszystkich tagach, klikając klocek obok pola."),
        checks: ["gt-const"],
      },
      {
        title: t("Tag Google na wszystkich stronach"),
        detail: [t("Tagi → Nowy → Tag Google, identyfikator tagu: zmienna z identyfikatorem."), t("Reguła: wbudowana „Wszystkie strony”.")],
        hint: t("Tag Google sam wysyła page_view przy każdym wczytaniu strony. Nie dodawaj drugiego tagu Google."),
        checks: ["gt-pageview", "gt-id"],
      },
      {
        title: t("Sprawdź w podglądzie"),
        detail: [t("Podgląd → Połącz, przejdź dwie, trzy strony sklepu."), t("Zakładka GA4: page_view na każdej stronie, raz.")],
        hint: t("Kliknij zdarzenie w osi po lewej i tag w zakładce „Tagi”: zobaczysz warunki reguły z ✓ i ✗ oraz wartości zmiennych."),
        checks: [],
      },
      {
        title: t("Opublikuj"),
        detail: [t("Prześlij → nazwa wersji → Opublikuj. Każda kolejna publikacja obniża maksimum punktów o 10%.")],
        hint: t("Przed publikacją użyj „Sprawdź postęp”: pokaże, które kroki są już zrobione."),
        checks: [],
      },
    ],
    start: doc(start),
    reference: doc(reference),
    journeys: [J_A, J_B],
    checks: googleTagChecks(lang),
  };
}

export function adsPurchaseStart(lang: Lang = "pl"): GtmScenario {
  const t = (pl: string, vars?: Vars) => gtx(lang, pl, vars);
  const start = container(SZ.container, "szprycha.pl", {});
  const reference = container(SZ.container, "szprycha.pl", {
    variables: [
      v.dlv("v2", "DLV - ecommerce.value", "ecommerce.value"),
      v.dlv("v3", "DLV - ecommerce.currency", "ecommerce.currency"),
      v.dlv("v4", "DLV - ecommerce.transaction_id", "ecommerce.transaction_id"),
    ],
    triggers: [trig.custom("t6", "CE - purchase", "purchase")],
    tags: [
      tag(
        "g8",
        t("Google Ads - Zakup"),
        "adsConversion",
        { conversionId: SZ.adsId, conversionLabel: SZ.adsLabel, value: "{{DLV - ecommerce.value}}", transactionId: "{{DLV - ecommerce.transaction_id}}", currency: "{{DLV - ecommerce.currency}}" },
        ["t6"],
      ),
      tag("g9", t("Tag łączący konwersje"), "conversionLinker", {}, ["_all_pages"]),
    ],
  });
  const all = threeChecks(lang);
  const pick = (id: string, points: number) => ({ ...all.find((c) => c.id === id)!, points });
  return {
    id: "gtm-ads-purchase-szprycha",
    course: "sma",
    kind: "brief",
    title: t("Konwersja Google Ads: zakup"),
    lead: t("Zakup w sklepie Szprychy jako konwersja Google Ads z wartością z warstwy danych i tagiem łączącym konwersje."),
    minutes: 15,
    maxPoints: 100,
    ready: true,
    site: "szprycha",
    client: CLIENT(t),
    previewUrl: `${HOME}produkt/kask-lekki-mips?gclid=Cj0KCQszprycha`,
    brief: {
      paragraphs: [
        t("Szprycha płaci za kliknięcia w Google Ads, ale panel nie wie, kto kupił. Bez konwersji inteligentne ustalanie stawek nie ma się na czym uczyć."),
        t("Dodaj konwersję „Zakup” z wartością, walutą i numerem zamówienia z warstwy danych oraz tag łączący konwersje, który zapisuje gclid z adresu reklamy."),
        t("Tagi Google same sprawdzają zgodę: bez zgody na reklamy wysyłają tylko sygnał bez cookies i nie zapamiętają gclid."),
      ],
      plan: [
        { event: t("Konwersja „Zakup”"), when: t("Strona podziękowania (purchase)"), params: t("wartość, waluta, identyfikator transakcji"), where: "Google Ads" },
        { event: t("Tag łączący konwersje"), when: t("Każda strona"), params: "–", where: "Google Ads" },
      ],
      ids: [
        { label: t("Google Ads: identyfikator konwersji"), value: SZ.adsId },
        { label: t("Google Ads: etykieta konwersji"), value: SZ.adsLabel },
        { label: t("Kontener"), value: SZ.container },
      ],
      tips: [DL_TIP(t)],
    },
    steps: [
      {
        title: t("Zmienne warstwy danych"),
        detail: [t("Zmienne → Nowa → Zmienna warstwy danych: ecommerce.value, ecommerce.currency i ecommerce.transaction_id (trzy zmienne).")],
        hint: t("Nazwa zmiennej warstwy danych to ścieżka z kropkami, dokładnie jak w podglądzie w zakładce „Warstwa danych”. Te kroki sprawdzisz przy konwersji: bez nich wartość będzie undefined."),
        checks: [],
      },
      {
        title: t("Reguła na zakup"),
        detail: [t("Reguły → Nowa → Zdarzenie niestandardowe, nazwa zdarzenia: purchase.")],
        hint: t("Nie ustawiaj zakupu na wyświetleniu strony /dziekujemy: kontener wczytuje się, zanim sklep wypchnie dane zamówienia."),
        checks: [],
      },
      {
        title: t("Konwersja Google Ads"),
        detail: [
          t("Tag „Śledzenie konwersji Google Ads”: identyfikator i etykieta z briefu."),
          t("Wartość, identyfikator transakcji i kod waluty ze zmiennych warstwy danych. Reguła purchase."),
        ],
        hint: t("Identyfikator konwersji to same cyfry, bez „AW-”."),
        checks: ["ads-conversion", "ads-value"],
      },
      {
        title: t("Tag łączący konwersje"),
        detail: [t("Tag łączący konwersje na regule „Wszystkie strony”.")],
        hint: t("Zapisuje gclid z adresu reklamy, żeby zakup kilka stron dalej połączył się z kliknięciem."),
        checks: ["ads-linker"],
      },
      {
        title: t("Podgląd z gclid i publikacja"),
        detail: [t("Podgląd z adresu z gclid (szybki wybór „Reklama Google”). Od razu na pierwszej stronie kliknij „Akceptuję wszystkie” w banerze, potem zakup i zakładka Google Ads."), t("Prześlij → Opublikuj.")],
        hint: t("W zakładce Google Ads przy konwersji ma być gclid_cookie: true. Jeśli jest false, zgoda przyszła za późno: tag łączący zapisuje gclid tylko na stronie z gclid w adresie i tylko po zgodzie na reklamy."),
        checks: [],
      },
    ],
    start: doc(start),
    reference: doc(reference),
    journeys: [J_A, J_B, J_GCLID],
    checks: [pick("ads-conversion", 40), pick("ads-value", 35), pick("ads-linker", 25)],
  };
}

export function metaBasicStart(lang: Lang = "pl"): GtmScenario {
  const t = (pl: string, vars?: Vars) => gtx(lang, pl, vars);
  const start = container(SZ.container, "szprycha.pl", {});
  const ad = ["ad_storage"] as "ad_storage"[];
  const reference = container(SZ.container, "szprycha.pl", {
    variables: [
      v.constant("v1", "Meta Pixel ID", SZ.meta),
      v.dlv("v2", "DLV - ecommerce.value", "ecommerce.value"),
      v.dlv("v3", "DLV - ecommerce.currency", "ecommerce.currency"),
    ],
    triggers: [trig.custom("t2", "CE - consent_update", "consent_update"), trig.custom("t6", "CE - purchase", "purchase")],
    tags: [
      tag("g1", "Meta - PageView", "metaPixel", { pixelId: "{{Meta Pixel ID}}", eventName: "PageView" }, ["_all_pages", "t2"], { consent: ad }),
      tag(
        "g5",
        "Meta - Purchase",
        "metaPixel",
        { pixelId: "{{Meta Pixel ID}}", eventName: "Purchase", objectProps: rows(["value", "{{DLV - ecommerce.value}}"], ["currency", "{{DLV - ecommerce.currency}}"]) },
        ["t6"],
        { consent: ad },
      ),
    ],
  });
  const keep = new Set(["meta-pageview", "meta-id", "meta-purchase-once", "meta-purchase-value", "meta-consent"]);
  const checks = metaChecks(lang, { "meta-pageview": 25, "meta-id": 10, "meta-purchase-once": 25, "meta-purchase-value": 20, "meta-consent": 20 })
    .filter((c) => keep.has(c.id))
    .map((c) => (c.id === "meta-id" ? { ...c, test: (r: Runs, d: GtmDoc) => Number(c.test(r, d)) * (hasVar(d, "constant", SZ.meta) ? 1 : 0.5) } : c));
  return {
    id: "gtm-meta-basic-szprycha",
    course: "sma",
    kind: "brief",
    title: t("Piksel Meta: odsłona i zakup"),
    lead: t("Dwa najważniejsze zdarzenia piksela Meta: PageView na każdej stronie i Purchase z wartością, oba po zgodzie."),
    minutes: 15,
    maxPoints: 100,
    ready: true,
    site: "szprycha",
    client: CLIENT(t),
    previewUrl: HOME,
    brief: {
      paragraphs: [
        t("Szprycha rusza z kampanią Meta z celem „Sprzedaż”. Algorytm potrzebuje dwóch rzeczy: kto odwiedził sklep i kto kupił, za ile."),
        t("Dodaj piksel Meta: PageView na każdej stronie i Purchase z wartością i walutą z warstwy danych. Piksel może działać tylko po zgodzie na pliki cookie reklamowe (ad_storage)."),
      ],
      plan: [
        { event: "PageView", when: t("Każde wyświetlenie strony (po zgodzie)"), params: "–", where: "Meta" },
        { event: "Purchase", when: t("Strona podziękowania (purchase)"), params: "value, currency", where: "Meta" },
      ],
      ids: [
        { label: t("Identyfikator piksela Meta"), value: SZ.meta },
        { label: t("Kontener"), value: SZ.container },
      ],
      tips: [
        DL_TIP(t),
        t("Po kliknięciu w baner zgody strona wypycha zdarzenie consent_update (przyda się, jeśli chcesz liczyć PageView już na pierwszej stronie)."),
        t("W zakładce Meta zobaczysz też Purchase z serwera sklepu (Conversions API). To nie błąd: Event ID do deduplikacji dodasz w zadaniu dla szybszych."),
      ],
    },
    steps: [
      {
        title: t("Utwórz zmienne"),
        detail: [
          t("Zmienne → Nowa → Stała: identyfikator piksela {id}.", { id: SZ.meta }),
          t("Zmienne → Nowa → Zmienna warstwy danych: ecommerce.value i ecommerce.currency."),
        ],
        hint: t("Zmienna to pudełko na wartość. Identyfikator piksela wpisany raz w stałej użyjesz we wszystkich tagach, klikając klocek obok pola."),
        checks: ["meta-id"],
      },
      {
        title: t("PageView po zgodzie"),
        detail: [
          t("Tagi → Nowy → Facebook Pixel, zdarzenie PageView, identyfikator: zmienna z pikselem."),
          t("Reguła: wbudowana „Wszystkie strony”."),
          t("Ustawienia zaawansowane → Ustawienia dotyczące wyrażania zgody → „Wymagaj dodatkowej zgody”: ad_storage."),
        ],
        hint: t("Szablon Meta nie sprawdza zgody sam. Bez wymogu ad_storage piksel uruchomi się, zanim ktoś kliknie w baner. Na pierwszej stronie PageView się nie pojawi: tag zablokowany przed zgodą nie uruchamia się później sam. Liczy się od następnej strony (dla chętnych: dodaj drugą regułę, zdarzenie niestandardowe consent_update)."),
        checks: ["meta-pageview", "meta-consent"],
      },
      {
        title: t("Purchase z wartością"),
        detail: [t("Reguła: zdarzenie niestandardowe purchase."), t("Tagi → Nowy → Facebook Pixel, zdarzenie Purchase. Object Properties → Add property: value = {{DLV - ecommerce.value}}, currency = {{DLV - ecommerce.currency}} (klocek obok pola). Reguła purchase, zgoda ad_storage jak w PageView.")],
        hint: t("Nie ustawiaj zakupu na wyświetleniu strony /dziekujemy: kontener wczytuje się, zanim sklep wypchnie dane zamówienia."),
        checks: ["meta-purchase-once", "meta-purchase-value"],
      },
      {
        title: t("Sprawdź i opublikuj"),
        detail: [t("Podgląd → Połącz, „Akceptuję wszystkie”, zakup."), t("Prześlij → Opublikuj.")],
        hint: t("Przed publikacją użyj „Sprawdź postęp”: pokaże, które kroki są już zrobione."),
        checks: [],
      },
    ],
    start: doc(start),
    reference: doc(reference),
    journeys: [J_A, J_B, J_REJECT, J_ANALYTICS_ONLY],
    checks,
  };
}
