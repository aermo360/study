/**
 * Audyt podstrony i artykułu (jak Yoast/Surfer): te same pozycje widać na żywo w edytorze i liczy z nich ocena.
 * Każda pozycja ma wynik 0–1, punkty, wyjaśnienie i miejsce do wskazania palcem (`where` = data-coach w UI).
 */
import { META_PX, TITLE_PX, coverage, inflected, norm, pixelWidth, repeatedShare, statements, stats, words } from "./analyze";
import type { ArticleDoc, PageDoc } from "./model";

export type AuditItem = { id: string; label: string; points: number; score: number; why: string; fix: string; where: string; detail?: string };

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const has = (s: string, re: RegExp) => re.test(norm(s));

/* ------------------------------------------------------------------ podstrona serwisu */

export const PAGE_KEYWORD = "serwis rowerowy wrocław";

/** Dane z Profilu Firmy w Google (dane strukturalne mają się z nimi zgadzać). */
export const PROFILE = { name: "Szprycha", street: "ul. Powstańców Śląskich 95", postal: "53-332", city: "Wrocław", phone: "71 123 45 67" };

/** Ceny z cennika serwisu Szprychy (z tekstu startowego): inna kwota na stronie to błąd rzeczowy. */
export const PAGE_PRICES = [99, 199, 35, 40, 60, 30];
const OTHER_CITY = /\b(krak[oó]w|warszaw|pozna[nń]|gda[nń]sk|gdyni|katowic|l[oó]dz\b|lodzi\b|szczecin|lublin|bydgoszcz|opol[eu]\b|bialystok|rzesz[oó]w|torun)/;

/** Czy treść jest o tej firmie: prawdziwe ceny, właściwe miasto i tyle konkretu, żeby klient coś z niej miał. */
function pageFacts(p: PageDoc): { score: number; detail: string } {
  const text = [p.title, p.meta, p.body].join("\n");
  const wrong = [...text.matchAll(/(\d+(?:[.,]\d+)?)\s*zł/g)].map((m) => m[1]).filter((x) => !PAGE_PRICES.includes(Number(x.replace(",", "."))));
  const city = OTHER_CITY.exec(norm(text))?.[0];
  const unique = new Set(words(statements(p.body).join(" ")).map(norm).filter((w) => w.length > 2)).size;
  const problems = [wrong.length ? `cena spoza cennika: ${wrong[0]} zł` : "", city ? "inne miasto niż Wrocław" : "", unique < 40 ? `za mało treści (${unique} różnych słów z 40)` : ""].filter(Boolean);
  return { score: unique < 40 ? 0 : problems.length ? 0.3 : 1, detail: problems.join(" · ") || "ceny i miasto się zgadzają" };
}

/** Fraza w tytule i nagłówku: także „serwis i naprawa rowerów”. */
const SERVICE = /serwis (\w+ ){0,2}rowerow/;

/** Link do naszej strony jako ścieżka: „https://szprycha.pl/kontakt” i „kontakt” to to samo co „/kontakt”. */
function localPath(href: string): string {
  const h = href.trim().replace(/^https?:\/\/(www\.)?szprycha\.pl(?=\/|$)/i, "").toLowerCase();
  return /^[a-z0-9][a-z0-9/-]*$/.test(h) ? `/${h}` : h;
}

const street = (s: string) => norm(s).trim().replace(/^(ulica\s|ul\.?\s*)/, "").replace(/\s+/g, " ");

const digits = (s: string) => s.replace(/\D/g, "");

