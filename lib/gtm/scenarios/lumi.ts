/**
 * Scenariusze dla marki świec „Lumi” (Analityka social media): linki UTM, GA4 od zera, zakup w GA4, naprawa GA4.
 */
import { browserHits, buildUtmUrl, channelGroup, isCleanUtm, num, onPage, pages, purchaseOn, share, type PageLoad } from "../checks";
import type { GtmDoc, Run, UtmLink } from "../model";
import type { GtmCheck, GtmScenario, Journey, Runs } from "../scenario-types";
import { clone, cond, container, doc, rows, tag, trig, v } from "./build";

export const LU = {
  container: "GTM-LUMI4K8",
  ga4: "G-LUMI5W2X9P",
  campaign: "swieta_2026",
};

const HOME = "https://lumiswiece.pl/";

const CLIENT = {
  name: "Lumi",
  about: "Mała marka świec sojowych z Krakowa. Większość klientów przychodzi z Instagrama i TikToka, część z newslettera. Sklep działa na własnej stronie.",
};

/* ------------------------------------------------------------------ ścieżki */

export const J_SOCIAL: Journey = {
  id: "social",
  label: "Link w bio → blog → kliknięcia w social media → newsletter",
  steps: [
    { kind: "visit", url: `${HOME}link-w-bio?utm_source=instagram&utm_medium=social&utm_campaign=bio` },
    { kind: "click", key: "consent-all" },
    { kind: "click", key: "bio-blog" },
    { kind: "scroll", percent: 100 },
    { kind: "click", key: "article-instagram" },
    { kind: "click", key: "social-tiktok" },
    { kind: "click", key: "article-shop" },
    { kind: "click", key: "nav-logo" },
    { kind: "click", key: "social-pinterest" },
    { kind: "click", key: "home-blog" },
    { kind: "click", key: "nav-logo" },
    { kind: "submit", key: "newsletter" },
  ],
};

export const J_ANALYTICS: Journey = {
  id: "analityczne",
  label: "Strona główna, zgoda tylko analityczna → Instagram → newsletter",
  steps: [
    { kind: "visit", url: HOME },
    { kind: "click", key: "consent-analytics" },
    { kind: "click", key: "social-instagram" },
    { kind: "submit", key: "newsletter" },
    { kind: "click", key: "home-cta" },
  ],
};

export const J_BUY1: Journey = {
  id: "zakup1",
  label: "Sklep → zestaw na prezent → zakup (149 zł)",
  steps: [
    { kind: "visit", url: `${HOME}sklep?utm_source=tiktok&utm_medium=paid_social&utm_campaign=${LU.campaign}` },
    { kind: "click", key: "consent-all" },
    { kind: "click", key: "list-zestaw-trzy-wieczory" },
    { kind: "click", key: "add-to-cart" },
    { kind: "click", key: "go-cart" },
    { kind: "click", key: "checkout" },
    { kind: "submit", key: "checkout" },
  ],
};

export const J_BUY2: Journey = {
  id: "zakup2",
  label: "Dwie świece → zakup przyciskiem (138 zł), zgoda tylko analityczna",
  init: { orderSeq: 9 },
  steps: [
    { kind: "visit", url: `${HOME}sklep` },
    { kind: "click", key: "consent-analytics" },
    { kind: "click", key: "list-swieca-las-po-deszczu" },
    { kind: "click", key: "add-to-cart" },
    { kind: "click", key: "nav-list" },
    { kind: "click", key: "list-swieca-kawa-z-cynamonem" },
    { kind: "click", key: "add-to-cart" },
    { kind: "click", key: "nav-cart" },
    { kind: "click", key: "checkout" },
    { kind: "click", key: "pay" },
  ],
};

/* ------------------------------------------------------------------ sprawdzenia GA4 */

const ga = (ev?: string) => (r: Run) => browserHits(r, "ga4", ev);
const isProduct = (p: PageLoad) => p.path.startsWith("/sklep/");
const isCheckout = (p: PageLoad) => p.path === "/zamowienie";
const isThanks = (p: PageLoad) => p.path === "/dziekujemy";
const SLIDE = (n: number) => ({ deck: "asm-cw-1", slide: n });

function networkOf(href: string): string | null {
  const m = href.match(/(instagram|tiktok|pinterest|facebook)\./i);
  return m ? m[1].toLowerCase() : null;
}

function socialClicks(r: Run) {
  return r.events.filter((e) => e.event === "gtm.linkClick" && e.element && networkOf(e.element.href));
}

