"use server";

/** Akcje prowadzącego w zakładce Testy. Każda dotyka tylko testów zalogowanego użytkownika. */
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth-guard";
import * as data from "@/lib/tests/data";
import { parseDuration, parseNumber } from "@/lib/tests/grade";
import { HINT_AREAS, QUESTION_KINDS, questionSchema, questionsSchema, type Question } from "@/lib/tests/model";
import { TEST_TEMPLATES } from "@/lib/tests/templates";
import { UNIVERSITY_CODES } from "@/lib/universities";

const id = z.coerce.number().int().positive();
const str = (form: FormData, k: string) => String(form.get(k) ?? "");

async function own(form: FormData) {
  const user = await requireUser();
  const testId = id.parse(form.get("id"));
  const test = await data.ownTest(user.id, testId);
  if (!test) notFound();
  return { user, test };
}

function refresh(testId: number) {
  revalidatePath(`/panel/testy/${testId}`);
  revalidatePath("/panel/testy");
}

async function saveQuestions(ownerId: number, testId: number, questions: Question[]) {
  await data.updateTest(ownerId, testId, { questions: questionsSchema.parse(questions) });
  refresh(testId);
}

export async function createTestAction(form: FormData) {
  const user = await requireUser();
  const tpl = TEST_TEMPLATES.find((t) => t.id === str(form, "template")) ?? TEST_TEMPLATES[TEST_TEMPLATES.length - 1];
  const title = z.string().trim().max(160).parse(str(form, "title")) || tpl.title;
  const uni = z.enum(UNIVERSITY_CODES as unknown as [string, ...string[]]).catch("wsb").parse(str(form, "uni"));
  const testId = await data.createTest(user.id, { title, intro: tpl.intro, universityCode: uni, questions: tpl.questions() });
  revalidatePath("/panel/testy");
  redirect(`/panel/testy/${testId}`);
}

export async function updateSettingsAction(form: FormData) {
  const { user, test } = await own(form);
  const input = z
    .object({
      title: z.string().trim().min(1).max(160),
      intro: z.string().trim().max(2000),
      uni: z.enum(UNIVERSITY_CODES as unknown as [string, ...string[]]),
    })
    .parse({ title: str(form, "title"), intro: str(form, "intro"), uni: str(form, "uni") });
  await data.updateTest(user.id, test.id, { title: input.title, intro: input.intro, universityCode: input.uni });
  refresh(test.id);
}

/** Przełączniki: otwarty, podpowiedzi, wyniki widoczne dla piszących. */
export async function toggleAction(form: FormData) {
  const { user, test } = await own(form);
  const field = z.enum(["isOpen", "showHints", "showResults"]).parse(str(form, "field"));
  await data.updateTest(user.id, test.id, { [field]: str(form, "value") === "1" });
  refresh(test.id);
}

export async function deleteTestAction(form: FormData) {
  const { user, test } = await own(form);
  await data.deleteTest(user.id, test.id);
  revalidatePath("/panel/testy");
  redirect("/panel/testy");
}

/** „A | B” albo „A / B” w jednej linii to warianty jednej pozycji. */
const variants = (line: string) =>
  line
    .split(/\s[|/]\s|\|/)
    .map((v) => v.trim())
    .filter(Boolean);
const lines = (s: string) =>
  s
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

function parseBound(raw: string, kind: Question["kind"]): number | null {
  if (!raw.trim()) return null;
  const n = kind === "duration" ? parseDuration(raw) : parseNumber(raw);
  if (n === null) throw new Error(`Nie rozpoznaję wartości „${raw}”.`);
  return n;
}

