/**
 * Zadania „na kartach” w symulatorze SEO i treści (Szprycha): uczeń podejmuje decyzje na kartach
 * (moment prawdy, etap lejka, kanał PESO, miesiąc publikacji, głos marki, brief, NAP, opinie, linki, Search Console),
 * a ocena porównuje je z kluczem. Klucz i podpowiedzi zostają na serwerze (w sprawdzeniach).
 */
import { PROFILE } from "./audit";
import { answerKey, type ContentDoc, type DecideField, type DecideItem, type DecideOption, type DecideSection } from "./model";
import { CLIENT_INFO, type ContentCheck, type ContentScenario, type ContentStep } from "./scenarios";

/** Klucz jednej sekcji: itemId → fieldId → poprawne wartości (pierwsza trafia do wzorca). */
type SectionKey = Record<string, Record<string, string | string[]>>;
/** Podpowiedź do karty, pokazywana przy błędnej odpowiedzi (naprowadza, nie podaje odpowiedzi wprost). */
type SectionHints = Record<string, string>;

type SectionSpec = DecideSection & { key: SectionKey; hints: SectionHints; checkLabel: string; why: string; fix: string; stepHint: string };

type Spec = {
  id: string;
  title: string;
  lead: string;
  minutes: number;
  paragraphs: string[];
  tips: string[];
  sections: SectionSpec[];
};

const arr = (v: string | string[]) => (Array.isArray(v) ? v : [v]);

function sectionPairs(sec: SectionSpec): { item: DecideItem; field: string; ok: string[] }[] {
  return sec.items.flatMap((item) => Object.entries(sec.key[item.id] ?? {}).map(([field, v]) => ({ item, field, ok: arr(v) })));
}

function sectionCheck(sec: SectionSpec): ContentCheck {
  const pairs = sectionPairs(sec);
  const wrong = (d: ContentDoc) => pairs.filter((p) => !p.ok.includes(d.decide?.answers?.[answerKey(p.item.id, p.field)] ?? ""));
  return {
    id: sec.id,
    label: sec.checkLabel,
    points: pairs.length,
    why: sec.why,
    fix: sec.fix,
    where: `sec-${sec.id}`,
    test: (d) => 1 - wrong(d).length / pairs.length,
    detail: (d) => {
      const w = wrong(d);
      const answered = (p: { item: DecideItem; field: string }) => !!d.decide?.answers?.[answerKey(p.item.id, p.field)];
      const empty = w.filter((p) => !answered(p)).length;
      // Podpowiedzi tylko przy kartach z błędną odpowiedzią: puste karty są tylko liczone, żeby „Sprawdź postęp” nie zastępował myślenia.
      const items = [...new Map(w.filter(answered).map((p) => [p.item.id, p.item])).values()];
      const list = items
        .slice(0, 3)
        .map((i) => `„${i.title}”${sec.hints[i.id] ? `: ${sec.hints[i.id]}` : ""}`)
        .join(" · ");
      const parts = [
        items.length ? `Błędna odpowiedź: ${items.length} ${items.length === 1 ? "karta" : items.length < 5 ? "karty" : "kart"}. ${list}${items.length > 3 ? " · …" : ""}` : "",
        empty ? `Bez odpowiedzi: ${empty}.` : "",
      ];
      return parts.filter(Boolean).join(" ");
    },
  };
}

type Built = (() => ContentScenario) & { spec: Spec };

function build(spec: Spec): Built {
  const make = (): ContentScenario => {
    const answers: Record<string, string> = {};
    const accepted: Record<string, string[]> = {};
    for (const sec of spec.sections)
      for (const p of sectionPairs(sec)) {
        answers[answerKey(p.item.id, p.field)] = p.ok[0];
        accepted[answerKey(p.item.id, p.field)] = p.ok;
      }
    const checks = spec.sections.map(sectionCheck);
    const steps: ContentStep[] = [
      ...spec.sections.map((sec) => ({ title: sec.title, detail: [sec.intro], hint: sec.stepHint, checks: [sec.id], where: `sec-${sec.id}` })),
      { title: "Sprawdź i oddaj", detail: ["„Sprawdź postęp” pokaże, które karty poprawić i podpowie dlaczego.", "Potem „Oddaj do oceny”."], hint: "Kolejne oddanie obniża punkty o 10%.", checks: [], where: "publish" },
    ];
    return {
      id: spec.id,
      kind: "decide",
      title: spec.title,
      lead: spec.lead,
      minutes: spec.minutes,
      maxPoints: 100,
      ready: true,
      client: CLIENT_INFO,
      brief: {
        paragraphs: spec.paragraphs,
        requirements: spec.sections.map((s) => `${s.title}: ${s.items.length} ${s.items.length < 5 ? "karty" : "kart"}.`),
        tips: spec.tips,
      },
      steps,
      decide: spec.sections.map(({ id, title, intro, fields, items }) => ({ id, title, intro, fields, items })),
      start: { decide: { answers: {} } },
      reference: { decide: { answers } },
      accepted,
      checks,
    };
  };
  return Object.assign(make, { spec });
}

const opt = (value: string, label: string): DecideOption => ({ value, label });

/* ------------------------------------------------------------------ blok 1: momenty prawdy */

const MOMENT: DecideField = {
  id: "moment",
  label: "Który to moment?",
  options: [opt("bodziec", "Bodziec: coś budzi potrzebę"), opt("zmot", "ZMOT: szuka i porównuje w sieci"), opt("fmot", "FMOT: pierwszy kontakt z usługą"), opt("smot", "SMOT: używa i dzieli się opinią")],
};

