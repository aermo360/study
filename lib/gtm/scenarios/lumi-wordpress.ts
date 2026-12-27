/**
 * Zadania Lumi do bloku „Na żywej stronie” (deck analityka-marketingowa): formularz kontaktowy jak w WordPressie
 * (Contact Form 7 wysyła w tle, reguła „Przesłanie formularza” łapie też błędne próby) i Microsoft Clarity tylko po zgodzie.
 */
import { browserHits, pages, share } from "../checks";
import { gtx, type Lang, type Vars } from "../i18n";
import type { Hit, Run } from "../model";
import type { GtmCheck, GtmScenario, GtmStep, Journey } from "../scenario-types";
import { cond, doc, rows, tag, trig, v } from "./build";
import { baseContainer, CLIENT, HOME, idCheck, pageViewCheck, J_BUY1, LU } from "./lumi";

type T = (pl: string, vars?: Vars) => string;
const tr = (lang: Lang): T => (pl, vars) => gtx(lang, pl, vars);

export const CLARITY_ID = "lumi3k7q2x";
const SLIDE = (n: number) => ({ deck: "analityka-marketingowa", slide: n });
const CONTACT = `${HOME}kontakt`;

/* ------------------------------------------------------------------ formularz kontaktowy */

export const J_CONTACT_RETRY: Journey = {
  id: "kontakt-poprawka",
  label: "Kontakt: pusty e-mail, potem poprawne wysłanie",
  steps: [
    { kind: "visit", url: CONTACT },
    { kind: "click", key: "consent-all" },
    { kind: "submit", key: "contact-invalid" },
    { kind: "submit", key: "contact" },
  ],
};

export const J_CONTACT_HOME: Journey = {
  id: "kontakt-z-glownej",
  label: "Strona główna: newsletter, potem kontakt (dwa błędy, jedno wysłanie)",
  steps: [
    { kind: "visit", url: HOME },
    { kind: "click", key: "consent-analytics" },
    { kind: "submit", key: "newsletter" },
    { kind: "click", key: "home-contact" },
    { kind: "submit", key: "contact-invalid" },
    { kind: "submit", key: "contact-invalid" },
    { kind: "submit", key: "contact" },
  ],
};

export const J_CONTACT_GIVEUP: Journey = {
  id: "kontakt-rezygnacja",
  label: "Kontakt: pusty e-mail i rezygnacja",
  steps: [
    { kind: "visit", url: CONTACT },
    { kind: "click", key: "consent-all" },
    { kind: "submit", key: "contact-invalid" },
  ],
};

const leads = (r: Run) => browserHits(r, "ga4", "generate_lead");
/** Tag generate_lead w ogóle działa: brak leadów „przy błędzie” nie jest zasługą, gdy leadów nie ma nigdzie. */
const works = (runs: Record<string, Run>) => ["kontakt-poprawka", "kontakt-z-glownej"].some((id) => leads(runs[id]).length > 0);
const sent = (r: Run) => r.events.filter((e) => e.event === "wpcf7mailsent").length;

function contactChecks(lang: Lang): GtmCheck[] {
  const t = tr(lang);
  const ok = ["kontakt-poprawka", "kontakt-z-glownej"];
  return [
    {
      id: "contact-lead",
      label: t("generate_lead raz po udanym wysłaniu formularza kontaktowego"),
      points: 40,
      why: t("Lumi liczy zapytania z formularza jak potencjalnych klientów. Każde udane wysłanie to dokładnie jeden lead w GA4."),
      fix: t("Tag zdarzenia GA4 generate_lead na regule Zdarzenie niestandardowe wpcf7mailsent: to zdarzenie formularz wysyła tylko po udanym wysłaniu."),
      slide: SLIDE(88),
      test: (runs) => share(ok.map((id) => leads(runs[id]).length === sent(runs[id]) && sent(runs[id]) > 0)),
    },
    {
      id: "contact-invalid",
      label: t("Brak generate_lead przy błędzie walidacji"),
      points: 25,
      why: t("Contact Form 7 wysyła formularz w tle. Reguła „Przesłanie formularza” uruchamia się przy każdej próbie, także z pustym e-mailem, więc GA4 pokazuje więcej leadów niż maili w skrzynce."),
      fix: t("Nie używaj reguły „Przesłanie formularza” ani zdarzeń wpcf7submit i wpcf7invalid. Tylko wpcf7mailsent oznacza wysłaną wiadomość."),
      slide: SLIDE(88),
      test: (runs) => works(runs) && share([leads(runs["kontakt-rezygnacja"]).length === 0, ...ok.map((id) => leads(runs[id]).length <= sent(runs[id]))]),
    },
    {
      id: "contact-other",
      label: t("Newsletter i zamówienie nie są leadem z formularza kontaktowego"),
      points: 10,
      why: t("Zapis do newslettera i zamówienie w sklepie też są formularzami. Liczone jako generate_lead zawyżają zapytania."),
      fix: t("Reguła ma reagować tylko na zdarzenie formularza kontaktowego (wpcf7mailsent), a nie na wszystkie formularze."),
      test: (runs) => {
        if (!works(runs)) return 0;
        const home = runs["kontakt-z-glownej"];
        const homeIdx = pages(home).filter((p) => p.path === "/").map((p) => p.index);
        return share([leads(runs.zakup1).length === 0, leads(home).every((h) => !homeIdx.includes(h.pageIndex))]);
      },
    },
    {
      id: "contact-param",
      label: t("generate_lead z parametrem form_id z warstwy danych"),
      points: 15,
      why: t("Na stronie może być kilka formularzy Contact Form 7. Numer formularza w parametrze pokazuje w GA4, który z nich działa."),
      fix: t("Zmienna warstwy danych formId i parametr form_id = {{DLV - formId}} w tagu generate_lead."),
      test: (runs) => {
        const hs = ok.flatMap((id) => leads(runs[id]));
        return hs.length > 0 && hs.every((h) => String(h.params.form_id ?? "") === "42");
      },
    },
  ];
}