/** Trafienie social_click dla kliknięcia: reguła „tylko linki” (gtm.linkClick) albo „wszystkie elementy” (gtm.click tuż przed). */
function hitFor(r: Run, c: { n: number }) {
  return ga("social_click")(r).find((h) => h.eventN === c.n || h.eventN === c.n - 1);
}

/** Zdarzenie dokładnie raz na każdej stronie danego typu; trafienia na innych stronach obcinają wynik o połowę. */
function oncePer(runs: Runs, ids: string[], ev: string, pred: (p: PageLoad) => boolean): number {
  const ok: boolean[] = [];
  let extra = false;
  for (const id of ids) {
    const r = runs[id];
    const hs = ga(ev)(r);
    for (const p of pages(r)) {
      if (pred(p)) ok.push(onPage(hs, p).length === 1);
      else if (onPage(hs, p).length > 0) extra = true;
    }
  }
  return share(ok) * (extra ? 0.5 : 1);
}

export function pageViewCheck(ids: string[], points = 25, label = "page_view raz na każdej stronie"): GtmCheck {
  return {
    id: "ga-pageview",
    label,
    points,
    why: "Tag Google wysyła page_view przy każdym wczytaniu. Bez niego GA4 nie widzi sesji ani źródła ruchu; dwa tagi Google podwajają odsłony.",
    fix: "Jeden tag Google z identyfikatorem G-… na regule „Wszystkie strony” (Wyświetlenie strony).",
    slide: SLIDE(14),
    test: (runs) => oncePer(runs, ids, "page_view", () => true),
  };
}

export function idCheck(ids: string[], points = 5): GtmCheck {
  return {
    id: "ga-id",
    label: "Właściwy identyfikator pomiaru we wszystkich tagach",
    points,
    why: "Zdarzenia z innym identyfikatorem trafiają do innej usługi GA4 i znikają z raportów Lumi.",
    fix: `Zapisz ${LU.ga4} raz w zmiennej typu „Stała” i używaj jej w każdym tagu GA4.`,
    test: (runs) => {
      const hs = ids.flatMap((id) => ga()(runs[id]));
      return hs.length > 0 && hs.every((h) => h.account === LU.ga4);
    },
  };
}

function socialChecks(): GtmCheck[] {
  return [
    {
      id: "ga-social-click",
      label: "social_click przy kliknięciu w link do social mediów (i tylko wtedy)",
      points: 20,
      why: "Lumi chce wiedzieć, ile osób ze strony przechodzi na Instagram, TikTok i Pinterest. Zdarzenie przy każdym kliknięciu nic nie mówi.",
      fix: "Reguła „Kliknięcie – tylko linki” (albo „wszystkie elementy”) z warunkiem: Click URL pasuje do wyrażenia regularnego instagram|tiktok|pinterest. Włącz zmienne wbudowane kliknięć.",
      slide: SLIDE(15),
      test: (runs) => {
        const out: boolean[] = [];
        for (const id of ["social", "analityczne"]) {
          const r = runs[id];
          const hs = ga("social_click")(r);
          const clicks = socialClicks(r);
          out.push(hs.length === clicks.length);
          for (const c of clicks) out.push(!!hitFor(r, c));
        }
        return share(out);
      },
    },
    {
      id: "ga-social-platform",
      label: "social_click: parametr platform z nazwą serwisu",
      points: 10,
      why: "Bez parametru platform w raporcie widać tylko liczbę kliknięć, a nie to, który serwis działa.",
      fix: "Parametr platform z tabeli przeglądowej (np. wejście: host z {{Click URL}}). Click Text nie wystarczy: link w artykule ma tekst „nasz Instagram”. Wartości: instagram, tiktok, pinterest.",
      test: (runs) => {
        const out: boolean[] = [];
        for (const id of ["social", "analityczne"]) {
          const r = runs[id];
          for (const c of socialClicks(r)) {
            const h = hitFor(r, c);
            out.push(!!h && String(h.params.platform ?? "").toLowerCase() === networkOf(c.element!.href));
          }
        }
        return share(out);
      },
    },
    {
      id: "ga-social-url",
      label: "social_click: parametr link_url z adresem linku",
      points: 5,
      why: "Adres pokazuje, który profil i który link kliknięto (np. w artykule czy w stopce).",
      fix: "Parametr link_url = {{Click URL}}.",
      test: (runs) => {
        const out: boolean[] = [];
        for (const id of ["social", "analityczne"]) {
          const r = runs[id];
          for (const c of socialClicks(r)) {
            const h = hitFor(r, c);
            out.push(!!h && String(h.params.link_url ?? "") === c.element!.href);
          }
        }
        return share(out);
      },
    },
    {
      id: "ga-lead",
      label: "generate_lead raz po zapisie do newslettera",
      points: 15,
      why: "Zapis do newslettera to cel Lumi. Zdarzenie wysłane dwa razy podwaja leady, a na każdej stronie jest bezużyteczne.",
      fix: "Jeden tag zdarzenia GA4 generate_lead na regule „Przesłanie formularza” z warunkiem Form ID równa się newsletter-form (nie na wszystkich formularzach: zamówienie też jest formularzem) albo na zdarzeniu newsletter_signup, nie na obu naraz.",
      slide: SLIDE(16),
      test: (runs) => {
        const out: boolean[] = [];
        for (const id of ["social", "analityczne"]) {
          const r = runs[id];
          const hs = ga("generate_lead")(r);
          const subs = r.events.filter((e) => e.event === "gtm.formSubmit" && e.form?.id === "newsletter-form");
          out.push(hs.length === subs.length && subs.length > 0);
        }
        // Zakupy wysyłają formularz zamówienia: tam generate_lead nie może się pojawić.
        for (const id of ["zakup1", "zakup2"]) if (runs[id]) out.push(ga("generate_lead")(runs[id]).length === 0);
        return share(out);
      },
    },
  ];
}