export const zmotTask = build({
  id: "c-zmot",
  title: "Momenty prawdy: droga Oli do serwisu",
  lead: "10 chwil z życia klientki: który to bodziec, ZMOT, FMOT, a który SMOT? I gdzie Szprycha może mieć treść.",
  minutes: 8,
  paragraphs: [
    "Ola dojeżdża rowerem do pracy na Krzykach. Poniżej 10 chwil z jej drogi od zgrzytu łańcucha do poleconego serwisu.",
    "Oznacz każdą chwilę: bodziec, ZMOT (zero moment of truth, szukanie w sieci przed zakupem), FMOT (first moment, pierwszy kontakt z usługą) albo SMOT (second moment, korzystanie i dzielenie się opinią).",
  ],
  tips: ["ZMOT to wszystko, co Ola robi w telefonie, zanim ktokolwiek w Szprysze ją zobaczy.", "Uwaga na ostatnie karty: opinia jednej osoby bywa bodźcem dla drugiej."],
  sections: [
    {
      id: "moments",
      title: "Oznacz moment każdej chwili",
      intro: "Przy każdej karcie wybierz moment. Patrz, czy Ola dopiero czuje potrzebę, szuka w sieci, jest w serwisie, czy już po wizycie.",
      checkLabel: "Momenty prawdy",
      why: "Treść planujemy pod momenty: w ZMOT wygrywa ten, kto odpowiada na pytania i ma opinie; w FMOT obsługa i cennik; w SMOT prośba o opinię i powód do powrotu.",
      fix: "Zadaj pytanie: czy Ola już jest w kontakcie ze Szprychą? Jeśli nie, a szuka w telefonie, to ZMOT.",
      stepHint: "Bodziec → ZMOT → FMOT → SMOT. Zwykle w tej kolejności, ale SMOT jednej osoby bywa bodźcem drugiej.",
      fields: [MOMENT],
      items: [
        { id: "m1", title: "Ola słyszy zgrzyt łańcucha w drodze do pracy", visual: { type: "text", text: "„Coś mi zgrzyta przy każdym obrocie korby…”" } },
        { id: "m2", title: "Wieczorem wpisuje w Google „zgrzyta łańcuch co robić”", visual: { type: "text", text: "🔎 zgrzyta łańcuch co robić" } },
        { id: "m3", title: "Czyta opinie o trzech serwisach w Mapach Google", visual: { type: "review", stars: 5, author: "Kasia", text: "Szybko i z wyjaśnieniem, co było nie tak." } },
        { id: "m4", title: "Ogląda film Szprychy „Łańcuch w 3 minuty” na YouTube", visual: { type: "post", channel: "YouTube", text: "Łańcuch w 3 minuty: czy to już wymiana?" } },
        { id: "m5", title: "Porównuje cennik Szprychy z cennikiem innego serwisu", visual: { type: "text", text: "Przegląd: 99 zł vs 140 zł" } },
        { id: "m6", title: "Przyjeżdża do Szprychy: mechanik od razu mierzy zużycie łańcucha", visual: { type: "text", text: "„Proszę zobaczyć, miarka wchodzi: łańcuch do wymiany.”" } },
        { id: "m7", title: "Dostaje wycenę na kartce, zanim mechanik zacznie naprawę", visual: { type: "text", text: "Wycena: łańcuch + regulacja = 149 zł" } },
        { id: "m8", title: "Po tygodniu wystawia 5 gwiazdek i wrzuca rower na Instagram", visual: { type: "post", channel: "Instagram", text: "Rower jak nowy, polecam @szprycha 🚲" } },
        { id: "m9", title: "Po 3 miesiącach dostaje SMS „Czas na przegląd po zimie”", visual: { type: "text", text: "SMS: Ola, Twój rower prosi o przegląd po zimie. -15% do końca marca." } },
        { id: "m10", title: "Kolega widzi relację Oli i sam zaczyna myśleć o przeglądzie", visual: { type: "text", text: "„Też mi coś stuka… gdzie to robiłaś?”" } },
      ],
      key: { m1: { moment: "bodziec" }, m2: { moment: "zmot" }, m3: { moment: "zmot" }, m4: { moment: "zmot" }, m5: { moment: "zmot" }, m6: { moment: "fmot" }, m7: { moment: "fmot" }, m8: { moment: "smot" }, m9: { moment: ["smot", "bodziec"] }, m10: { moment: "bodziec" } },
      hints: {
        m1: "Ola jeszcze niczego nie szuka, tylko czuje problem.",
        m2: "Szuka w telefonie, zanim kogokolwiek wybrała.",
        m3: "Opinie czytane PRZED wizytą to część szukania.",
        m4: "Film obejrzany przed wizytą, w trakcie szukania.",
        m5: "Porównanie przed wyborem serwisu.",
        m6: "Gdzie jest Ola w tej chwili: w telefonie, w serwisie czy już po wizycie?",
        m7: "Czy Ola już spotkała się z samą usługą? Gdzie to się dzieje?",
        m8: "Czy usługa już się wydarzyła? Co Ola robi z tym doświadczeniem?",
        m9: "Kontakt po usłudze, który buduje powrót.",
        m10: "Dla kolegi to dopiero początek drogi.",
      },
    },
  ],
});

/* ------------------------------------------------------------------ blok 1: lejek i kanały */

const STAGE: DecideField = {
  id: "stage",
  label: "Etap lejka",
  options: [opt("aware", "Świadomość"), opt("consider", "Rozważanie"), opt("decide", "Decyzja"), opt("loyal", "Lojalność")],
};
const PESO: DecideField = {
  id: "peso",
  label: "Kanał (PESO)",
  options: [opt("paid", "Paid"), opt("earned", "Earned"), opt("shared", "Shared"), opt("owned", "Owned")],
};

