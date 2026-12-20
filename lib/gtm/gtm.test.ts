import { describe, expect, it } from "vitest";
import { compare, cssMatch, getPath, merge, runJourney, startSession, step, validateContainer } from "./engine";
import { gradeDoc } from "./grade";
import { channelGroup, buildUtmUrl, sessionSource } from "./checks";
import { allGtm, gtmScenario } from "./scenarios/registry";
import { clone, cond, container, rows, tag, trig, v } from "./scenarios/build";
import type { Container } from "./model";

const P = "1847263950183746";

function shopContainer(extra: (c: Container) => void = () => {}): Container {
  const c = container("GTM-TEST", "test", {
    variables: [v.dlv("v1", "value", "ecommerce.value")],
    triggers: [trig.allPages("t1"), trig.custom("t2", "purchase", "purchase")],
    tags: [tag("g1", "PV", "metaPixel", { pixelId: P, eventName: "PageView" }, ["t1"], { consent: ["ad_storage"] })],
  });
  extra(c);
  return c;
}

const BUY = [
  { kind: "visit" as const, url: "https://szprycha.pl/" },
  { kind: "click" as const, key: "consent-all" },
  { kind: "click" as const, key: "home-product-kask-lekki-mips" },
  { kind: "click" as const, key: "add-to-cart" },
  { kind: "click" as const, key: "go-cart" },
  { kind: "click" as const, key: "checkout" },
  { kind: "submit" as const, key: "checkout" },
];

