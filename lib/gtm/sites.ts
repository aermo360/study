/**
 * Strony demo symulatora GTM: sklep rowerowy „Szprycha” i marka świec „Lumi” (link w bio, blog, newsletter, sklep).
 * Strona to funkcje: co jest na stronie pod adresem, co dzieje się po kliknięciu i wysłaniu formularza.
 * Te same funkcje napędzają podgląd w przeglądarce i ocenę na serwerze.
 */
import type { DlObject, ElementInfo, FormInfo } from "./model";

export type SiteId = "szprycha" | "lumi";

export type Product = { id: string; slug: string; name: string; price: number; category: string; brand: string; emoji: string; blurb: string };
export type CartLine = { productId: string; qty: number };
export type ConsentChoice = "all" | "reject" | "analytics";

export type SiteState = { cart: CartLine[]; orderSeq: number; consent: ConsentChoice | null; lastOrder: Order | null };
export type Order = { id: string; lines: CartLine[]; value: number; tax: number; shipping: number };

/** Element klikalny na stronie. `key` = stały klucz w symulatorze (ścieżki ocen, renderer). */
export type SiteEl = ElementInfo & { key: string; inLinkKey?: string };
export type SiteForm = FormInfo & { key: string; fields: { name: string; label: string; type: string; value: string }[] };

export type PageView =
  | { kind: "home" }
  | { kind: "list" }
  | { kind: "product"; product: Product }
  | { kind: "cart"; lines: { product: Product; qty: number }[]; total: number }
  | { kind: "checkout"; total: number }
  | { kind: "thanks"; order: Order }
  | { kind: "article" }
  | { kind: "bio" }
  | { kind: "contact" }
  | { kind: "notFound" };

export type PageModel = {
  url: string;
  path: string;
  title: string;
  view: PageView;
  elements: SiteEl[];
  forms: SiteForm[];
  /** Wypchnięcia do warstwy danych po załadowaniu kontenera (np. view_item, purchase). */
  onLoad: DlObject[];
  /** Strona jest długa (można przewijać). */
  scrollable: boolean;
};

export type ActionResult = {
  pushes: DlObject[];
  /** Przejście na inny adres w tej samej witrynie. */
  navigate?: string;
  /** Link zewnętrzny otwierany w nowej karcie (strona zostaje). */
  external?: string;
  consent?: ConsentChoice;
  /** Kliknięcie wysłało formularz (np. przycisk „Zamawiam i płacę”). */
  formKey?: string;
  state: SiteState;
  /** Zdarzenie wysłane przez serwer sklepu (Conversions API), do deduplikacji w Meta. */
  server?: { event: string; eventId: string; value: number; currency: string }[];
};

export type Site = {
  id: SiteId;
  name: string;
  domain: string;
  currency: string;
  products: Product[];
  /** Strona startowa (ścieżka). */
  home: string;
  /** Sugerowane adresy do podglądu. */
  suggested: { label: string; url: string }[];
  page: (url: string, state: SiteState) => PageModel;
  click: (key: string, page: PageModel, state: SiteState) => ActionResult;
  submit: (key: string, page: PageModel, state: SiteState) => ActionResult;
};

export function initialState(): SiteState {
  return { cart: [], orderSeq: 0, consent: null, lastOrder: null };
}

/* ------------------------------------------------------------------ pomocnicze */

