/** Kroki zadań, instalacja kontenera na stronie, postęp i ocena w innych językach. */
import { describe, expect, it } from "vitest";
import { installStatus, runJourney } from "./engine";
import { gradeDoc, localizeGrade, progressOf } from "./grade";
import { allGtm, gtmScenario } from "./scenarios/registry";

const HEAD = (id: string) =>
  `<script>(function(w,d,s,l,i){w[l]=w[l]||[];j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;})(window,document,'script','dataLayer','${id}');</script>`;
const NOSCRIPT = (id: string) => `<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${id}"></iframe></noscript>`;

describe("instalacja kontenera (kod strony)", () => {
  it("installStatus: kod w head i noscript po body", () => {
    const id = "GTM-ABC1234";
    expect(installStatus(`<html><head></head><body></body></html>`, id)).toEqual({ head: false, body: false });
    expect(installStatus(`<html><head>${HEAD(id)}</head><body>${NOSCRIPT(id)}</body></html>`, id)).toEqual({ head: true, body: true });
    // Kod w body zamiast w head nie liczy się jako instalacja w head.
    expect(installStatus(`<html><head></head><body>${HEAD(id)}</body></html>`, id).head).toBe(false);
    // Zakomentowany kod, identyfikator w <title> albo dłuższy identyfikator się nie liczą.
    expect(installStatus(`<html><head><!-- ${HEAD(id)} --></head><body><!-- ${NOSCRIPT(id)} --></body></html>`, id)).toEqual({ head: false, body: false });
    expect(installStatus(`<html><head><title>googletagmanager.com/gtm.js ${id}</title><script src="/a.js"></script></head></html>`, id).head).toBe(false);
    expect(installStatus(`<html><head>${HEAD(id + "X")}</head><body>${NOSCRIPT(id + "X")}</body></html>`, id)).toEqual({ head: false, body: false });
    // Kod wklejony do środka komentarza-zaślepki działa jak w przeglądarce (własny komentarz snippetu zamyka zaślepkę).
    expect(installStatus(`<html><head><!-- Tu wklej <!-- Google Tag Manager -->\n${HEAD(id)}\n<!-- End Google Tag Manager --> --></head></html>`, id).head).toBe(true);
    // Inny identyfikator kontenera.
    expect(installStatus(`<html><head>${HEAD("GTM-ZZZ9999")}</head><body></body></html>`, id).head).toBe(false);
  });

  it("bez kodu kontenera tagi nic nie wysyłają (serwer sklepu, czyli CAPI, działa dalej)", () => {
    const s = gtmScenario("gtm-meta-szprycha")!;
    const j = s.journeys[0];
    const off = runJourney(s.reference.container, s.site, j.steps, j.init, { installed: false });
    expect(off.hits.filter((h) => !h.server)).toEqual([]);
    const on = runJourney(s.reference.container, s.site, j.steps, j.init, { installed: true });
    expect(on.hits.filter((h) => !h.server).length).toBeGreaterThan(0);
  });

  it("piksel Meta: wzorzec bez wklejonego kodu traci punkty za instalację i całą resztę", () => {
    const s = gtmScenario("gtm-meta-szprycha")!;
    expect(s.install).toBe(true);
    expect(gradeDoc(s, s.reference).pct).toBe(100);
    const noCode = { ...s.reference, site: s.start.site };
    expect(gradeDoc(s, noCode).pct).toBeLessThan(15);
    expect(gradeDoc(s, s.start).items.find((i) => i.id === "install")?.ok).toBe(false);
  });
});

describe("kroki zadań", () => {
  for (const s of allGtm()) {
    it(`${s.id}: kroki wskazują istniejące sprawdzenia i pokrywają wszystkie punkty`, () => {
      expect(s.steps.length).toBeGreaterThanOrEqual(4);
      const ids = new Set(s.checks.map((c) => c.id));
      const used = s.steps.flatMap((st) => st.checks);
      expect(used.filter((id) => !ids.has(id))).toEqual([]);
      expect([...ids].filter((id) => !used.includes(id))).toEqual([]);
      for (const st of s.steps) {
        expect(st.title.length).toBeGreaterThan(3);
        expect(st.detail.length).toBeGreaterThan(0);
        expect(st.hint.length).toBeGreaterThan(10);
      }
    });

    it(`${s.id}: postęp — wzorzec ma wszystkie kroki zrobione, start nie`, () => {
      const ref = progressOf(s, s.reference);
      expect(ref.every((p) => p.done !== false)).toBe(true);
      const start = progressOf(s, s.start);
      expect(start.some((p) => p.done === false)).toBe(true);
      for (const p of start) if (p.done === false) expect(p.tip).toBeTruthy();
    });
  }
});

describe("ocena w innych językach", () => {
  for (const lang of ["uk", "ru"] as const) {
    it(`${lang}: te same punkty, te same identyfikatory sprawdzeń`, () => {
      for (const pl of allGtm()) {
        const other = gtmScenario(pl.id, lang)!;
        expect(other.checks.map((c) => [c.id, c.points])).toEqual(pl.checks.map((c) => [c.id, c.points]));
        expect(other.steps.map((st) => st.checks)).toEqual(pl.steps.map((st) => st.checks));
        for (const doc of [pl.start, pl.reference]) expect(gradeDoc(other, doc).pct).toBe(gradeDoc(pl, doc).pct);
      }
    });
  }

  it("localizeGrade podmienia teksty po id, punkty zostają", () => {
    const pl = gtmScenario("gtm-meta-szprycha")!;
    const fake = { ...pl, checks: pl.checks.map((c) => ({ ...c, label: `X ${c.label}`, why: "W", fix: "F" })) };
    const g = gradeDoc(pl, pl.start);
    const l = localizeGrade(g, fake);
    expect(l.pct).toBe(g.pct);
    expect(l.items.map((i) => i.earned)).toEqual(g.items.map((i) => i.earned));
    for (const i of l.items.filter((i) => pl.checks.some((c) => c.id === i.id))) {
      expect(i.label.startsWith("X ")).toBe(true);
      expect(i.fix).toBe(i.ok ? undefined : "F");
    }
  });
});