function ecommerceChecks(): GtmCheck[] {
  const ids = ["zakup1", "zakup2"];
  return [
    {
      id: "ga-view-item",
      label: "view_item na stronie produktu, z produktem",
      points: 15,
      why: "view_item zaczyna lejek zakupowy w GA4: bez niego nie widać, które produkty oglądano.",
      fix: "Tag zdarzenia GA4 view_item na zdarzeniu niestandardowym view_item, z zaznaczonym „Wysyłaj dane e-commerce”.",
      slide: SLIDE(17),
      test: (runs) => {
        const once = oncePer(runs, ids, "view_item", isProduct);
        const items = ids.flatMap((id) => ga("view_item")(runs[id])).map((h) => Array.isArray(h.params.items) && h.params.items.length > 0);
        return once * 0.6 + share(items) * 0.4;
      },
    },
    {
      id: "ga-add-to-cart",
      label: "add_to_cart po każdym dodaniu, z wartością",
      points: 15,
      why: "Dodania do koszyka pokazują, gdzie odpadają kupujący: między produktem a koszykiem czy dalej.",
      fix: "Tag GA4 add_to_cart na zdarzeniu niestandardowym add_to_cart, dane e-commerce z warstwy danych.",
      test: (runs) => {
        const out: boolean[] = [];
        for (const id of ids) {
          const r = runs[id];
          const hs = ga("add_to_cart")(r);
          out.push(hs.length === r.events.filter((e) => e.event === "add_to_cart").length);
          for (const h of hs) out.push(num(h.params.value) > 0 && Array.isArray(h.params.items));
        }
        return share(out);
      },
    },
    {
      id: "ga-checkout",
      label: "begin_checkout na stronie zamówienia",
      points: 10,
      why: "Rozpoczęcie zamówienia to przedostatni krok lejka: porzucone koszyki widać właśnie tu.",
      fix: "Tag GA4 begin_checkout na zdarzeniu niestandardowym begin_checkout.",
      test: (runs) => oncePer(runs, ids, "begin_checkout", isCheckout),
    },
    {
      id: "ga-purchase-once",
      label: "purchase raz na zamówienie",
      points: 15,
      why: "Zakup wysłany dwa razy albo na każdej stronie fałszuje przychód i współczynnik konwersji.",
      fix: "Tag GA4 purchase tylko na zdarzeniu niestandardowym purchase.",
      slide: SLIDE(17),
      test: (runs) => oncePer(runs, ids, "purchase", isThanks),
    },
    {
      id: "ga-purchase-data",
      label: "purchase z identyfikatorem transakcji, wartością, walutą i produktami",
      points: 20,
      why: "Bez transaction_id GA4 nie usunie duplikatu po odświeżeniu strony, bez value i currency nie ma przychodu, bez items nie ma raportu produktów.",
      fix: "Zaznacz „Wysyłaj dane e-commerce” (warstwa danych) w tagu purchase i użyj reguły purchase, nie Wyświetlenia strony: przy wczytaniu kontenera obiektu ecommerce jeszcze nie ma.",
      test: (runs) => {
        const out: boolean[] = [];
        for (const id of ids) {
          const r = runs[id];
          for (const p of pages(r).filter(isThanks)) {
            const o = purchaseOn(r, p);
            const hs = onPage(ga("purchase")(r), p);
            out.push(
              !!o &&
                hs.length > 0 &&
                hs.every((h) => String(h.params.transaction_id) === o.id && num(h.params.value) === o.value && String(h.params.currency) === "PLN" && Array.isArray(h.params.items) && h.params.items.length === o.items),
            );
          }
        }
        return share(out);
      },
    },
  ];
}

