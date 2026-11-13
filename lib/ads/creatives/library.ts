/**
 * Biblioteka kreacji: obrazy i filmy rysowane jako SVG (components/ads/creative/CreativeArt.tsx), bez zdjęć z sieci.
 * Tu są tylko cechy widoczne dla ucznia. Ukryte cechy (siła hooka, natywność) są w hidden.ts, tylko na serwerze.
 */
import type { Aspect } from "../model";

export type CreativeIcon = "bike" | "wrench" | "cup" | "croissant" | "bouquet" | "gift" | "tag" | "snow" | "tree" | "phone" | "person" | "box" | "shoe";

export type ArtSpec = {
  /** Styl kadru: produkt, nagranie telefonem (UGC), lifestyle, grafika z tekstem, spot studyjny, katalog. */
  scene: "product" | "ugc" | "lifestyle" | "text" | "spot" | "grid";
  /** Kolory: tło, pierwszy plan, akcent. */
  palette: [string, string, string];
  icon: CreativeIcon;
  /** Napis na kreacji (grafika z tekstem, plakietka). */
  overlay?: string;
  /** Podpis jak w nagraniu z telefonu (UGC). */
  caption?: string;
};

export type LibraryCreative = {
  id: string;
  kind: "image" | "video";
  aspect: Aspect;
  /** Nazwa pliku jak w bibliotece multimediów. */
  file: string;
  alt: string;
  /** Film: długość w sekundach. */
  seconds?: number;
  art: ArtSpec;
  /** Film: kolejne kadry storyboardu (0–1 s, 1–3 s, końcówka). */
  frames?: ArtSpec[];
};

const BIKE: [string, string, string] = ["#0f2a3d", "#f4f1ea", "#ff6b2c"];
const COFFEE: [string, string, string] = ["#3b2416", "#f6e7d3", "#d9a066"];
const FLOWERS: [string, string, string] = ["#fbe8ee", "#5a2a3c", "#e0457b"];
const CASES: [string, string, string] = ["#1b1b2f", "#fdfdfd", "#ff5fa2"];
const KICKS: [string, string, string] = ["#151515", "#f5f5f0", "#25c2a0"];