export const funnelTask = build({
  id: "c-lejek",
  title: "Lejek i kanały: 12 treści Szprychy",
  lead: "Dla każdej treści: na którym etapie lejka pracuje i w którym kanale PESO jest.",
  minutes: 12,
  paragraphs: [
    "Szprycha ma pomysły na 12 treści. Zanim cokolwiek powstanie, trzeba wiedzieć, po co jest każda z nich.",
    "Przy każdej karcie wybierz etap lejka (świadomość, rozważanie, decyzja, lojalność) i kanał PESO (Paid, Earned, Shared, Owned).",
  ],
  tips: ["Etap mówi, co klient myśli w chwili, gdy treść go spotyka, a nie co chcemy mu sprzedać.", "Własny profil na Instagramie to w PESO „Shared”: platforma nie jest nasza."],
  sections: [
    {
      id: "funnel",
      title: "Etap i kanał każdej treści",
      intro: "Dwie decyzje na karcie. Etap: świadomość (jeszcze nie szuka), rozważanie (porównuje), decyzja (wybiera, umawia), lojalność (wraca, poleca). Kanał: Paid (płacimy za zasięg), Earned (ktoś pisze o nas sam), Shared (media społecznościowe), Owned (nasza strona, blog, lista).",
      checkLabel: "Etap lejka i kanał PESO",
      why: "Lejek pilnuje, żeby treści były na każdym etapie, a PESO, żeby nie opierać się na jednym kanale. Bez tego blog ma same poradniki, a nikt nie dostaje powodu do decyzji.",
      fix: "Pytaj: co ta osoba wie o Szprysze, gdy widzi treść? I kto ją opublikował: my, platforma za pieniądze, media czy ludzie w social mediach?",
      stepHint: "Poradnik i porównanie = rozważanie. Cennik z przyciskiem = decyzja. Newsletter do klientów = lojalność.",
      fields: [STAGE, PESO],
      items: [
        { id: "f1", title: "Rolka na Instagramie Szprychy: 5 tras gravelowych pod Wrocławiem", visual: { type: "post", channel: "Instagram", text: "5 tras na gravel bliżej niż myślisz 🌲" } },
        { id: "f2", title: "Artykuł na blogu: gravel czy trekking do dojazdów?", visual: { type: "post", channel: "Blog Szprychy", text: "Gravel czy trekking? Porównanie dla dojeżdżających" } },
        { id: "f3", title: "Reklama w Google na „serwis rowerowy wrocław”", visual: { type: "post", channel: "Google Ads", text: "Serwis rowerowy Wrocław – przegląd od 99 zł" } },
        { id: "f4", title: "Gazeta Wrocławska pisze o Szprysze przy akcji „Rowerowy maj”", visual: { type: "post", channel: "Gazeta Wrocławska", text: "Serwis z Krzyków naprawia rowery dzieciom za darmo" } },
        { id: "f5", title: "Newsletter do klientów: przegląd po zimie -15%", visual: { type: "post", channel: "E-mail", text: "Twój rower czeka na wiosnę. Przegląd -15% do 31.03." } },
        { id: "f6", title: "Opinie 5★ w Profilu Firmy w Google", visual: { type: "review", stars: 5, author: "Tomek", text: "Uczciwa wycena, rower gotowy w 24 h." } },
        { id: "f7", title: "Podstrona cennika z przyciskiem „Umów wizytę”", visual: { type: "post", channel: "szprycha.pl/cennik", text: "Przegląd 99 zł · Wymiana łańcucha 49 zł · [Umów wizytę]" } },
        { id: "f8", title: "Reklama na Facebooku do osób z okolicy, które nie znają Szprychy: film z warsztatu", visual: { type: "post", channel: "Meta Ads", text: "Zobacz, jak w 20 minut ratujemy rower po zimie 🎬" } },
        { id: "f9", title: "Grupa „Gravel Wrocław” prowadzona przez Szprychę: klienci dzielą się trasami", visual: { type: "post", channel: "Grupa na Facebooku", text: "Niedzielny wypad: Ślęża w 80 km. Kto jedzie?" } },
        { id: "f10", title: "Mechanik Szprychy gościem podcastu rowerowego", visual: { type: "post", channel: "Podcast „Na kole”", text: "Odc. 42: Czego mechanicy nie mówią klientom" } },
        { id: "f11", title: "Checklista „Przegląd w 20 minut” do pobrania za e-mail", visual: { type: "post", channel: "szprycha.pl", text: "Pobierz PDF: 10 rzeczy do sprawdzenia przed sezonem" } },
        { id: "f12", title: "Klientka nagrywa odbiór roweru i oznacza Szprychę", visual: { type: "post", channel: "TikTok", text: "Mój stary rower po serwisie 😍 @szprycha" } },
      ],
      key: {
        f1: { stage: "aware", peso: "shared" },
        f2: { stage: "consider", peso: "owned" },
        f3: { stage: ["decide", "consider"], peso: "paid" },
        f4: { stage: "aware", peso: "earned" },
        f5: { stage: "loyal", peso: "owned" },
        f6: { stage: ["decide", "consider"], peso: "earned" },
        f7: { stage: "decide", peso: "owned" },
        f8: { stage: "aware", peso: "paid" },
        f9: { stage: "loyal", peso: "shared" },
        f10: { stage: "aware", peso: "earned" },
        f11: { stage: "consider", peso: "owned" },
        f12: { stage: ["loyal", "aware"], peso: ["earned", "shared"] },
      },
      hints: {
        f1: "Inspiracja dla kogoś, kto jeszcze nie myśli o zakupie; profil na cudzej platformie.",
        f2: "Co myśli ktoś, kto porównuje dwie opcje? I czyja jest strona z tym tekstem?",
        f3: "Ktoś wpisuje usługę i miasto: chce wybrać serwis. Płacimy za kliknięcie.",
        f4: "Nikt nam za to nie płaci i nie my to piszemy.",
        f5: "Wysyłamy do osób, które już były klientami, z naszej listy.",
        f6: "Opinie czyta ktoś tuż przed wyborem; piszą je klienci, nie my.",
        f7: "Co robi ktoś na tej stronie? I kto jest jej właścicielem?",
        f8: "Zimny odbiorca, płatny zasięg.",
        f9: "Kto jest w tej grupie i na czyjej platformie ona działa?",
        f10: "Zaproszenie od mediów, nowi słuchacze.",
        f11: "Ktoś zbiera wiedzę przed decyzją; zapis na naszą listę.",
        f12: "To klientka po usłudze, która mówi o nas sama.",
      },
    },
  ],
});

/* ------------------------------------------------------------------ blok 1: kalendarz sezonu */

const MONTHS = ["Styczeń", "Luty", "Marzec", "Kwiecień", "Maj", "Czerwiec", "Lipiec", "Sierpień", "Wrzesień", "Październik", "Listopad", "Grudzień"];
const PUBLISH: DecideField = {
  id: "month",
  label: "Kiedy opublikować?",
  options: [...MONTHS.map((m, i) => opt(String(i + 1), m)), opt("any", "Kiedykolwiek: temat całoroczny")],
};
/** Szczyt w miesiącu `peak` (1–12) → poprawne są 1 i 2 miesiące wcześniej. */
const before = (peak: number) => [((peak - 2 + 12) % 12) + 1, ((peak - 3 + 12) % 12) + 1].map(String);

export const calendarTask = build({
  id: "c-kalendarz",
  title: "Kalendarz sezonu: kiedy publikować",
  lead: "9 tematów z wykresem popularności w roku: wybierz miesiąc publikacji, żeby tekst zdążył wejść do Google przed szczytem.",
  minutes: 10,
  paragraphs: [
    "Ludzie szukają rowerowych tematów sezonowo. Wykres przy każdym temacie pokazuje, jak zmienia się liczba wyszukiwań w ciągu roku (jak w Google Trends: 100 = szczyt).",
    "Wybierz miesiąc publikacji. Tekst opublikowany w szczycie jest spóźniony: Google potrzebuje kilku tygodni, żeby go znaleźć, ocenić i podnieść.",
  ],
  tips: ["Najwyższy słupek = szczyt. Publikujemy 1–2 miesiące wcześniej.", "Płaski wykres oznacza temat całoroczny."],
  sections: [
    {
      id: "calendar",
      title: "Miesiąc publikacji",
      intro: "Spójrz na wykres (styczeń–grudzień), znajdź szczyt i wybierz miesiąc publikacji.",
      checkLabel: "Miesiące publikacji",
      why: "Treść sezonowa zarabia tylko wtedy, gdy jest w Google, zanim ludzie zaczną jej szukać. Tekst o zimie w grudniu łapie końcówkę sezonu.",
      fix: "Znajdź najwyższy słupek i cofnij się o 1–2 miesiące. Płaski wykres = temat całoroczny.",
      stepHint: "Szczyt w listopadzie? Publikuj we wrześniu albo październiku.",
      fields: [PUBLISH],
      items: [
        { id: "k1", title: "jak przygotować rower na zimę", visual: { type: "trend", values: [30, 14, 8, 6, 5, 5, 6, 10, 32, 78, 100, 55] } },
        { id: "k2", title: "przegląd roweru po zimie", visual: { type: "trend", values: [30, 68, 100, 82, 40, 18, 12, 10, 9, 8, 9, 14] } },
        { id: "k3", title: "rower na komunię", visual: { type: "trend", values: [10, 22, 60, 100, 74, 8, 4, 3, 3, 4, 6, 9] } },
        { id: "k4", title: "prezent dla rowerzysty", visual: { type: "trend", values: [12, 8, 9, 10, 12, 11, 9, 9, 10, 18, 58, 100] } },
        { id: "k5", title: "trasy rowerowe dolny śląsk", visual: { type: "trend", values: [8, 10, 22, 45, 80, 100, 92, 78, 46, 20, 9, 6] } },
        { id: "k6", title: "trenażer rowerowy", visual: { type: "trend", values: [100, 72, 38, 18, 10, 8, 8, 10, 22, 48, 74, 86] } },
        { id: "k7", title: "jak wyczyścić rower po deszczu", visual: { type: "trend", values: [28, 26, 34, 48, 52, 44, 40, 46, 70, 100, 66, 34] } },
        { id: "k8", title: "dojazd rowerem do pracy", visual: { type: "trend", values: [12, 14, 40, 70, 100, 78, 52, 46, 54, 28, 12, 9] } },
        { id: "k9", title: "jak nasmarować łańcuch", visual: { type: "trend", values: [74, 70, 78, 84, 86, 82, 80, 82, 80, 78, 72, 70] } },
      ],
      key: {
        k1: { month: before(11) },
        k2: { month: before(3) },
        k3: { month: before(4) },
        k4: { month: before(12) },
        k5: { month: before(6) },
        k6: { month: before(1) },
        k7: { month: before(10) },
        k8: { month: before(5) },
        k9: { month: "any" },
      },
      hints: {
        k1: "Szczyt jest jesienią. Ile czasu Google potrzebuje na nowy tekst?",
        k2: "Szczyt na początku wiosny, więc publikacja jeszcze zimą.",
        k3: "Szukają wiosną, przed komuniami.",
        k4: "Szczyt w grudniu, ale kupują wcześniej.",
        k5: "Szczyt latem: tekst powinien być gotowy na wiosnę.",
        k6: "Gdzie jest najwyższy słupek? Pamiętaj, że rok się zawija.",
        k7: "Najwyższy słupek jesienią, cofnij się o 1–2 miesiące.",
        k8: "Szczyt w maju (akcja „Rowerowy maj”).",
        k9: "Czy któryś słupek wyraźnie wystaje ponad resztę?",
      },
    },
  ],
});