/* ------------------------------------------------------------------ wzorce */

function baseContainer() {
  return container(LU.container, "lumiswiece.pl", {
    variables: [v.constant("v1", "GA4 - identyfikator pomiaru", LU.ga4)],
    triggers: [trig.allPages("t1", "Wszystkie strony")],
    tags: [tag("g1", "Tag Google - GA4", "googleTag", { tagId: "{{GA4 - identyfikator pomiaru}}" }, ["t1"])],
  });
}

function socialReference() {
  const c = baseContainer();
  c.builtIns.push("Click URL", "Click Text", "Click Classes", "Form ID");
  c.variables.push(
    v.url("v2", "Click - host", "host", undefined, "{{Click URL}}"),
    v.lookup("v3", "Social - platforma", "{{Click - host}}", [
      ["www.instagram.com", "instagram"],
      ["www.tiktok.com", "tiktok"],
      ["pl.pinterest.com", "pinterest"],
    ]),
  );
  c.triggers.push(
    trig.clickLinks("t2", "Klik - link do social mediów", [cond("Click URL", "regex", "instagram\\.com|tiktok\\.com|pinterest\\.com")]),
    trig.form("t3", "Formularz - newsletter", [cond("Form ID", "equals", "newsletter-form")]),
  );
  c.tags.push(
    tag(
      "g2",
      "GA4 - social_click",
      "ga4Event",
      { measurementId: "{{GA4 - identyfikator pomiaru}}", eventName: "social_click", eventParams: rows(["platform", "{{Social - platforma}}"], ["link_url", "{{Click URL}}"]) },
      ["t2"],
    ),
    tag("g3", "GA4 - generate_lead", "ga4Event", { measurementId: "{{GA4 - identyfikator pomiaru}}", eventName: "generate_lead", eventParams: rows(["form_id", "{{Form ID}}"]) }, ["t3"]),
  );
  return c;
}

function ecommerceReference() {
  const c = baseContainer();
  c.triggers.push(trig.custom("t4", "CE - e-commerce", "view_item|add_to_cart|begin_checkout|purchase", [], true));
  c.tags.push(tag("g4", "GA4 - e-commerce", "ga4Event", { measurementId: "{{GA4 - identyfikator pomiaru}}", eventName: "{{Event}}", sendEcommerce: true }, ["t4"]));
  return c;
}

const GA_PLAN_SOCIAL = [
  { event: "page_view", when: "Każde wyświetlenie strony (tag Google wysyła sam)", params: "–", where: "GA4" },
  { event: "social_click", when: "Kliknięcie linku do Instagrama, TikToka albo Pinteresta", params: "platform (instagram/tiktok/pinterest), link_url", where: "GA4" },
  { event: "generate_lead", when: "Wysłanie formularza newslettera", params: "form_id (opcjonalnie)", where: "GA4" },
];

const GA_PLAN_SHOP = [
  { event: "view_item", when: "Strona produktu (view_item w warstwie danych)", params: "dane e-commerce: items, value, currency", where: "GA4" },
  { event: "add_to_cart", when: "Kliknięcie „Dodaj do koszyka” (add_to_cart)", params: "dane e-commerce", where: "GA4" },
  { event: "begin_checkout", when: "Strona zamówienia (begin_checkout)", params: "dane e-commerce", where: "GA4" },
  { event: "purchase", when: "Strona podziękowania (purchase)", params: "transaction_id, value, currency, items", where: "GA4" },
];