export function auditPage(p: PageDoc): AuditItem[] {
  const st = stats(p.body);
  const t = p.title.trim();
  const titleChecks = [has(t.slice(0, 35), SERVICE), has(t, /szprycha/), pixelWidth(t) <= TITLE_PX, !!t && !has(t, /^strona glowna$|^home$/)];
  const m = p.meta.trim();
  const metaChecks = [m.length >= 70 && pixelWidth(m, 14) <= META_PX, has(m, /serwis|przeglad|napraw/), has(m, /umow|\b(za)?dzwon(cie)?\b|sprawdz|rezerwuj|zapisz|zamow|zapraszamy|przyjedz|przyjdz|wpadnij|odwiedz|skorzystaj/)];
  // Liczy się ostatni człon adresu; pełny adres, ukośnik na końcu i jeden folder (np. /uslugi/…) są w porządku.
  const path = /^(\/[a-z0-9-]+)?\/([a-z0-9-]+)\/?$/.exec(localPath(p.slug));
  const slug = path?.[2] ?? "";
  const slugOk = /serwis-rowerow/.test(slug) && slug.split("-").length <= 5 && !slug.includes("strona-glowna") && !/[A-Z]/.test(p.slug);
  const h1 = st.h1;
  const imgs = st.images;
  const goodAlt = (a: string) => words(a).length >= 3 && !/^(obraz|zdjecie|img|foto|image)\b/.test(norm(a));
  const links = st.links.map((l) => localPath(l.href));
  const d = inflected(p.body, /serwis\w*\s+rower\w*/);
  const repeated = repeatedShare(p.body);
  const facts = pageFacts(p);
  const s = p.schema;
  const schemaChecks = [s.enabled, has(s.name, /szprycha/), street(s.street) === street(PROFILE.street), digits(s.postal) === digits(PROFILE.postal), digits(s.phone).endsWith(digits(PROFILE.phone)), norm(s.city).trim() === norm(PROFILE.city)];
  const share = (l: boolean[]) => l.filter(Boolean).length / l.length;
  return [
    {
      id: "title",
      label: "Title: fraza z przodu, marka, mieści się w wyniku",
      points: 15,
      score: share(titleChecks),
      why: "Title to nagłówek wyniku w Google. Fraza na początku mówi, że to odpowiedź na pytanie; za długi tytuł Google utnie „…”.",
      fix: "Np. „Serwis rowerowy Wrocław – przegląd od 99 zł | Szprycha”: fraza z przodu, konkret, marka na końcu, do ok. 60 znaków.",
      where: "field-title",
      detail: `${pixelWidth(t)} / ${TITLE_PX} px`,
    },
    {
      id: "meta",
      label: "Opis: konkret i zachęta do kliknięcia",
      points: 10,
      score: share(metaChecks),
      why: "Opis nie podnosi pozycji, ale decyduje o kliknięciu. Pusty opis Google zastąpi przypadkowym fragmentem strony.",
      fix: "120–155 znaków: co dostanę (przegląd od 99 zł, naprawa w 48 h), gdzie (Wrocław) i wezwanie: „Umów wizytę”.",
      where: "field-meta",
      detail: `${m.length} znaków · ${pixelWidth(m, 14)} / ${META_PX} px`,
    },
    {
      id: "slug",
      label: "Adres URL krótki i z frazą",
      points: 5,
      score: slugOk ? 1 : 0,
      why: "Adres widać w wyniku i w linkach. Krótki i czytelny mówi, o czym jest strona.",
      fix: "Np. /serwis-rowerowy-wroclaw: małe litery, myślniki, bez „strona-glowna” i numerów.",
      where: "field-slug",
    },
    {
      id: "h1",
      label: "Jeden nagłówek H1 z frazą",
      points: 10,
      score: h1.length === 1 ? (has(h1[0], SERVICE) ? 1 : 0.5) : 0,
      why: "H1 to tytuł strony dla czytelnika i Google. Dwa H1 to dwa tytuły jednej strony.",
      fix: "Zostaw jeden nagłówek „# …” z frazą, np. „# Serwis rowerowy we Wrocławiu”. Pozostałe zamień na „## …”.",
      where: "editor",
      detail: `H1: ${h1.length}`,
    },
    {
      id: "headings",
      label: "Śródtytuły H2 (co najmniej 3) w dobrej kolejności",
      points: 5,
      score: st.skipped ? 0.5 * clamp(st.h2.length / 3) : clamp(st.h2.length / 3),
      why: "Śródtytuły to spis treści: czytelnik skanuje je wzrokiem, Google rozumie z nich strukturę.",
      fix: "Podziel tekst na sekcje „## Cennik”, „## Jak wygląda wizyta”, „## Dojazd i godziny”.",
      where: "editor",
      detail: `H2: ${st.h2.length}`,
    },
    {
      id: "paragraphs",
      label: "Krótkie akapity (do 3–4 zdań)",
      points: 10,
      score: st.paragraphs === 0 ? 0 : st.maxParaSentences <= 4 && st.maxParaWords <= 80 ? 1 : st.maxParaSentences <= 6 && st.maxParaWords <= 120 ? 0.5 : 0,
      why: "Ściana tekstu odstrasza: w telefonie jeden długi akapit to kilka ekranów bez oddechu.",
      fix: "Tnij akapity po 2–4 zdania; jedna myśl = jeden akapit.",
      where: "editor",
      detail: `najdłuższy akapit: ${st.maxParaSentences} zdań, ${st.maxParaWords} słów`,
    },
    {
      id: "list",
      label: "Lista (np. cennik usług)",
      points: 5,
      score: st.lists.some((l) => l.count >= 3) ? 1 : 0,
      why: "Ceny i usługi w liście czyta się w sekundę; w zdaniu giną.",
      fix: "Np. „- Przegląd podstawowy: **99 zł**” w osobnych wierszach (przycisk „Lista”).",
      where: "editor",
    },
    {
      id: "links",
      label: "Linki wewnętrzne do cennika i kontaktu",
      points: 10,
      score: (links.some((h) => h.startsWith("/cennik")) ? 0.5 : 0) + (links.some((h) => h.startsWith("/kontakt")) ? 0.5 : 0),
      why: "Linki wewnętrzne prowadzą czytelnika do decyzji i pokazują Google, które strony są ważne.",
      fix: "Dodaj np. „[Pełny cennik](/cennik)” i „[Umów wizytę](/kontakt)”.",
      where: "editor",
    },
    {
      id: "alt",
      label: "Opisy obrazów (alt)",
      points: 5,
      score: imgs.length ? imgs.filter((i) => goodAlt(i.alt)).length / imgs.length : 0,
      why: "Alt czyta niewidomy użytkownik i Google Grafika. Pusty alt to zmarnowany obraz.",
      fix: "Opisz, co widać, np. „Mechanik Szprychy reguluje przerzutkę w warsztacie”.",
      where: "editor",
      detail: `${imgs.filter((i) => goodAlt(i.alt)).length} / ${imgs.length}`,
    },
    {
      id: "schema",
      label: "Dane strukturalne LocalBusiness zgodne z Profilem Firmy",
      points: 10,
      score: share(schemaChecks),
      why: "Dane strukturalne mówią Google wprost: nazwa, adres, telefon. Muszą się zgadzać z Profilem Firmy (NAP).",
      fix: `Włącz LocalBusiness i wpisz dane z profilu: ${PROFILE.name}, ${PROFILE.street}, ${PROFILE.postal} ${PROFILE.city}, tel. ${PROFILE.phone}.`,
      where: "schema",
    },
    {
      id: "facts",
      label: "Treść konkretna i zgodna z cennikiem",
      points: 10,
      score: facts.score,
      why: "Klient przyjdzie z ceną ze strony. Zmyślona kwota, inne miasto albo puste hasła kosztują zaufanie, nawet gdy reszta audytu świeci na zielono.",
      fix: "Zostaw prawdziwe ceny z tekstu startowego (przegląd 99 zł i 199 zł, dętka 35 zł, koło 40 zł, hamulce 60 zł, odbiór 30 zł) i Wrocław. Pod każdym śródtytułem napisz choć jedno pełne zdanie.",
      where: "editor",
      detail: facts.detail,
    },
    {
      id: "stuffing",
      label: "Bez upychania frazy",
      points: 5,
      score: p.body.trim() && d.count <= Math.max(5, st.words / 40) && repeated <= 0.2 ? 1 : 0,
      why: "Powtarzanie „serwis rowerowy Wrocław” w co drugim zdaniu nie pomaga, a tekst brzmi jak spam. Odmiana („serwisie rowerowym”) i zdania skopiowane po kilka razy też się liczą.",
      fix: "Fraza w title, H1 i raz–dwa razy w treści; dalej pisz naturalnie (naprawa, przegląd, warsztat).",
      where: "editor",
      detail: `„serwis rowerowy” w każdej odmianie: ${d.count}×${repeated > 0.2 ? ` · powtórzone zdania: ${Math.round(repeated * 100)}%` : ""}`,
    },
  ];
}