/* ------------------------------------------------------------------ blok 1: głos marki */

const VOICE: DecideField = {
  id: "voice",
  label: "Ocena",
  options: [opt("ok", "Pasuje do głosu Szprychy"), opt("formal", "Za oficjalnie, urzędowo"), opt("jargon", "Żargon: klient nie zrozumie"), opt("hype", "Przesada, obietnica bez pokrycia"), opt("rude", "Za luźno, nie na miejscu")],
};

export const voiceTask = build({
  id: "c-glos",
  title: "Głos Szprychy: czy to brzmi jak my?",
  lead: "10 zdań z social mediów i strony: które pasują do głosu marki, a co w pozostałych jest nie tak.",
  minutes: 7,
  paragraphs: [
    "Głos Szprychy: jak znajomy mechanik. Konkretnie i po ludzku, na „ty”, z lekkim humorem, bez żargonu i bez obietnic, których nie da się dotrzymać.",
    "Oceń 10 zdań napisanych przez różne osoby (i przez AI). Jeśli zdanie nie pasuje, wskaż, co jest nie tak.",
  ],
  tips: ["„Na ty” nie znaczy „obrażamy klienta”.", "Fachowe słowo można zostawić, ale z wyjaśnieniem."],
  sections: [
    {
      id: "voice",
      title: "Oceń każde zdanie",
      intro: "Pasuje do głosu Szprychy, czy jest za oficjalne, za fachowe, przesadzone albo za luźne?",
      checkLabel: "Głos marki",
      why: "Spójny głos sprawia, że markę poznaje się po jednym zdaniu, a klient czuje, że rozmawia z ludźmi. Teksty z AI bez wytycznych brzmią urzędowo albo przesadnie.",
      fix: "Przeczytaj zdanie na głos: czy tak powiedziałby znajomy mechanik przy ladzie?",
      stepHint: "Zrozumiałe, konkretne, na „ty”, bez przechwałek = pasuje.",
      fields: [VOICE],
      items: [
        { id: "g1", title: "Strona kontaktu", visual: { type: "text", text: "Szanowni Państwo, uprzejmie informujemy, iż serwis jest czynny w dni robocze." } },
        { id: "g2", title: "Post na Instagramie", visual: { type: "text", text: "Łańcuch skrzypi? Wpadnij, w 15 minut powiemy, co mu dolega." } },
        { id: "g3", title: "Opis usługi", visual: { type: "text", text: "Wymieniamy suport BSA na PF30 i centrujemy koło przy naciągu szprych 120 kgf." } },
        { id: "g4", title: "Reklama na Facebooku", visual: { type: "text", text: "Najlepszy serwis w Polsce! Naprawimy wszystko w 5 minut!!!" } },
        { id: "g5", title: "Newsletter", visual: { type: "text", text: "Rower po zimie? Umyj, nasmaruj, a resztę zostaw nam. Przegląd od 99 zł." } },
        { id: "g6", title: "Odpowiedź na komentarz", visual: { type: "text", text: "Znowu zepsułeś rower, łamago? Haha, przyjeżdżaj 😂" } },
        { id: "g7", title: "Formularz rezerwacji", visual: { type: "text", text: "Uprzejmie prosimy o dokonanie rezerwacji terminu za pośrednictwem formularza." } },
        { id: "g8", title: "Poradnik na blogu", visual: { type: "text", text: "Hamulce piszczą? Zwykle to brudne klocki. Pokażemy Ci, jak to sprawdzić w minutę." } },
        { id: "g9", title: "Strona główna", visual: { type: "text", text: "Gwarantujemy, że po naszym przeglądzie rower już nigdy się nie zepsuje." } },
        { id: "g10", title: "Tekst z AI do poprawki", visual: { type: "text", text: "Indeksacja przerzutki wymaga regulacji naciągu linki oraz śrub limitujących H/L." } },
      ],
      key: { g1: { voice: "formal" }, g2: { voice: "ok" }, g3: { voice: "jargon" }, g4: { voice: "hype" }, g5: { voice: "ok" }, g6: { voice: "rude" }, g7: { voice: "formal" }, g8: { voice: "ok" }, g9: { voice: "hype" }, g10: { voice: "jargon" } },
      hints: {
        g1: "Przeczytaj na głos: czy tak mówi mechanik przy ladzie?",
        g2: "Konkret, na „ty”, zaproszenie.",
        g3: "Czy zwykły klient wie, co to PF30 i kgf?",
        g4: "„Najlepszy w Polsce” i „wszystko w 5 minut”: da się to udowodnić?",
        g5: "Krótko, konkretnie, z ceną.",
        g6: "Żart kosztem klienta.",
        g7: "Brzmi jak rozmowa czy jak pismo? Ile słów da się wyrzucić?",
        g8: "Problem, wyjaśnienie, pomoc.",
        g9: "„Nigdy” to obietnica, której nikt nie dotrzyma.",
        g10: "Fachowe słowa bez wyjaśnienia.",
      },
    },
  ],
});

/* ------------------------------------------------------------------ blok 1: brief bez pisania */