export function gaSocial(): GtmScenario {
  const reference = socialReference();
  return {
    id: "gtm-ga4-lumi",
    course: "asm",
    kind: "brief",
    title: "GA4 od zera: odsłony, kliknięcia w social media, newsletter",
    lead: "Zainstaluj GA4 przez Tag Managera i zmierz, ile osób przechodzi ze strony na Instagram, TikTok i Pinterest oraz zapisuje się do newslettera.",
    minutes: 30,
    maxPoints: 100,
    ready: true,
    site: "lumi",
    client: CLIENT,
    previewUrl: `${HOME}link-w-bio?utm_source=instagram&utm_medium=social&utm_campaign=bio`,
    brief: {
      paragraphs: [
        "Lumi prowadzi Instagram i TikTok, a strona ma być „wizytówką z linku w bio”. Właścicielka nie wie, ile osób z social mediów zostaje na stronie, ile wraca na profile i ile zapisuje się do newslettera.",
        "Kontener GTM jest zainstalowany, ale pusty. Wdróż GA4 zgodnie z planem pomiaru.",
      ],
      plan: GA_PLAN_SOCIAL,
      ids: [
        { label: "Identyfikator pomiaru GA4", value: LU.ga4 },
        { label: "Kontener", value: LU.container },
      ],
      tips: [
        "Zmienne kliknięć (Click URL, Click Text…) są domyślnie wyłączone: włącz je w Zmienne → Zmienne wbudowane → Skonfiguruj.",
        "Link do Instagrama jest w stopce i w artykule na blogu, a link w artykule ma inny tekst niż „Instagram”. Sprawdź oba w podglądzie.",
        "Tagi Google mają wbudowane sprawdzanie zgody: przy odmowie wyślą tylko anonimowy sygnał (Consent Mode).",
      ],
    },
    start: doc(container(LU.container, "lumiswiece.pl", {})),
    reference: doc(reference),
    journeys: [J_SOCIAL, J_ANALYTICS, J_BUY1],
    checks: [pageViewCheck(["social", "analityczne"]), idCheck(["social", "analityczne"]), ...socialChecks()],
  };
}

export function gaShop(): GtmScenario {
  const start = baseContainer();
  return {
    id: "gtm-ga4-shop-lumi",
    course: "asm",
    kind: "brief",
    title: "Zakup w GA4: lejek sklepu Lumi",
    lead: "Dodaj zdarzenia e-commerce GA4: produkt, koszyk, zamówienie i zakup z przychodem z warstwy danych.",
    minutes: 25,
    maxPoints: 100,
    ready: true,
    site: "lumi",
    client: CLIENT,
    previewUrl: `${HOME}sklep`,
    brief: {
      paragraphs: [
        "Ruch z TikToka rośnie, ale Lumi nie wie, ile z niego jest sprzedaży. Tag Google już działa (odsłony są w GA4). Teraz potrzebny jest lejek zakupowy z przychodem.",
        "Sklep wypycha do warstwy danych zdarzenia e-commerce w formacie GA4. Twoje zadanie to przekazać je do GA4.",
      ],
      plan: GA_PLAN_SHOP,
      ids: [
        { label: "Identyfikator pomiaru GA4", value: LU.ga4 },
        { label: "Kontener", value: LU.container },
      ],
      tips: [
        "Tag zdarzenia GA4 ma pole „Wysyłaj dane e-commerce”: weźmie items, value, currency i transaction_id prosto z warstwy danych.",
        "Możesz zrobić cztery tagi albo jeden: nazwa zdarzenia {{Event}} i reguła z wyrażeniem regularnym. Oba sposoby są dobre.",
        "Zakup na regule „Wyświetlenie strony /dziekujemy” to pułapka: sprawdź w podglądzie, kiedy w warstwie danych pojawia się ecommerce.",
      ],
    },
    start: doc(start),
    reference: doc(ecommerceReference()),
    journeys: [J_BUY1, J_BUY2],
    checks: [...ecommerceChecks(), pageViewCheck(["zakup1", "zakup2"], 5, "page_view nadal raz na każdej stronie")],
  };
}