/* ------------------------------------------------------------------ artykuł */

export const ARTICLE_KEYWORD = "rower na zimę";

export const ARTICLE_TOPICS = [
  { id: "mycie", label: "Mycie i czyszczenie po jeździe", patterns: ["myc|umyj|wyczysc|czyszcz|oplucz"] },
  { id: "lancuch", label: "Smarowanie łańcucha", patterns: ["smar|olej(?!ny)|nasmaruj"] },
  { id: "sol", label: "Sól i korozja", patterns: ["\\bsol|korozj|rdz"] },
  { id: "przechowywanie", label: "Przechowywanie (piwnica, balkon, wieszak)", patterns: ["przechow|piwnic|garaz|balkon|wieszak|komorce"] },
  { id: "opony", label: "Opony i ciśnienie", patterns: ["opon|cisnieni|bieznik|kolce"] },
  { id: "swiatla", label: "Oświetlenie i widoczność", patterns: ["lamp|swiatl|oswietl|odblask"] },
  { id: "hamulce", label: "Hamulce", patterns: ["hamul"] },
  { id: "blotniki", label: "Błotniki", patterns: ["blotnik"] },
  { id: "serwis", label: "Przegląd w serwisie", patterns: ["przeglad|w serwisie|mechanik"] },
];

export const PAA = ["Jak przechowywać rower zimą?", "Czy można jeździć rowerem zimą?", "Jak zabezpieczyć łańcuch przed solą?", "Czy rower może stać na balkonie?", "Jakie opony do roweru na zimę?", "Jak często smarować łańcuch zimą?"];