export const briefTask = build({
  id: "c-brief",
  title: "Brief do wyklikania: przegląd roweru po zimie",
  lead: "Fraza, intencja, kąt, format, E-E-A-T, CTA i pytania do konspektu: brief, z którym AI albo copywriter napisze dobry tekst.",
  minutes: 8,
  paragraphs: [
    "Szprycha chce artykuł na blog przed wiosną. Zanim ktokolwiek (człowiek albo AI) zacznie pisać, potrzebny jest brief: decyzje, bez których tekst będzie lał wodę.",
    "Podejmij decyzje na kartach, a potem wybierz, które pytania z „Ludzie pytają też” trafiają do konspektu tego artykułu.",
  ],
  tips: ["Brief to decyzje, nie tekst. Dobry brief da się zapisać w 10 linijkach.", "Pytania spoza tematu to pomysły na osobne artykuły."],
  sections: [
    {
      id: "brief",
      title: "Decyzje briefu",
      intro: "Na każdej karcie wybierz najlepszą opcję.",
      checkLabel: "Decyzje briefu",
      why: "Fraza i intencja mówią, czego człowiek szuka; kąt, czym różnimy się od dziesięciu innych poradników; E-E-A-T i CTA, dlaczego mamy uwierzyć i co zrobić dalej.",
      fix: "Wróć do danych: wolumen i trudność frazy, co jest w wynikach Google i co Szprycha ma, czego nie ma konkurencja.",
      stepHint: "Fraza z dużym wolumenem i trudnością 67 to nie jest start dla małego serwisu.",
      fields: [{ id: "choice", label: "Wybierz", options: [] }],
      items: [
        {
          id: "b1",
          title: "Fraza główna",
          visual: { type: "text", text: "Z narzędzia: przegląd roweru po zimie (880/mies., trudność 12) · przegląd roweru (2900, trudność 48) · rower po zimie co sprawdzić (390, trudność 6) · serwis rowerowy (12 100, trudność 67)" },
          options: { choice: [opt("a", "serwis rowerowy"), opt("b", "przegląd roweru"), opt("c", "przegląd roweru po zimie"), opt("d", "rower po zimie co sprawdzić")] },
        },
        {
          id: "b2",
          title: "Intencja",
          visual: { type: "text", text: "W wynikach Google: 7 poradników, 2 filmy, 1 serwis" },
          options: { choice: [opt("info", "Informacyjna: chce wiedzieć, co zrobić"), opt("trans", "Transakcyjna: chce kupić"), opt("nav", "Nawigacyjna: szuka marki")] },
        },
        {
          id: "b3",
          title: "Kąt: czym ten tekst się wyróżni",
          options: { choice: [opt("a", "Ogólny tekst o wiośnie i rowerach"), opt("b", "Checklista mechanika: 10 rzeczy w 20 minut i kiedy przyjść do serwisu"), opt("c", "Historia roweru od XIX wieku"), opt("d", "Ranking 10 najlepszych serwisów w Polsce")] },
        },
        {
          id: "b4",
          title: "Format",
          options: { choice: [opt("a", "Lista kroków, tabela cen i krótki film"), opt("b", "Jeden długi akapit"), opt("c", "Sam film bez tekstu")] },
        },
        {
          id: "b5",
          title: "E-E-A-T: dlaczego mamy uwierzyć",
          options: { choice: [opt("a", "Autor: mechanik Szprychy, zdjęcia z warsztatu, data aktualizacji"), opt("b", "Bez autora, zdjęcia ze stocku"), opt("c", "Autor „Redakcja”, tekst z AI bez sprawdzenia")] },
        },
        {
          id: "b6",
          title: "Wezwanie do działania",
          options: { choice: [opt("a", "„Kliknij tutaj”"), opt("b", "Umów przegląd po zimie od 99 zł (link do /kontakt)"), opt("c", "Zapisz się na newsletter o historii kolarstwa")] },
        },
        {
          id: "b7",
          title: "Link wewnętrzny w tekście",
          options: { choice: [opt("a", "/cennik"), opt("b", "/sklep/rowery-gravel"), opt("c", "Strona konkurencji z lepszym cennikiem")] },
        },
      ],
      key: { b1: { choice: "c" }, b2: { choice: "info" }, b3: { choice: "b" }, b4: { choice: "a" }, b5: { choice: "a" }, b6: { choice: "b" }, b7: { choice: "a" } },
      hints: {
        b1: "Szukaj frazy z sensownym wolumenem i niską trudnością, dokładnie o tym temacie.",
        b2: "Same poradniki w wynikach mówią, czego chcą ludzie.",
        b3: "Co Szprycha wie lepiej niż portal z poradami?",
        b4: "Na pytanie „co zrobić” najlepiej odpowiadają kroki.",
        b5: "Doświadczenie i prawdziwa osoba.",
        b6: "CTA prowadzi do usługi, o której jest tekst.",
        b7: "Gdzie czytelnik sprawdzi, ile kosztuje przegląd?",
      },
    },
    {
      id: "paa",
      title: "Pytania do konspektu",
      intro: "Z „Ludzie pytają też”: które pytania stają się śródtytułami tego artykułu, a które są na inny tekst?",
      checkLabel: "Konspekt z pytań",
      why: "Pytania z „Ludzie pytają też” to gotowe śródtytuły H2, ale tylko te, które dotyczą tematu. Pozostałe rozmywają tekst; lepiej zrobić z nich osobne artykuły.",
      fix: "Pytaj: czy ktoś, kto szuka „przeglądu roweru po zimie”, chce znać odpowiedź na to pytanie w tym tekście?",
      stepHint: "Temat: rower po zimie. Pytania o zakupy, inne pory roku i inne rowery to osobne teksty.",
      fields: [{ id: "use", label: "Czy to H2 w tym tekście?", options: [opt("yes", "Tak, śródtytuł w tym tekście"), opt("no", "Nie, to temat na inny tekst")] }],
      items: [
        { id: "p1", title: "Co sprawdzić w rowerze po zimie?" },
        { id: "p2", title: "Ile kosztuje przegląd roweru?" },
        { id: "p3", title: "Jak nasmarować łańcuch po zimie?" },
        { id: "p4", title: "Jaki rower kupić na komunię?" },
        { id: "p5", title: "Jakie ciśnienie w oponach po zimie?" },
        { id: "p6", title: "Najlepsze rowery gravel 2026" },
        { id: "p7", title: "Kiedy oddać rower do serwisu, a co zrobić samemu?" },
        { id: "p8", title: "Jak przechowywać rower na balkonie zimą?" },
      ],
      key: { p1: { use: "yes" }, p2: { use: "yes" }, p3: { use: "yes" }, p4: { use: "no" }, p5: { use: "yes" }, p6: { use: "no" }, p7: { use: "yes" }, p8: { use: "no" } },
      hints: {
        p1: "To sedno tematu.",
        p2: "Czytelnik zastanawia się, czy iść do serwisu.",
        p3: "Typowa czynność po zimie.",
        p4: "Zakup roweru to zupełnie inna potrzeba.",
        p5: "Część przygotowania roweru po zimie.",
        p6: "Ranking zakupowy: inna intencja.",
        p7: "Prowadzi do usługi Szprychy.",
        p8: "To pytanie z przedzimia, nie po zimie.",
      },
    },
  ],
});

/* ------------------------------------------------------------------ blok 4: NAP */

const NAP: DecideField = {
  id: "nap",
  label: "Co jest nie tak?",
  options: [opt("ok", "Wszystko zgodne"), opt("name", "Nazwa"), opt("address", "Adres"), opt("phone", "Telefon"), opt("many", "Kilka rzeczy naraz")],
};

