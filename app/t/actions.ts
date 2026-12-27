"use server";

/**
 * Publiczne akcje testu (/t/<id>): bez konta, więc walidacja wszystkiego, limit prób i żadnego klucza w odpowiedzi,
 * dopóki prowadzący nie włączy pokazywania wyników.
 */
import { headers } from "next/headers";
import { z } from "zod";
import { addSubmission, submissionByToken, testByShareId } from "@/lib/tests/data";
import { gradeSubmission, keyLabel } from "@/lib/tests/grade";
import { hasKey } from "@/lib/tests/model";
import type { Answers, PublicResult } from "@/lib/tests/model";
import { clientKey, takeAttempt } from "@/lib/rate-limit";

const shareIdRe = /^[A-Za-z0-9_-]{8,32}$/;
const tokenRe = /^[A-Za-z0-9_-]{16,48}$/;

const payloadSchema = z.object({
  name: z.string().trim().min(2, "Wpisz imię (co najmniej 2 znaki).").max(80, "Imię jest za długie."),
  answers: z.record(z.string().max(24), z.union([z.string().max(1000), z.array(z.string().max(300)).max(10)])),
  hintsUsed: z.array(z.string().max(24)).max(80).default([]),
});

/** Znak zerowy nie mieści się w Postgresie (ani w `text`, ani w `jsonb`). */
function noNul(v: unknown): unknown {
  if (typeof v === "string") return v.split("\0").join("");
  if (Array.isArray(v)) return v.map(noNul);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, noNul(x)]));
  return v;
}

type SubmitRes = { ok: true; token: string } | { ok: false; error: string };

export async function submitTest(shareId: string, payload: unknown): Promise<SubmitRes> {
  if (!shareIdRe.test(shareId)) return { ok: false, error: "Nie ma takiego testu." };
  const ip = clientKey(await headers());
  // Cała sala wysyła test w tej samej minucie z jednego adresu: limit na adres i test z zapasem, na osobę niski.
  const person = typeof (payload as { name?: unknown } | null)?.name === "string" ? (payload as { name: string }).name.trim().toLowerCase().slice(0, 80) : "";
  if (!takeAttempt(`test-submit:${ip}:${shareId}:${person}`, 5, 60_000) || !takeAttempt(`test-submit:${ip}`, 200, 60_000) || !takeAttempt(`test-submit:${shareId}`, 400, 60_000)) {
    return { ok: false, error: "Za dużo wysłań naraz. Spróbuj za minutę, odpowiedzi są zapisane w tej przeglądarce." };
  }
  const test = await testByShareId(shareId);
  if (!test) return { ok: false, error: "Nie ma takiego testu." };
  if (!test.isOpen) return { ok: false, error: "Prowadzący zamknął ten test. Odpowiedzi nie zostały wysłane." };
  const parsed = payloadSchema.safeParse(noNul(payload));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Złe dane." };
  const byId = new Map(test.questions.map((q) => [q.id, q]));
  const answers: Answers = {};
  for (const [id, value] of Object.entries(parsed.data.answers)) {
    const q = byId.get(id);
    if (!q) continue;
    answers[id] = q.kind === "list" ? (Array.isArray(value) ? value : [value]).slice(0, q.count).map((v) => v.trim()) : (Array.isArray(value) ? value.join(", ") : value).trim();
  }
  const hintsUsed = [...new Set(parsed.data.hintsUsed.filter((h) => byId.has(h)))];
  const token = await addSubmission(test.id, { name: parsed.data.name.replace(/\s+/g, " "), answers, hintsUsed });
  return { ok: true, token };
}

export type MyResult = { ok: true; name: string; answers: Answers; result: PublicResult | null } | { ok: false };

/** Własne odpowiedzi po wysłaniu (token z przeglądarki) i wynik, jeśli prowadzący go odsłonił. */
export async function myResult(shareId: string, token: string): Promise<MyResult> {
  if (!shareIdRe.test(shareId) || !tokenRe.test(token)) return { ok: false };
  const ip = clientKey(await headers());
  if (!takeAttempt(`test-result:${ip}`, 400, 60_000)) return { ok: false };
  const test = await testByShareId(shareId);
  if (!test) return { ok: false };
  const sub = await submissionByToken(test.id, token);
  if (!sub) return { ok: false };
  let result: PublicResult | null = null;
  if (test.showResults) {
    const g = gradeSubmission(test.questions, sub.answers, sub.overrides);
    result = {
      earned: g.earned,
      max: g.max,
      total: g.total,
      pending: g.pending,
      pct: g.pct,
      items: g.items.map((i) => {
        const q = test.questions.find((x) => x.id === i.id)!;
        return { id: i.id, verdict: i.verdict, earned: i.earned, max: i.max, key: hasKey(q) ? keyLabel(q) : "" };
      }),
    };
  }
  return { ok: true, name: sub.name, answers: sub.answers, result };
}