export function auditArticle(a: ArticleDoc): AuditItem[] {
  const st = stats(a.body);
  const b = a.brief;
  const outline = b.outline.split("\n").filter((l) => l.trim()).length;
  const briefChecks = [has(b.keyword, /rower/) && has(b.keyword, /zim/), b.intent === "info", b.angle.trim().length >= 15, outline >= 4, b.eeat.trim().length >= 15, b.cta.trim().length >= 5];
  const cov = coverage(a.body, ARTICLE_TOPICS);
  const covered = cov.filter((c) => c.ok).length;
  const text = norm(a.body);
  const steps = st.lists.some((l) => l.kind === "ol" && l.count >= 4) || st.h2.filter((h) => /^krok|^\d/.test(norm(h))).length >= 3;
  const eeat = [/autor|autorka|napisal|mechanik szprychy/.test(text), /w naszym serwisie|z naszego doswiadczenia|widzimy|na warsztacie|nasi mechanicy|w szprysze|u nas w serwisie/.test(text), st.links.some((l) => /^https?:\/\//.test(l.href)) || /aktualizac|zaktualizowan|\b20\d\d\b/.test(text)];
  const links = st.links.map((l) => localPath(l.href));
  const d = inflected(a.body, /rower\w*\s+(\w+\s+)?zim\w*/);
  const repeated = repeatedShare(a.body);
  const share = (l: boolean[]) => l.filter(Boolean).length / l.length;
  return [
    {
      id: "brief",
      label: "Brief: fraza, intencja, kąt, konspekt, E-E-A-T, CTA",
      points: 15,
      score: share(briefChecks),
      why: "Brief to umowa z autorem (albo z AI): bez niego powstaje tekst „o wszystkim”.",
      fix: "Uzupełnij wszystkie pola: fraza „jak przygotować rower na zimę”, intencja informacyjna, konspekt z pytań „Ludzie pytają też” (min. 4 punkty).",
      where: "brief",
    },
    {
      id: "coverage",
      label: "Pokrycie tematu (podtematy z wyników i pytań)",
      points: 20,
      score: clamp(covered / 7),
      why: "Czytelnik chce pełnej odpowiedzi. Google porównuje tekst z tym, czego ludzie szukają przy tej frazie.",
      fix: "Brakujące podtematy są na liście obok: dopisz krótką sekcję o każdym.",
      where: "coverage",
      detail: `${covered} / ${ARTICLE_TOPICS.length}`,
    },
    {
      id: "structure",
      label: "Struktura: jeden H1, co najmniej 4 H2, krótkie akapity",
      points: 15,
      score: (st.h1.length === 1 ? 0.3 : 0) + 0.4 * clamp(st.h2.length / 4) + (st.paragraphs && st.maxParaSentences <= 4 ? 0.3 : 0),
      why: "Artykuł do skanowania: tytuł, śródtytuły jak spis treści i krótkie akapity.",
      fix: "Jeden „# …”, sekcje „## …” (np. z pytań), akapity po 2–4 zdania.",
      where: "editor",
      detail: `H1: ${st.h1.length} · H2: ${st.h2.length} · najdłuższy akapit: ${st.maxParaSentences} zdań`,
    },
    {
      id: "readability",
      label: "Czytelność (krótkie zdania, proste słowa)",
      points: 10,
      score: st.sentences === 0 ? 0 : st.avgSentence <= 18 && st.fog <= 12 ? 1 : st.avgSentence <= 24 && st.fog <= 15 ? 0.5 : 0,
      why: "Indeks FOG-PL mówi, ile lat nauki trzeba, żeby zrozumieć tekst. Poradnik dla każdego: najwyżej ok. 9–12.",
      fix: "Skracaj zdania (do ok. 15–18 słów), zamieniaj długie słowa na prostsze.",
      where: "readability",
      detail: `śr. zdanie: ${st.avgSentence} słów · FOG-PL: ${st.fog}`,
    },
    {
      id: "steps",
      label: "Kroki (intencja „jak”)",
      points: 10,
      score: steps ? 1 : 0,
      why: "Na pytanie „jak” najlepiej odpowiada lista kroków: łatwo ją wykonać i Google chętnie ją pokazuje.",
      fix: "Dodaj listę numerowaną (1., 2., 3., 4.) albo śródtytuły „## Krok 1: …”.",
      where: "editor",
    },
    {
      id: "eeat",
      label: "E-E-A-T: autor, własne doświadczenie, źródło lub data",
      points: 10,
      score: share(eeat),
      why: "Google i czytelnicy ufają tekstom, za którymi stoi konkretna osoba z doświadczeniem.",
      fix: "Np. „Autor: Marek, mechanik Szprychy”, zdanie „W naszym serwisie widzimy…”, data aktualizacji albo link do źródła.",
      where: "editor",
    },
    {
      id: "cta",
      label: "Wezwanie do działania (przegląd w serwisie)",
      points: 5,
      score: links.some((h) => h.startsWith("/kontakt") || h.startsWith("/serwis")) ? 1 : /umow|zapisz sie|zarezerwuj/.test(text) ? 0.5 : 0,
      why: "Poradnik ma prowadzić do biznesu: kto nie chce robić tego sam, umawia przegląd.",
      fix: "Na końcu np. „[Umów przegląd zimowy](/kontakt)”.",
      where: "editor",
    },
    {
      id: "internal",
      label: "Link wewnętrzny do innej podstrony",
      points: 5,
      score: links.some((h) => h.startsWith("/") && !h.startsWith("/kontakt")) ? 1 : 0,
      why: "Artykuł z klastra linkuje do strony usługi i do innych poradników.",
      fix: "Np. „[Serwis rowerowy we Wrocławiu](/serwis-rowerowy-wroclaw)” albo „[Cennik](/cennik)”.",
      where: "editor",
    },
    {
      id: "stuffing",
      label: "Bez upychania frazy",
      points: 5,
      score: a.body.trim() && d.count <= Math.max(6, st.words / 50) && repeated <= 0.2 ? 1 : 0,
      why: "Fraza powtarzana na siłę psuje tekst i nie pomaga w Google.",
      fix: "Używaj odmian i synonimów: „przed zimą”, „zimowe przechowywanie”.",
      where: "editor",
      detail: `„${ARTICLE_KEYWORD}” w każdej odmianie: ${d.count}×${repeated > 0.2 ? ` · powtórzone zdania: ${Math.round(repeated * 100)}%` : ""}`,
    },
    {
      id: "length",
      label: "Długość 400–1500 słów",
      points: 5,
      score: repeated > 0.2 ? 0 : st.words >= 400 && st.words <= 1500 ? 1 : st.words >= 250 ? 0.5 : 0,
      why: "Tyle, ile trzeba na pełną odpowiedź; nie lanie wody i nie trzy zdania.",
      fix: "Rozwiń brakujące podtematy albo wytnij powtórzenia.",
      where: "editor",
      detail: `${st.words} słów`,
    },
  ];
}

export function auditScore(items: AuditItem[]): number {
  const max = items.reduce((a, i) => a + i.points, 0);
  return max ? Math.round((items.reduce((a, i) => a + i.points * i.score, 0) / max) * 100) : 0;
}