function contactStart(t: T) {
  const c = baseContainer();
  c.builtIns.push("Form ID");
  // Poprzednia agencja: lead na każdym przesłaniu dowolnego formularza.
  c.triggers.push(trig.form("t-form", t("Wszystkie formularze")));
  c.tags.push(tag("g-lead", "GA4 - generate_lead", "ga4Event", { measurementId: "{{GA4 - identyfikator pomiaru}}", eventName: "generate_lead" }, ["t-form"]));
  return c;
}

function contactReference() {
  const c = baseContainer();
  c.variables.push(v.dlv("v-form", "DLV - formId", "formId"));
  c.triggers.push(trig.custom("t-sent", "CE - wpcf7mailsent", "wpcf7mailsent"));
  c.tags.push(tag("g-lead", "GA4 - generate_lead", "ga4Event", { measurementId: "{{GA4 - identyfikator pomiaru}}", eventName: "generate_lead", eventParams: rows(["form_id", "{{DLV - formId}}"]) }, ["t-sent"]));
  return c;
}

function contactSteps(t: T): GtmStep[] {
  return [
    {
      title: t("Zobacz, co robi formularz"),
      detail: [
        t("Podgląd → adres Kontakt. Najpierw „Test: wyślij z pustym polem e-mail”, potem „Wyślij”."),
        t("Po lewej porównaj zdarzenia: „Przesłanie formularza” pojawia się przy obu próbach. Zakładka Warstwa danych pokazuje, co naprawdę się stało."),
      ],
      hint: t("Formularz wysyła się w tle, strona się nie przeładowuje. Szukaj zdarzeń, których nazwa zaczyna się od wpcf7."),
      checks: [],
    },
    {
      title: t("Reguła tylko na udane wysłanie"),
      detail: [
        t("Reguły → Nowa → Zdarzenie niestandardowe, nazwa zdarzenia: ta, która pojawia się tylko po poprawnym wysłaniu."),
        t("W tagu GA4 - generate_lead zamień regułę „Wszystkie formularze” na nową."),
      ],
      hint: t("wpcf7submit pojawia się przy każdej próbie, także z błędem. wpcf7invalid to błąd walidacji. Zostaje jedno."),
      checks: ["contact-lead", "contact-invalid", "contact-other", "ga-id"],
    },
    {
      title: t("Numer formularza w parametrze"),
      detail: [t("Zmienne → Nowa → Zmienna warstwy danych: formId."), t("W tagu generate_lead parametr form_id = ta zmienna.")],
      hint: t("Nazwa zmiennej warstwy danych musi być dokładnie taka jak klucz w warstwie danych, z wielkością liter."),
      checks: ["contact-param"],
    },
    {
      title: t("Podgląd i publikacja"),
      detail: [t("Podgląd: błędna próba nie wysyła nic do GA4, poprawne wysłanie wysyła jedno generate_lead."), t("Tag Google nadal na wszystkich stronach. Prześlij → Opublikuj.")],
      hint: t("Sprawdź też newsletter na stronie głównej: tam generate_lead nie może się pojawić."),
      checks: ["ga-pageview"],
    },
  ];
}