export function gaFix(): GtmScenario {
  const start = container(LU.container, "lumiswiece.pl", {
    builtIns: ["Click URL", "Click Text", "Form ID"],
    variables: [
      v.constant("v1", "GA4 ID", LU.ga4),
      v.constant("v2", "GA4 ID - zdarzenia", "G-LUMI5WZX9P"),
      v.url("v3", "Click - host", "host", undefined, "{{Click URL}}"),
      v.lookup("v4", "Social - platforma", "{{Click - host}}", [
        ["www.instagram.com", "instagram"],
        ["www.tiktok.com", "tiktok"],
        ["pl.pinterest.com", "pinterest"],
      ]),
    ],
    triggers: [
      trig.pages("t1", "Strona główna", [cond("Page Path", "equals", "/")]),
      trig.clickAll("t2", "Wszystkie kliknięcia"),
      trig.form("t3", "Wszystkie formularze"),
      trig.custom("t4", "newsletter_signup", "newsletter_signup"),
      trig.pages("t5", "Strona podziękowania", [cond("Page Path", "equals", "/dziekujemy")]),
    ],
  });
  start.tags = [
    tag("g1", "GA4 - konfiguracja", "googleTag", { tagId: "{{GA4 ID}}" }, ["t1"]),
    tag("g2", "GA4 - social_click", "ga4Event", { measurementId: "{{GA4 ID - zdarzenia}}", eventName: "social_click", eventParams: rows(["platform", "{{Social - platforma}}"], ["link_url", "{{Click URL}}"]) }, ["t2"]),
    tag("g3", "GA4 - lead (formularz)", "ga4Event", { measurementId: "{{GA4 ID - zdarzenia}}", eventName: "generate_lead" }, ["t3"]),
    tag("g4", "GA4 - lead (newsletter)", "ga4Event", { measurementId: "{{GA4 ID - zdarzenia}}", eventName: "generate_lead" }, ["t4"]),
    tag("g5", "GA4 - purchase", "ga4Event", { measurementId: "{{GA4 ID - zdarzenia}}", eventName: "purchase", sendEcommerce: true }, ["t5"]),
  ];

  const reference = clone(start);
  reference.variables = reference.variables.filter((x) => x.id !== "v2");
  reference.triggers.push(
    trig.allPages("t6", "Wszystkie strony"),
    trig.clickLinks("t7", "Klik - social", [cond("Click URL", "regex", "instagram\\.com|tiktok\\.com|pinterest\\.com")]),
    trig.custom("t8", "purchase", "purchase"),
  );
  for (const t of reference.tags) if (t.params.measurementId) t.params.measurementId = "{{GA4 ID}}";
  reference.tags.find((t) => t.id === "g1")!.firing = ["t6"];
  const sc = reference.tags.find((t) => t.id === "g2")!;
  sc.firing = ["t7"];
  reference.tags = reference.tags.filter((t) => t.id !== "g4");
  reference.tags.find((t) => t.id === "g3")!.firing = ["t9"];
  reference.triggers.push(trig.form("t9", "Formularz - newsletter", [cond("Form ID", "equals", "newsletter-form")]));
  reference.tags.find((t) => t.id === "g5")!.firing = ["t8"];
  reference.triggers = reference.triggers.filter((t) => !["t1", "t2", "t3", "t4", "t5"].includes(t.id));

  const [scClick, , , lead] = socialChecks();
  const [, , , pOnce, pData] = ecommerceChecks();
  return {
    id: "gtm-ga4-fix-lumi",
    course: "asm",
    kind: "fix",
    title: "Napraw GA4 w Lumi",
    lead: "W raportach GA4 Lumi coś się nie zgadza: brakuje odsłon, kliknięć jest za dużo, leadów podwójnie, a zakupy są bez przychodu. Znajdź pięć błędów.",
    minutes: 20,
    maxPoints: 100,
    ready: true,
    site: "lumi",
    client: CLIENT,
    previewUrl: HOME,
    brief: {
      paragraphs: [
        "Znajomy właścicielki „ustawił GA4” w Tag Managerze. Po miesiącu w raportach widać odsłony tylko strony głównej, a zdarzenia social_click, generate_lead i purchase w ogóle nie trafiają do usługi Lumi.",
        "Gdy sprawdzono podgląd, okazało się też, że social_click leci przy każdym kliknięciu, leady liczą się podwójnie, a zakup jest bez przychodu i produktów.",
        "Popraw kontener według planu pomiaru. Nie zaczynaj od zera: znajdź błędy w tym, co jest.",
      ],
      plan: [...GA_PLAN_SOCIAL, GA_PLAN_SHOP[3]],
      ids: [
        { label: "Identyfikator pomiaru GA4", value: LU.ga4 },
        { label: "Kontener", value: LU.container },
      ],
      tips: [
        "Porównaj identyfikatory pomiaru znak po znaku.",
        "W podglądzie kliknij w zdarzenie purchase i zobacz zakładkę „Warstwa danych”: kiedy pojawia się ecommerce?",
        "Szukaj pięciu błędów: odsłony tylko na jednej stronie, zły identyfikator w zdarzeniach, kliknięcia we wszystko, podwójny lead, zakup bez danych.",
      ],
    },
    start: doc(start),
    reference: doc(reference),
    journeys: [J_SOCIAL, J_ANALYTICS, J_BUY1, J_BUY2],
    checks: [
      pageViewCheck(["social", "analityczne", "zakup1"], 15, "Błąd: odsłony tylko na stronie głównej"),
      { ...idCheck(["social", "analityczne", "zakup1"], 15), label: "Błąd: zdarzenia idą do złego identyfikatora" },
      { ...scClick, points: 15, label: "Błąd: social_click przy każdym kliknięciu" },
      { ...lead, points: 15, label: "Błąd: generate_lead liczony podwójnie" },
      { ...pData, points: 15, label: "Błąd: zakup bez przychodu i produktów" },
      { ...pOnce, points: 5 },
    ],
  };
}

