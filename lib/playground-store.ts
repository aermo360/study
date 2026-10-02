/**
 * Szkic z piaskownicy w localStorage przeglądarki. Pamięć bywa niedostępna (tryb prywatny, blokada, limit),
 * więc każdy odczyt i zapis jest w try/catch, a piaskownica działa też bez niej.
 */

export type Draft = {
  html: string;
  css: string;
  /** Skrót kodu startowego, z którego powstał szkic (lib/srcdoc.ts: hashSource). */
  starter: string;
  /** Czas zapisu, ms od epoki (UTC). */
  t: number;
};

export type DraftStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const MAX_BYTES = 200_000;

export const draftKey = (key: string) => `study:pg:v1:${key}`;

export function loadDraft(store: DraftStore | null, key: string): Draft | null {
  if (!store) return null;
  try {
    const raw = store.getItem(draftKey(key));
    if (!raw) return null;
    const v: unknown = JSON.parse(raw);
    if (typeof v !== "object" || v === null) return null;
    const d = v as Record<string, unknown>;
    if (typeof d.html !== "string" || typeof d.css !== "string" || typeof d.starter !== "string" || typeof d.t !== "number") return null;
    return { html: d.html, css: d.css, starter: d.starter, t: d.t };
  } catch {
    return null;
  }
}

/** Zwraca false, gdy zapis się nie udał (wtedy piaskownica mówi o tym wprost). */
export function saveDraft(store: DraftStore | null, key: string, draft: Draft): boolean {
  if (!store) return false;
  try {
    const raw = JSON.stringify(draft);
    if (raw.length > MAX_BYTES) return false;
    store.setItem(draftKey(key), raw);
    return true;
  } catch {
    return false;
  }
}

export function clearDraft(store: DraftStore | null, key: string): void {
  try {
    store?.removeItem(draftKey(key));
  } catch {
    // brak dostępu do pamięci — nie ma czego usuwać
  }
}

/** localStorage albo null, gdy przeglądarka go nie udostępnia. */
export function browserStore(): DraftStore | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}
