/**
 * Scenariusze dla marki świec „Lumi” (Analityka social media): linki UTM, GA4 od zera, zakup w GA4, naprawa GA4.
 */
import { browserHits, buildUtmUrl, channelGroup, isCleanUtm, num, onPage, pages, purchaseOn, share, type PageLoad } from "../checks";
import { gtx, type Lang, type Vars } from "../i18n";
import type { GtmDoc, Run, UtmLink } from "../model";
import type { GtmCheck, GtmScenario, GtmStep, Journey, Runs } from "../scenario-types";
import { clone, cond, container, doc, installCheckFor, rows, tag, trig, themeTemplate, v } from "./build";

export const LU = {
  container: "GTM-LUMI4K8",
  ga4: "G-LUMI5W2X9P",
  campaign: "swieta_2026",
};

export const HOME = "https://lumiswiece.pl/";

type T = (pl: string, vars?: Vars) => string;
const tr = (lang: Lang): T => (pl, vars) => gtx(lang, pl, vars);

export const CLIENT = (t: T) => ({
  name: "Lumi",
  about: t("Mała marka świec sojowych z Krakowa. Większość klientów przychodzi z Instagrama i TikToka, część z newslettera. Sklep działa na własnej stronie."),
});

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

export function pageViewCheck(lang: Lang, ids: string[], points = 25, label?: string): GtmCheck {
  const t = tr(lang);
  return {
    id: "ga-pageview",
    label: label ?? t("page_view raz na każdej stronie"),
    points,
    why: t("Tag Google wysyła page_view przy każdym wczytaniu. Bez niego GA4 nie widzi sesji ani źródła ruchu; dwa tagi Google podwajają odsłony."),
    fix: t("Jeden tag Google z identyfikatorem G-… na regule „Wszystkie strony” (Wyświetlenie strony)."),
    slide: SLIDE(14),
    test: (runs) => oncePer(runs, ids, "page_view", () => true),
  };
}

export function idCheck(lang: Lang, ids: string[], points = 5): GtmCheck {
  const t = tr(lang);
  return {
    id: "ga-id",
    label: t("Właściwy identyfikator pomiaru we wszystkich tagach"),
    points,
    why: t("Zdarzenia z innym identyfikatorem trafiają do innej usługi GA4 i znikają z raportów Lumi."),
    fix: t("Zapisz {id} raz w zmiennej typu „Stała” i używaj jej w każdym tagu GA4.", { id: LU.ga4 }),
    test: (runs) => {
      const hs = ids.flatMap((id) => ga()(runs[id]));
      return hs.length > 0 && hs.every((h) => h.account === LU.ga4);
    },
  };
}