function el(key: string, tag: string, text: string, attrs: { id?: string; classes?: string; href?: string; target?: string } = {}, inLinkKey?: string): SiteEl {
  return { key, tag, text, id: attrs.id ?? "", classes: attrs.classes ?? "", href: attrs.href ?? "", target: attrs.target ?? "", inLinkKey };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function item(p: Product, qty = 1): DlObject {
  return { item_id: p.id, item_name: p.name, item_brand: p.brand, item_category: p.category, price: p.price, quantity: qty };
}

function parse(url: string, domain: string): { path: string; full: string; query: URLSearchParams } {
  let u: URL;
  try {
    u = new URL(url, `https://${domain}`);
  } catch {
    u = new URL(`https://${domain}/`);
  }
  if (u.hostname !== domain && u.hostname !== `www.${domain}`) u = new URL(`https://${domain}${u.pathname}${u.search}`);
  return { path: u.pathname.replace(/\/+$/, "") || "/", full: u.toString(), query: u.searchParams };
}

/* ------------------------------------------------------------------ sklep (wspólny dla obu stron) */

type ShopConfig = {
  id: SiteId;
  name: string;
  domain: string;
  products: Product[];
  listPath: string;
  listTitle: string;
  productPrefix: string;
  orderPrefix: string;
  shipping: number;
  socials: { key: string; label: string; href: string; network: string }[];
  homeTitle: string;
  extraPages?: (path: string, full: string) => Omit<PageModel, "url" | "path"> | null;
  homeExtras?: SiteEl[];
  /** Formularze tylko tej strony (np. kontakt w Lumi). null = obsługa wspólna. */
  extraSubmit?: (key: string, pg: PageModel, state: SiteState) => ActionResult | null;
  suggested: { label: string; url: string }[];
};

function shop(cfg: ShopConfig): Site {
  const currency = "PLN";
  const byId = (id: string) => cfg.products.find((p) => p.id === id)!;
  const total = (lines: CartLine[]) => round2(lines.reduce((s, l) => s + byId(l.productId).price * l.qty, 0));

  const header = (state: SiteState): SiteEl[] => [
    el("nav-logo", "a", cfg.name, { classes: "logo", href: "/" }),
    el("nav-list", "a", cfg.listTitle, { classes: "nav-link", href: cfg.listPath }),
    el("nav-cart", "a", `Koszyk (${state.cart.reduce((s, l) => s + l.qty, 0)})`, { id: "cart-icon", classes: "nav-link cart", href: "/koszyk" }),
  ];
  const consentEls = (state: SiteState): SiteEl[] =>
    state.consent
      ? []
      : [
          el("consent-all", "button", "Akceptuję wszystkie", { id: "cmp-accept-all", classes: "cmp-button cmp-accept" }),
          el("consent-analytics", "button", "Tylko analityczne", { id: "cmp-analytics", classes: "cmp-button" }),
          el("consent-reject", "button", "Odrzuć", { id: "cmp-reject", classes: "cmp-button cmp-reject" }),
        ];
  const footer = (): SiteEl[] =>
    cfg.socials.map((s) => el(s.key, "a", s.label, { classes: `social-link ${s.network}`, href: s.href, target: "_blank" }));
  const newsletter: SiteForm = {
    key: "newsletter",
    id: "newsletter-form",
    classes: "newsletter",
    action: "/newsletter",
    target: "",
    text: "Zapisz się",
    fields: [{ name: "email", label: "Adres e-mail", type: "email", value: "ola@example.com" }],
  };

  function page(url: string, state: SiteState): PageModel {
    const { path, full, query } = parse(url, cfg.domain);
    const common = [...consentEls(state), ...header(state)];
    const base = { url: full, path, forms: [] as SiteForm[], onLoad: [] as DlObject[], scrollable: false };
    if (path === "/") {
      const featured = cfg.products.map((p) => el(`home-product-${p.slug}`, "a", p.name, { classes: "product-card", href: `${cfg.productPrefix}${p.slug}` }));
      return {
        ...base,
        title: cfg.homeTitle,
        view: { kind: "home" },
        elements: [...common, el("home-cta", "a", `Zobacz ${cfg.listTitle.toLowerCase()}`, { classes: "btn btn-primary hero-cta", href: cfg.listPath }), ...featured, ...(cfg.homeExtras ?? []), ...footer()],
        forms: [newsletter],
        scrollable: true,
      };
    }
    if (path === cfg.listPath) {
      return {
        ...base,
        title: `${cfg.listTitle} | ${cfg.name}`,
        view: { kind: "list" },
        elements: [...common, ...cfg.products.map((p) => el(`list-${p.slug}`, "a", p.name, { classes: "product-card", href: `${cfg.productPrefix}${p.slug}` })), ...footer()],
        onLoad: [
          { ecommerce: null },
          { event: "view_item_list", ecommerce: { item_list_id: "lista", item_list_name: cfg.listTitle, items: cfg.products.map((p) => item(p)) } },
        ],
      };
    }
    if (path.startsWith(cfg.productPrefix)) {
      const p = cfg.products.find((x) => `${cfg.productPrefix}${x.slug}` === path);
      if (p) {
        return {
          ...base,
          title: `${p.name} | ${cfg.name}`,
          view: { kind: "product", product: p },
          elements: [
            ...common,
            el("add-to-cart", "button", "Dodaj do koszyka", { id: "add-to-cart", classes: "btn btn-primary add-to-cart" }),
            el("wishlist", "button", "♡ Do ulubionych", { classes: "btn btn-ghost wishlist" }),
            el("go-cart", "a", "Przejdź do koszyka", { classes: "cart-link", href: "/koszyk" }),
            ...footer(),
          ],
          onLoad: [{ ecommerce: null }, { event: "view_item", ecommerce: { currency, value: p.price, items: [item(p)] } }],
        };
      }
    }
    if (path === "/koszyk") {
      const lines = state.cart.map((l) => ({ product: byId(l.productId), qty: l.qty }));
      const t = total(state.cart);
      return {
        ...base,
        title: `Koszyk | ${cfg.name}`,
        view: { kind: "cart", lines, total: t },
        elements: [
          ...common,
          ...(lines.length ? [el("checkout", "a", "Przejdź do kasy", { id: "checkout-button", classes: "btn btn-primary", href: "/zamowienie" })] : []),
          el("continue", "a", "Kontynuuj zakupy", { classes: "link", href: cfg.listPath }),
          ...footer(),
        ],
        onLoad: lines.length ? [{ ecommerce: null }, { event: "view_cart", ecommerce: { currency, value: t, items: lines.map((l) => item(l.product, l.qty)) } }] : [],
      };
    }
    if (path === "/zamowienie") {
      const lines = state.cart.map((l) => ({ product: byId(l.productId), qty: l.qty }));
      const t = total(state.cart);
      return {
        ...base,
        title: `Zamówienie | ${cfg.name}`,
        view: { kind: "checkout", total: t },
        elements: [...common, el("pay", "button", "Zamawiam i płacę", { id: "place-order", classes: "btn btn-primary" })],
        forms: lines.length
          ? [
              {
                key: "checkout",
                id: "checkout-form",
                classes: "checkout",
                action: "/dziekujemy",
                target: "",
                text: "Zamawiam i płacę",
                fields: [
                  { name: "name", label: "Imię i nazwisko", type: "text", value: "Ola Nowak" },
                  { name: "email", label: "E-mail", type: "email", value: "ola@example.com" },
                  { name: "address", label: "Adres", type: "text", value: "ul. Rowerowa 5, Wrocław" },
                ],
              },
            ]
          : [],
        onLoad: lines.length ? [{ ecommerce: null }, { event: "begin_checkout", ecommerce: { currency, value: t, items: lines.map((l) => item(l.product, l.qty)) } }] : [],
      };
    }
    if (path === "/dziekujemy") {
      const order = state.lastOrder && (query.get("zamowienie") ?? state.lastOrder.id) === state.lastOrder.id ? state.lastOrder : null;
      if (order) {
        return {
          ...base,
          title: `Dziękujemy | ${cfg.name}`,
          view: { kind: "thanks", order },
          elements: [...common, el("back-home", "a", "Wróć do sklepu", { classes: "link", href: "/" }), ...footer()],
          onLoad: [
            { ecommerce: null },
            {
              event: "purchase",
              ecommerce: {
                transaction_id: order.id,
                value: order.value,
                tax: order.tax,
                shipping: order.shipping,
                currency,
                items: order.lines.map((l) => item(byId(l.productId), l.qty)),
              },
            },
          ],
        };
      }
    }
    const extra = cfg.extraPages?.(path, full);
    if (extra) return { url: full, path, ...extra, elements: [...common, ...extra.elements] };
    return { ...base, title: `Nie znaleziono | ${cfg.name}`, view: { kind: "notFound" }, elements: [...common, el("back-home", "a", "Wróć na stronę główną", { classes: "link", href: "/" })] };
  }

  function consentResult(key: string, state: SiteState): ActionResult | null {
    const choice: ConsentChoice | null = key === "consent-all" ? "all" : key === "consent-reject" ? "reject" : key === "consent-analytics" ? "analytics" : null;
    if (!choice) return null;
    return { pushes: [], consent: choice, state: { ...state, consent: choice } };
  }

  function click(key: string, pg: PageModel, state: SiteState): ActionResult {
    const c = consentResult(key, state);
    if (c) return c;
    const e = pg.elements.find((x) => x.key === key);
    if (!e) return { pushes: [], state };
    if (key === "add-to-cart" && pg.view.kind === "product") {
      const p = pg.view.product;
      const cart = [...state.cart];
      const line = cart.find((l) => l.productId === p.id);
      if (line) line.qty += 1;
      else cart.push({ productId: p.id, qty: 1 });
      return {
        pushes: [{ ecommerce: null }, { event: "add_to_cart", ecommerce: { currency, value: p.price, items: [item(p)] } }],
        state: { ...state, cart: cart.map((l) => ({ ...l })) },
      };
    }
    if (key === "pay") {
      if (!pg.forms.some((f) => f.key === "checkout")) return { pushes: [], state };
      return { ...submit("checkout", pg, state), formKey: "checkout" };
    }
    if (e.href) {
      if (e.target === "_blank" || /^https?:/.test(e.href)) return { pushes: [], external: e.href, state };
      if (e.href.startsWith("tel:") || e.href.startsWith("mailto:")) return { pushes: [], external: e.href, state };
      return { pushes: [], navigate: e.href, state };
    }
    return { pushes: [], state };
  }

  function submit(key: string, pg: PageModel, state: SiteState): ActionResult {
    const own = cfg.extraSubmit?.(key, pg, state);
    if (own) return own;
    if (key === "checkout" && state.cart.length) {
      const seq = state.orderSeq + 1;
      const value = total(state.cart);
      const order: Order = { id: `${cfg.orderPrefix}${1040 + seq}`, lines: state.cart.map((l) => ({ ...l })), value, tax: round2((value * 23) / 123), shipping: cfg.shipping };
      return {
        pushes: [],
        navigate: `/dziekujemy?zamowienie=${order.id}`,
        state: { ...state, cart: [], orderSeq: seq, lastOrder: order },
        server: [{ event: "Purchase", eventId: order.id, value, currency }],
      };
    }
    if (key === "newsletter") {
      return { pushes: [{ event: "newsletter_signup", form_location: pg.path === "/" ? "home" : pg.path }], state };
    }
    return { pushes: [], state };
  }

  return {
    id: cfg.id,
    name: cfg.name,
    domain: cfg.domain,
    currency,
    products: cfg.products,
    home: "/",
    suggested: cfg.suggested,
    page,
    click,
    submit,
  };
}

/* ------------------------------------------------------------------ Szprycha */

const SZPRYCHA_PRODUCTS: Product[] = [
  { id: "SZ-GR-02", slug: "gravel-szuter-2", name: "Rower gravel Szuter 2", price: 4299, category: "Rowery", brand: "Szprycha", emoji: "🚲", blurb: "Aluminiowa rama, napęd 1×11, opony 45 mm. Na szutry i do pracy." },
  { id: "SZ-KA-11", slug: "kask-lekki-mips", name: "Kask Lekki MIPS", price: 249, category: "Akcesoria", brand: "Szprycha", emoji: "⛑️", blurb: "Lekki kask z systemem MIPS, 260 g, trzy rozmiary." },
  { id: "SZ-LA-07", slug: "lampka-swietlik-800", name: "Lampka Świetlik 800", price: 89, category: "Akcesoria", brand: "Szprycha", emoji: "🔦", blurb: "800 lumenów, ładowanie USB-C, 6 godzin świecenia." },
];

export const SZPRYCHA: Site = shop({
  id: "szprycha",
  name: "Szprycha",
  domain: "szprycha.pl",
  products: SZPRYCHA_PRODUCTS,
  listPath: "/rowery",
  listTitle: "Rowery i akcesoria",
  productPrefix: "/produkt/",
  orderPrefix: "SZ-",
  shipping: 0,
  homeTitle: "Szprycha · sklep rowerowy z Wrocławia",
  socials: [
    { key: "social-instagram", label: "Instagram", href: "https://www.instagram.com/szprycha.pl", network: "instagram" },
    { key: "social-facebook", label: "Facebook", href: "https://www.facebook.com/szprycha.pl", network: "facebook" },
    { key: "social-phone", label: "Zadzwoń: 71 555 01 02", href: "tel:+48715550102", network: "phone" },
  ],
  suggested: [
    { label: "Strona główna", url: "https://szprycha.pl/" },
    { label: "Reklama Meta (fbclid)", url: "https://szprycha.pl/produkt/gravel-szuter-2?utm_source=facebook&utm_medium=paid_social&utm_campaign=black_friday&fbclid=IwAR0szprycha" },
    { label: "Reklama Google (gclid)", url: "https://szprycha.pl/produkt/kask-lekki-mips?gclid=Cj0KCQszprycha" },
    { label: "Reklama TikTok (ttclid)", url: "https://szprycha.pl/?utm_source=tiktok&utm_medium=paid_social&utm_campaign=black_friday&ttclid=E.C.szprycha" },
  ],
});

/* ------------------------------------------------------------------ Lumi */

const LUMI_PRODUCTS: Product[] = [
  { id: "LU-SW-01", slug: "swieca-las-po-deszczu", name: "Świeca Las po deszczu", price: 69, category: "Świece", brand: "Lumi", emoji: "🕯️", blurb: "Wosk sojowy, 40 godzin palenia, zapach mchu i cedru." },
  { id: "LU-SW-02", slug: "swieca-kawa-z-cynamonem", name: "Świeca Kawa z cynamonem", price: 69, category: "Świece", brand: "Lumi", emoji: "☕", blurb: "Wosk sojowy, 40 godzin palenia, ciepły zapach kawiarni." },
  { id: "LU-ZE-03", slug: "zestaw-trzy-wieczory", name: "Zestaw Trzy wieczory", price: 149, category: "Zestawy", brand: "Lumi", emoji: "🎁", blurb: "Trzy małe świece w pudełku na prezent." },
];

export const LUMI: Site = shop({
  id: "lumi",
  name: "Lumi",
  domain: "lumiswiece.pl",
  products: LUMI_PRODUCTS,
  listPath: "/sklep",
  listTitle: "Sklep",
  productPrefix: "/sklep/",
  orderPrefix: "LU-",
  shipping: 12,
  homeTitle: "Lumi · świece sojowe robione w Krakowie",
  socials: [
    { key: "social-instagram", label: "Instagram", href: "https://www.instagram.com/lumi.swiece", network: "instagram" },
    { key: "social-tiktok", label: "TikTok", href: "https://www.tiktok.com/@lumi.swiece", network: "tiktok" },
    { key: "social-pinterest", label: "Pinterest", href: "https://pl.pinterest.com/lumiswiece", network: "pinterest" },
  ],
  homeExtras: [
    el("home-blog", "a", "Czytaj na blogu: jak palić świecę sojową", { classes: "blog-teaser", href: "/blog/jak-palic-swiece" }),
    el("home-contact", "a", "Napisz do nas", { classes: "link contact-link", href: "/kontakt" }),
  ],
  extraSubmit: (key, pg, state) => {
    if (pg.path !== "/kontakt") return null;
    // Contact Form 7 wysyła formularz w tle (AJAX), strona się nie przeładowuje. Skrypt na stronie (jak we wtyczce GTM4WP)
    // przekazuje zdarzenia formularza do warstwy danych: najpierw wynik (wysłano albo błąd walidacji), potem wpcf7submit.
    const pushes = (first: string): DlObject[] => [{ event: first, formId: "42" }, { event: "wpcf7submit", formId: "42" }];
    if (key === "contact") return { pushes: pushes("wpcf7mailsent"), state };
    if (key === "contact-invalid") return { pushes: pushes("wpcf7invalid"), state };
    return null;
  },
  extraPages: (path) => {
    if (path === "/blog/jak-palic-swiece") {
      return {
        title: "Jak palić świecę sojową, żeby starczyła na dłużej | Lumi",
        view: { kind: "article" },
        elements: [
          el("article-instagram", "a", "nasz Instagram", { classes: "inline-link", href: "https://www.instagram.com/lumi.swiece", target: "_blank" }),
          el("article-shop", "a", "Zobacz świece w sklepie", { classes: "btn btn-primary", href: "/sklep" }),
          el("social-instagram", "a", "Instagram", { classes: "social-link instagram", href: "https://www.instagram.com/lumi.swiece", target: "_blank" }),
          el("social-tiktok", "a", "TikTok", { classes: "social-link tiktok", href: "https://www.tiktok.com/@lumi.swiece", target: "_blank" }),
          el("social-pinterest", "a", "Pinterest", { classes: "social-link pinterest", href: "https://pl.pinterest.com/lumiswiece", target: "_blank" }),
        ],
        forms: [],
        onLoad: [],
        scrollable: true,
      };
    }
    if (path === "/kontakt") {
      const fields = (email: string) => [
        { name: "your-name", label: "Imię", type: "text", value: "Ola Nowak" },
        { name: "your-email", label: "E-mail", type: "email", value: email },
        { name: "your-message", label: "Wiadomość", type: "text", value: "Czy robicie świece na wesele?" },
      ];
      const form = { id: "wpcf7-f42-o1", classes: "wpcf7-form init", action: "/kontakt#wpcf7-f42-o1", target: "", text: "Wyślij" };
      return {
        title: "Kontakt | Lumi",
        view: { kind: "contact" },
        elements: [
          el("social-instagram", "a", "Instagram", { classes: "social-link instagram", href: "https://www.instagram.com/lumi.swiece", target: "_blank" }),
          el("social-tiktok", "a", "TikTok", { classes: "social-link tiktok", href: "https://www.tiktok.com/@lumi.swiece", target: "_blank" }),
          el("social-pinterest", "a", "Pinterest", { classes: "social-link pinterest", href: "https://pl.pinterest.com/lumiswiece", target: "_blank" }),
        ],
        // Ten sam formularz HTML: „contact” to poprawne wysłanie, „contact-invalid” to próba z pustym e-mailem.
        forms: [
          { key: "contact", ...form, fields: fields("ola@example.com") },
          { key: "contact-invalid", ...form, fields: fields("") },
        ],
        onLoad: [],
        scrollable: false,
      };
    }
    if (path === "/link-w-bio") {
      return {
        title: "Lumi · linki",
        view: { kind: "bio" },
        elements: [
          el("bio-shop", "a", "🛍️ Sklep", { classes: "bio-link", href: "/sklep" }),
          el("bio-blog", "a", "📖 Jak palić świecę sojową", { classes: "bio-link", href: "/blog/jak-palic-swiece" }),
          el("bio-newsletter", "a", "✉️ Newsletter: −10% na start", { classes: "bio-link", href: "/#newsletter" }),
          el("social-tiktok", "a", "TikTok", { classes: "social-link tiktok", href: "https://www.tiktok.com/@lumi.swiece", target: "_blank" }),
        ],
        forms: [],
        onLoad: [],
        scrollable: false,
      };
    }
    return null;
  },
  suggested: [
    { label: "Strona główna", url: "https://lumiswiece.pl/" },
    { label: "Link w bio (Instagram)", url: "https://lumiswiece.pl/link-w-bio?utm_source=instagram&utm_medium=social&utm_campaign=bio" },
    { label: "Blog", url: "https://lumiswiece.pl/blog/jak-palic-swiece" },
    { label: "Sklep", url: "https://lumiswiece.pl/sklep" },
    { label: "Kontakt", url: "https://lumiswiece.pl/kontakt" },
  ],
});

export const SITES: Record<SiteId, Site> = { szprycha: SZPRYCHA, lumi: LUMI };
