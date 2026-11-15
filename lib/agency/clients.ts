import type { PlatformId } from "@/lib/ads/model";
import type { RoundId } from "./rules";

/**
 * Klienci „Wojny agencji”: każdy to scenariusz symulatora (lib/ads/scenarios) w wariancie agencji, z honorarium
 * i miejscem na mapie miasta (x, y w procentach planszy). Klient z rundy N jest dostępny od rundy N do końca rundy 3,
 * dopóki ma wolne miejsce w przetargu. Finał (runda 4) to jeden klient z trzema kampaniami.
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
  { id: "ziarno", name: "Ziarno", pitch: "Nowa kawiarnia chce gości z okolicy.", round: 1, fee: 1200, platform: "meta", kind: "brief", scenarios: ["meta-brief-kawiarnia"], x: 22, y: 30, district: "Stare Miasto" },
  { id: "bukiecik", name: "Bukiecik", pitch: "Kwiaciarnia płaci za reklamy i nie ma zamówień.", round: 1, fee: 1500, platform: "meta", kind: "fix", scenarios: ["meta-fix-kwiaciarnia"], x: 40, y: 62, district: "Rynek" },
  { id: "sznurowka", name: "Sznurówka", pitch: "Sklep ze sneakersami traci pieniądze na TikToku.", round: 1, fee: 1500, platform: "tiktok", kind: "fix", scenarios: ["tiktok-fix-sznurowka"], x: 68, y: 24, district: "Kampus" },
  { id: "szybki-kran", name: "Szybki Kran", pitch: "Hydraulik chce telefonów od ludzi z cieknącym kranem.", round: 1, fee: 1800, platform: "google", kind: "brief", scenarios: ["google-brief-hydraulik"], x: 80, y: 70, district: "Osiedle Zachód" },
  { id: "szprycha", name: "Szprycha", pitch: "Serwis rowerowy chce sprzedać na Black Friday.", round: 2, fee: 2000, platform: "meta", kind: "brief", scenarios: ["meta-brief-szprycha"], x: 30, y: 78, district: "Bulwary" },
  { id: "kropka", name: "Kropka", pitch: "Marka etui wchodzi na TikToka z twórczynią.", round: 2, fee: 2000, platform: "tiktok", kind: "brief", scenarios: ["tiktok-brief-kropka"], x: 56, y: 44, district: "Centrum" },
  { id: "agd-medyk", name: "AGD Medyk", pitch: "Serwis AGD przepala budżet w Google.", round: 2, fee: 2200, platform: "google", kind: "fix", premium: true, scenarios: ["google-fix-agd"], x: 86, y: 38, district: "Przemysłowa" },
];

export const clientById = (id: string) => CLIENTS.find((c) => c.id === id);

/** Klienci widoczni w rundzie: z rund 1..min(round, 3) albo sam finał. */
export function clientsFor(round: RoundId): AgencyClient[] {
  return round === 4 ? CLIENTS.filter((c) => c.round === 4) : CLIENTS.filter((c) => c.round <= round && c.round < 4);
}