function socialChecks(lang: Lang): GtmCheck[] {
  const t = tr(lang);
  return [
    {
      id: "ga-social-click",
      label: t("social_click przy kliknięciu w link do social mediów (i tylko wtedy)"),
      points: 20,
      why: t("Lumi chce wiedzieć, ile osób ze strony przechodzi na Instagram, TikTok i Pinterest. Zdarzenie przy każdym kliknięciu nic nie mówi."),
      fix: t("Reguła „Kliknięcie – tylko linki” (albo „wszystkie elementy”) z warunkiem: Click URL pasuje do wyrażenia regularnego instagram|tiktok|pinterest. Włącz zmienne wbudowane kliknięć."),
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
      label: t("social_click: parametr platform z nazwą serwisu"),
      points: 10,
      why: t("Bez parametru platform w raporcie widać tylko liczbę kliknięć, a nie to, który serwis działa."),
      fix: t("Parametr platform z tabeli przeglądowej (np. wejście: host z {{Click URL}}). Click Text nie wystarczy: link w artykule ma tekst „nasz Instagram”. Wartości: instagram, tiktok, pinterest."),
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
      label: t("social_click: parametr link_url z adresem linku"),
      points: 5,
      why: t("Adres pokazuje, który profil i który link kliknięto (np. w artykule czy w stopce)."),
      fix: t("Parametr link_url = {{Click URL}}."),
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
      label: t("generate_lead raz po zapisie do newslettera"),
      points: 15,
      why: t("Zapis do newslettera to cel Lumi. Zdarzenie wysłane dwa razy podwaja leady, a na każdej stronie jest bezużyteczne."),
      fix: t("Jeden tag zdarzenia GA4 generate_lead na regule „Przesłanie formularza” z warunkiem Form ID równa się newsletter-form (nie na wszystkich formularzach: zamówienie też jest formularzem) albo na zdarzeniu newsletter_signup, nie na obu naraz."),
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

function ecommerceChecks(lang: Lang): GtmCheck[] {
  const t = tr(lang);
  const ids = ["zakup1", "zakup2"];
  return [
    {
      id: "ga-view-item",
      label: t("view_item na stronie produktu, z produktem"),
      points: 15,
      why: t("view_item zaczyna lejek zakupowy w GA4: bez niego nie widać, które produkty oglądano."),
      fix: t("Tag zdarzenia GA4 view_item na zdarzeniu niestandardowym view_item, z zaznaczonym „Wysyłaj dane e-commerce”."),
      slide: SLIDE(17),
      test: (runs) => {
        const once = oncePer(runs, ids, "view_item", isProduct);
        const items = ids.flatMap((id) => ga("view_item")(runs[id])).map((h) => Array.isArray(h.params.items) && h.params.items.length > 0);
        return once * 0.6 + share(items) * 0.4;
      },
    },
    {
      id: "ga-add-to-cart",
      label: t("add_to_cart po każdym dodaniu, z wartością"),
      points: 15,
      why: t("Dodania do koszyka pokazują, gdzie odpadają kupujący: między produktem a koszykiem czy dalej."),
      fix: t("Tag GA4 add_to_cart na zdarzeniu niestandardowym add_to_cart, dane e-commerce z warstwy danych."),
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
      label: t("begin_checkout na stronie zamówienia"),
      points: 10,
      why: t("Rozpoczęcie zamówienia to przedostatni krok lejka: porzucone koszyki widać właśnie tu."),
      fix: t("Tag GA4 begin_checkout na zdarzeniu niestandardowym begin_checkout."),
      test: (runs) => oncePer(runs, ids, "begin_checkout", isCheckout),
    },
    {
      id: "ga-purchase-once",
      label: t("purchase raz na zamówienie"),
      points: 15,
      why: t("Zakup wysłany dwa razy albo na każdej stronie fałszuje przychód i współczynnik konwersji."),
      fix: t("Tag GA4 purchase tylko na zdarzeniu niestandardowym purchase."),
      slide: SLIDE(17),
      test: (runs) => oncePer(runs, ids, "purchase", isThanks),
    },
    {
      id: "ga-purchase-data",
      label: t("purchase z identyfikatorem transakcji, wartością, walutą i produktami"),
      points: 20,
      why: t("Bez transaction_id GA4 nie usunie duplikatu po odświeżeniu strony, bez value i currency nie ma przychodu, bez items nie ma raportu produktów."),
      fix: t("Zaznacz „Wysyłaj dane e-commerce” (warstwa danych) w tagu purchase i użyj reguły purchase, nie Wyświetlenia strony: przy wczytaniu kontenera obiektu ecommerce jeszcze nie ma."),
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

export function baseContainer() {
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

const GA_PLAN_SOCIAL = (t: T) => [
  { event: "page_view", when: t("Każde wyświetlenie strony (tag Google wysyła sam)"), params: "–", where: "GA4" },
  { event: "social_click", when: t("Kliknięcie linku do Instagrama, TikToka albo Pinteresta"), params: "platform (instagram/tiktok/pinterest), link_url", where: "GA4" },
  { event: "generate_lead", when: t("Wysłanie formularza newslettera"), params: t("form_id (opcjonalnie)"), where: "GA4" },
];

const GA_PLAN_SHOP = (t: T) => [
  { event: "view_item", when: t("Strona produktu (view_item w warstwie danych)"), params: t("dane e-commerce: items, value, currency"), where: "GA4" },
  { event: "add_to_cart", when: t("Kliknięcie „Dodaj do koszyka” (add_to_cart)"), params: t("dane e-commerce"), where: "GA4" },
  { event: "begin_checkout", when: t("Strona zamówienia (begin_checkout)"), params: t("dane e-commerce"), where: "GA4" },
  { event: "purchase", when: t("Strona podziękowania (purchase)"), params: "transaction_id, value, currency, items", where: "GA4" },
];

const IDS = (t: T) => [
  { label: t("Identyfikator pomiaru GA4"), value: LU.ga4 },
  { label: t("Kontener"), value: LU.container },
];

const SHOP_TIP = (t: T) => t("Strona sklepu jest po polsku: teksty przycisków i linków zostają polskie.");

/** Szablon strony Lumi w edytorze motywu (zadanie „GA4 od zera” zaczyna się od wklejenia kontenera). */
export function lumiTemplate(t: T, withGtm: boolean): string {
  return themeTemplate(t, withGtm, { container: LU.container, title: "Lumi · świece sojowe z Krakowa", css: "/motyw/lumi.css" });
}

function socialSteps(t: T): GtmStep[] {
  return [
    {
      title: t("Wklej kontener na stronę"),
      detail: [
        t("Administracja → Zainstaluj Menedżera tagów: skopiuj pierwszy kod (script)."),
        t("Kod strony: wklej go jak najwyżej w sekcji head, w miejsce komentarza."),
        t("Drugi kod (noscript) wklej zaraz po otwarciu body."),
        t("Podgląd → Połącz: Tag Assistant powinien znaleźć kontener {id}.", { id: LU.container }),
      ],
      hint: t("Bez kodu kontenera na stronie żaden tag nie zadziała. W prawdziwym sklepie wkleja go programista albo wtyczka; tu robisz to sam w edytorze motywu."),
      checks: ["install"],
    },
    {
      title: t("Zmienna z identyfikatorem pomiaru"),
      detail: [t("Zmienne → Nowa → Stała: {id}.", { id: LU.ga4 })],
      hint: t("Identyfikator G-… znajdziesz w GA4: Administracja → Strumienie danych. Wpisany raz w stałej użyjesz w każdym tagu."),
      checks: ["ga-id"],
      constant: LU.ga4,
    },
    {
      title: t("Tag Google na wszystkich stronach"),
      detail: [t("Tagi → Nowy → Tag Google, identyfikator: zmienna ze stałą."), t("Reguła: wbudowana „Wszystkie strony”.")],
      hint: t("Tag Google sam wysyła page_view przy każdym wczytaniu strony. Nie dodawaj drugiego tagu Google."),
      checks: ["ga-pageview"],
    },
    {
      title: t("Włącz zmienne kliknięć i formularzy"),
      detail: [t("Zmienne → Zmienne wbudowane → Skonfiguruj: zaznacz Click URL, Click Text i Form ID.")],
      hint: t("Bez tego Click URL nie pojawi się na liście warunków w regule."),
      checks: [],
    },
    {
      title: t("social_click przy kliknięciu w link do social mediów"),
      detail: [
        t("Reguły → Nowa → Kliknięcie – tylko linki, niektóre kliknięcia: Click URL pasuje do wyrażenia regularnego instagram|tiktok|pinterest."),
        t("Tag: Google Analytics: zdarzenie GA4, nazwa social_click."),
      ],
      hint: t("W podglądzie kliknij Instagram w stopce i „Czytaj na blogu”: zdarzenie ma być tylko przy pierwszym."),
      checks: ["ga-social-click"],
    },
    {
      title: t("Parametry platform i link_url"),
      detail: [
        t("Zmienna URL: część „Nazwa hosta”, źródło {{Click URL}} (Więcej ustawień)."),
        t("Tabela przeglądowa: wejście ta zmienna, wiersze www.instagram.com → instagram, www.tiktok.com → tiktok, pl.pinterest.com → pinterest."),
        t("W tagu social_click: platform = tabela, link_url = {{Click URL}}."),
      ],
      hint: t("Click Text nie wystarczy: link w artykule ma tekst „nasz Instagram”."),
      checks: ["ga-social-platform", "ga-social-url"],
    },
    {
      title: t("generate_lead z newslettera"),
      detail: [t("Reguła: Przesłanie formularza, niektóre formularze: Form ID równa się newsletter-form."), t("Tag zdarzenia GA4 generate_lead.")],
      hint: t("Nie na „Wszystkich formularzach”: zamówienie w sklepie też jest formularzem."),
      checks: ["ga-lead"],
    },
    {
      title: t("Podgląd i publikacja"),
      detail: [t("Podgląd z linku w bio: blog, kliknięcia w Instagram i TikTok, zapis do newslettera. Zakładka GA4."), t("Prześlij → Opublikuj.")],
      hint: t("„Sprawdź postęp” pokaże, które kroki są już zrobione."),
      checks: [],
    },
  ];
}

export function gaSocial(lang: Lang = "pl"): GtmScenario {
  const t = tr(lang);
  const reference = socialReference();
  return {
    id: "gtm-ga4-lumi",
    course: "asm",
    kind: "brief",
    title: t("GA4 od zera: odsłony, kliknięcia w social media, newsletter"),
    lead: t("Wklej kontener GTM na stronę, zainstaluj GA4 i zmierz, ile osób przechodzi ze strony na Instagram, TikTok i Pinterest oraz zapisuje się do newslettera."),
    minutes: 35,
    maxPoints: 100,
    ready: true,
    site: "lumi",
    client: CLIENT(t),
    previewUrl: `${HOME}link-w-bio?utm_source=instagram&utm_medium=social&utm_campaign=bio`,
    install: true,
    brief: {
      paragraphs: [
        t("Lumi prowadzi Instagram i TikTok, a strona ma być „wizytówką z linku w bio”. Właścicielka nie wie, ile osób z social mediów zostaje na stronie, ile wraca na profile i ile zapisuje się do newslettera."),
        t("Na stronie nie ma jeszcze żadnego kodu. Najpierw wklej kod kontenera GTM do szablonu strony (widok „Kod strony”), potem wdróż GA4 zgodnie z planem pomiaru."),
      ],
      plan: GA_PLAN_SOCIAL(t),
      ids: IDS(t),
      tips: [
        t("Link do Instagrama jest w stopce i w artykule na blogu, a link w artykule ma inny tekst niż „Instagram”. Sprawdź oba w podglądzie."),
        t("Tagi Google mają wbudowane sprawdzanie zgody: przy odmowie wyślą tylko anonimowy sygnał (Consent Mode)."),
        SHOP_TIP(t),
      ],
    },
    steps: socialSteps(t),
    start: doc(container(LU.container, "lumiswiece.pl", {}), [], { html: lumiTemplate(t, false) }),
    reference: doc(reference, [], { html: lumiTemplate(t, true) }),
    journeys: [J_SOCIAL, J_ANALYTICS, J_BUY1],
    checks: [installCheckFor(t, LU.container, { deck: "asm-cw-2", slide: 6 }), pageViewCheck(lang, ["social", "analityczne"]), idCheck(lang, ["social", "analityczne"]), ...socialChecks(lang)],
  };
}

export function gaShop(lang: Lang = "pl"): GtmScenario {
  const t = tr(lang);
  const start = baseContainer();
  return {
    id: "gtm-ga4-shop-lumi",
    course: "asm",
    kind: "brief",
    title: t("Zakup w GA4: lejek sklepu Lumi"),
    lead: t("Dodaj zdarzenia e-commerce GA4: produkt, koszyk, zamówienie i zakup z przychodem z warstwy danych."),
    minutes: 25,
    maxPoints: 100,
    ready: true,
    site: "lumi",
    client: CLIENT(t),
    previewUrl: `${HOME}sklep`,
    brief: {
      paragraphs: [
        t("Ruch z TikToka rośnie, ale Lumi nie wie, ile z niego jest sprzedaży. Tag Google już działa (odsłony są w GA4). Teraz potrzebny jest lejek zakupowy z przychodem."),
        t("Sklep wypycha do warstwy danych zdarzenia e-commerce w formacie GA4. Twoje zadanie to przekazać je do GA4."),
      ],
      plan: GA_PLAN_SHOP(t),
      ids: IDS(t),
      tips: [t("Możesz zrobić cztery tagi albo jeden: nazwa zdarzenia {{Event}} i reguła z wyrażeniem regularnym. Oba sposoby są dobre."), SHOP_TIP(t)],
    },
    steps: [
      {
        title: t("Zobacz warstwę danych sklepu"),
        detail: [t("Podgląd → Połącz → Sklep: produkt, koszyk, zamówienie, zakup."), t("Przy zdarzeniach view_item, add_to_cart, begin_checkout i purchase otwórz zakładkę „Warstwa danych”.")],
        hint: t("Zwróć uwagę, że purchase pojawia się po zdarzeniu „Kontener wczytany”."),
        checks: [],
      },
      {
        title: t("Reguły zdarzeń niestandardowych"),
        detail: [t("Reguły → Nowa → Zdarzenie niestandardowe: view_item, add_to_cart, begin_checkout, purchase (albo jedna z wyrażeniem regularnym).")],
        hint: t("Nie ustawiaj zakupu na wyświetleniu strony /dziekujemy: wtedy danych zamówienia jeszcze nie ma."),
        checks: [],
      },
      {
        title: t("view_item i add_to_cart"),
        detail: [t("Tagi zdarzenia GA4 o nazwach view_item i add_to_cart, z zaznaczonym „Wysyłaj dane e-commerce”.")],
        hint: t("Opcja „Wysyłaj dane e-commerce” bierze items, value i currency prosto z warstwy danych."),
        checks: ["ga-view-item", "ga-add-to-cart"],
      },
      {
        title: t("begin_checkout"),
        detail: [t("Tag zdarzenia GA4 begin_checkout na regule begin_checkout, dane e-commerce.")],
        hint: t("Strona zamówienia wypycha begin_checkout przy wczytaniu."),
        checks: ["ga-checkout"],
      },
      {
        title: t("purchase z przychodem"),
        detail: [t("Tag zdarzenia GA4 purchase na regule purchase, dane e-commerce (transaction_id, value, currency, items).")],
        hint: t("Przejdź dwa różne zakupy w podglądzie: wartość w zakładce GA4 ma się różnić."),
        checks: ["ga-purchase-once", "ga-purchase-data"],
      },
      {
        title: t("Sprawdź i opublikuj"),
        detail: [t("Tag Google nadal na wszystkich stronach. Prześlij → Opublikuj.")],
        hint: t("„Sprawdź postęp” pokaże, czy wszystkie kroki są zrobione."),
        checks: ["ga-pageview", "ga-id"],
      },
    ],
    start: doc(start),
    reference: doc(ecommerceReference()),
    journeys: [J_BUY1, J_BUY2],
    checks: [...ecommerceChecks(lang), pageViewCheck(lang, ["zakup1", "zakup2"], 5, t("page_view nadal raz na każdej stronie")), idCheck(lang, ["zakup1", "zakup2"], 10)],
  };
}

export function gaFix(lang: Lang = "pl"): GtmScenario {
  const t = tr(lang);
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
      trig.pages("t1", t("Strona główna"), [cond("Page Path", "equals", "/")]),
      trig.clickAll("t2", t("Wszystkie kliknięcia")),
      trig.form("t3", t("Wszystkie formularze")),
      trig.custom("t4", "newsletter_signup", "newsletter_signup"),
      trig.pages("t5", t("Strona podziękowania"), [cond("Page Path", "equals", "/dziekujemy")]),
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
    trig.allPages("t6", t("Wszystkie strony")),
    trig.clickLinks("t7", "Klik - social", [cond("Click URL", "regex", "instagram\\.com|tiktok\\.com|pinterest\\.com")]),
    trig.custom("t8", "purchase", "purchase"),
  );
  for (const x of reference.tags) if (x.params.measurementId) x.params.measurementId = "{{GA4 ID}}";
  reference.tags.find((x) => x.id === "g1")!.firing = ["t6"];
  reference.tags.find((x) => x.id === "g2")!.firing = ["t7"];
  reference.tags = reference.tags.filter((x) => x.id !== "g4");
  reference.tags.find((x) => x.id === "g3")!.firing = ["t9"];
  reference.triggers.push(trig.form("t9", "Formularz - newsletter", [cond("Form ID", "equals", "newsletter-form")]));
  reference.tags.find((x) => x.id === "g5")!.firing = ["t8"];
  reference.triggers = reference.triggers.filter((x) => !["t1", "t2", "t3", "t4", "t5"].includes(x.id));

  const [scClick, scPlatform, scUrl, lead] = socialChecks(lang);
  const [, , , pOnce, pData] = ecommerceChecks(lang);
  return {
    id: "gtm-ga4-fix-lumi",
    course: "asm",
    kind: "fix",
    title: t("Napraw GA4 w Lumi"),
    lead: t("W raportach GA4 Lumi coś się nie zgadza: brakuje odsłon, kliknięć jest za dużo, leadów podwójnie, a zakupy są bez przychodu. Znajdź pięć błędów."),
    minutes: 20,
    maxPoints: 100,
    ready: true,
    site: "lumi",
    client: CLIENT(t),
    previewUrl: HOME,
    brief: {
      paragraphs: [
        t("Znajomy właścicielki „ustawił GA4” w Tag Managerze. Po miesiącu w raportach widać odsłony tylko strony głównej, a zdarzenia social_click, generate_lead i purchase w ogóle nie trafiają do usługi Lumi."),
        t("Gdy sprawdzono podgląd, okazało się też, że social_click leci przy każdym kliknięciu, leady liczą się podwójnie, a zakup jest bez przychodu i produktów."),
        t("Popraw kontener według planu pomiaru. Nie zaczynaj od zera: znajdź błędy w tym, co jest."),
      ],
      plan: [...GA_PLAN_SOCIAL(t), GA_PLAN_SHOP(t)[3]],
      ids: IDS(t),
      tips: [t("Szukaj pięciu błędów: odsłony tylko na jednej stronie, zły identyfikator w zdarzeniach, kliknięcia we wszystko, podwójny lead, zakup bez danych."), SHOP_TIP(t)],
    },
    steps: [
      {
        title: t("Odsłony na każdej stronie"),
        detail: [t("Tag Google ma regułę „Strona główna”. Zmień ją na wbudowaną „Wszystkie strony”.")],
        hint: t("W podglądzie przejdź na blog: tag Google powinien się uruchomić także tam."),
        checks: ["ga-pageview"],
      },
      {
        title: t("Właściwy identyfikator w zdarzeniach"),
        detail: [t("Zdarzenia używają zmiennej „GA4 ID - zdarzenia”. Porównaj ją znak po znaku z {id} i wstaw w tagach właściwą zmienną.", { id: LU.ga4 })],
        hint: t("Zakładka GA4 w podglądzie pokazuje identyfikator przy każdym trafieniu."),
        checks: ["ga-id"],
      },
      {
        title: t("social_click tylko na linkach do social mediów"),
        detail: [t("Reguła „Wszystkie kliknięcia” uruchamia social_click wszędzie. Dodaj warunek Click URL pasuje do wyrażenia regularnego instagram|tiktok|pinterest (albo użyj reguły „tylko linki”).")],
        hint: t("Kliknij w podglądzie „Czytaj na blogu”: social_click nie powinien się uruchomić."),
        checks: ["ga-social-click"],
      },
      {
        title: t("Jeden generate_lead"),
        detail: [t("Dwa tagi wysyłają generate_lead przy jednym zapisie. Zostaw jeden, na formularzu newslettera (Form ID) albo na zdarzeniu newsletter_signup.")],
        hint: t("Reguła „Wszystkie formularze” łapie też zamówienie w sklepie."),
        checks: ["ga-lead"],
      },
      {
        title: t("Zakup z danymi"),
        detail: [t("purchase jest na wyświetleniu strony /dziekujemy: wtedy ecommerce jeszcze nie ma. Zmień regułę na zdarzenie niestandardowe purchase.")],
        hint: t("Zakładka „Błędy” w podglądzie pokaże: w warstwie danych nie ma obiektu ecommerce."),
        checks: ["ga-purchase-data", "ga-purchase-once"],
      },
      {
        title: t("Sprawdź i opublikuj"),
        detail: [t("Przejdź w podglądzie link w bio, blog, newsletter i zakup. Prześlij → Opublikuj.")],
        hint: t("„Sprawdź postęp” pokaże, czy któryś błąd został."),
        checks: [],
      },
    ],
    start: doc(start),
    reference: doc(reference),
    journeys: [J_SOCIAL, J_ANALYTICS, J_BUY1, J_BUY2],
    checks: [
      pageViewCheck(lang, ["social", "analityczne", "zakup1"], 15, t("Błąd: odsłony tylko na stronie głównej")),
      { ...idCheck(lang, ["social", "analityczne", "zakup1"], 15), label: t("Błąd: zdarzenia idą do złego identyfikatora") },
      {
        ...scClick,
        points: 15,
        label: t("Błąd: social_click przy każdym kliknięciu"),
        fix: `${scClick.fix} ${t("Parametry platform i link_url zostają w tagu: są w planie pomiaru.")}`,
        // Parametry na starcie są dobre: usunięte przy naprawie kosztują do połowy punktów.
        test: (runs, d) => Number(scClick.test(runs, d)) * (0.5 + 0.25 * Number(scPlatform.test(runs, d)) + 0.25 * Number(scUrl.test(runs, d))),
      },
      { ...lead, points: 15, label: t("Błąd: generate_lead liczony podwójnie") },
      { ...pData, points: 15, label: t("Błąd: zakup bez przychodu i produktów") },
      { ...pOnce, points: 5 },
    ],
  };
}

/* ------------------------------------------------------------------ UTM */

export const UTM_TASKS = (t: T) => [
  { id: "ig-bio", label: t("Link w bio na Instagramie"), context: t("Stały link w profilu @lumi.swiece, prowadzi na stronę /link-w-bio. To ruch bezpłatny.") },
  { id: "tiktok-ad", label: t("Reklama na TikToku"), context: t("Płatna kampania świąteczna ({c}), prowadzi do sklepu /sklep.", { c: LU.campaign }) },
  {
    id: "newsletter",
    label: t("Przycisk w newsletterze"),
    context: t("Świąteczny newsletter (kampania {c}), główny przycisk prowadzi do sklepu. W mailu jest też baner: chcemy je rozróżnić.", { c: LU.campaign }),
  },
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

/** Sklep albo podstrona w sklepie; „/sklepik” to już inny (nieistniejący) adres. */
const isShop = (p: string) => p === "/sklep" || p.startsWith("/sklep/");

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

function utmChecks(lang: Lang): GtmCheck[] {
  const t = tr(lang);
  const ch = (d: GtmDoc, id: string) => {
    const e = eff(link(d, id));
    return e && (e.source || e.medium) ? channelGroup(e.source, e.medium) : "";
  };
  const SL = { deck: "asm-cw-1", slide: 9 };
  return [
    {
      id: "utm-ig-channel",
      label: t("Link w bio trafia do kanału Organic Social"),
      points: 15,
      why: t("Bez UTM ruch z aplikacji Instagrama często ląduje w „Direct”. Źródło instagram i medium social dają kanał Organic Social."),
      fix: t("utm_source=instagram, utm_medium=social."),
      slide: SL,
      test: (_r, d) => ch(d, "ig-bio") === "Organic Social",
    },
    {
      id: "utm-ig-url",
      label: t("Link w bio prowadzi na /link-w-bio i ma nazwę kampanii"),
      points: 5,
      why: t("Strona z linkami z bio to wejście z Instagrama. Nazwa kampanii (np. bio) odróżnia ten link od innych linków na Instagramie."),
      fix: t("Adres witryny: https://lumiswiece.pl/link-w-bio, utm_campaign np. bio."),
      test: (_r, d) => share([urlOk(link(d, "ig-bio"), (p) => p === "/link-w-bio"), !!eff(link(d, "ig-bio"))?.campaign]),
    },
    {
      id: "utm-tt-channel",
      label: t("Reklama TikTok trafia do kanału Paid Social"),
      points: 15,
      why: t("GA4 odróżnia płatne social media od bezpłatnych po medium: musi zaczynać się od „paid” (np. paid_social) albo zawierać „cp” (cpc, cpm), ewentualnie być „ppc” lub „retargeting”."),
      fix: t("utm_source=tiktok, utm_medium=paid_social (albo cpc)."),
      slide: SL,
      test: (_r, d) => ch(d, "tiktok-ad") === "Paid Social",
    },
    {
      id: "utm-tt-campaign",
      label: t("Reklama TikTok z kampanią {c}", { c: LU.campaign }),
      points: 10,
      why: t("Ta sama nazwa kampanii w każdym kanale pozwala zsumować wyniki akcji świątecznej."),
      fix: `utm_campaign=${LU.campaign}`,
      test: (_r, d) => eff(link(d, "tiktok-ad"))?.campaign === LU.campaign && urlOk(link(d, "tiktok-ad"), isShop),
    },
    {
      id: "utm-nl-channel",
      label: t("Newsletter trafia do kanału Email"),
      points: 15,
      why: t("Medium email to dla GA4 kanał Email; bez UTM kliknięcia z poczty często wyglądają jak Direct."),
      fix: t("utm_source=newsletter, utm_medium=email."),
      slide: SL,
      test: (_r, d) => ch(d, "newsletter") === "Email",
    },
    {
      id: "utm-nl-content",
      label: t("Newsletter: kampania i utm_content odróżniające przycisk"),
      points: 15,
      why: t("utm_content rozróżnia linki w tej samej wiadomości (przycisk, baner) i pokazuje, który działa lepiej."),
      fix: t("utm_campaign={c}, utm_content np. przycisk.", { c: LU.campaign }),
      test: (_r, d) => {
        const l = link(d, "newsletter");
        const e = eff(l);
        return !!e && e.campaign === LU.campaign && e.content !== "" && urlOk(l, isShop);
      },
    },
    {
      id: "utm-clean",
      label: t("Wartości UTM małymi literami, bez spacji i polskich znaków"),
      points: 15,
      why: t("GA4 rozróżnia wielkość liter: „Instagram” i „instagram” to dwa różne źródła. Spacje i polskie znaki psują adresy."),
      fix: t("Same małe litery, podkreślenia zamiast spacji, bez ą, ę, ł…"),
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

export function utmLinks(lang: Lang = "pl"): GtmScenario {
  const t = tr(lang);
  const tasks = UTM_TASKS(t);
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
    title: t("Linki do kampanii: UTM dla Instagrama, TikToka i newslettera"),
    lead: t("Zbuduj trzy linki z parametrami UTM i sprawdź w podglądzie, jakie źródło i medium zobaczy GA4."),
    minutes: 15,
    maxPoints: 100,
    ready: true,
    site: "lumi",
    client: CLIENT(t),
    previewUrl: HOME,
    utmTasks: tasks,
    brief: {
      paragraphs: [
        t("W GA4 Lumi większość ruchu to „Direct”, choć właścicielka wie, że klienci przychodzą z Instagrama, TikToka i newslettera. Linki nie mają oznaczeń, więc GA4 nie wie, skąd ktoś przyszedł."),
        t("Zbuduj trzy oznaczone linki. GA4 jest już wdrożony w kontenerze, więc każdy link możesz otworzyć w podglądzie i sprawdzić źródło, medium i kanał w DebugView."),
      ],
      plan: tasks.map((x) => ({ event: x.label, when: x.context, params: "utm_source, utm_medium, utm_campaign (+ utm_content)", where: "GA4" })),
      ids: [
        { label: t("Witryna"), value: "https://lumiswiece.pl" },
        { label: t("Kampania świąteczna"), value: LU.campaign },
      ],
      tips: [t("Pisz małymi literami: GA4 rozróżnia „Instagram” i „instagram”.")],
    },
    steps: [
      {
        title: t("Link w bio na Instagramie"),
        detail: [t("Adres: https://lumiswiece.pl/link-w-bio, źródło instagram, medium social, kampania np. bio.")],
        hint: t("Medium social oznacza ruch bezpłatny: kanał Organic Social."),
        checks: ["utm-ig-channel", "utm-ig-url"],
      },
      {
        title: t("Reklama na TikToku"),
        detail: [t("Adres do sklepu (/sklep), źródło tiktok, medium płatne (np. paid_social), kampania {c}.", { c: LU.campaign })],
        hint: t("Medium musi zaczynać się od „paid” albo zawierać „cp” (cpc), inaczej GA4 uzna ruch za bezpłatny."),
        checks: ["utm-tt-channel", "utm-tt-campaign"],
      },
      {
        title: t("Przycisk w newsletterze"),
        detail: [t("Adres do sklepu, źródło newsletter, medium email, kampania {c}, utm_content np. przycisk.", { c: LU.campaign })],
        hint: t("utm_content odróżni przycisk od baneru w tym samym mailu."),
        checks: ["utm-nl-channel", "utm-nl-content"],
      },
      {
        title: t("Porządek w wartościach"),
        detail: [t("Małe litery, bez spacji i polskich znaków.")],
        hint: t("GA4 rozróżnia wielkość liter: „Instagram” i „instagram” to dwa źródła."),
        checks: ["utm-clean"],
      },
      {
        title: t("Sprawdź w podglądzie i opublikuj"),
        detail: [t("Przy każdym linku „Otwórz w podglądzie” → zakładka GA4: źródło, medium i kanał."), t("Prześlij → Opublikuj.")],
        hint: t("Kanał ma się zgadzać z planem: Organic Social, Paid Social, Email."),
        checks: [],
      },
    ],
    start: doc(start, tasks.map((x) => empty(x.id))),
    reference: doc(clone(start), reference),
    journeys: [],
    checks: utmChecks(lang),
  };
}