/* ------------------------------------------------------------------ UTM */

export const UTM_TASKS = [
  { id: "ig-bio", label: "Link w bio na Instagramie", context: "Stały link w profilu @lumi.swiece, prowadzi na stronę /link-w-bio. To ruch bezpłatny." },
  { id: "tiktok-ad", label: "Reklama na TikToku", context: `Płatna kampania świąteczna (${LU.campaign}), prowadzi do sklepu /sklep.` },
  { id: "newsletter", label: "Przycisk w newsletterze", context: `Świąteczny newsletter (kampania ${LU.campaign}), główny przycisk prowadzi do sklepu. W mailu jest też baner: chcemy je rozróżnić.` },
];

function link(d: GtmDoc, id: string): UtmLink | undefined {
  return d.utm.find((l) => l.id === id);
}

function urlOk(l: UtmLink | undefined, path: (p: string) => boolean): boolean {
  if (!l) return false;
  try {
    const u = new URL(buildUtmUrl(l));
    return (u.hostname === "lumiswiece.pl" || u.hostname === "www.lumiswiece.pl") && path(u.pathname.replace(/\/+$/, "") || "/");
  } catch {
    return false;
  }
}

/** Wartości UTM z gotowego adresu (pola kreatora albo parametry wpisane od razu w adres). */
function eff(l: UtmLink | undefined): { source: string; medium: string; campaign: string; content: string } | null {
  if (!l) return null;
  try {
    const q = new URL(buildUtmUrl(l)).searchParams;
    return { source: q.get("utm_source") ?? "", medium: q.get("utm_medium") ?? "", campaign: q.get("utm_campaign") ?? "", content: q.get("utm_content") ?? "" };
  } catch {
    return null;
  }
}

function utmChecks(): GtmCheck[] {
  const ch = (d: GtmDoc, id: string) => {
    const e = eff(link(d, id));
    return e && (e.source || e.medium) ? channelGroup(e.source, e.medium) : "";
  };
  const SL = { deck: "asm-cw-1", slide: 9 };
  return [
    {
      id: "utm-ig-channel",
      label: "Link w bio trafia do kanału Organic Social",
      points: 15,
      why: "Bez UTM ruch z aplikacji Instagrama często ląduje w „Direct”. Źródło instagram i medium social dają kanał Organic Social.",
      fix: "utm_source=instagram, utm_medium=social.",
      slide: SL,
      test: (_r, d) => ch(d, "ig-bio") === "Organic Social",
    },
    {
      id: "utm-ig-url",
      label: "Link w bio prowadzi na /link-w-bio",
      points: 5,
      why: "Strona z linkami z bio to wejście z Instagrama.",
      fix: "Adres witryny: https://lumiswiece.pl/link-w-bio",
      test: (_r, d) => urlOk(link(d, "ig-bio"), (p) => p === "/link-w-bio"),
    },
    {
      id: "utm-tt-channel",
      label: "Reklama TikTok trafia do kanału Paid Social",
      points: 15,
      why: "GA4 odróżnia płatne social media od bezpłatnych po medium: musi zaczynać się od „paid” (np. paid_social) albo zawierać „cp” (cpc, cpm), ewentualnie być „ppc” lub „retargeting”.",
      fix: "utm_source=tiktok, utm_medium=paid_social (albo cpc).",
      slide: SL,
      test: (_r, d) => ch(d, "tiktok-ad") === "Paid Social",
    },
    {
      id: "utm-tt-campaign",
      label: `Reklama TikTok z kampanią ${LU.campaign}`,
      points: 10,
      why: "Ta sama nazwa kampanii w każdym kanale pozwala zsumować wyniki akcji świątecznej.",
      fix: `utm_campaign=${LU.campaign}`,
      test: (_r, d) => eff(link(d, "tiktok-ad"))?.campaign === LU.campaign && urlOk(link(d, "tiktok-ad"), (p) => p.startsWith("/sklep")),
    },
    {
      id: "utm-nl-channel",
      label: "Newsletter trafia do kanału Email",
      points: 15,
      why: "Medium email to dla GA4 kanał Email; bez UTM kliknięcia z poczty często wyglądają jak Direct.",
      fix: "utm_source=newsletter, utm_medium=email.",
      slide: SL,
      test: (_r, d) => ch(d, "newsletter") === "Email",
    },
    {
      id: "utm-nl-content",
      label: "Newsletter: kampania i utm_content odróżniające przycisk",
      points: 15,
      why: "utm_content rozróżnia linki w tej samej wiadomości (przycisk, baner) i pokazuje, który działa lepiej.",
      fix: `utm_campaign=${LU.campaign}, utm_content np. przycisk.`,
      test: (_r, d) => {
        const l = link(d, "newsletter");
        const e = eff(l);
        return !!e && e.campaign === LU.campaign && e.content !== "" && urlOk(l, (p) => p.startsWith("/sklep"));
      },
    },
    {
      id: "utm-clean",
      label: "Wartości UTM małymi literami, bez spacji i polskich znaków",
      points: 15,
      why: "GA4 rozróżnia wielkość liter: „Instagram” i „instagram” to dwa różne źródła. Spacje i polskie znaki psują adresy.",
      fix: "Same małe litery, podkreślenia zamiast spacji, bez ą, ę, ł…",
      test: (_r, d) => {
        const vals = d.utm.flatMap((l) => {
          const e = eff(l);
          return e ? [e.source, e.medium, e.campaign, e.content].filter((x) => x !== "") : [];
        });
        return vals.length >= 6 && vals.every(isCleanUtm);
      },
    },
  ];
}