describe("silnik GTM", () => {
  it("łączy model danych jak GTM: obiekty i tablice rekurencyjnie (tablice po indeksach), null nadpisuje, klucze z kropką zagnieżdża", () => {
    const m = merge(merge({ a: { x: 1, y: [1, 2] } }, { a: { y: [3] } }), { b: 1 });
    expect(m).toEqual({ a: { x: 1, y: [3, 2] }, b: 1 });
    expect(merge({ items: [{ id: "a", name: "x" }, { id: "b" }] }, { items: [{ id: "c" }] })).toEqual({ items: [{ id: "c", name: "x" }, { id: "b" }] });
    expect(merge({}, { "gtm.scrollThreshold": 50, event: "gtm.scrollDepth" })).toEqual({ gtm: { scrollThreshold: 50 }, event: "gtm.scrollDepth" });
    expect(merge(m, { a: null }).a).toBeNull();
    expect(getPath({ e: { items: [{ id: "k" }] } }, "e.items.0.id")).toBe("k");
  });

  it("operatory warunków", () => {
    const c = (op: Parameters<typeof compare>[0]["op"], value: string, actual: string) => compare({ variable: "X", op, value }, actual);
    expect(c("equals", "/a", "/a")).toBe(true);
    expect(c("contains", "sklep", "/sklep/x")).toBe(true);
    expect(c("notContains", "sklep", "/sklep/x")).toBe(false);
    expect(c("regex", "insta|tiktok", "https://www.tiktok.com/@x")).toBe(true);
    expect(c("regexI", "INSTA", "instagram")).toBe(true);
    expect(c("regex", "INSTA", "instagram")).toBe(false);
    expect(c("gt", "100", "149")).toBe(true);
    expect(c("startsWith", "/sklep", "/blog")).toBe(false);
    expect(c("regex", "([", "x")).toBe(false);
  });

  it("selektor CSS", () => {
    const el = { tag: "button", id: "add-to-cart", classes: "btn btn-primary add-to-cart", href: "", target: "", text: "Dodaj" };
    expect(cssMatch("button#add-to-cart", el)).toBe(true);
    expect(cssMatch(".btn.add-to-cart", el)).toBe(true);
    expect(cssMatch("a.btn", el)).toBe(false);
    expect(cssMatch("div .add-to-cart, a", el)).toBe(true);
  });

  it("zdarzenia strony w kolejności i warstwa danych z zakupem", () => {
    const run = runJourney(shopContainer(), "szprycha", BUY);
    const names = run.events.map((e) => e.event);
    expect(names.slice(1, 4)).toEqual(["gtm.init_consent", "gtm.init", "gtm.js"]);
    expect(names).toContain("add_to_cart");
    expect(names).toContain("purchase");
    const p = run.events.find((e) => e.event === "purchase")!;
    expect(getPath(p.model, "ecommerce.value")).toBe(249);
  });

  it("tag z wymogiem zgody nie uruchamia się przed zgodą ani po odmowie", () => {
    const run = runJourney(shopContainer(), "szprycha", BUY);
    const first = run.hits.filter((h) => h.pageIndex === 0);
    expect(first).toHaveLength(0);
    expect(run.hits.length).toBeGreaterThan(0);
    const rej = runJourney(shopContainer(), "szprycha", [{ kind: "visit", url: "https://szprycha.pl/" }, { kind: "click", key: "consent-reject" }, { kind: "click", key: "nav-list" }]);
    expect(rej.hits).toHaveLength(0);
    expect(rej.events.some((e) => e.notFired.some((n) => n.reason === "consent"))).toBe(true);
  });

  it("Raz na stronę, wyjątki i wstrzymanie", () => {
    const c = shopContainer((c) => {
      c.triggers.push(trig.clickAll("t3", "klik"), trig.clickAll("t4", "klik ulubione", [cond("Click Classes", "contains", "wishlist")]));
      c.builtIns.push("Click Classes");
      c.tags.push(tag("g2", "klik raz", "metaPixel", { pixelId: P, eventName: "Lead" }, ["t3"], { firingOption: "oncePerLoad", blocking: ["t4"], consent: "none" }));
      c.tags.push(tag("g3", "wstrzymany", "metaPixel", { pixelId: P, eventName: "Contact" }, ["t1"], { paused: true }));
    });
    const run = runJourney(c, "szprycha", [
      { kind: "visit", url: "https://szprycha.pl/produkt/kask-lekki-mips" },
      { kind: "click", key: "wishlist" },
      { kind: "click", key: "add-to-cart" },
      { kind: "click", key: "add-to-cart" },
    ]);
    expect(run.hits.filter((h) => h.event === "Lead")).toHaveLength(1);
    expect(run.hits.filter((h) => h.event === "Contact")).toHaveLength(0);
  });

  it("grupa reguł, przewijanie i zmienna URL ze źródłem {{Click URL}}", () => {
    const c = container("GTM-T", "t", {
      builtIns: ["Click URL"],
      variables: [v.url("v1", "host", "host", undefined, "{{Click URL}}"), v.url("v2", "src", "query", "utm_source")],
      triggers: [trig.scroll("t1", "scroll", [50, 90]), trig.clickLinks("t2", "linki"), { id: "t3", name: "grupa", type: "group", fireOn: "all", conditions: [], groupIds: ["t1", "t2"] }],
      tags: [
        tag("g1", "scroll", "ga4Event", { measurementId: "G-ABCD1234", eventName: "scroll", eventParams: rows(["percent", "{{Scroll Depth Threshold}}"]) }, ["t1"]),
        tag("g2", "link", "ga4Event", { measurementId: "G-ABCD1234", eventName: "out", eventParams: rows(["host", "{{host}}"], ["src", "{{src}}"]) }, ["t2"]),
        tag("g3", "grupa", "ga4Event", { measurementId: "G-ABCD1234", eventName: "engaged" }, ["t3"]),
      ],
    });
    c.builtIns.push("Scroll Depth Threshold");
    const run = runJourney(c, "lumi", [
      { kind: "visit", url: "https://lumiswiece.pl/blog/jak-palic-swiece?utm_source=ig" },
      { kind: "scroll", percent: 60 },
      { kind: "scroll", percent: 100 },
      { kind: "click", key: "article-instagram" },
      { kind: "click", key: "social-tiktok" },
    ]);
    expect(run.hits.filter((h) => h.event === "scroll").map((h) => h.params.percent)).toEqual([50, 90]);
    expect(run.hits.find((h) => h.event === "out")?.params).toMatchObject({ host: "www.instagram.com", src: "ig" });
    expect(run.hits.filter((h) => h.event === "engaged")).toHaveLength(1);
  });

  it("nieznana zmienna to błąd w przebiegu i w walidacji", () => {
    const c = shopContainer((c) => c.tags.push(tag("g2", "zły", "metaPixel", { pixelId: P, eventName: "Purchase", objectProps: rows(["value", "{{Brak}}"]) }, ["t2"], { consent: "none" })));
    expect(validateContainer(c).some((i) => i.message.includes("{{Brak}}"))).toBe(true);
    const run = runJourney(c, "szprycha", BUY);
    expect(run.errors.some((e) => e.message.includes("{{Brak}}"))).toBe(true);
  });

  it("sesja podglądu krok po kroku nie zmienia poprzedniego stanu", () => {
    const s0 = startSession(shopContainer(), "szprycha");
    const s1 = step(s0, { kind: "visit", url: "https://szprycha.pl/" });
    const s2 = step(s1, { kind: "click", key: "consent-all" });
    expect(s0.events).toHaveLength(0);
    expect(s1.events.length).toBeLessThan(s2.events.length);
    expect(s2.state.consent).toBe("all");
  });
});

