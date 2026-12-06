/**
 * Klucze słownika obszaru „linkedin” pochodzące z danych: etykiety i opisy celów, celów optymalizacji, strategii,
 * przycisków, zdarzeń, umiejscowień, grup lejka, kolumn tabeli, stanów, atrybutów odbiorców i pól formularza.
 * W przeciwieństwie do Reddita etykiety LinkedIn są po polsku jak w polskim panelu, więc tłumaczymy też etykiety.
 */
import { LI_COLUMNS, LI_DELIVERY } from "@/components/ads/linkedin/labels";
import { LI_FORM_FIELDS, LI_FUNCTIONS, LI_INDUSTRIES, LI_SENIORITIES, LI_SIZES, LI_TITLES } from "../linkedin-audience";
import { LI_FUNNEL, linkedinPlatform as p } from "../platforms/linkedin";

/** Teksty przekazywane do t() przez zmienną (etykiety zakładek, formatów, poziomów, wyników). */
const UI = [
  "Kampanie",
  "Grupy reklam",
  "Reklamy",
  "Pojedynczy obraz",
  "Karuzela",
  "Wideo",
  "Dobra",
  "Kontakt",
  "Praca",
  "Firma",
  "Konwersje",
  "Kliknięcia",
  "Zasięg",
  "Wyświetlenia",
  "Wyświetlenia wideo",
  "Kliknięcia zainteresowania",
  "Potencjalni klienci",
  "Wyniki",
];

export function keys(): string[] {
  const all = [
    ...UI,
    ...Object.values(p.levels),
    ...p.objectives.flatMap((o) => [o.label, o.help, ...o.goodFor, ...o.locations.flatMap((l) => [l.label, l.help, ...l.goals.flatMap((g) => [g.label, g.help])])]),
    ...p.bidStrategies.flatMap((b) => [b.label, b.help ?? ""]),
    ...p.ctas.map((c) => c.label),
    ...p.events.map((e) => e.label),
    ...p.placements.map((x) => x.label),
    ...LI_FUNNEL.map((f) => f.label),
    ...LI_COLUMNS.flatMap((c) => [c.label, c.tip ?? ""]),
    ...Object.values(LI_DELIVERY),
    ...[LI_FUNCTIONS, LI_SENIORITIES, LI_SIZES, LI_INDUSTRIES, LI_TITLES].flatMap((l) => l.map((x) => x.label)),
    ...LI_FORM_FIELDS.map((f) => f.label),
  ];
  return [...new Set(all)].filter(Boolean);
}
