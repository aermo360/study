/**
 * Klucze słownika, które nie są literałami w wywołaniu tx()/t(), tylko danymi (rundy, usługi, klienci,
 * wydarzenia rynkowe, opcje platform). Komponenty i serwer tłumaczą je przez tx(lang, dane.pole), a test
 * (i18n.test.ts) bierze je stąd, żeby każdy miał przekład UA i RU.
 */
import { CLIENTS } from "@/lib/agency/clients";
import { AWARD_TITLES, ROUNDS, SERVICES } from "@/lib/agency/rules";
import { MARKET_EVENTS } from "../market-events";
import * as common from "./keys-common";
import * as content from "./keys-content";
import * as google from "./keys-google";
import * as grade from "./keys-grade";
import * as linkedin from "./keys-linkedin";
import * as meta from "./keys-meta";
import * as reddit from "./keys-reddit";
import * as tiktok from "./keys-tiktok";

/** Klucze z danych: gra agencji (tu) i obszary (keys-<obszar>.ts, każdy prowadzi własną listę). */
export function adsDynamicKeys(): string[] {
  return [
    ...[common, content, google, grade, linkedin, meta, reddit, tiktok].flatMap((a) => a.keys()),
    ...ROUNDS.flatMap((r) => [r.name, r.lead]),
    ...Object.values(SERVICES).flatMap((s) => [s.name, s.text]),
    ...CLIENTS.flatMap((c) => [c.pitch, c.district]),
    ...MARKET_EVENTS.flatMap((e) => [e.title, e.description, e.hint]),
    ...Object.values(AWARD_TITLES),
  ];
}
