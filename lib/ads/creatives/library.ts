/**
 * Biblioteka kreacji: obrazy i filmy rysowane jako SVG (components/ads/creative/CreativeArt.tsx), bez zdjęć z sieci.
 * Tu są tylko cechy widoczne dla ucznia. Ukryte cechy (siła hooka, natywność) są w hidden.ts, tylko na serwerze.
 */
import type { Aspect } from "../model";

export type CreativeIcon = "bike" | "wrench" | "cup" | "croissant" | "bouquet" | "gift" | "tag" | "snow" | "tree" | "phone" | "person" | "box" | "shoe" | "paw" | "candle" | "lock" | "sock" | "truck" | "keyboard" | "dice" | "spool" | "chart" | "doc" | "handshake";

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
const GROOM: [string, string, string] = ["#eaf6f4", "#1f3b4d", "#f28c38"];
const CANDLE: [string, string, string] = ["#2b2118", "#fbefd9", "#f5a623"];
const SOCKS: [string, string, string] = ["#fff4e0", "#24324a", "#ff4f6d"];
const ESCAPE: [string, string, string] = ["#141821", "#f2efe6", "#e8b931"];
const KEEB: [string, string, string] = ["#1f2937", "#f9fafb", "#f97316"];
const SPOOL: [string, string, string] = ["#14532d", "#f0fdf4", "#22c55e"];
const DICE: [string, string, string] = ["#2e1f3b", "#f5f0ff", "#c084fc"];
const KADRY: [string, string, string] = ["#0b2540", "#f5f8fc", "#2f9e8f"];
const BIURO: [string, string, string] = ["#f4f6f2", "#1f3a2e", "#e0a526"];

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
    { scene: "product", palette: CASES, icon: "phone", overlay: "Kropka · kod w opisie" },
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

  // Gra „Wojna agencji”, Meta: salon groomerski „Pazurek” (rezerwacje wizyt)
  { id: "pz-reel", kind: "video", aspect: "9:16", seconds: 14, file: "pazurek_metamorfoza_1080x1920.mp4", alt: "Groomerka nagrana telefonem: kudłaty pies wchodzi do salonu, po godzinie wychodzi puszysty", art: { scene: "ugc", palette: GROOM, icon: "paw", caption: "Wszedł kudłaty, zobacz, jak wyszedł" }, frames: [
    { scene: "ugc", palette: GROOM, icon: "paw", caption: "Wszedł kudłaty…" },
    { scene: "ugc", palette: GROOM, icon: "person", caption: "Kąpiel, strzyżenie, pazurki" },
    { scene: "product", palette: GROOM, icon: "paw", overlay: "Wolne terminy w tym tygodniu" },
  ] },
  { id: "pz-photo", kind: "image", aspect: "4:5", file: "pazurek_pies_po_strzyzeniu_1080x1350.jpg", alt: "Puszysty pies po strzyżeniu na jasnym tle, plakietka „Rezerwacja online”", art: { scene: "product", palette: GROOM, icon: "paw", overlay: "Rezerwacja online" } },
  { id: "pz-price", kind: "image", aspect: "1:1", file: "pazurek_cennik_1080x1080.png", alt: "Grafika z cennikiem usług drobnym drukiem", art: { scene: "text", palette: ["#1f3b4d", "#ffffff", "#f28c38"], icon: "paw", overlay: "CENNIK · kąpiel 90 · strzyżenie 140 · pazurki 30 · kąpiel kota 120 · rozczesywanie 60" } },
  { id: "pz-stock", kind: "image", aspect: "1.91:1", file: "stock_kot_w_koszyku.jpg", alt: "Zdjęcie stockowe kota w wiklinowym koszyku", art: { scene: "lifestyle", palette: ["#3d5a4a", "#f6e3c5", "#f28c38"], icon: "paw" } },

  // Gra „Wojna agencji”, TikTok: świece sojowe „Knot” (sklep internetowy)
  { id: "kn-pour", kind: "video", aspect: "9:16", seconds: 16, file: "knot_nalewanie_wosku_1080x1920.mp4", alt: "Nagranie telefonem z bliska: ręczne nalewanie wosku do szklanki, słychać trzask drewnianego knota", art: { scene: "ugc", palette: CANDLE, icon: "candle", caption: "Posłuchaj tego trzasku" }, frames: [
    { scene: "ugc", palette: CANDLE, icon: "candle", caption: "Posłuchaj tego trzasku" },
    { scene: "ugc", palette: CANDLE, icon: "person", caption: "Wosk sojowy, knot z drewna" },
    { scene: "product", palette: CANDLE, icon: "candle", overlay: "Knot · od 49 zł" },
  ] },
  { id: "kn-unbox", kind: "video", aspect: "9:16", seconds: 18, file: "knot_paczka_1080x1920.mp4", alt: "Klientka rozpakowuje paczkę: trzy świece i odręczna karteczka", art: { scene: "ugc", palette: ["#3a2c3f", "#fbefd9", "#f5a623"], icon: "box", caption: "Otwieram paczkę od Knot" }, frames: [
    { scene: "ugc", palette: ["#3a2c3f", "#fbefd9", "#f5a623"], icon: "box", caption: "Otwieram paczkę od Knot" },
    { scene: "ugc", palette: ["#3a2c3f", "#fbefd9", "#f5a623"], icon: "candle", caption: "Pachnie na cały pokój" },
    { scene: "product", palette: ["#3a2c3f", "#fbefd9", "#f5a623"], icon: "gift", overlay: "Zestaw 3 świec · 129 zł" },
  ] },
  { id: "kn-spot", kind: "video", aspect: "9:16", seconds: 20, file: "knot_spot_marki_1080x1920.mp4", alt: "Studyjny spot: przez pierwsze 3 sekundy samo logo na kremowym tle, potem świeca powoli się obraca", art: { scene: "spot", palette: ["#fbefd9", "#2b2118", "#f5a623"], icon: "candle", overlay: "Knot" }, frames: [
    { scene: "spot", palette: ["#fbefd9", "#2b2118", "#f5a623"], icon: "tag", overlay: "Knot" },
    { scene: "spot", palette: ["#fbefd9", "#2b2118", "#f5a623"], icon: "candle", overlay: "Spokój. Zapach." },
    { scene: "spot", palette: ["#2b2118", "#fbefd9", "#f5a623"], icon: "candle", overlay: "knot-swiece.pl" },
  ] },
  { id: "kn-catalog", kind: "image", aspect: "1:1", file: "knot_swiece_1080x1080.jpg", alt: "Trzy świece w szklankach na jasnym tle, z ceną", art: { scene: "product", palette: ["#fbefd9", "#2b2118", "#f5a623"], icon: "candle", overlay: "od 49 zł" } },
  { id: "kn-lifestyle", kind: "video", aspect: "16:9", seconds: 30, file: "knot_wieczor_youtube_1920x1080.mp4", alt: "Poziomy film z YouTube: spokojne ujęcia salonu o zmierzchu, świeca pojawia się dopiero pod koniec", art: { scene: "lifestyle", palette: ["#4a3a2a", "#f3d9a4", "#f5a623"], icon: "candle" }, frames: [
    { scene: "lifestyle", palette: ["#4a3a2a", "#f3d9a4", "#f5a623"], icon: "tree" },
    { scene: "lifestyle", palette: ["#4a3a2a", "#f3d9a4", "#f5a623"], icon: "person" },
    { scene: "product", palette: ["#4a3a2a", "#f3d9a4", "#f5a623"], icon: "candle", overlay: "Kolekcja Wieczór" },
  ] },

  // Gra „Wojna agencji”, TikTok, napraw konto: kolorowe skarpetki „Skarpetkowo”
  { id: "sk-try", kind: "video", aspect: "9:16", seconds: 15, file: "skarpetkowo_3_pary_1080x1920.mp4", alt: "Nagranie telefonem: dziewczyna zakłada po kolei trzy pary kolorowych skarpetek", art: { scene: "ugc", palette: SOCKS, icon: "sock", caption: "3 pary na nudny poniedziałek" }, frames: [
    { scene: "ugc", palette: SOCKS, icon: "sock", caption: "3 pary na nudny poniedziałek" },
    { scene: "ugc", palette: SOCKS, icon: "person", caption: "Która jest Twoja?" },
    { scene: "product", palette: SOCKS, icon: "sock", overlay: "Skarpetkowo · 3 pary 59 zł" },
  ] },
  { id: "sk-gift", kind: "video", aspect: "9:16", seconds: 17, file: "skarpetkowo_prezent_1080x1920.mp4", alt: "Syn wręcza tacie pudełko skarpetek z wzorem wędkarza, tata się śmieje", art: { scene: "ugc", palette: ["#24324a", "#fff4e0", "#ffcf3f"], icon: "gift", caption: "Prezent dla taty, który ma wszystko" }, frames: [
    { scene: "ugc", palette: ["#24324a", "#fff4e0", "#ffcf3f"], icon: "gift", caption: "Prezent dla taty, który ma wszystko" },
    { scene: "ugc", palette: ["#24324a", "#fff4e0", "#ffcf3f"], icon: "sock", caption: "…skarpetki z jego hobby" },
    { scene: "product", palette: ["#24324a", "#fff4e0", "#ffcf3f"], icon: "box", overlay: "Pudełko prezentowe · 79 zł" },
  ] },
  { id: "sk-tv", kind: "video", aspect: "16:9", seconds: 30, file: "skarpetkowo_spot_tv_1920x1080.mp4", alt: "Poziomy spot telewizyjny z lektorem: skarpetki na sznurku, logo na początku i na końcu", art: { scene: "spot", palette: ["#ff4f6d", "#ffffff", "#24324a"], icon: "sock", overlay: "Skarpetkowo" }, frames: [
    { scene: "spot", palette: ["#ff4f6d", "#ffffff", "#24324a"], icon: "tag", overlay: "Skarpetkowo" },
    { scene: "spot", palette: ["#ff4f6d", "#ffffff", "#24324a"], icon: "sock", overlay: "Kolorowo na co dzień" },
    { scene: "spot", palette: ["#24324a", "#ffffff", "#ff4f6d"], icon: "sock", overlay: "skarpetkowo.pl" },
  ] },
  { id: "sk-flat", kind: "image", aspect: "1:1", file: "skarpetkowo_pary_1080x1080.jpg", alt: "Sześć par skarpetek ułożonych na jasnym tle, z ceną", art: { scene: "product", palette: ["#fff4e0", "#24324a", "#ff4f6d"], icon: "sock", overlay: "od 19 zł" } },

  // Gra „Wojna agencji”, finał (boss): escape room „Zamknięci” we Wrocławiu, wspólne dla Meta i TikToka
  { id: "zm-reaction", kind: "video", aspect: "9:16", seconds: 16, file: "zamknieci_ostatnie_30_sekund_1080x1920.mp4", alt: "Nagranie z kamery w pokoju: drużyna otwiera ostatnią kłódkę, gdy na zegarze zostało 30 sekund", art: { scene: "ugc", palette: ESCAPE, icon: "lock", caption: "Zostało 30 sekund…" }, frames: [
    { scene: "ugc", palette: ESCAPE, icon: "lock", caption: "Zostało 30 sekund…" },
    { scene: "ugc", palette: ESCAPE, icon: "person", caption: "Ostatnia kłódka!" },
    { scene: "product", palette: ESCAPE, icon: "lock", overlay: "Nowy pokój: Laboratorium" },
  ] },
  { id: "zm-pov", kind: "video", aspect: "9:16", seconds: 13, file: "zamknieci_pov_1080x1920.mp4", alt: "Nagranie telefonem z perspektywy gracza: drzwi się zamykają, na ekranie startuje zegar 60:00", art: { scene: "ugc", palette: ["#1d1030", "#f2efe6", "#e8b931"], icon: "lock", caption: "POV: masz 60 minut, żeby wyjść" }, frames: [
    { scene: "ugc", palette: ["#1d1030", "#f2efe6", "#e8b931"], icon: "lock", caption: "POV: masz 60 minut, żeby wyjść" },
    { scene: "ugc", palette: ["#1d1030", "#f2efe6", "#e8b931"], icon: "box", caption: "Co jest w tej skrzyni?" },
    { scene: "product", palette: ["#1d1030", "#f2efe6", "#e8b931"], icon: "lock", overlay: "Zamknięci · Wrocław" },
  ] },
  { id: "zm-group", kind: "image", aspect: "4:5", file: "zamknieci_druzyna_1080x1350.jpg", alt: "Zdjęcie drużyny po wyjściu z pokoju, z tabliczką z czasem 58:12", art: { scene: "ugc", palette: ["#e9e4d8", "#141821", "#e8b931"], icon: "person", caption: "Wyszliśmy w 58:12" } },
  { id: "zm-trailer", kind: "video", aspect: "16:9", seconds: 40, file: "zamknieci_zwiastun_1920x1080.mp4", alt: "Poziomy, filmowy zwiastun pokoju z muzyką i logo na początku", art: { scene: "spot", palette: ESCAPE, icon: "lock", overlay: "Laboratorium" }, frames: [
    { scene: "spot", palette: ESCAPE, icon: "tag", overlay: "Zamknięci" },
    { scene: "lifestyle", palette: ["#141821", "#3a4256", "#e8b931"], icon: "lock" },
    { scene: "spot", palette: ESCAPE, icon: "lock", overlay: "Laboratorium" },
  ] },
  { id: "zm-text", kind: "image", aspect: "1:1", file: "zamknieci_promo_1080x1080.png", alt: "Żółta grafika z dużym napisem „ESCAPE ROOM!!! NAJLEPSZA ZABAWA!!!”", art: { scene: "text", palette: ["#e8b931", "#141821", "#ffffff"], icon: "lock", overlay: "ESCAPE ROOM!!! NAJLEPSZA ZABAWA!!!" } },
  { id: "zm-logo", kind: "video", aspect: "9:16", seconds: 22, file: "zamknieci_intro_logo_1080x1920.mp4", alt: "Animowane logo przez pierwsze 4 sekundy, potem zdjęcia pokoi", art: { scene: "spot", palette: ESCAPE, icon: "tag", overlay: "Zamknięci" }, frames: [
    { scene: "spot", palette: ESCAPE, icon: "tag", overlay: "Zamknięci" },
    { scene: "spot", palette: ESCAPE, icon: "tag", overlay: "Zamknięci · escape room" },
    { scene: "product", palette: ESCAPE, icon: "lock" },
  ] },
  { id: "zm-stock", kind: "image", aspect: "1.91:1", file: "stock_klodka.jpg", alt: "Zdjęcie stockowe zardzewiałej kłódki na drzwiach", art: { scene: "lifestyle", palette: ["#3a4256", "#c9c2b0", "#e8b931"], icon: "lock" } },

  // Reddit, brief: klawiatury mechaniczne „KlawiszLab” (Kraków, sklep internetowy)
  { id: "kl-desk", kind: "image", aspect: "4:5", file: "klawiszlab_biurko_1080x1350.jpg", alt: "Zdjęcie z biurka nagrane telefonem: złożona klawiatura KlawiszLab, obok kubek i kable, podpis jak w poście", art: { scene: "ugc", palette: KEEB, icon: "keyboard", caption: "Złożyłem ją w weekend" } },
  { id: "kl-sound", kind: "video", aspect: "1:1", seconds: 21, file: "klawiszlab_sound_test_1080x1080.mp4", alt: "Sound test z bliska: palce piszą na klawiaturze, słychać przełączniki, na ekranie nazwa przełącznika", art: { scene: "ugc", palette: KEEB, icon: "keyboard", caption: "Sound test: przełączniki Tactile 62 g" }, frames: [
    { scene: "ugc", palette: KEEB, icon: "keyboard", caption: "Posłuchajcie tego (dźwięk ON)" },
    { scene: "ugc", palette: KEEB, icon: "keyboard", caption: "Tactile 62 g, nasmarowane" },
    { scene: "product", palette: KEEB, icon: "keyboard", overlay: "KlawiszLab K65 · od 549 zł" },
  ] },
  { id: "kl-product", kind: "image", aspect: "1:1", file: "klawiszlab_k65_1080x1080.jpg", alt: "Klawiatura K65 na białym tle z ceną", art: { scene: "product", palette: ["#f3f4f6", "#1f2937", "#f97316"], icon: "keyboard", overlay: "od 549 zł" } },
  { id: "kl-promo", kind: "image", aspect: "1:1", file: "klawiszlab_mega_promocja_1080x1080.png", alt: "Pomarańczowa grafika z napisem „MEGA PROMOCJA!!! -25% TYLKO DZIŚ”", art: { scene: "text", palette: ["#f97316", "#ffffff", "#1f2937"], icon: "keyboard", overlay: "MEGA PROMOCJA!!! -25% TYLKO DZIŚ" } },
  { id: "kl-stock", kind: "image", aspect: "1.91:1", file: "stock_biuro_laptop.jpg", alt: "Zdjęcie stockowe: uśmiechnięci ludzie w biurze przy laptopach, klawiatury nie widać", art: { scene: "lifestyle", palette: ["#dbe4ee", "#5b7083", "#f97316"], icon: "person" } },
  { id: "kl-tiktok", kind: "video", aspect: "9:16", seconds: 15, file: "klawiszlab_tiktok_1080x1920.mp4", alt: "Pionowy film z TikToka: szybkie cięcia, muzyka, logo na początku", art: { scene: "spot", palette: ["#111827", "#f9fafb", "#f97316"], icon: "keyboard", overlay: "KlawiszLab" }, frames: [
    { scene: "spot", palette: ["#111827", "#f9fafb", "#f97316"], icon: "tag", overlay: "KlawiszLab" },
    { scene: "spot", palette: ["#111827", "#f9fafb", "#f97316"], icon: "keyboard" },
    { scene: "product", palette: ["#111827", "#f9fafb", "#f97316"], icon: "keyboard", overlay: "klawiszlab.pl" },
  ] },

  // Reddit, napraw konto: filamenty do druku 3D „Filamentownia” (Łódź)
  { id: "fl-benchy", kind: "image", aspect: "1:1", file: "filamentownia_benchy_1080x1080.jpg", alt: "Zbliżenie wydruku testowego (łódka) na stole drukarki, widać równe warstwy, podpis z ustawieniami", art: { scene: "ugc", palette: SPOOL, icon: "spool", caption: "PETG, 0,2 mm, 240°C: zero nitek" } },
  { id: "fl-timelapse", kind: "video", aspect: "1:1", seconds: 24, file: "filamentownia_timelapse_1080x1080.mp4", alt: "Timelapse wydruku nagrany telefonem: model rośnie warstwa po warstwie", art: { scene: "ugc", palette: SPOOL, icon: "spool", caption: "8 godzin w 20 sekund" }, frames: [
    { scene: "ugc", palette: SPOOL, icon: "spool", caption: "Start wydruku…" },
    { scene: "ugc", palette: SPOOL, icon: "box", caption: "Warstwa 412 z 900" },
    { scene: "product", palette: SPOOL, icon: "spool", overlay: "Filamentownia · PETG 1 kg" },
  ] },
  { id: "fl-spools", kind: "image", aspect: "4:5", file: "filamentownia_polka_1080x1350.jpg", alt: "Szpule filamentu w kolorach na półce w warsztacie, zdjęcie telefonem", art: { scene: "product", palette: ["#e8f3ef", "#14532d", "#22c55e"], icon: "spool" } },
  { id: "fl-sale", kind: "image", aspect: "1:1", file: "filamentownia_wyprzedaz_1080x1080.png", alt: "Zielona grafika z napisem „WYPRZEDAŻ!!! FILAMENT -20%!!!”", art: { scene: "text", palette: ["#16a34a", "#ffffff", "#facc15"], icon: "spool", overlay: "WYPRZEDAŻ!!! FILAMENT -20%!!!" } },
  { id: "fl-stock", kind: "image", aspect: "1.91:1", file: "stock_fabryka_robot.jpg", alt: "Zdjęcie stockowe futurystycznej fabryki z ramieniem robota, bez drukarki 3D", art: { scene: "lifestyle", palette: ["#1e293b", "#94a3b8", "#22c55e"], icon: "box" } },

  // Reddit, krótki brief (gra): kości do gier fabularnych „Smocza Kość”
  { id: "dc-roll", kind: "video", aspect: "1:1", seconds: 14, file: "smocza_kosc_rzut_1080x1080.mp4", alt: "Zbliżenie nagrane telefonem: komplet kości z żywicy toczy się po macie, na końcu wypada 20", art: { scene: "ugc", palette: DICE, icon: "dice", caption: "Nat 20 za pierwszym razem" }, frames: [
    { scene: "ugc", palette: DICE, icon: "dice", caption: "Nowy komplet, pierwszy rzut…" },
    { scene: "ugc", palette: DICE, icon: "dice", caption: "Nat 20 za pierwszym razem" },
    { scene: "product", palette: DICE, icon: "dice", overlay: "Smocza Kość · komplet 7 kości" },
  ] },
  { id: "dc-session", kind: "image", aspect: "4:5", file: "smocza_kosc_sesja_1080x1350.jpg", alt: "Zdjęcie z sesji: kości na karcie postaci, obok figurka i notatki mistrza gry", art: { scene: "ugc", palette: ["#2e1f3b", "#f5f0ff", "#c084fc"], icon: "dice", caption: "Nasza drużyna i nowe kości" } },
  { id: "dc-catalog", kind: "image", aspect: "1:1", file: "smocza_kosc_komplety_1080x1080.jpg", alt: "Trzy komplety kości na jasnym tle z ceną", art: { scene: "product", palette: ["#f5f0ff", "#2e1f3b", "#a855f7"], icon: "dice", overlay: "od 69 zł" } },
  { id: "dc-stock", kind: "image", aspect: "1.91:1", file: "stock_rodzina_planszowka.jpg", alt: "Zdjęcie stockowe: uśmiechnięta rodzina przy grze planszowej, kości do RPG nie widać", art: { scene: "lifestyle", palette: ["#fde68a", "#78350f", "#a855f7"], icon: "person" } },

  // LinkedIn, brief: oprogramowanie kadrowo-płacowe „Kadrowo” (SaaS B2B, Wrocław)
  { id: "kd-dashboard", kind: "image", aspect: "1.91:1", file: "kadrowo_lista_plac_1200x628.png", alt: "Zrzut ekranu Kadrowo: lista płac na 120 osób gotowa, obok licznik „15 min” i podpis „Zamknij płace przed kawą”", art: { scene: "product", palette: ["#f5f8fc", "#0b2540", "#2f9e8f"], icon: "chart", overlay: "Lista płac w 15 minut" } },
  { id: "kd-quote", kind: "image", aspect: "1:1", file: "kadrowo_klientka_1080x1080.jpg", alt: "Zdjęcie kierowniczki działu kadr przy biurku i jej cytat: „Płace dla 180 osób zamykamy w jeden dzień zamiast trzech”", art: { scene: "ugc", palette: KADRY, icon: "person", caption: "„Płace zamykamy w 1 dzień, nie w 3”" } },
  { id: "kd-report", kind: "image", aspect: "4:5", file: "kadrowo_raport_2027_1080x1350.png", alt: "Okładka raportu „Płace 2027: 7 zmian w przepisach, które musisz wdrożyć” z logo Kadrowo", art: { scene: "product", palette: ["#ffffff", "#0b2540", "#2f9e8f"], icon: "doc", overlay: "Płace 2027: 7 zmian w przepisach" } },
  { id: "kd-demo", kind: "video", aspect: "1:1", seconds: 40, file: "kadrowo_demo_1080x1080.mp4", alt: "Film: specjalistka ds. płac pokazuje na ekranie, jak w trzech krokach zamyka listę płac", art: { scene: "ugc", palette: KADRY, icon: "chart", caption: "Lista płac w 3 krokach" }, frames: [
    { scene: "ugc", palette: KADRY, icon: "person", caption: "Koniec miesiąca? Pokażę, jak to robimy" },
    { scene: "product", palette: ["#f5f8fc", "#0b2540", "#2f9e8f"], icon: "chart", overlay: "Krok 2: import czasu pracy" },
    { scene: "product", palette: KADRY, icon: "chart", overlay: "Kadrowo · demo 20 min" },
  ] },
  { id: "kd-stock", kind: "image", aspect: "1.91:1", file: "stock_uscisk_dloni.jpg", alt: "Zdjęcie stockowe: dwie dłonie w uścisku na tle biurowca, bez produktu i bez tekstu", art: { scene: "lifestyle", palette: ["#dbe4ee", "#3c4f63", "#2f9e8f"], icon: "handshake" } },
  { id: "kd-meme", kind: "image", aspect: "1:1", file: "kadrowo_mem_1080x1080.png", alt: "Mem: kot w panice i napis „KIEDY JEST 28. I NIKT NIE ZAMKNĄŁ PŁAC 😱😱😱”", art: { scene: "text", palette: ["#fde047", "#111827", "#ef4444"], icon: "tag", overlay: "KIEDY JEST 28. I NIKT NIE ZAMKNĄŁ PŁAC" } },
  { id: "kd-tiktok", kind: "video", aspect: "9:16", seconds: 15, file: "kadrowo_tiktok_trend_1080x1920.mp4", alt: "Pionowy film z TikToka: pracownicy tańczą trend do muzyki, logo Kadrowo na końcu", art: { scene: "spot", palette: ["#111827", "#f9fafb", "#2f9e8f"], icon: "person", overlay: "Kadrowo" }, frames: [
    { scene: "spot", palette: ["#111827", "#f9fafb", "#2f9e8f"], icon: "person", overlay: "POV: piątek w kadrach" },
    { scene: "spot", palette: ["#111827", "#f9fafb", "#2f9e8f"], icon: "person" },
    { scene: "product", palette: ["#111827", "#f9fafb", "#2f9e8f"], icon: "tag", overlay: "kadrowo.pl" },
  ] },

  // LinkedIn, napraw konto: biuro rachunkowe online „BiuroLiczy” (Poznań)
  { id: "bl-team", kind: "image", aspect: "1:1", file: "biuroliczy_zespol_1080x1080.jpg", alt: "Zdjęcie zespołu księgowych przy biurku z podpisem „Ania i Marek: Twoja księgowość w jednym miejscu”", art: { scene: "ugc", palette: BIURO, icon: "person", caption: "Ania i Marek, Wasi księgowi" } },
  { id: "bl-calc", kind: "image", aspect: "1.91:1", file: "biuroliczy_kalkulator_1200x628.png", alt: "Grafika z kalkulatorem kosztów: „Ile zapłacisz za księgowość spółki z o.o.? Policz w 1 minutę”", art: { scene: "product", palette: ["#ffffff", "#1f3a2e", "#e0a526"], icon: "chart", overlay: "Policz koszt księgowości w 1 minutę" } },
  { id: "bl-guide", kind: "image", aspect: "4:5", file: "biuroliczy_poradnik_1080x1350.png", alt: "Okładka poradnika „Jednoosobowa spółka czy JDG? Porównanie podatków 2027”", art: { scene: "product", palette: BIURO, icon: "doc", overlay: "Spółka czy JDG? Podatki 2027" } },
  { id: "bl-stock", kind: "image", aspect: "1.91:1", file: "stock_kalkulator_dlugopis.jpg", alt: "Zdjęcie stockowe kalkulatora i długopisu na wydrukach, bez ludzi i bez tekstu", art: { scene: "lifestyle", palette: ["#e5e7eb", "#4b5563", "#e0a526"], icon: "box" } },
];

const BY_ID = new Map(CREATIVES.map((c) => [c.id, c]));

export function creativeOf(id: string): LibraryCreative | undefined {
  return BY_ID.get(id);
}

export function libraryAspect(id: string): Aspect | undefined {
  return BY_ID.get(id)?.aspect;
}
