/**
 * Teksty symulatora GTM, które trafiają do t(…) jako zmienne, a nie literały: etykiety z definicji tagów,
 * reguł i zmiennych, nazwy kanałów GA4 i stałe list zadań. Test kompletności dokłada je do kluczy z literałów.
 */
import { GRADING_TIMEOUT_MESSAGE } from "../../guarded-message";
import { CHANNEL_LABELS } from "../checks";
import {
  BUILT_IN_LABELS,
  CONSENT_MODE_LABELS,
  FIRING_LABELS,
  OP_LABELS,
  TAG_DEFS,
  TRIGGER_DEFS,
  TRIGGER_UNAVAILABLE,
  URL_COMPONENTS,
  VARIABLE_DEFS,
  VARIABLE_UNAVAILABLE,
} from "../defs";
import { BUILT_IN_TRIGGERS, BUILT_INS } from "../model";
import { SITES } from "../sites";

/** Rodzaje zadań na kartach listy zadań (gra i piaskownica). */
export const GTM_KIND_LABELS: Record<string, string> = { brief: "Wdrożenie", fix: "Napraw kontener", utm: "Linki UTM" };
/** Komunikat o stanie sesji gry (running: brak komunikatu). */
export const GTM_STATUS_LABELS: Record<string, string> = {
  lobby: "Czekamy na start prowadzącego",
  running: "",
  paused: "Pauza: słuchamy prowadzącego",
  finished: "Zajęcia zakończone, wyniki zapisane",
};
/** Grupy zadań w piaskownicy prowadzącego. */
export const GTM_COURSES = [
  { id: "sma", label: "Social media Ads: piksele i konwersje (Szprycha)" },
  { id: "asm", label: "Analityka social media: GA4 i UTM (Lumi)" },
];

export function gtmDynamicKeys(): string[] {
  const out: string[] = [];
  const add = (...s: (string | null | undefined)[]) => {
    for (const x of s) if (x) out.push(x);
  };
  for (const d of Object.values(TAG_DEFS)) {
    add(d.label, d.description);
    if (d.vendor !== "Google") add(d.vendor);
    for (const f of d.fields) {
      add(f.label, f.help);
      // Podpowiedzi w polach tekstowych: tylko te z prozą („np. …”), nie same wzory identyfikatorów.
      if (f.kind === "text" && f.placeholder?.startsWith("np. ")) add(f.placeholder);
      if (f.kind === "rows") add(f.nameLabel, f.valueLabel, f.addLabel);
      if (f.kind === "select") for (const o of f.options) if (o.label !== o.value) add(o.label);
    }
  }
  for (const d of Object.values(TRIGGER_DEFS)) add(d.label, d.group, d.allLabel, d.someLabel, d.description);
  for (const d of Object.values(VARIABLE_DEFS)) add(d.label, d.description);
  add(...Object.values(OP_LABELS), ...Object.values(FIRING_LABELS), ...Object.values(CONSENT_MODE_LABELS));
  add(...TRIGGER_UNAVAILABLE, ...VARIABLE_UNAVAILABLE, ...URL_COMPONENTS.map((u) => u.label));
  for (const [k, v] of Object.entries(BUILT_IN_LABELS)) if (k !== v) add(v);
  for (const [k, v] of Object.entries(CHANNEL_LABELS)) if (k !== v) add(v);
  add(...BUILT_INS.map((b) => b.group));
  add(...Object.values(GTM_KIND_LABELS), ...Object.values(GTM_STATUS_LABELS), ...GTM_COURSES.map((c) => c.label));
  add("Brief → wdrożenie", GRADING_TIMEOUT_MESSAGE);
  add(...BUILT_IN_TRIGGERS.map((x) => x.name));
  // Szybki wybór adresu w oknie „Połącz” (interfejs podglądu, nie treść sklepu).
  for (const site of Object.values(SITES)) add(...site.suggested.map((x) => x.label));
  return [...new Set(out)];
}
