/** Notatka z usługi (podpowiedź stratega, badanie rynku) zapisana od razu w trzech językach: każdy czyta w swoim. */
import type { Lang } from "@/lib/ads/i18n";

const LANGS: Lang[] = ["pl", "uk", "ru"];

export function packNote(text: (lang: Lang) => string): string {
  return JSON.stringify(Object.fromEntries(LANGS.map((l) => [l, text(l)])));
}

/** Tekst notatki w języku czytającego. Starsze zapisy to zwykły tekst w języku kupującego: zostają bez zmian. */
export function readNote(stored: string, lang: Lang): string {
  try {
    const v: unknown = JSON.parse(stored);
    if (v && typeof v === "object") {
      const t = v as Partial<Record<Lang, unknown>>;
      const text = t[lang] ?? t.pl;
      if (typeof text === "string") return text;
    }
  } catch {
    /* stary zapis: zwykły tekst */
  }
  return stored;
}