describe("UTM i kanały", () => {
  it("kanały GA4", () => {
    expect(channelGroup("instagram", "social")).toBe("Organic Social");
    expect(channelGroup("tiktok", "paid_social")).toBe("Paid Social");
    expect(channelGroup("tiktok", "cpc")).toBe("Paid Social");
    expect(channelGroup("newsletter", "email")).toBe("Email");
    expect(channelGroup("google", "cpc")).toBe("Paid Search");
    expect(channelGroup("", "")).toBe("Direct");
    expect(channelGroup("ig", "bio")).toBe("Organic Social");
    expect(channelGroup("lumi", "post")).toBe("Unassigned");
  });
  it("budowanie linku i źródło sesji", () => {
    const url = buildUtmUrl({ id: "x", url: "lumiswiece.pl/sklep", source: "tiktok", medium: "paid_social", campaign: "swieta_2026", content: "", term: "" });
    expect(url).toBe("https://lumiswiece.pl/sklep?utm_source=tiktok&utm_medium=paid_social&utm_campaign=swieta_2026");
    expect(sessionSource(url, "")).toMatchObject({ source: "tiktok", medium: "paid_social" });
    expect(sessionSource("https://szprycha.pl/?gclid=1", "")).toMatchObject({ source: "google", medium: "cpc" });
  });
});

describe("scenariusze GTM", () => {
  for (const s of allGtm()) {
    describe(s.id, () => {
      it("wzorzec bez błędów walidacji i z wynikiem ≥ 90%", () => {
        expect(validateContainer(s.reference.container).filter((i) => i.level === "error")).toEqual([]);
        const g = gradeDoc(s, s.reference);
        expect(g.items.filter((i) => !i.ok).map((i) => `${i.label}: ${i.earned}/${i.max}`)).toEqual([]);
        expect(g.pct).toBeGreaterThanOrEqual(90);
      });
      it("start ma niski wynik", () => {
        expect(gradeDoc(s, s.start).pct).toBeLessThan(40);
      });
    });
  }

  it("fix: każdy z pięciu błędów wykrywany osobno", () => {
    for (const id of ["gtm-meta-fix-szprycha", "gtm-ga4-fix-lumi"]) {
      const s = gtmScenario(id)!;
      const start = gradeDoc(s, s.start);
      const failing = start.items.filter((i) => i.label.startsWith("Błąd") && !i.ok);
      expect(failing.length, id).toBe(5);
    }
  });

  it("wartość zakupu wpisana na sztywno nie przechodzi", () => {
    const s = gtmScenario("gtm-meta-szprycha")!;
    const d = clone(s.reference);
    const p = d.container.tags.find((t) => t.name === "Meta - Purchase")!;
    p.params.objectProps = rows(["value", "4299"], ["currency", "PLN"]);
    const g = gradeDoc(s, d);
    expect(g.items.find((i) => i.id === "meta-purchase-value")!.ok).toBe(false);
  });

  it("Purchase na regule Wyświetlenie strony /dziekujemy traci wartość (ecommerce jeszcze nie ma)", () => {
    const s = gtmScenario("gtm-meta-szprycha")!;
    const d = clone(s.reference);
    d.container.triggers.push(trig.pages("t9", "dzięki", [cond("Page Path", "equals", "/dziekujemy")]));
    d.container.tags.find((t) => t.name === "Meta - Purchase")!.firing = ["t9"];
    const g = gradeDoc(s, d);
    expect(g.items.find((i) => i.id === "meta-purchase-value")!.ok).toBe(false);
    expect(g.items.find((i) => i.id === "meta-purchase-once")!.ok).toBe(true);
  });

  it("AddToCart na kliknięciu przycisku (Click ID) też jest dobry", () => {
    const s = gtmScenario("gtm-meta-szprycha")!;
    const d = clone(s.reference);
    d.container.builtIns.push("Click ID");
    d.container.triggers.push(trig.clickAll("t9", "klik koszyk", [cond("Click ID", "equals", "add-to-cart")]));
    d.container.tags.find((t) => t.name === "Meta - AddToCart")!.firing = ["t9"];
    expect(gradeDoc(s, d).items.find((i) => i.id === "meta-addtocart")!.ok).toBe(true);
  });
});