export const napTask = build({
  id: "c-nap",
  title: "Wizytówki: znajdź błędy NAP",
  lead: `9 wizytówek Szprychy w sieci. Porównaj z Profilem Firmy w Google: ${PROFILE.name}, ${PROFILE.street}, ${PROFILE.postal} ${PROFILE.city}, tel. ${PROFILE.phone}.`,
  minutes: 8,
  paragraphs: [
    `Wzorzec, czyli Profil Firmy w Google: ${PROFILE.name}, ${PROFILE.street}, ${PROFILE.postal} ${PROFILE.city}, tel. ${PROFILE.phone}.`,
    "NAP (Name, Address, Phone) to nazwa, adres i telefon. Google porównuje je między katalogami, mapami i stroną: im więcej rozbieżności, tym mniej pewności, gdzie jest firma.",
    "Przy każdej wizytówce wskaż, co się nie zgadza.",
  ],
  tips: ["Ten sam numer zapisany z +48 to nadal ten sam numer.", "Stary adres po przeprowadzce to najczęstszy błąd w katalogach."],
  sections: [
    {
      id: "nap",
      title: "Porównaj wizytówki z Profilem Firmy",
      intro: `Wzorzec: ${PROFILE.name} · ${PROFILE.street}, ${PROFILE.postal} ${PROFILE.city} · ${PROFILE.phone}`,
      checkLabel: "Zgodność NAP",
      why: "Rozbieżne dane w katalogach osłabiają SEO lokalne: Google nie ma pewności, który adres i telefon są prawdziwe, a klient dzwoni pod zły numer.",
      fix: "Porównuj znak po znaku: cyfry w numerze domu, kod pocztowy, ostatnie cyfry telefonu i dopiski w nazwie.",
      stepHint: "Czytaj cyfry od końca: tam najłatwiej o przestawienie.",
      fields: [NAP],
      items: [
        { id: "n1", title: "Profil Firmy w Google", visual: { type: "listing", source: "Google", name: PROFILE.name, address: `${PROFILE.street}, ${PROFILE.postal} ${PROFILE.city}`, phone: PROFILE.phone } },
        { id: "n2", title: "Facebook", visual: { type: "listing", source: "Facebook", name: PROFILE.name, address: `${PROFILE.street}, ${PROFILE.postal} ${PROFILE.city}`, phone: "71 123 45 76" } },
        { id: "n3", title: "Panorama Firm", visual: { type: "listing", source: "Panorama Firm", name: "Szprycha Rowery Sp. z o.o. – sklep", address: `${PROFILE.street}, ${PROFILE.postal} ${PROFILE.city}`, phone: PROFILE.phone } },
        { id: "n4", title: "pkt.pl", visual: { type: "listing", source: "pkt.pl", name: PROFILE.name, address: "ul. Grabiszyńska 12, 53-439 Wrocław", phone: PROFILE.phone } },
        { id: "n5", title: "Apple Maps", visual: { type: "listing", source: "Apple Maps", name: PROFILE.name, address: `${PROFILE.street}, ${PROFILE.postal} ${PROFILE.city}`, phone: "+48 71 123 45 67" } },
        { id: "n6", title: "Instagram (bio)", visual: { type: "listing", source: "Instagram", name: "Szprycha Bikes", address: `${PROFILE.street}, ${PROFILE.postal} ${PROFILE.city}`, phone: "71 321 45 67" } },
        { id: "n7", title: "Stopka strony szprycha.pl", visual: { type: "listing", source: "szprycha.pl", name: PROFILE.name, address: `${PROFILE.street}, 53-322 ${PROFILE.city}`, phone: PROFILE.phone } },
        { id: "n8", title: "Bing Places", visual: { type: "listing", source: "Bing", name: PROFILE.name, address: `${PROFILE.street}, ${PROFILE.postal} ${PROFILE.city}`, phone: PROFILE.phone } },
        { id: "n9", title: "Katalog rowerowy „Gdzie naprawić”", visual: { type: "listing", source: "gdzienaprawic.pl", name: PROFILE.name, address: `ul. Powstańców Śląskich 59, ${PROFILE.postal} ${PROFILE.city}`, phone: PROFILE.phone } },
      ],
      key: { n1: { nap: "ok" }, n2: { nap: "phone" }, n3: { nap: "name" }, n4: { nap: "address" }, n5: { nap: "ok" }, n6: { nap: "many" }, n7: { nap: "address" }, n8: { nap: "ok" }, n9: { nap: "address" } },
      hints: {
        n1: "Porównaj nazwę, adres i telefon z wzorcem z opisu zadania.",
        n2: "Czytaj powoli wszystkie cyfry, nie tylko nazwę.",
        n3: "Spółka i dopisek w nazwie, której nie ma w profilu.",
        n4: "Porównaj każdą część NAP z wzorcem.",
        n5: "+48 to tylko kierunkowy kraju.",
        n6: "Sprawdź nazwę i telefon.",
        n7: "Czytaj powoli wszystkie cyfry, nie tylko nazwę.",
        n8: "Porównaj wszystko z wzorcem.",
        n9: "Porównaj każdą część NAP z wzorcem, cyfra po cyfrze.",
      },
    },
  ],
});

/* ------------------------------------------------------------------ blok 4: opinie */

