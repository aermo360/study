/** Walidacja dokumentu symulatora SEO i treści na granicy HTTP (autozapis, oddanie, postęp). */
import { z } from "zod";
import type { ContentDoc } from "./model";

const text = (max: number) => z.string().max(max);

/** Id pliku: UUID z serwera albo „local-…” w piaskownicy (plik tylko w przeglądarce). */
export const FILE_ID_RE = /^(local-)?[a-z0-9-]{6,40}$/;
/** Najwięcej plików w jednym zadaniu (dokument i serwer). */
export const MAX_UPLOAD_FILES = 8;
/** Największy plik po zmniejszeniu w przeglądarce (nginx przyjmuje domyślnie do 1 MB). */
export const MAX_UPLOAD_BYTES = 950_000;
const intent = z.enum(["info", "commercial", "transactional", "local", "navigational", ""]);

export const docSchema = z.object({
  keywords: z
    .object({
      intents: z.record(text(120), intent).refine((r) => Object.keys(r).length <= 60),
      clusters: z.array(z.object({ id: text(40), name: text(120), page: text(80) })).max(30),
      assign: z.record(text(120), text(40)).refine((r) => Object.keys(r).length <= 60),
      priorities: z.array(z.object({ keyword: text(120), why: text(1000) })).max(5),
    })
    .optional(),
  page: z
    .object({
      title: text(300),
      meta: text(600),
      slug: text(200),
      body: text(20_000),
      schema: z.object({ enabled: z.boolean(), name: text(200), street: text(200), postal: text(20), city: text(100), phone: text(40) }),
    })
    .optional(),
  article: z
    .object({
      brief: z.object({ keyword: text(200), intent, angle: text(1000), outline: text(3000), eeat: text(1000), cta: text(300) }),
      title: text(300),
      meta: text(600),
      body: text(30_000),
    })
    .optional(),
  decide: z.object({ answers: z.record(text(80), text(40)).refine((r) => Object.keys(r).length <= 300) }).optional(),
  upload: z
    .object({
      url: text(300),
      prompt: text(1500),
      fix: text(1500),
      files: z.array(z.object({ id: z.string().regex(FILE_ID_RE), name: text(120), kind: z.enum(["dna", "creative"]) })).max(MAX_UPLOAD_FILES),
    })
    .optional(),
  snippets: z.object({ items: z.record(text(40), z.object({ title: text(300), meta: text(600) })).refine((r) => Object.keys(r).length <= 20) }).optional(),
});

export const MAX_DOC_BYTES = 120_000;

export function parseDoc(x: unknown): ContentDoc | null {
  let size = 0;
  try {
    size = JSON.stringify(x ?? null).length;
  } catch {
    return null;
  }
  if (size > MAX_DOC_BYTES) return null;
  const r = docSchema.safeParse(x);
  return r.success ? (r.data as ContentDoc) : null;
}

const FIELD_NAMES: Record<string, string> = {
  why: "Uzasadnienie priorytetu",
  name: "Nazwa",
  title: "Title",
  meta: "Opis",
  slug: "Adres (URL)",
  body: "Treść",
  street: "Ulica i numer",
  postal: "Kod pocztowy",
  city: "Miasto",
  phone: "Telefon",
  keyword: "Fraza główna",
  angle: "Kąt",
  outline: "Konspekt",
  eeat: "E-E-A-T",
  cta: "Wezwanie do działania",
  url: "Adres strony",
  prompt: "Polecenie",
  fix: "Co poprawiłeś/-aś",
};

/** Dlaczego praca się nie zapisuje, zdaniem dla studenta: które pole jest za długie (null = powód techniczny). */
export function docProblem(x: unknown): string | null {
  const r = docSchema.safeParse(x);
  const long = r.success ? undefined : r.error.issues.find((i) => i.code === "too_big" && i.origin === "string");
  if (!long || long.code !== "too_big") return null;
  const name = FIELD_NAMES[String(long.path.at(-1))];
  return `${name ? `Pole „${name}”` : "Jedno z pól"} jest za długie (najwyżej ${long.maximum} znaków). Skróć tekst.`;
}

export const versionMetaSchema = z.object({ name: text(200), description: text(2000) });