export function contactForm(lang: Lang = "pl"): GtmScenario {
  const t = tr(lang);
  return {
    id: "gtm-contact-lumi",
    course: "asm",
    kind: "brief",
    title: t("Formularz kontaktowy jak w WordPressie: lead tylko po wysłaniu"),
    lead: t("Formularz Contact Form 7 wysyła się w tle. Popraw tag poprzedniej agencji tak, żeby generate_lead liczył tylko wysłane wiadomości."),
    minutes: 20,
    maxPoints: 100,
    ready: true,
    site: "lumi",
    client: CLIENT(t),
    previewUrl: CONTACT,
    brief: {
      paragraphs: [
        t("Lumi przeniosła stronę na WordPressa i dodała formularz kontaktowy Contact Form 7. Formularz wysyła wiadomość w tle, bez przeładowania strony."),
        t("Właścicielka widzi w GA4 dwa razy więcej leadów niż maili w skrzynce. Poprzednia agencja ustawiła generate_lead na regule „Wszystkie formularze”."),
      ],
      plan: [
        { event: "generate_lead", when: t("Formularz kontaktowy wysłany poprawnie (sprawdź w podglądzie, jakie zdarzenie wysyła formularz)"), params: t("form_id: numer formularza z warstwy danych"), where: "GA4" },
      ],
      ids: [
        { label: t("Identyfikator pomiaru GA4"), value: LU.ga4 },
        { label: t("Kontener"), value: LU.container },
      ],
      tips: [
        t("Kliknij „Test: wyślij z pustym polem e-mail” pod formularzem: tak wygląda próba z błędem."),
        t("Strona sklepu jest po polsku: teksty przycisków i linków zostają polskie."),
      ],
    },
    steps: contactSteps(t),
    start: doc(contactStart(t)),
    reference: doc(contactReference()),
    journeys: [J_CONTACT_RETRY, J_CONTACT_HOME, J_CONTACT_GIVEUP, J_BUY1],
    checks: [...contactChecks(lang), idCheck(lang, ["kontakt-poprawka", "kontakt-z-glownej"]), pageViewCheck(lang, ["kontakt-poprawka", "kontakt-z-glownej"], 5, t("page_view nadal raz na każdej stronie"))],
  };
}

/* ------------------------------------------------------------------ Clarity po zgodzie */

export const J_CL_ACCEPT: Journey = {
  id: "clarity-zgoda",
  label: "Strona główna → „Akceptuję wszystkie” → blog → strona główna",
  steps: [
    { kind: "visit", url: HOME },
    { kind: "click", key: "consent-all" },
    { kind: "click", key: "home-blog" },
    { kind: "click", key: "nav-logo" },
  ],
};

export const J_CL_REJECT: Journey = {
  id: "clarity-odmowa",
  label: "Strona główna → „Odrzuć” → blog",
  steps: [
    { kind: "visit", url: HOME },
    { kind: "click", key: "consent-reject" },
    { kind: "click", key: "home-blog" },
  ],
};

export const J_CL_ANALYTICS: Journey = {
  id: "clarity-analityczne",
  label: "Sklep → „Tylko analityczne” → produkt",
  steps: [
    { kind: "visit", url: `${HOME}sklep` },
    { kind: "click", key: "consent-analytics" },
    { kind: "click", key: "list-swieca-las-po-deszczu" },
  ],
};

export const J_CL_RETURNING: Journey = {
  id: "clarity-powrot",
  label: "Powracający użytkownik ze zgodą → strona główna → blog",
  init: { consent: "all" },
  steps: [
    { kind: "visit", url: HOME },
    { kind: "click", key: "home-blog" },
  ],
};

export const J_CL_IGNORE: Journey = {
  id: "clarity-bez-decyzji",
  label: "Strona główna bez klikania w baner → blog",
  steps: [
    { kind: "visit", url: HOME },
    { kind: "click", key: "home-blog" },
  ],
};

const clarityHits = (r: Run) => browserHits(r, "clarity");
/** Stan zgody na analitykę w chwili, gdy tag wysłał trafienie. */
const granted = (r: Run, h: Hit) => r.events[h.eventN - 1]?.consent.analytics_storage === "granted";
/** Wczytania Clarity na kolejnych stronach przebiegu (indeks strony → liczba); ok = tylko wczytania przy udzielonej zgodzie. */
function perPage(r: Run, ok = false): number[] {
  const hs = clarityHits(r).filter((h) => !ok || granted(r, h));
  return pages(r).map((p) => hs.filter((h) => h.pageIndex === p.index).length);
}