export function utmLinks(): GtmScenario {
  const start = baseContainer();
  const empty = (id: string): UtmLink => ({ id, url: "", source: "", medium: "", campaign: "", content: "", term: "" });
  const reference: UtmLink[] = [
    { id: "ig-bio", url: "https://lumiswiece.pl/link-w-bio", source: "instagram", medium: "social", campaign: "bio", content: "", term: "" },
    { id: "tiktok-ad", url: "https://lumiswiece.pl/sklep", source: "tiktok", medium: "paid_social", campaign: LU.campaign, content: "", term: "" },
    { id: "newsletter", url: "https://lumiswiece.pl/sklep", source: "newsletter", medium: "email", campaign: LU.campaign, content: "przycisk", term: "" },
  ];
  return {
    id: "gtm-utm-lumi",
    course: "asm",
    kind: "utm",
    title: "Linki do kampanii: UTM dla Instagrama, TikToka i newslettera",
    lead: "Zbuduj trzy linki z parametrami UTM i sprawdź w podglądzie, jakie źródło i medium zobaczy GA4.",
    minutes: 15,
    maxPoints: 100,
    ready: true,
    site: "lumi",
    client: CLIENT,
    previewUrl: HOME,
    utmTasks: UTM_TASKS,
    brief: {
      paragraphs: [
        "W GA4 Lumi większość ruchu to „Direct”, choć właścicielka wie, że klienci przychodzą z Instagrama, TikToka i newslettera. Linki nie mają oznaczeń, więc GA4 nie wie, skąd ktoś przyszedł.",
        "Zbuduj trzy oznaczone linki. GA4 jest już wdrożony w kontenerze, więc każdy link możesz otworzyć w podglądzie i sprawdzić źródło, medium i kanał w DebugView.",
      ],
      plan: UTM_TASKS.map((t) => ({ event: t.label, when: t.context, params: "utm_source, utm_medium, utm_campaign (+ utm_content)", where: "GA4" })),
      ids: [
        { label: "Witryna", value: "https://lumiswiece.pl" },
        { label: "Kampania świąteczna", value: LU.campaign },
      ],
      tips: [
        "Kanał w GA4 zależy od źródła i medium: social to Organic Social, paid_social albo cpc z serwisem społecznościowym to Paid Social, email to Email.",
        "Pisz małymi literami: GA4 rozróżnia „Instagram” i „instagram”.",
        "Przycisk „Otwórz w podglądzie” przy linku pokaże, jak GA4 zobaczy wejście.",
      ],
    },
    start: doc(start, UTM_TASKS.map((t) => empty(t.id))),
    reference: doc(clone(start), reference),
    journeys: [],
    checks: utmChecks(),
  };
}
