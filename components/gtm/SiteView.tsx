"use client";

/**
 * Podgląd strony demo w symulatorze GTM (Szprycha, Lumi).
 * Wszystko, co klikalne, pochodzi z `page.elements` / `page.forms` (po kluczu), więc tekst i atrybuty
 * zgadzają się z tym, co silnik raportuje jako Click Text / Click ID / Click Classes.
 * Komponent nigdy nie nawiguje prawdziwej przeglądarki: zgłasza kliknięcia i wysłania rodzicowi.
 * Style: app/gra/gtm-site.css (importuje rodzic).
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { CartLine, PageModel, Product, Site, SiteEl, SiteForm, SiteState } from "@/lib/gtm/sites";

type Props = {
  site: Site;
  page: PageModel;
  state: SiteState;
  onClick: (key: string) => void;
  onSubmit: (key: string) => void;
  onScroll?: (percent: number) => void;
};

/** Co ile procent zgłaszamy przewinięcie. 5 trafia dokładnie w typowe progi GTM (25, 50, 75, 90). */
const SCROLL_STEP = 5;

/** 4299 → „4 299,00 zł” (twarda spacja; pl-PL w Intl nie grupuje liczb czterocyfrowych). */
export function formatPrice(n: number): string {
  const [int, dec] = Math.abs(n).toFixed(2).split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${n < 0 ? "−" : ""}${grouped},${dec} zł`;
}

const INITIALS: Record<string, string> = { instagram: "IG", facebook: "FB", tiktok: "TT", pinterest: "P", phone: "Tel" };

function initialsFor(el: SiteEl): string | undefined {
  if (!el.key.startsWith("social-")) return undefined;
  const network = el.classes.split(/\s+/).find((c) => c in INITIALS);
  return network ? INITIALS[network] : el.text.slice(0, 2).toUpperCase();
}

/** Element strony z modelu: <a> albo <button> z prawdziwymi atrybutami. */
function Act({ el, on, icon }: { el: SiteEl | undefined; on: (key: string) => void; icon?: ReactNode }) {
  if (!el) return null;
  const attrs = { id: el.id || undefined, className: el.classes || undefined };
  if (el.tag === "button") {
    return (
      <button type="button" {...attrs} onClick={() => on(el.key)}>
        {icon}
        {el.text}
      </button>
    );
  }
  return (
    <a
      {...attrs}
      href={el.href || undefined}
      target={el.target || undefined}
      rel={el.target === "_blank" ? "noopener noreferrer" : undefined}
      data-initials={initialsFor(el)}
      onClick={(e) => {
        e.preventDefault();
        on(el.key);
      }}
      onAuxClick={(e) => e.preventDefault()}
    >
      {icon}
      {el.text}
    </a>
  );
}

function Fields({ form }: { form: SiteForm }) {
  return (
    <>
      {form.fields.map((f) => {
        const id = `${form.key}-${f.name}`;
        return (
          <div className="site-field" key={f.name}>
            <label htmlFor={id}>{f.label}</label>
            <input id={id} name={f.name} type={f.type} defaultValue={f.value} autoComplete="off" />
          </div>
        );
      })}
    </>
  );
}

const LogoMark = () => (
  <svg className="site-logo-mark" viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2.2" />
    <circle cx="12" cy="12" r="3.2" fill="currentColor" />
  </svg>
);

const CartIcon = () => (
  <svg className="site-cart-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <path d="M3 4h2l2.2 10.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L20.5 8H6.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="9.5" cy="19.5" r="1.4" fill="currentColor" />
    <circle cx="17" cy="19.5" r="1.4" fill="currentColor" />
  </svg>
);

type Copy = {
  topbar: string;
  heroKicker: string;
  heroTitle: string;
  heroLead: string;
  heroArt: string;
  featuredTitle: string;
  listLead: string;
  newsletterTitle: string;
  newsletterLead: string;
  delivery: string;
  footerAbout: string;
  thanksNote: string;
};

const COPY: Record<Site["id"], Copy> = {
  szprycha: {
    topbar: "Darmowa dostawa · Serwis w cenie roweru · Wrocław, ul. Szprychowa 12",
    heroKicker: "Black Friday w Szprysze",
    heroTitle: "Jedź dalej. Szutrem, miastem, trasą.",
    heroLead: "Rowery gravel i akcesoria sprawdzone na dolnośląskich szutrach. Składamy, regulujemy i wysyłamy gotowe do jazdy.",
    heroArt: "🚵",
    featuredTitle: "Polecane na sezon",
    listLead: "Rowery, kaski i oświetlenie. Każdy rower przechodzi u nas przegląd przed wysyłką.",
    newsletterTitle: "Trasy i promocje raz w miesiącu",
    newsletterLead: "Nowe trasy gravelowe z Dolnego Śląska, przypomnienia o przeglądzie i zniżki tylko dla zapisanych.",
    delivery: "Wysyłka w 24 h · darmowa dostawa · 30 dni na zwrot",
    footerAbout: "Szprycha · sklep i serwis rowerowy z Wrocławia. Pon–pt 10–18, sob 10–14.",
    thanksNote: "Potwierdzenie wysłaliśmy e-mailem. Rower przejdzie przegląd i wyjedzie do Ciebie w ciągu 2 dni roboczych.",
  },
  lumi: {
    topbar: "Ręcznie lane w Krakowie · wosk sojowy · bawełniany knot",
    heroKicker: "Nowa kolekcja na długie wieczory",
    heroTitle: "Świece sojowe, które pachną jak dom.",
    heroLead: "Lejemy małe partie w krakowskiej pracowni. Czysty wosk sojowy, naturalne olejki, 40 godzin spokojnego płomienia.",
    heroArt: "🕯️",
    featuredTitle: "Ulubione naszych klientów",
    listLead: "Każda świeca lana ręcznie, w szklanym słoiczku, który potem posłuży Ci na długo.",
    newsletterTitle: "Newsletter: −10% na start",
    newsletterLead: "Raz w miesiącu: nowe zapachy, porady o świecach i kod rabatowy na pierwsze zamówienie.",
    delivery: "Wysyłka w 2 dni · dostawa 12 zł · pakujemy bez plastiku",
    footerAbout: "Lumi · pracownia świec sojowych, Kraków, Kazimierz. Piszemy i odpowiadamy w dni robocze.",
    thanksNote: "Potwierdzenie wysłaliśmy e-mailem. Świece zapakujemy w papier i wyślemy w ciągu 2 dni roboczych.",
  },
};

export function SiteView({ site, page, state, onClick, onSubmit, onScroll }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const maxRef = useRef(0);
  const copy = COPY[site.id];
  const byKey = new Map(page.elements.map((e) => [e.key, e] as const));
  const get = (key: string) => byKey.get(key);
  const els = (prefix: string) => page.elements.filter((e) => e.key.startsWith(prefix));
  const form = (key: string) => page.forms.find((f) => f.key === key);
  const productById = (id: string) => site.products.find((p) => p.id === id);
  const cartCount = state.cart.reduce((s, l) => s + l.qty, 0);
  // Contact Form 7 odpowiada pod formularzem bez przeładowania strony (pamiętamy wynik dla bieżącego adresu).
  const [cf7, setCf7] = useState<{ url: string; ok: boolean } | null>(null);

  // Nowa strona: od góry (albo do kotwicy z adresu, np. /#newsletter) i licznik przewinięcia od zera.
  useEffect(() => {
    maxRef.current = 0;
    const root = rootRef.current;
    if (!root) return;
    const hash = decodeURIComponent(page.url.split("#")[1] ?? "");
    const target = hash ? root.querySelector(`#${CSS.escape(hash)}`) : null;
    if (target instanceof HTMLElement) {
      const header = root.querySelector(".site-header");
      const offset = header instanceof HTMLElement ? header.offsetHeight + 12 : 0;
      root.scrollTop += target.getBoundingClientRect().top - root.getBoundingClientRect().top - offset;
    } else {
      root.scrollTop = 0;
    }
  }, [page.url]);

  function handleScroll() {
    const root = rootRef.current;
    if (!root || !onScroll) return;
    const range = root.scrollHeight - root.clientHeight;
    if (range <= 0) return;
    const pct = range - root.scrollTop <= 2 ? 100 : Math.min(100, (root.scrollTop / range) * 100);
    const step = Math.floor(pct / SCROLL_STEP) * SCROLL_STEP;
    if (step > maxRef.current) {
      maxRef.current = step;
      onScroll(step);
    }
  }

  const productCards = (prefix: string) => (
    <div className="site-grid">
      {els(prefix).map((e) => {
        const p = site.products.find((x) => e.key === `${prefix}${x.slug}`);
        return (
          <div className="site-card" key={e.key}>
            <div className="site-card__img" aria-hidden="true">
              {p?.emoji ?? "📦"}
            </div>
            <div className="site-card__body">
              {p && <span className="site-card__cat">{p.category}</span>}
              <Act el={e} on={onClick} />
              {p && <span className="site-card__price">{formatPrice(p.price)}</span>}
            </div>
          </div>
        );
      })}
    </div>
  );

  const newsletter = form("newsletter");
  const newsletterBlock = newsletter && (
    <section className="site-newsletter" id="newsletter" aria-labelledby="newsletter-title">
      <div>
        <h2 id="newsletter-title">{copy.newsletterTitle}</h2>
        <p>{copy.newsletterLead}</p>
      </div>
      <form
        id={newsletter.id || undefined}
        className={newsletter.classes || undefined}
        action={newsletter.action || undefined}
        target={newsletter.target || undefined}
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(newsletter.key);
        }}
      >
        <Fields form={newsletter} />
        <button type="submit" className="btn btn-primary">
          {newsletter.text}
        </button>
      </form>
    </section>
  );

  function lineRows(lines: { product: Product | undefined; qty: number }[]) {
    return (
      <ul className="site-lines">
        {lines.map(({ product, qty }, i) =>
          product ? (
            <li key={`${product.id}-${i}`}>
              <span className="site-lines__img" aria-hidden="true">
                {product.emoji}
              </span>
              <span className="site-lines__name">
                {product.name}
                <small>
                  {qty} × {formatPrice(product.price)}
                </small>
              </span>
              <span className="site-lines__sum">{formatPrice(product.price * qty)}</span>
            </li>
          ) : null,
        )}
      </ul>
    );
  }

  const resolve = (lines: CartLine[]) => lines.map((l) => ({ product: productById(l.productId), qty: l.qty }));

  function body(): ReactNode {
    const v = page.view;
    switch (v.kind) {
      case "home":
        return (
          <>
            <section className="site-hero">
              <div className="site-hero__text">
                <span className="site-kicker">{copy.heroKicker}</span>
                <h1>{copy.heroTitle}</h1>
                <p>{copy.heroLead}</p>
                <Act el={get("home-cta")} on={onClick} />
              </div>
              <div className="site-hero__art" aria-hidden="true">
                {copy.heroArt}
              </div>
            </section>
            <section className="site-section">
              <h2>{copy.featuredTitle}</h2>
              {productCards("home-product-")}
            </section>
            {get("home-blog") && (
              <section className="site-section">
                <div className="site-teaser">
                  <div className="site-teaser__img" aria-hidden="true">
                    📖
                  </div>
                  <div>
                    <span className="site-kicker">Z bloga</span>
                    <p>Pierwsze palenie decyduje o tym, jak długo posłuży świeca. Pokazujemy, jak uniknąć „tunelu” i kopcenia.</p>
                    <Act el={get("home-blog")} on={onClick} />
                  </div>
                </div>
              </section>
            )}
            {get("home-contact") && (
              <p className="site-section site-contact-teaser">
                Świece na wesele albo dla firmy? <Act el={get("home-contact")} on={onClick} />
              </p>
            )}
            {newsletterBlock}
          </>
        );
      case "list":
        return (
          <section className="site-section">
            <p className="site-crumbs">Strona główna / {get("nav-list")?.text}</p>
            <h1>{get("nav-list")?.text ?? "Sklep"}</h1>
            <p className="site-lead">{copy.listLead}</p>
            {productCards("list-")}
          </section>
        );
      case "product": {
        const p = v.product;
        const inCart = state.cart.find((l) => l.productId === p.id)?.qty ?? 0;
        return (
          <section className="site-section site-product">
            <p className="site-crumbs">
              Strona główna / {p.category} / {p.name}
            </p>
            <div className="site-product__grid">
              <div className="site-product__img" aria-hidden="true">
                {p.emoji}
              </div>
              <div className="site-product__info">
                <span className="site-kicker">
                  {p.brand} · {p.category}
                </span>
                <h1>{p.name}</h1>
                <p className="site-product__price">{formatPrice(p.price)}</p>
                <p className="site-lead">{p.blurb}</p>
                <div className="site-actions">
                  <Act el={get("add-to-cart")} on={onClick} />
                  <Act el={get("wishlist")} on={onClick} />
                </div>
                {inCart > 0 && <p className="site-note">W koszyku: {inCart} szt.</p>}
                <p className="site-meta">{copy.delivery}</p>
                <p className="site-meta">Kod produktu: {p.id}</p>
                <Act el={get("go-cart")} on={onClick} />
              </div>
            </div>
          </section>
        );
      }
      case "cart":
        return (
          <section className="site-section site-narrow">
            <h1>Koszyk</h1>
            {v.lines.length ? (
              <>
                {lineRows(v.lines)}
                <p className="site-total">
                  <span>Razem</span>
                  <strong>{formatPrice(v.total)}</strong>
                </p>
                <div className="site-actions">
                  <Act el={get("checkout")} on={onClick} />
                  <Act el={get("continue")} on={onClick} />
                </div>
              </>
            ) : (
              <div className="site-empty">
                <p>Twój koszyk jest pusty.</p>
                <Act el={get("continue")} on={onClick} />
              </div>
            )}
          </section>
        );
      case "checkout": {
        const checkout = form("checkout");
        const pay = get("pay");
        return (
          <section className="site-section site-narrow">
            <h1>Zamówienie</h1>
            {checkout ? (
              <div className="site-checkout">
                <form
                  id={checkout.id || undefined}
                  className={checkout.classes || undefined}
                  action={checkout.action || undefined}
                  target={checkout.target || undefined}
                  onSubmit={(e) => e.preventDefault()}
                >
                  <h2>Dane do wysyłki</h2>
                  <Fields form={checkout} />
                  <p className="site-meta">Płatność: BLIK lub szybki przelew po kliknięciu przycisku.</p>
                  {pay ? (
                    <Act el={pay} on={onClick} />
                  ) : (
                    <button type="submit" className="btn btn-primary" onClick={() => onSubmit(checkout.key)}>
                      {checkout.text}
                    </button>
                  )}
                </form>
                <aside className="site-summary">
                  <h2>Podsumowanie</h2>
                  {lineRows(resolve(state.cart))}
                  <p className="site-total">
                    <span>Do zapłaty</span>
                    <strong>{formatPrice(v.total)}</strong>
                  </p>
                </aside>
              </div>
            ) : (
              <div className="site-empty">
                <p>Koszyk jest pusty, nie ma czego zamówić.</p>
              </div>
            )}
          </section>
        );
      }
      case "thanks": {
        const o = v.order;
        return (
          <section className="site-section site-narrow site-thanks">
            <div className="site-thanks__badge" aria-hidden="true">
              ✓
            </div>
            <h1>Dziękujemy za zamówienie!</h1>
            <p className="site-lead">
              Numer zamówienia: <strong>{o.id}</strong>
            </p>
            {lineRows(resolve(o.lines))}
            <dl className="site-sums">
              <dt>Dostawa</dt>
              <dd>{o.shipping ? formatPrice(o.shipping) : "gratis"}</dd>
              <dt>W tym VAT 23%</dt>
              <dd>{formatPrice(o.tax)}</dd>
              <dt>Wartość zamówienia</dt>
              <dd>
                <strong>{formatPrice(o.value)}</strong>
              </dd>
            </dl>
            <p className="site-meta">{copy.thanksNote}</p>
            <Act el={get("back-home")} on={onClick} />
          </section>
        );
      }
      case "article":
        return (
          <article className="site-section site-article">
            <p className="site-crumbs">Blog / Poradniki</p>
            <h1>Jak palić świecę sojową, żeby starczyła na dłużej</h1>
            <p className="site-meta">Ania z pracowni Lumi · 6 min czytania</p>
            <div className="site-article__img" aria-hidden="true">
              🕯️
            </div>
            <p className="site-article__lead">
              Świeca sojowa pali się wolniej i czyściej niż parafinowa, ale tylko wtedy, gdy dobrze ją potraktujesz od pierwszego wieczoru. Oto sześć zasad, które
              przekazujemy każdemu, kto odwiedza naszą pracownię.
            </p>
            <h2>1. Pierwsze palenie jest najważniejsze</h2>
            <p>
              Wosk ma „pamięć”. Jeśli za pierwszym razem zgasisz świecę po kwadransie, płomień przy kolejnych zapaleniach będzie topił tylko krąg wokół knota i powstanie
              tunel. Przy pierwszym paleniu poczekaj, aż roztopiona warstwa sięgnie brzegów słoika. Zwykle to około godziny na każde 2,5 cm średnicy świecy.
            </p>
            <h2>2. Przycinaj knot do 5 mm</h2>
            <p>
              Za długi knot daje wysoki, migoczący płomień, który kopci i zostawia czarny osad na szkle. Przed każdym zapaleniem przytnij go do około 5 mm. Wystarczą
              nożyczki do paznokci albo specjalny obcinacz. Okruszki zwęglonego knota wyjmij z wosku, zanim zapalisz świecę.
            </p>
            <h2>3. Nie dłużej niż cztery godziny</h2>
            <p>
              Po około czterech godzinach knot zaczyna grzybkować, a szkło mocno się nagrzewa. Zgaś świecę, odczekaj, aż wosk zastygnie, przytnij knot i dopiero wtedy
              zapal ją znowu. Tak zrobiona przerwa wydłuża życie świecy nawet o kilka godzin.
            </p>
            <h2>4. Z dala od przeciągów</h2>
            <p>
              Otwarte okno, wentylator czy ruchliwy korytarz sprawiają, że płomień tańczy, wosk topi się nierówno, a świeca kopci. Najlepiej pali się na stabilnej,
              żaroodpornej powierzchni, z dala od zasłon i półek nad nią. Krótkie wideo z naszego testu przeciągu znajdziesz na{" "}
              <Act el={get("article-instagram")} on={onClick} />, w wyróżnionych relacjach „Porady”.
            </p>
            <h2>5. Gaś, nie zdmuchuj</h2>
            <p>
              Zdmuchnięcie płomienia rozpryskuje wosk i wypuszcza smużkę dymu, która zagłusza zapach. Użyj gasidła albo zanurz knot w roztopionym wosku i od razu go
              wyprostuj. Knot zostaje nasączony woskiem, więc przy następnym zapaleniu łapie płomień szybciej i równiej.
            </p>
            <h2>6. Zostaw centymetr na dnie</h2>
            <p>
              Gdy na dnie zostanie około centymetra wosku, zakończ palenie. Szkło na samym dole nagrzewa się najmocniej i może pęknąć. Resztkę wosku wyjmiesz łyżką
              po włożeniu słoika na chwilę do zamrażarki, a czysty słoiczek posłuży jako doniczka na sukulenta albo kubek na pędzle.
            </p>
            <p>
              Wosk sojowy topi się w niższej temperaturze niż parafina, dlatego świeca pachnie intensywnie już przy małym płomieniu, a wosk, który rozlejesz na
              blat, zmyjesz ciepłą wodą z mydłem. Jeśli masz pytania o konkretną świecę, napisz do nas, chętnie doradzimy.
            </p>
            <div className="site-article__end">
              <p>Szukasz zapachu na jesienne wieczory?</p>
              <Act el={get("article-shop")} on={onClick} />
            </div>
          </article>
        );
      case "contact": {
        const ok = form("contact");
        const bad = form("contact-invalid");
        const reply = cf7 && cf7.url === page.url ? cf7 : null;
        return (
          <section className="site-section site-narrow site-contact">
            <h1>Napisz do nas</h1>
            <p className="site-lead">Świece na wesele, prezent dla firmy, pytanie o zapach? Odpiszemy w ciągu jednego dnia roboczego.</p>
            {ok && (
              <form
                id={ok.id || undefined}
                className={ok.classes || undefined}
                action={ok.action || undefined}
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                  setCf7({ url: page.url, ok: true });
                  onSubmit(ok.key);
                }}
              >
                <Fields form={ok} />
                <button type="submit" className="btn btn-primary">
                  {ok.text}
                </button>
                {reply && (
                  <p className={`site-cf7-response${reply.ok ? "" : " site-cf7-response--bad"}`} role="status">
                    {reply.ok ? "Dziękujemy za wiadomość. Odpiszemy wkrótce." : "Jedno lub więcej pól zawiera błąd. Sprawdź pole „E-mail” i spróbuj ponownie."}
                  </p>
                )}
              </form>
            )}
            {bad && (
              <p className="site-cf7-test">
                <button
                  type="button"
                  className="link"
                  onClick={() => {
                    setCf7({ url: page.url, ok: false });
                    onSubmit(bad.key);
                  }}
                >
                  Test: wyślij z pustym polem e-mail
                </button>
              </p>
            )}
          </section>
        );
      }
      case "bio":
        return (
          <section className="site-bio">
            <div className="site-bio__avatar" aria-hidden="true">
              {site.name.slice(0, 1)}
            </div>
            <h1>{site.name}</h1>
            <p className="site-meta">Świece sojowe lane ręcznie w Krakowie</p>
            <div className="site-bio__links">
              {[...els("bio-"), ...els("social-")].map((e) => (
                <Act key={e.key} el={e} on={onClick} />
              ))}
            </div>
          </section>
        );
      case "notFound":
        return (
          <section className="site-section site-narrow site-empty site-404">
            <p className="site-404__code">404</p>
            <h1>Nie znaleziono strony</h1>
            <p className="site-lead">Ten adres nie istnieje albo strona została przeniesiona.</p>
            <Act el={get("back-home")} on={onClick} />
          </section>
        );
    }
  }

  const socials = page.view.kind === "bio" ? [] : els("social-");
  const hasConsent = Boolean(get("consent-all") || get("consent-analytics") || get("consent-reject"));

  return (
    <div ref={rootRef} className={`gtm-site gtm-site--${site.id}`} onScroll={handleScroll} data-page={page.view.kind}>
      <div className="site-topbar">{copy.topbar}</div>
      <header className="site-header">
        <div className="site-header__inner">
          <Act el={get("nav-logo")} on={onClick} icon={<LogoMark />} />
          <nav className="site-nav" aria-label="Główna nawigacja">
            <Act el={get("nav-list")} on={onClick} />
            <Act el={get("nav-cart")} on={onClick} icon={<CartIcon />} />
            {cartCount > 0 && <span className="site-cart-dot" aria-hidden="true" />}
          </nav>
        </div>
      </header>

      <main className="site-main">{body()}</main>

      <footer className="site-footer">
        <div className="site-footer__inner">
          <div>
            <strong className="site-footer__brand">{site.name}</strong>
            <p>{copy.footerAbout}</p>
          </div>
          {socials.length > 0 && (
            <div className="site-footer__social">
              <span className="site-footer__label">Znajdziesz nas tu</span>
              {socials.map((e) => (
                <Act key={e.key} el={e} on={onClick} />
              ))}
            </div>
          )}
        </div>
        <p className="site-footer__legal">
          © 2026 {site.name} · {site.domain} · Regulamin · Polityka prywatności
        </p>
      </footer>

      {hasConsent && (
        <div className="site-consent" role="dialog" aria-label="Zgoda na pliki cookie">
          <p>
            <strong>Używamy plików cookie.</strong> Niezbędne pliki są zawsze włączone. Za Twoją zgodą użyjemy też plików <b>analitycznych</b> (statystyki odwiedzin)
            i <b>reklamowych</b> (mierzenie i dopasowanie reklam).
          </p>
          <div className="site-consent__buttons">
            <Act el={get("consent-reject")} on={onClick} />
            <Act el={get("consent-analytics")} on={onClick} />
            <Act el={get("consent-all")} on={onClick} />
          </div>
        </div>
      )}
    </div>
  );
}
