/**
 * Biblioteka kreacji: obrazy i filmy rysowane jako SVG (components/ads/creative/CreativeArt.tsx), bez zdjęć z sieci.
 * Tu są tylko cechy widoczne dla ucznia. Ukryte cechy (siła hooka, natywność) są w hidden.ts, tylko na serwerze.
 */
import type { Aspect } from "../model";

export type CreativeIcon = "bike" | "wrench" | "cup" | "croissant" | "bouquet" | "gift" | "tag" | "snow" | "tree" | "phone" | "person" | "box";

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
];

const BY_ID = new Map(CREATIVES.map((c) => [c.id, c]));

export function creativeOf(id: string): LibraryCreative | undefined {
  return BY_ID.get(id);
}

export function libraryAspect(id: string): Aspect | undefined {
  return BY_ID.get(id)?.aspect;
}