describe("schemat obszaru roboczego", () => {
  it("start i wzorzec każdego scenariusza przechodzą schemat autozapisu", async () => {
    const { parseDoc } = await import("./schema");
    for (const s of allGtm()) {
      expect(parseDoc(s.start), s.id).not.toBeNull();
      expect(parseDoc(s.reference), s.id).not.toBeNull();
    }
    expect(parseDoc({ container: { tags: "x" } })).toBeNull();
  });
});

describe("reguły wbudowane", () => {
  it("tag na wbudowanej regule „Wszystkie strony” działa bez własnej reguły", () => {
    const c = container("GTM-T", "t", { tags: [tag("g1", "PV", "metaPixel", { pixelId: P, eventName: "PageView" }, ["_all_pages"], { consent: "none" })] });
    expect(validateContainer(c).filter((i) => i.level === "error")).toEqual([]);
    const run = runJourney(c, "szprycha", [{ kind: "visit", url: "https://szprycha.pl/" }, { kind: "click", key: "nav-list" }]);
    expect(run.hits.filter((h) => h.event === "PageView")).toHaveLength(2);
  });
});

describe("poprawki z audytu", () => {
  it("odrzuca niebezpieczne i błędne wyrażenia regularne, a walidacja je zgłasza", async () => {
    const { safeRegex } = await import("./engine");
    expect(safeRegex("(a+)+$", "")).toBeNull();
    expect(safeRegex("(.*)*x", "")).toBeNull();
    expect(safeRegex("([", "")).toBeNull();
    expect(safeRegex("instagram\\.com|tiktok\\.com", "")).not.toBeNull();
    expect(safeRegex("^(.*cp.*|ppc)$", "")).not.toBeNull();
    const c = shopContainer((c) => c.triggers.push(trig.pages("t9", "zła", [cond("Page URL", "regex", "(a+)+$")])));
    expect(validateContainer(c).some((i) => i.message.includes("wyrażeniem regularnym"))).toBe(true);
  });

  it("długie wartości zmiennych są obcinane (brak rozdmuchania pamięci)", () => {
    const big = "x".repeat(1000);
    const c = container("GTM-T", "t", {
      variables: [v.constant("v1", "A", big), v.lookup("v2", "B", "{{Page Path}}", [], "{{A}}{{A}}{{A}}{{A}}{{A}}"), v.lookup("v3", "C", "{{Page Path}}", [], "{{B}}{{B}}{{B}}{{B}}")],
      tags: [tag("g1", "x", "metaPixel", { pixelId: P, eventName: "PageView", objectProps: rows(["c", "{{C}}"]) }, ["_all_pages"], { consent: "none" })],
    });
    const run = runJourney(c, "szprycha", [{ kind: "visit", url: "https://szprycha.pl/" }]);
    expect(String(run.hits[0].params.c).length).toBeLessThanOrEqual(2000);
  });

  it("tag łączący konwersje nie zapisuje gclid bez zgody ad_storage", () => {
    const c = container("GTM-T", "t", {
      triggers: [trig.custom("t1", "purchase", "purchase")],
      tags: [
        tag("g1", "linker", "conversionLinker", {}, ["_all_pages"]),
        tag("g2", "ads", "adsConversion", { conversionId: "1083746529", conversionLabel: "abc" }, ["t1"]),
      ],
    });
    const steps = [
      { kind: "visit" as const, url: "https://szprycha.pl/produkt/kask-lekki-mips?gclid=X" },
      { kind: "click" as const, key: "consent-reject" },
      { kind: "click" as const, key: "add-to-cart" },
      { kind: "click" as const, key: "go-cart" },
      { kind: "click" as const, key: "checkout" },
      { kind: "submit" as const, key: "checkout" },
    ];
    expect(runJourney(c, "szprycha", steps).hits.find((h) => h.platform === "ads")?.params.gclid_cookie).toBe(false);
    const ok = runJourney(c, "szprycha", steps.map((x) => (x.kind === "click" && x.key === "consent-reject" ? { ...x, key: "consent-all" } : x)));
    expect(ok.hits.find((h) => h.platform === "ads")?.params.gclid_cookie).toBe(true);
  });

  it("zmienne kliknięcia trzymają ostatni element (custom event add_to_cart z warunkiem Click ID)", () => {
    const c = container("GTM-T", "t", {
      builtIns: ["Click ID"],
      triggers: [trig.custom("t1", "atc", "add_to_cart", [cond("Click ID", "equals", "add-to-cart")])],
      tags: [tag("g1", "x", "metaPixel", { pixelId: P, eventName: "AddToCart" }, ["t1"], { consent: "none" })],
    });
    const run = runJourney(c, "szprycha", [{ kind: "visit", url: "https://szprycha.pl/produkt/kask-lekki-mips" }, { kind: "click", key: "add-to-cart" }]);
    expect(run.hits.filter((h) => h.event === "AddToCart")).toHaveLength(1);
  });

  it("selektor CSS działa tylko na Click Element, nie na Click Classes", () => {
    const el = { tag: "button", id: "x", classes: "btn add-to-cart", href: "", target: "", text: "" };
    expect(compare({ variable: "Click Classes", op: "css", value: ".add-to-cart" }, "btn add-to-cart")).toBe(false);
    expect(cssMatch(".add-to-cart", el)).toBe(true);
  });
});