export const CREATIVES: LibraryCreative[] = [
  // Szprycha: serwis i sklep rowerowy
  { id: "sz-bf-product", kind: "image", aspect: "4:5", file: "szprycha_bf_rower_1080x1350.jpg", alt: "Rower gravel na jasnym tle z plakietką „-30% Black Friday”", art: { scene: "product", palette: ["#f4f1ea", "#0f2a3d", "#ff6b2c"], icon: "bike", overlay: "-30% Black Friday" } },
  { id: "sz-ugc-reel", kind: "video", aspect: "9:16", seconds: 18, file: "szprycha_mechanik_telefon_1080x1920.mp4", alt: "Mechanik nagrany telefonem: „3 rzeczy, które zrobisz z rowerem przed zimą”", art: { scene: "ugc", palette: BIKE, icon: "wrench", caption: "3 rzeczy przed zimą 👇" }, frames: [
    { scene: "ugc", palette: BIKE, icon: "wrench", caption: "Twój rower tego nie przeżyje…" },
    { scene: "ugc", palette: BIKE, icon: "bike", caption: "1. łańcuch 2. hamulce 3. opony" },
    { scene: "product", palette: BIKE, icon: "tag", overlay: "Przegląd -30% do niedzieli" },
  ] },
  { id: "sz-bf-text", kind: "image", aspect: "1:1", file: "szprycha_mega_wyprzedaz_1080x1080.png", alt: "Czerwona grafika z dużym napisem „MEGA WYPRZEDAŻ!!! WSZYSTKO -30%!!!”", art: { scene: "text", palette: ["#d7192a", "#ffffff", "#ffe14d"], icon: "tag", overlay: "MEGA WYPRZEDAŻ!!! WSZYSTKO -30%!!!" } },
  { id: "sz-lifestyle", kind: "image", aspect: "1.91:1", file: "szprycha_las_1200x628.jpg", alt: "Rowerzysta w lesie o zachodzie słońca, bez napisów", art: { scene: "lifestyle", palette: ["#24472f", "#f2d49b", "#ff6b2c"], icon: "tree" } },
  { id: "sz-spot", kind: "video", aspect: "9:16", seconds: 30, file: "szprycha_spot_kolekcja_1080x1920.mp4", alt: "Studyjny spot: rower obraca się na białym tle, logo na końcu", art: { scene: "spot", palette: ["#ffffff", "#0f2a3d", "#ff6b2c"], icon: "bike", overlay: "Kolekcja 2027" }, frames: [
    { scene: "spot", palette: ["#ffffff", "#0f2a3d", "#ff6b2c"], icon: "bike" },
    { scene: "spot", palette: ["#ffffff", "#0f2a3d", "#ff6b2c"], icon: "bike", overlay: "Lekkość." },
    { scene: "spot", palette: ["#0f2a3d", "#ffffff", "#ff6b2c"], icon: "bike", overlay: "Szprycha" },
  ] },
  { id: "sz-catalog", kind: "image", aspect: "1:1", file: "szprycha_katalog_1080x1080.jpg", alt: "Cztery produkty na siatce: rower, kask, lampka, zestaw kluczy, z cenami", art: { scene: "grid", palette: ["#f4f1ea", "#0f2a3d", "#ff6b2c"], icon: "box", overlay: "od 49 zł" } },
  { id: "sz-ugc-photo", kind: "image", aspect: "4:5", file: "szprycha_klientka_1080x1350.jpg", alt: "Zdjęcie klientki z rowerem po serwisie, podpis „Jak nowy po 2 dniach”", art: { scene: "ugc", palette: ["#e9eef2", "#0f2a3d", "#ff6b2c"], icon: "person", caption: "Jak nowy po 2 dniach 🙌" } },

  // Ziarno: kawiarnia we Wrocławiu
  { id: "kw-latte", kind: "image", aspect: "4:5", file: "ziarno_latte_1080x1350.jpg", alt: "Latte z wzorem liścia na drewnianym stole", art: { scene: "product", palette: COFFEE, icon: "cup" } },
  { id: "kw-barista", kind: "video", aspect: "9:16", seconds: 12, file: "ziarno_barista_1080x1920.mp4", alt: "Barista nagrany telefonem nalewa mleko: „Pierwsza kawa gratis do 10:00”", art: { scene: "ugc", palette: COFFEE, icon: "cup", caption: "Pierwsza kawa gratis do 10:00 ☕" }, frames: [
    { scene: "ugc", palette: COFFEE, icon: "cup", caption: "Patrz na to ☕" },
    { scene: "ugc", palette: COFFEE, icon: "croissant", caption: "Rogal z piekarni obok" },
    { scene: "product", palette: COFFEE, icon: "cup", overlay: "ul. Ruska 12 · do 10:00 gratis" },
  ] },
  { id: "kw-menu", kind: "image", aspect: "1:1", file: "ziarno_menu_1080x1080.png", alt: "Zdjęcie menu z cenami, mały druk", art: { scene: "text", palette: ["#f6e7d3", "#3b2416", "#d9a066"], icon: "cup", overlay: "MENU · espresso 9 · latte 14 · flat white 15 · cappuccino 13 · matcha 17" } },
  { id: "kw-interior", kind: "image", aspect: "1.91:1", file: "ziarno_wnetrze_1200x628.jpg", alt: "Wnętrze kawiarni z oknem na ulicę", art: { scene: "lifestyle", palette: ["#5b3a29", "#f6e7d3", "#d9a066"], icon: "croissant" } },
  { id: "kw-stock", kind: "image", aspect: "1:1", file: "stock_coffee_beans.jpg", alt: "Zdjęcie stockowe ziaren kawy", art: { scene: "spot", palette: ["#2a1a10", "#a0703f", "#d9a066"], icon: "cup" } },

  // Bukiecik: kwiaciarnia z dostawą w Poznaniu
  { id: "kf-bouquet-sq", kind: "image", aspect: "1:1", file: "bukiecik_bukiet_1080x1080.jpg", alt: "Bukiet róż i eukaliptusa na białym tle", art: { scene: "product", palette: FLOWERS, icon: "bouquet" } },
  { id: "kf-unboxing", kind: "video", aspect: "9:16", seconds: 15, file: "bukiecik_dostawa_1080x1920.mp4", alt: "Kurier wręcza bukiet, reakcja nagrana telefonem", art: { scene: "ugc", palette: FLOWERS, icon: "bouquet", caption: "Jej mina 🥹" }, frames: [
    { scene: "ugc", palette: FLOWERS, icon: "box", caption: "Dzwonek do drzwi…" },
    { scene: "ugc", palette: FLOWERS, icon: "bouquet", caption: "Jej mina 🥹" },
    { scene: "product", palette: FLOWERS, icon: "gift", overlay: "Dostawa w Poznaniu w 3 h" },
  ] },
  { id: "kf-bouquet-45", kind: "image", aspect: "4:5", file: "bukiecik_bukiet_1080x1350.jpg", alt: "Bukiet w pionowym kadrze, napis „Dostawa dziś”", art: { scene: "product", palette: FLOWERS, icon: "bouquet", overlay: "Dostawa dziś" } },
  { id: "kf-sale", kind: "image", aspect: "1:1", file: "bukiecik_promo_1080x1080.png", alt: "Różowa grafika z napisem „PROMOCJA -20% NA WSZYSTKO!!!”", art: { scene: "text", palette: ["#e0457b", "#ffffff", "#ffe14d"], icon: "tag", overlay: "PROMOCJA -20% NA WSZYSTKO!!!" } },

  // TikTok, Kropka: etui i akcesoria do telefonów, sklep internetowy, grupa 18–29
  { id: "kr-creator-spark", kind: "video", aspect: "9:16", seconds: 19, file: "ola_vibes_post_1080x1920.mp4", alt: "Post twórczyni @ola.vibes: upuszcza telefon ze schodów, telefon w etui Kropka przeżywa", art: { scene: "ugc", palette: CASES, icon: "phone", caption: "Upuściłam telefon ze schodów…" }, frames: [
    { scene: "ugc", palette: CASES, icon: "person", caption: "Upuściłam telefon ze schodów…" },
    { scene: "ugc", palette: CASES, icon: "phone", caption: "…i ani jednej rysy?!" },
    { scene: "product", palette: CASES, icon: "phone", overlay: "Kropka · kod OLA15" },
  ] },
  { id: "kr-drop-test", kind: "video", aspect: "9:16", seconds: 15, file: "kropka_test_upadku_1080x1920.mp4", alt: "Nagranie telefonem: trzy etui, test upadku z wysokości 2 metrów", art: { scene: "ugc", palette: ["#24243e", "#ffffff", "#ffd23f"], icon: "phone", caption: "3 etui, 2 metry. Które przeżyje?" }, frames: [
    { scene: "ugc", palette: ["#24243e", "#ffffff", "#ffd23f"], icon: "phone", caption: "3 etui, 2 metry. Które przeżyje?" },
    { scene: "ugc", palette: ["#24243e", "#ffffff", "#ffd23f"], icon: "box", caption: "Etui nr 3 pękło od razu" },
    { scene: "product", palette: ["#24243e", "#ffffff", "#ffd23f"], icon: "phone", overlay: "Kropka Shield · od 59 zł" },
  ] },
  { id: "kr-spot", kind: "video", aspect: "9:16", seconds: 20, file: "kropka_spot_marki_1080x1920.mp4", alt: "Studyjny spot: przez pierwsze 3 sekundy samo logo na białym tle, potem etui obraca się powoli", art: { scene: "spot", palette: ["#ffffff", "#1b1b2f", "#ff5fa2"], icon: "phone", overlay: "Kropka" }, frames: [
    { scene: "spot", palette: ["#ffffff", "#1b1b2f", "#ff5fa2"], icon: "tag", overlay: "Kropka" },
    { scene: "spot", palette: ["#ffffff", "#1b1b2f", "#ff5fa2"], icon: "phone", overlay: "Design. Ochrona." },
    { scene: "spot", palette: ["#1b1b2f", "#ffffff", "#ff5fa2"], icon: "phone", overlay: "kropkacase.pl" },
  ] },
  { id: "kr-lifestyle", kind: "video", aspect: "9:16", seconds: 16, file: "kropka_miasto_1080x1920.mp4", alt: "Spokojne ujęcia miasta o zachodzie słońca, telefon w etui pojawia się dopiero po kilku sekundach", art: { scene: "lifestyle", palette: ["#2b2d42", "#f8c8dc", "#ff5fa2"], icon: "phone" }, frames: [
    { scene: "lifestyle", palette: ["#2b2d42", "#f8c8dc", "#ff5fa2"], icon: "tree" },
    { scene: "lifestyle", palette: ["#2b2d42", "#f8c8dc", "#ff5fa2"], icon: "person" },
    { scene: "product", palette: ["#2b2d42", "#f8c8dc", "#ff5fa2"], icon: "phone", overlay: "Kolekcja Miasto" },
  ] },
  { id: "kr-product-sq", kind: "image", aspect: "1:1", file: "kropka_etui_1080x1080.jpg", alt: "Trzy etui w pastelowych kolorach na jasnym tle, z ceną", art: { scene: "product", palette: ["#f6f1ff", "#1b1b2f", "#ff5fa2"], icon: "phone", overlay: "od 59 zł" } },
  { id: "kr-banner", kind: "video", aspect: "16:9", seconds: 30, file: "kropka_reklama_tv_1920x1080.mp4", alt: "Poziomy spot telewizyjny z lektorem i napisem „Nowa kolekcja jesień”", art: { scene: "text", palette: ["#ff5fa2", "#ffffff", "#1b1b2f"], icon: "phone", overlay: "NOWA KOLEKCJA JESIEŃ" }, frames: [
    { scene: "spot", palette: ["#ff5fa2", "#ffffff", "#1b1b2f"], icon: "tag", overlay: "Kropka" },
    { scene: "text", palette: ["#ff5fa2", "#ffffff", "#1b1b2f"], icon: "phone", overlay: "NOWA KOLEKCJA JESIEŃ" },
    { scene: "product", palette: ["#ff5fa2", "#ffffff", "#1b1b2f"], icon: "phone", overlay: "kropkacase.pl" },
  ] },

  // TikTok, Sznurówka: sklep z limitowanymi sneakersami (napraw konto)
  { id: "sn-unbox", kind: "video", aspect: "9:16", seconds: 14, file: "sznurowka_unboxing_1080x1920.mp4", alt: "Unboxing nagrany telefonem: „Te buty wyprzedały się w 4 minuty”", art: { scene: "ugc", palette: KICKS, icon: "box", caption: "Wyprzedały się w 4 minuty" }, frames: [
    { scene: "ugc", palette: KICKS, icon: "box", caption: "Wyprzedały się w 4 minuty" },
    { scene: "ugc", palette: KICKS, icon: "shoe", caption: "Mamy ostatnie 12 par" },
    { scene: "product", palette: KICKS, icon: "shoe", overlay: "sznurowka.pl · dostawa 24 h" },
  ] },
  { id: "sn-legit", kind: "video", aspect: "9:16", seconds: 21, file: "sznurowka_legit_check_1080x1920.mp4", alt: "Sprzedawca pokazuje, jak odróżnić oryginalne buty od podróbki", art: { scene: "ugc", palette: ["#0d1b2a", "#ffffff", "#25c2a0"], icon: "shoe", caption: "Oryginał czy podróbka? Patrz na metkę" }, frames: [
    { scene: "ugc", palette: ["#0d1b2a", "#ffffff", "#25c2a0"], icon: "shoe", caption: "Oryginał czy podróbka?" },
    { scene: "ugc", palette: ["#0d1b2a", "#ffffff", "#25c2a0"], icon: "tag", caption: "Patrz na metkę i szwy" },
    { scene: "product", palette: ["#0d1b2a", "#ffffff", "#25c2a0"], icon: "shoe", overlay: "Każda para sprawdzona" },
  ] },
  { id: "sn-yt", kind: "video", aspect: "16:9", seconds: 45, file: "sznurowka_kolekcja_youtube_1920x1080.mp4", alt: "Poziomy film z YouTube: przegląd kolekcji na półkach sklepu", art: { scene: "lifestyle", palette: ["#151515", "#3a3a3a", "#25c2a0"], icon: "shoe" }, frames: [
    { scene: "spot", palette: ["#151515", "#f5f5f0", "#25c2a0"], icon: "tag", overlay: "Sznurówka" },
    { scene: "lifestyle", palette: ["#151515", "#3a3a3a", "#25c2a0"], icon: "shoe" },
    { scene: "product", palette: ["#f5f5f0", "#151515", "#25c2a0"], icon: "shoe", overlay: "Kolekcja 2026" },
  ] },
  { id: "sn-square", kind: "image", aspect: "1:1", file: "sznurowka_but_1080x1080.jpg", alt: "But na białym tle z ceną", art: { scene: "product", palette: ["#f5f5f0", "#151515", "#25c2a0"], icon: "shoe", overlay: "899 zł" } },
  { id: "sn-logo", kind: "video", aspect: "9:16", seconds: 25, file: "sznurowka_intro_logo_1080x1920.mp4", alt: "Animowane logo sklepu przez pierwsze 4 sekundy, potem zdjęcia butów", art: { scene: "spot", palette: KICKS, icon: "tag", overlay: "Sznurówka" }, frames: [
    { scene: "spot", palette: KICKS, icon: "tag", overlay: "Sznurówka" },
    { scene: "spot", palette: KICKS, icon: "tag", overlay: "Sznurówka · est. 2019" },
    { scene: "product", palette: KICKS, icon: "shoe" },
  ] },
];

const BY_ID = new Map(CREATIVES.map((c) => [c.id, c]));

export function creativeOf(id: string): LibraryCreative | undefined {
  return BY_ID.get(id);
}

export function libraryAspect(id: string): Aspect | undefined {
  return BY_ID.get(id)?.aspect;
}