function clarityChecks(lang: Lang): GtmCheck[] {
  const t = tr(lang);
  const all = ["clarity-zgoda", "clarity-odmowa", "clarity-analityczne", "clarity-powrot", "clarity-bez-decyzji"];
  return [
    {
      id: "clarity-before-consent",
      label: t("Clarity nie wczytuje się bez zgody na analitykę"),
      points: 25,
      why: t("Prawnik Lumi zdecydował: skrypt Clarity rusza dopiero po zgodzie na pliki analityczne. Odmowa albo brak decyzji oznacza brak Clarity."),
      fix: t("W tagu Clarity: Ustawienia zaawansowane → Ustawienia zgody → Wymagaj dodatkowej zgody na uruchomienie tagu: analytics_storage."),
      slide: SLIDE(95),
      test: (runs) =>
        all.some((id) => clarityHits(runs[id]).length > 0)
          ? share([clarityHits(runs["clarity-odmowa"]).length === 0, clarityHits(runs["clarity-bez-decyzji"]).length === 0, ...all.flatMap((id) => clarityHits(runs[id]).map((h) => granted(runs[id], h)))])
          : 0,
    },
    {
      id: "clarity-after-consent",
      label: t("Clarity rusza od razu po kliknięciu zgody, na tej samej stronie"),
      points: 25,
      why: t("Tag z wymogiem zgody, który był zablokowany przy wczytaniu strony, sam się nie uruchomi po zgodzie. Bez tego Lumi traci nagranie pierwszej strony każdej nowej osoby."),
      fix: t("Dodaj do tagu drugą regułę: Zdarzenie niestandardowe consent_update z warunkiem zgoda na analitykę = granted (zmienna warstwy danych consent_analytics)."),
      slide: SLIDE(95),
      test: (runs) => share(["clarity-zgoda", "clarity-analityczne"].map((id) => perPage(runs[id], true)[0] === 1)),
    },
    {
      id: "clarity-every-page",
      label: t("Clarity na każdej kolejnej stronie, gdy zgoda już jest"),
      points: 25,
      why: t("Nagranie i mapy cieplne obejmują każdą stronę, którą użytkownik odwiedził po zgodzie: blog, sklep, produkt."),
      fix: t("Tag Microsoft Clarity - Official na regule „Wszystkie strony” (razem z wymogiem zgody analytics_storage)."),
      test: (runs) => share([...perPage(runs["clarity-zgoda"], true).slice(1), ...perPage(runs["clarity-analityczne"], true).slice(1), ...perPage(runs["clarity-powrot"], true)].map((n) => n === 1)),
    },
    {
      id: "clarity-once",
      label: t("Clarity najwyżej raz na stronę"),
      points: 15,
      why: t("Drugie wczytanie skryptu na tej samej stronie dubluje dane w nagraniach i mapach cieplnych."),
      fix: t("Ustawienia zaawansowane → Opcje uruchamiania tagu: Raz na stronę. Wtedy reguła zgody i „Wszystkie strony” nie uruchomią go dwa razy."),
      // Przy dwóch regułach (wszystkie strony + zgoda) ta sama strona może wczytać skrypt dwa razy; ustawienie „Raz na stronę” to zabezpieczenie na stałe.
      test: (runs, d) => {
        const tags = d.container.tags.filter((x) => x.type === "clarity" && !x.paused);
        if (!tags.length || !all.some((id) => clarityHits(runs[id]).length > 0)) return 0;
        const noDoubles = share(all.flatMap((id) => perPage(runs[id]).map((n) => n <= 1)));
        return noDoubles * (tags.every((x) => x.firingOption === "oncePerLoad") ? 1 : 0.5);
      },
    },
    {
      id: "clarity-id",
      label: t("Właściwy identyfikator projektu Clarity"),
      points: 5,
      why: t("Z innym identyfikatorem nagrania trafią do cudzego projektu albo donikąd."),
      fix: t("Zapisz {id} w zmiennej typu „Stała” i wpisz ją w polu Clarity Project ID.", { id: CLARITY_ID }),
      test: (runs) => {
        const hs = all.flatMap((id) => clarityHits(runs[id]));
        return hs.length > 0 && hs.every((h) => h.account === CLARITY_ID);
      },
    },
  ];
}

function clarityReference() {
  const c = baseContainer();
  c.variables.push(v.constant("v-cl", "Clarity - Project ID", CLARITY_ID), v.dlv("v-ca", "DLV - zgoda analityczna", "consent_analytics"));
  c.triggers.push(trig.custom("t-cons", "CE - zgoda na analitykę", "consent_update", [cond("DLV - zgoda analityczna", "equals", "granted")]));
  c.tags.push(tag("g-cl", "Microsoft Clarity", "clarity", { projectId: "{{Clarity - Project ID}}" }, ["t1", "t-cons"], { consent: ["analytics_storage"], firingOption: "oncePerLoad" }));
  return c;
}