describe("poprawki scenariuszy z audytu", () => {
  it("social_click na „Kliknięcie – wszystkie elementy” z warunkiem Click URL jest dobry", () => {
    const s = gtmScenario("gtm-ga4-lumi")!;
    const d = clone(s.reference);
    d.container.triggers.push(trig.clickAll("t9", "klik social", [cond("Click URL", "regex", "instagram|tiktok|pinterest")]));
    d.container.tags.find((t) => t.name === "GA4 - social_click")!.firing = ["t9"];
    const g = gradeDoc(s, d);
    expect(g.items.filter((i) => !i.ok).map((i) => i.id)).toEqual([]);
  });

  it("generate_lead na wszystkich formularzach traci punkty (zamówienie to też formularz)", () => {
    const s = gtmScenario("gtm-ga4-lumi")!;
    const d = clone(s.reference);
    d.container.triggers.find((t) => t.name === "Formularz - newsletter")!.fireOn = "all";
    expect(gradeDoc(s, d).items.find((i) => i.id === "ga-lead")!.ok).toBe(false);
  });

  it("UTM wpisane od razu w adres i ukośnik na końcu są akceptowane", () => {
    const s = gtmScenario("gtm-utm-lumi")!;
    const d = clone(s.reference);
    const ig = d.utm.find((l) => l.id === "ig-bio")!;
    Object.assign(ig, { url: "https://lumiswiece.pl/link-w-bio/?utm_source=instagram&utm_medium=social&utm_campaign=bio", source: "", medium: "", campaign: "" });
    expect(gradeDoc(s, d).pct).toBe(100);
  });

  it("kanały GA4 w kolejności reguł GA4", () => {
    expect(channelGroup("facebook", "email")).toBe("Organic Social");
    expect(channelGroup("email", "cpc")).toBe("Paid Other");
    expect(channelGroup("tiktok.com", "paid_social")).toBe("Paid Social");
    expect(channelGroup("instagram.com", "referral")).toBe("Organic Social");
    expect(channelGroup("yahoo", "cpc")).toBe("Paid Search");
    expect(channelGroup("tiktok", "social_paid")).toBe("Organic Social");
    expect(channelGroup("tiktok", "tiktok_ads")).toBe("Organic Social");
  });

  it("InitiateCheckout bez wartości traci część punktów", () => {
    const s = gtmScenario("gtm-meta-szprycha")!;
    const d = clone(s.reference);
    d.container.tags.find((t) => t.name === "Meta - InitiateCheckout")!.params.objectProps = [];
    expect(gradeDoc(s, d).items.find((i) => i.id === "meta-checkout")!.ok).toBe(false);
  });
});