export const reviewsTask = build({
  id: "c-opinie",
  title: "Opinie: wybierz najlepszą odpowiedź",
  lead: "5 opinii w Profilu Firmy, po trzy odpowiedzi do wyboru. Która buduje zaufanie, a która robi szkodę?",
  minutes: 6,
  paragraphs: [
    "Odpowiedzi na opinie czytają nie tylko autorzy, ale wszyscy, którzy wybierają serwis. Liczba i świeżość opinii oraz to, czy firma odpowiada, pomagają też w wynikach lokalnych.",
    "Przy każdej opinii wybierz odpowiedź, którą opublikowałbyś/-abyś jako Szprycha.",
  ],
  tips: ["Odpowiedź na krytykę piszesz dla kolejnych klientów, nie żeby wygrać kłótnię.", "Opinię naruszającą zasady (spam, reklama konkurencji) zgłasza się w Google."],
  sections: [
    {
      id: "reviews",
      title: "Odpowiedz na opinie",
      intro: "Wybierz jedną odpowiedź przy każdej opinii.",
      checkLabel: "Odpowiedzi na opinie",
      why: "Dobra odpowiedź jest osobista, konkretna i spokojna, a na krytykę proponuje rozwiązanie. Kłótnia albo brak odpowiedzi odstraszają kolejnych klientów.",
      fix: "Wybieraj odpowiedź z imieniem, konkretem i propozycją. Spam zgłaszaj, nie dyskutuj z nim.",
      stepHint: "Podziękuj, odnieś się do treści, zaproponuj następny krok.",
      fields: [{ id: "reply", label: "Odpowiedź", options: [] }],
      items: [
        {
          id: "r1",
          title: "5★ Kasia",
          visual: { type: "review", stars: 5, author: "Kasia", text: "Szybko, tanio, polecam!" },
          options: { reply: [opt("a", "Dziękujemy!"), opt("b", "Dzięki, Kasiu! Cieszymy się, że rower śmiga. Do zobaczenia na przeglądzie po zimie 🚲"), opt("c", "Nie odpowiadamy: opinia jest pozytywna.")] },
        },
        {
          id: "r2",
          title: "1★ Tomasz",
          visual: { type: "review", stars: 1, author: "Tomasz", text: "Czekałem 2 tygodnie na rower, nikt nie odbierał telefonu." },
          options: {
            reply: [
              opt("a", "Nieprawda, dzwonił Pan w niedzielę, kiedy jest zamknięte."),
              opt("b", "Panie Tomaszu, przepraszamy: w październiku mieliśmy dwa razy więcej zleceń i zawiedliśmy. Prosimy o telefon 71 123 45 67, zwrócimy koszt przeglądu."),
              opt("c", "Nie odpowiadamy, żeby nie robić szumu."),
            ],
          },
        },
        {
          id: "r3",
          title: "3★ Marta",
          visual: { type: "review", stars: 3, author: "Marta", text: "Naprawa ok, ale drogo." },
          options: {
            reply: [
              opt("a", "Dziękujemy, Marto. W cenie przeglądu jest mycie, regulacja i 30 dni gwarancji. Pełny cennik jest na szprycha.pl/cennik, a stali klienci mają -10%."),
              opt("b", "Jak drogo, to trzeba było iść gdzie indziej."),
              opt("c", "Dziękujemy za opinię."),
            ],
          },
        },
        {
          id: "r4",
          title: "1★ Konto bez historii",
          visual: { type: "review", stars: 1, author: "Rowerowy Ekspert 2000", text: "Najgorszy serwis!!! Idźcie do BikeFix, tam taniej!!! bikefix-promo.pl" },
          options: {
            reply: [
              opt("a", "Długa odpowiedź z dowodami, że BikeFix jest gorszy."),
              opt("b", "Zgłaszamy opinię w Google jako spam i odpisujemy krótko: nie mamy zlecenia od tej osoby, prosimy o kontakt, jeśli to pomyłka."),
              opt("c", "Prosimy rodzinę o pięć opinii 5★, żeby ją przykryć."),
            ],
          },
        },
        {
          id: "r5",
          title: "4★ Piotr",
          visual: { type: "review", stars: 4, author: "Piotr", text: "Super obsługa, tylko trudno znaleźć parking." },
          options: {
            reply: [
              opt("a", "Dzięki, Piotrze! Parking: wjazd od ul. Gajowickiej, 5 miejsc dla klientów. Dopiszemy to w Profilu Firmy."),
              opt("b", "Parking to nie nasza sprawa."),
              opt("c", "Nie odpowiadamy na czwórki."),
            ],
          },
        },
      ],
      key: { r1: { reply: "b" }, r2: { reply: "b" }, r3: { reply: "a" }, r4: { reply: "b" }, r5: { reply: "a" } },
      hints: {
        r1: "Odpowiedź z imieniem i zaproszeniem znaczy więcej niż „Dziękujemy!”.",
        r2: "Przeprosiny, wyjaśnienie, konkretna propozycja.",
        r3: "Pokaż, co jest w cenie, zamiast się bronić.",
        r4: "Opinię ze spamem zgłasza się w Google; fałszywe opinie łamią zasady.",
        r5: "Uwaga klienta to darmowa wskazówka do poprawy profilu.",
      },
    },
  ],
});

/* ------------------------------------------------------------------ blok 4: linki */

const LINK: DecideField = {
  id: "link",
  label: "Ten link…",
  options: [opt("good", "Warto: wartościowy i tematyczny"), opt("neutral", "Neutralny: nie zaszkodzi, niewiele da"), opt("bad", "Unikaj: spam, ryzyko kary")],
};

export const linksTask = build({
  id: "c-linki",
  title: "Linki: które warto zdobywać",
  lead: "10 propozycji linków do szprycha.pl. Które budują autorytet, które są obojętne, a których unikać?",
  minutes: 7,
  paragraphs: [
    "Link z innej strony to dla Google głos zaufania, ale liczy się, kto głosuje. Link z lokalnej gazety albo klubu kolarskiego jest wart więcej niż sto linków z przypadkowych katalogów.",
    "Oceń każdą propozycję.",
  ],
  tips: ["Pytanie kontrolne: czy ten link dałby nam klientów, nawet gdyby Google nie istniał?", "Kupowanie linków i wymiana „link za link” łamią wytyczne Google."],
  sections: [
    {
      id: "links",
      title: "Oceń propozycje linków",
      intro: "Warto, neutralny czy unikaj?",
      checkLabel: "Ocena linków",
      why: "Wartościowy link jest tematyczny, lokalny albo z zaufanego źródła i daje też ruch. Linki kupowane hurtem, wymiany i zaplecza to ryzyko kary i zero klientów.",
      fix: "Sprawdź trzy rzeczy: czy strona jest o rowerach albo Wrocławiu, czy ktoś ją czyta, czy link nie jest kupiony hurtem.",
      stepHint: "Gazeta, klub, uczelnia = warto. Pakiety, wymiany, zaplecza = unikaj.",
      fields: [LINK],
      items: [
        { id: "l1", title: "Artykuł w Gazecie Wrocławskiej o serwisie, z linkiem" },
        { id: "l2", title: "Klub kolarski z Wrocławia: Szprycha na liście partnerów" },
        { id: "l3", title: "Pakiet „1000 linków z katalogów za 99 zł”" },
        { id: "l4", title: "Komentarz z linkiem pod przepisem na blogu kulinarnym" },
        { id: "l5", title: "Artykuł gościnny o trasach na blogu turystyki rowerowej" },
        { id: "l6", title: "Wizytówka w katalogu firm (Panorama Firm)" },
        { id: "l7", title: "Wymiana „link za link” w stopce ze sklepem z oponami samochodowymi" },
        { id: "l8", title: "Strona PWr: rabat studencki, Szprycha na liście partnerów" },
        { id: "l9", title: "Sieć 50 blogów-zapleczy od agencji, po 3 linki z każdego" },
        { id: "l10", title: "Link w bio na Instagramie" },
      ],
      key: { l1: { link: "good" }, l2: { link: "good" }, l3: { link: "bad" }, l4: { link: "bad" }, l5: { link: "good" }, l6: { link: "neutral" }, l7: { link: "bad" }, l8: { link: "good" }, l9: { link: "bad" }, l10: { link: "neutral" } },
      hints: {
        l1: "Lokalne medium, prawdziwi czytelnicy.",
        l2: "Tematyczny i lokalny.",
        l3: "Ile kosztuje jeden link i czy ktokolwiek czyta te strony?",
        l4: "Bez związku z tematem, wygląda na spam.",
        l5: "Tematyczny, przydatny czytelnikom.",
        l6: "Ważny dla zgodności NAP, mało dla autorytetu.",
        l7: "Wymiana bez związku tematycznego.",
        l8: "Zaufana domena i realni studenci w okolicy.",
        l9: "Zaplecza to sztuczne linki.",
        l10: "Przydaje się ludziom, ale Google nie traktuje go jak głosu.",
      },
    },
  ],
});