export async function saveQuestionAction(form: FormData) {
  const { user, test } = await own(form);
  const qid = str(form, "qid");
  const idx = test.questions.findIndex((q) => q.id === qid);
  if (idx < 0) notFound();
  const kind = z.enum(QUESTION_KINDS).parse(str(form, "kind"));
  const area = z.enum(HINT_AREAS).catch("none").parse(str(form, "area"));
  const path = str(form, "path")
    .split(/\s*(?:→|->|>|\n)\s*/)
    .map((p) => p.trim())
    .filter(Boolean);
  const tip = str(form, "tip").trim();
  const hasHint = path.length > 0 || tip.length > 0;
  let min = parseBound(str(form, "min"), kind);
  let max = parseBound(str(form, "max"), kind);
  if (min !== null && max !== null && min > max) [min, max] = [max, min];
  const accept = kind === "text" ? lines(str(form, "accept")).flatMap(variants) : [];
  const items = kind === "list" ? lines(str(form, "items")).map(variants) : [];
  const next = questionSchema.parse({
    id: qid,
    text: str(form, "text").trim(),
    kind,
    count: kind === "list" ? Number(str(form, "count")) || 3 : 1,
    points: Number(str(form, "points").replace(",", ".")) || 1,
    note: str(form, "note").trim(),
    key: { min: kind === "number" || kind === "duration" ? min : null, max: kind === "number" || kind === "duration" ? max : null, accept, items },
    hint: hasHint ? { path, area, dimension: str(form, "dimension").trim(), metric: str(form, "metric").trim(), dates: str(form, "dates").trim(), tip } : null,
  });
  const questions = [...test.questions];
  questions[idx] = next;
  await saveQuestions(user.id, test.id, questions);
}

export async function addQuestionAction(form: FormData) {
  const { user, test } = await own(form);
  let n = test.questions.length + 1;
  while (test.questions.some((q) => q.id === `q-${n}`)) n += 1;
  const q: Question = { id: `q-${n}`, text: "Nowe pytanie", kind: "text", count: 1, points: 1, note: "", key: { min: null, max: null, accept: [], items: [] }, hint: null };
  await saveQuestions(user.id, test.id, [...test.questions, q]);
}

export async function deleteQuestionAction(form: FormData) {
  const { user, test } = await own(form);
  const qid = str(form, "qid");
  await saveQuestions(
    user.id,
    test.id,
    test.questions.filter((q) => q.id !== qid),
  );
}

export async function moveQuestionUpAction(form: FormData) {
  await moveQuestion(form, -1);
}

export async function moveQuestionDownAction(form: FormData) {
  await moveQuestion(form, 1);
}

/** Kierunek idzie w nazwie akcji: przycisk z własnym formAction nie może nieść name/value. */
async function moveQuestion(form: FormData, dir: -1 | 1) {
  const { user, test } = await own(form);
  const qid = str(form, "qid");
  const i = test.questions.findIndex((q) => q.id === qid);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= test.questions.length) return;
  const questions = [...test.questions];
  [questions[i], questions[j]] = [questions[j], questions[i]];
  await saveQuestions(user.id, test.id, questions);
}

/** Przyjęcie odpowiedzi ze statystyk do klucza: tekst jako wariant, lista jako nowa pozycja, liczba rozszerza zakres. */
export async function acceptAnswerAction(form: FormData) {
  const { user, test } = await own(form);
  const qid = str(form, "qid");
  const value = z.string().trim().min(1).max(120).parse(str(form, "value"));
  const questions = test.questions.map((q) => {
    if (q.id !== qid) return q;
    if (q.kind === "text") return { ...q, key: { ...q.key, accept: [...q.key.accept, value] } };
    if (q.kind === "list") return { ...q, key: { ...q.key, items: [...q.key.items, [value]] } };
    if (q.kind === "number" || q.kind === "duration") {
      const n = q.kind === "duration" ? parseDuration(value) : parseNumber(value);
      if (n === null) return q;
      const min = q.key.min === null ? n : Math.min(q.key.min, n);
      const max = q.key.max === null ? n : Math.max(q.key.max, n);
      return { ...q, key: { ...q.key, min, max } };
    }
    return q;
  });
  await saveQuestions(user.id, test.id, questions);
}

/** Ręczna ocena: „1”, „0.5”, „0” albo „auto” (z klucza). */
export async function overrideAction(form: FormData) {
  const { test } = await own(form);
  const submissionId = id.parse(form.get("sid"));
  const qid = str(form, "qid");
  if (!test.questions.some((q) => q.id === qid)) notFound();
  const raw = str(form, "share");
  const share = raw === "auto" ? null : z.coerce.number().min(0).max(1).parse(raw);
  await data.setOverride(test.id, submissionId, qid, share);
  refresh(test.id);
}

export async function deleteSubmissionAction(form: FormData) {
  const { test } = await own(form);
  await data.deleteSubmission(test.id, id.parse(form.get("sid")));
  refresh(test.id);
}