function claritySteps(t: T): GtmStep[] {
  return [
    {
      title: t("Stała z identyfikatorem projektu"),
      detail: [t("Zmienne → Nowa → Stała: {id}.", { id: CLARITY_ID })],
      hint: t("W prawdziwym Clarity identyfikator jest w ustawieniach projektu, w sekcji instalacji."),
      checks: ["clarity-id"],
    },
    {
      title: t("Tag Clarity z galerii szablonów"),
      detail: [t("Tagi → Nowy → Microsoft Clarity - Official, Clarity Project ID: zmienna ze stałą."), t("Reguła: „Wszystkie strony”.")],
      hint: t("W prawdziwym GTM szablon dodaje się z Galerii szablonów społeczności. Tu jest już na liście typów tagów."),
      checks: ["clarity-every-page"],
    },
    {
      title: t("Tylko za zgodą na analitykę"),
      detail: [t("W tagu: Ustawienia zaawansowane → Ustawienia zgody → Wymagaj dodatkowej zgody: analytics_storage.")],
      hint: t("W podglądzie kliknij „Odrzuć”: tag ma być na liście nieuruchomionych z powodu zgody."),
      checks: ["clarity-before-consent"],
    },
    {
      title: t("Także na stronie, na której ktoś kliknął zgodę"),
      detail: [
        t("Zmienna warstwy danych: consent_analytics."),
        t("Reguła: Zdarzenie niestandardowe consent_update, warunek: ta zmienna równa się granted. Dodaj ją do tagu Clarity."),
        t("Opcje uruchamiania tagu: Raz na stronę."),
      ],
      hint: t("Baner zgód Lumi po kliknięciu wysyła do warstwy danych zdarzenie consent_update. Zobacz je w podglądzie."),
      checks: ["clarity-after-consent", "clarity-once"],
    },
    {
      title: t("Podgląd i publikacja"),
      detail: [t("Podgląd: „Akceptuję wszystkie”, potem blog. Zakładka Clarity: jedno wczytanie na każdej stronie."), t("Tag Google nadal na wszystkich stronach. Prześlij → Opublikuj.")],
      hint: t("Sprawdź też „Odrzuć” i „Tylko analityczne”."),
      checks: ["ga-pageview"],
    },
  ];
}

export function clarityConsent(lang: Lang = "pl"): GtmScenario {
  const t = tr(lang);
  return {
    id: "gtm-clarity-lumi",
    course: "asm",
    kind: "brief",
    title: t("Microsoft Clarity tylko po zgodzie na analitykę"),
    lead: t("Dodaj Clarity z galerii szablonów tak, żeby nagrywało każdą stronę po zgodzie, także tę, na której ktoś kliknął „Akceptuję”, i nigdy bez zgody."),
    minutes: 15,
    maxPoints: 100,
    ready: true,
    site: "lumi",
    client: CLIENT(t),
    previewUrl: HOME,
    brief: {
      paragraphs: [
        t("Lumi chce zobaczyć mapy cieplne i nagrania sesji: gdzie ludzie klikają na stronie produktu i dlaczego porzucają koszyk."),
        t("Prawnik Lumi zdecydował, że skrypt Clarity może się wczytać dopiero po zgodzie na pliki analityczne. GA4 jest już na stronie."),
      ],
      plan: [
        {
          event: "Microsoft Clarity",
          when: t("Każda strona, tylko ze zgodą na analitykę (analytics_storage), także zaraz po kliknięciu zgody, raz na stronę"),
          params: "Clarity Project ID",
          where: "Clarity",
        },
      ],
      ids: [
        { label: "Clarity Project ID", value: CLARITY_ID },
        { label: t("Kontener"), value: LU.container },
      ],
      tips: [
        t("Wczytania Clarity widać w podglądzie w zakładce Clarity."),
        t("Baner zgód pojawia się przy pierwszej wizycie. Powracający użytkownik ma zgodę zapisaną od razu przy wczytaniu strony."),
      ],
    },
    steps: claritySteps(t),
    start: doc(baseContainer()),
    reference: doc(clarityReference()),
    journeys: [J_CL_ACCEPT, J_CL_REJECT, J_CL_ANALYTICS, J_CL_RETURNING, J_CL_IGNORE],
    checks: [...clarityChecks(lang), pageViewCheck(lang, ["clarity-zgoda", "clarity-powrot"], 5, t("page_view nadal raz na każdej stronie"))],
  };
}