/* ------------------------------------------------------------------ blok 4: Search Console */

const GSC_ACTION: DecideField = {
  id: "action",
  label: "Co robisz?",
  options: [
    opt("title", "Przepisz title i opis (wysoka pozycja, niski CTR)"),
    opt("push", "Rozbuduj treść i dodaj linki wewnętrzne (pozycja ok. 8–20)"),
    opt("tech", "Napraw problem techniczny (indeks, 404)"),
    opt("new", "Napisz nową treść pod to zapytanie"),
    opt("merge", "Połącz dwie strony (kanibalizacja)"),
    opt("keep", "Zostaw: działa dobrze"),
  ],
};

export const gscTask = build({
  id: "c-gsc",
  title: "Search Console: od liczby do decyzji",
  lead: "9 wierszy z raportu Szprychy. Przy każdym jedna decyzja: co zrobić w tym tygodniu.",
  minutes: 10,
  paragraphs: [
    "Raport z ostatnich 3 miesięcy, już po wdrożeniu pierwszej części planu (dane wymyślone). Raport „Skuteczność” w Search Console pokazuje kliknięcia, wyświetlenia, CTR (kliknięcia / wyświetlenia) i średnią pozycję. Raport „Strony” mówi, co jest w indeksie.",
    "Przy każdym wierszu wybierz decyzję. Liczby same nic nie znaczą: znaczenie ma ich układ.",
  ],
  tips: ["Pozycja 1–4 i CTR poniżej 1%: problem jest w wyniku (title, opis), nie w pozycji.", "Pozycja 8–20: strona prawie jest na pierwszej stronie, trzeba ją wzmocnić."],
  sections: [
    {
      id: "gsc",
      title: "Decyzja przy każdym wierszu",
      intro: "Patrz na pozycję, CTR i status strony.",
      checkLabel: "Decyzje z Search Console",
      why: "Search Console mówi, gdzie są najszybsze wygrane: poprawa wyniku przy wysokiej pozycji, wzmocnienie strony tuż za pierwszą stroną, naprawa indeksu. Bez decyzji raport to tylko liczby.",
      fix: "Wysoka pozycja i niski CTR → wynik. Pozycja 8–20 → treść i linki. Brak w indeksie albo 404 → technika. Dwie strony na zmianę → połącz.",
      stepHint: "Najpierw status strony, potem pozycja, na końcu CTR.",
      fields: [GSC_ACTION],
      items: [
        { id: "s1", title: "Cennik", visual: { type: "gsc", page: "/cennik", query: "przegląd roweru cena", clicks: 12, impr: 2400, pos: 4.2 } },
        { id: "s2", title: "Strona serwisu", visual: { type: "gsc", page: "/serwis-rowerowy-wroclaw", query: "serwis rowerowy wrocław", clicks: 410, impr: 3100, pos: 2.1 } },
        { id: "s3", title: "Poradnik zimowy", visual: { type: "gsc", page: "/blog/rower-na-zime", query: "jak przygotować rower na zimę", clicks: 30, impr: 5200, pos: 11.4 } },
        { id: "s4", title: "Naprawa rowerów elektrycznych", visual: { type: "gsc", page: "/naprawa-rowerow-elektrycznych", status: "Strona wykryta – obecnie nie zindeksowana" } },
        { id: "s5", title: "Strona główna", visual: { type: "gsc", page: "/", query: "wymiana dętki wrocław", clicks: 3, impr: 1100, pos: 24.6, note: "Brak podstrony o wymianie dętki" } },
        { id: "s6", title: "Rower gravel", visual: { type: "gsc", page: "/sklep/rowery-gravel + /blog/gravel-dla-poczatkujacych", query: "rower gravel", clicks: 9, impr: 3800, pos: 15.2, note: "Na to zapytanie Google pokazuje na zmianę dwie strony" } },
        { id: "s7", title: "Kontakt", visual: { type: "gsc", page: "/kontakt", query: "szprycha", clicks: 220, impr: 260, pos: 1.0 } },
        { id: "s8", title: "Akcesoria", visual: { type: "gsc", page: "/sklep/akcesoria", query: "lampka rowerowa", clicks: 8, impr: 1800, pos: 9.8 } },
        { id: "s9", title: "Stara promocja", visual: { type: "gsc", page: "/blog/promocja-2023", status: "Nie znaleziono (404)", note: "Linkują do niej 3 wpisy na blogu" } },
      ],
      key: { s1: { action: "title" }, s2: { action: "keep" }, s3: { action: "push" }, s4: { action: "tech" }, s5: { action: "new" }, s6: { action: "merge" }, s7: { action: "keep" }, s8: { action: ["push", "title"] }, s9: { action: "tech" } },
      hints: {
        s1: "Policz CTR: 12 / 2400. Na pozycji 4 to bardzo mało.",
        s2: "CTR ok. 13% na pozycji 2: świetnie.",
        s3: "Pozycja 11: tuż za pierwszą stroną.",
        s4: "Zacznij od statusu strony, liczby przyjdą potem.",
        s5: "Google pokazuje stronę główną, bo nie ma lepszej odpowiedzi.",
        s6: "Przeczytaj notatkę pod wierszem: ile stron jest w tym wierszu?",
        s7: "Zapytanie o markę, pozycja 1, prawie każdy klika.",
        s8: "Pozycja ok. 10: wzmocnij stronę.",
        s9: "Zacznij od statusu: co zobaczy ktoś, kto kliknie link?",
      },
    },
  ],
});

/* ------------------------------------------------------------------ blok 4: jedno zadanie z trzech części */

/** Ćwiczenie 4 na zajęciach: opinie, NAP i Search Console w jednym zadaniu (trzy sekcje, jedna ocena). */
export const localTask = build({
  id: "c-lokalnie",
  title: "Lokalnie i pomiar: opinie, wizytówki, Search Console",
  lead: "Trzy części jednego zadania: odpowiedz na 5 opinii, znajdź błędy w 9 wizytówkach i przy 9 wierszach z Search Console zdecyduj, co robisz.",
  minutes: 25,
  paragraphs: [
    "Strona Szprychy jest już dobra. Teraz trzy rzeczy, które decydują o tym, czy klient z okolicy ją wybierze i czy wiemy, co działa: opinie, zgodne dane firmy w sieci i raport z Search Console.",
  ],
  tips: [...reviewsTask.spec.tips.slice(0, 1), ...napTask.spec.tips.slice(0, 1), ...gscTask.spec.tips.slice(0, 1)],
  sections: [
    { ...reviewsTask.spec.sections[0], title: `1. ${reviewsTask.spec.sections[0].title}` },
    { ...napTask.spec.sections[0], title: `2. ${napTask.spec.sections[0].title}` },
    { ...gscTask.spec.sections[0], title: `3. ${gscTask.spec.sections[0].title}`, intro: `${gscTask.spec.sections[0].intro} Dane z 3 miesięcy po wdrożeniu planu (wymyślone).` },
  ],
});

export const DECIDE_BUILDERS = [zmotTask, funnelTask, calendarTask, voiceTask, briefTask, napTask, reviewsTask, linksTask, gscTask, localTask];