describe("Lumi: formularz kontaktowy i Clarity", () => {
  const item = (id: string, d: ReturnType<typeof clone<Parameters<typeof gradeDoc>[1]>>, check: string) => gradeDoc(gtmScenario(id)!, d).items.find((i) => i.id === check)!;

  it("formularz w tle: Przesłanie formularza (także z warunkiem Form ID) liczy błędne próby, wpcf7mailsent nie", () => {
    const s = gtmScenario("gtm-contact-lumi")!;
    const d = clone(s.reference);
    d.container.triggers.push(trig.form("t-f2", "CF7", [cond("Form ID", "equals", "wpcf7-f42-o1")]));
    d.container.builtIns.push("Form ID");
    d.container.tags.find((t) => t.id === "g-lead")!.firing = ["t-f2"];
    expect(item(s.id, d, "contact-invalid").ok).toBe(false);
    expect(item(s.id, d, "contact-lead").ok).toBe(false);
    const sub = clone(s.reference);
    sub.container.triggers.find((t) => t.id === "t-sent")!.eventName = "wpcf7submit";
    expect(item(s.id, sub, "contact-invalid").ok).toBe(false);
  });

  it("strona kontaktu: błędna próba wypycha wpcf7invalid, poprawna wpcf7mailsent; obie to gtm.formSubmit", () => {
    const s = gtmScenario("gtm-contact-lumi")!;
    const r = runJourney(s.reference.container, "lumi", [{ kind: "visit", url: "https://lumiswiece.pl/kontakt" }, { kind: "submit", key: "contact-invalid" }, { kind: "submit", key: "contact" }]);
    const names = r.events.map((e) => e.event);
    expect(names.filter((n) => n === "gtm.formSubmit")).toHaveLength(2);
    expect(names).toContain("wpcf7invalid");
    expect(names.filter((n) => n === "wpcf7mailsent")).toHaveLength(1);
  });

  it("Clarity: bez reguły zgody nie ma pierwszej strony, bez wymogu zgody wczytuje się po odmowie", () => {
    const s = gtmScenario("gtm-clarity-lumi")!;
    const noCe = clone(s.reference);
    noCe.container.tags.find((t) => t.id === "g-cl")!.firing = ["t1"];
    expect(item(s.id, noCe, "clarity-after-consent").ok).toBe(false);
    expect(item(s.id, noCe, "clarity-every-page").ok).toBe(true);
    const noReq = clone(s.reference);
    noReq.container.tags.find((t) => t.id === "g-cl")!.consent = { mode: "notSet", types: [] };
    expect(item(s.id, noReq, "clarity-before-consent").ok).toBe(false);
  });
});
