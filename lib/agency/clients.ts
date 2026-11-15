import type { PlatformId } from "@/lib/ads/model";
import type { RoundId } from "./rules";

/**
 * Klienci „Wojny agencji”: każdy to scenariusz symulatora (lib/ads/scenarios) w wariancie agencji, z honorarium
 * i miejscem na mapie miasta (x, y w procentach planszy). Wszyscy klienci są na mapie od startu; `round` to
 * runda, do której klient tematycznie pasuje (np. sprzedaż na Black Friday), a dla finału (4) runda, od której
 * zlecenie da się przyjąć. Finał to jeden klient z trzema kampaniami.
 */
export type AgencyClient = {
  id: string;
  name: string;
  /** Jedno zdanie na pinezce mapy. */
  pitch: string;
  round: RoundId;
  fee: number;
  platform: PlatformId | "multi";
  kind: "brief" | "fix";
  premium?: boolean;
  /** Scenariusz symulatora; w finale po jednym na platformę. */
  scenarios: string[];
  x: number;
  y: number;
  district: string;
};

export const CLIENTS: AgencyClient[] = [
  // Runda 1: krótkie zlecenia (ok. 10 min) na rozgrzewkę, po jednym na platformę, plus kawiarnia.
  { id: "pazurek", name: "Pazurek", pitch: "Groomer ma wolne terminy i chce rezerwacji.", round: 1, fee: 1000, platform: "meta", kind: "brief", scenarios: ["meta-brief-pazurek"], x: 13, y: 16, district: "Stare Miasto" },
  { id: "knot", name: "Knot", pitch: "Świece sojowe ze sklepu internetowego wchodzą na TikToka.", round: 1, fee: 1000, platform: "tiktok", kind: "brief", scenarios: ["tiktok-brief-knot"], x: 38, y: 16, district: "Kampus" },
  { id: "smocza-kosc", name: "Smocza Kość", pitch: "Rękodzielniczka chce sprzedać kości do RPG graczom z Reddita.", round: 1, fee: 1000, platform: "reddit", kind: "brief", scenarios: ["reddit-brief-kosc"], x: 71, y: 50, district: "Kampus" },
  { id: "lekki-karton", name: "Lekki Karton", pitch: "Firma przeprowadzkowa chce telefonów z wyszukiwarki.", round: 1, fee: 1100, platform: "google", kind: "brief", scenarios: ["google-brief-karton"], x: 62, y: 16, district: "Przemysłowa" },
  { id: "ziarno", name: "Ziarno", pitch: "Nowa kawiarnia chce gości z okolicy.", round: 1, fee: 1200, platform: "meta", kind: "brief", scenarios: ["meta-brief-kawiarnia"], x: 11, y: 50, district: "Rynek" },
  // Runda 2 (Black Friday): sprzedaż i pierwsze „napraw konto”.
  { id: "szprycha", name: "Szprycha", pitch: "Serwis rowerowy chce sprzedać na Black Friday.", round: 2, fee: 2000, platform: "meta", kind: "brief", scenarios: ["meta-brief-szprycha"], x: 13, y: 84, district: "Bulwary" },
  { id: "kropka", name: "Kropka", pitch: "Marka etui wchodzi na TikToka z twórczynią.", round: 2, fee: 2000, platform: "tiktok", kind: "brief", scenarios: ["tiktok-brief-kropka"], x: 87, y: 16, district: "Centrum" },
  { id: "skarpetkowo", name: "Skarpetkowo", pitch: "Sklep ze skarpetkami przepala budżet na TikToku.", round: 2, fee: 1200, platform: "tiktok", kind: "fix", scenarios: ["tiktok-fix-skarpetkowo"], x: 38, y: 84, district: "Nadodrze" },
  { id: "bukiecik", name: "Bukiecik", pitch: "Kwiaciarnia płaci za reklamy i nie ma zamówień.", round: 2, fee: 1500, platform: "meta", kind: "fix", scenarios: ["meta-fix-kwiaciarnia"], x: 87, y: 50, district: "Osiedle Wschód" },
  // Runda 3 (kryzys): dłuższe i trudniejsze zlecenia, dwa dla agencji z reputacją.
  { id: "szybki-kran", name: "Szybki Kran", pitch: "Hydraulik chce telefonów od ludzi z cieknącym kranem.", round: 3, fee: 1800, platform: "google", kind: "brief", premium: true, scenarios: ["google-brief-hydraulik"], x: 62, y: 84, district: "Osiedle Zachód" },
  { id: "sznurowka", name: "Sznurówka", pitch: "Sklep ze sneakersami traci pieniądze na TikToku.", round: 3, fee: 1600, platform: "tiktok", kind: "fix", scenarios: ["tiktok-fix-sznurowka"], x: 30, y: 50, district: "Plac Grunwaldzki" },
  { id: "agd-medyk", name: "AGD Medyk", pitch: "Serwis AGD przepala budżet w Google.", round: 3, fee: 2200, platform: "google", kind: "fix", premium: true, scenarios: ["google-fix-agd"], x: 87, y: 84, district: "Przemysłowa" },
  // Finał: escape room „Zamknięci”, jeden budżet na trzy platformy (lib/ads/scenarios/boss.ts).
  { id: "zamknieci", name: "Zamknięci", pitch: "Escape room otwiera nowy pokój: jeden budżet, trzy platformy.", round: 4, fee: 3000, platform: "multi", kind: "brief", scenarios: ["boss-zamknieci-meta", "boss-zamknieci-tiktok", "boss-zamknieci-google"], x: 52, y: 50, district: "Rynek" },
];

export const clientById = (id: string) => CLIENTS.find((c) => c.id === id);

/** Klienci na mapie: wszyscy od startu (briefy do przeczytania od razu); finał da się wziąć dopiero w rundzie 4. */
export function clientsFor(): AgencyClient[] {
  return CLIENTS;
}
