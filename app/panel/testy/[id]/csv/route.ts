import { currentUser } from "@/lib/auth-guard";
import { ownTest, submissionsOf } from "@/lib/tests/data";
import { testStats } from "@/lib/tests/stats";
import { formatWarsaw } from "@/lib/time";

/** Komórka CSV; tekst od = + - @ dostaje apostrof, żeby arkusz nie wziął go za formułę. */
const cell = (v: string | number) => {
  const text = typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v);
  return `"${text.replaceAll('"', '""')}"`;
};

/** Wyniki testu do arkusza: osoba, wynik i odpowiedź z punktami dla każdego pytania. */
export async function GET(_req: Request, ctx: RouteContext<"/panel/testy/[id]/csv">) {
  const user = await currentUser();
  if (!user) return new Response("Brak dostępu", { status: 401 });
  const id = Number((await ctx.params).id);
  const test = Number.isInteger(id) && id > 0 ? await ownTest(user.id, id) : null;
  if (!test) return new Response("Nie ma takiego testu", { status: 404 });
  const stats = testStats(test.questions, await submissionsOf(test.id));
  const head = ["imię", "wysłano", "wynik %", "punkty", "maks. ocenionych", "do oceny", "podpowiedzi"];
  const rows: (string | number)[][] = [
    [...head, ...test.questions.flatMap((q, i) => [`${i + 1}. ${q.text}`, `${i + 1}. pkt`])],
    ...stats.submissions.map((s) => [
      s.name,
      formatWarsaw(s.createdAt),
      s.grade.pct ?? "",
      s.grade.earned,
      s.grade.max,
      s.grade.pending,
      s.hintsUsed.length,
      ...test.questions.flatMap((q, i) => {
        const a = s.answers[q.id];
        const g = s.grade.items[i];
        return [Array.isArray(a) ? a.filter(Boolean).join(" | ") : (a ?? ""), g.share === null ? "" : g.earned];
      }),
    ]),
  ];
  const csv = "\ufeff" + rows.map((r) => r.map(cell).join(";")).join("\r\n");
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="test-${test.id}.csv"`, "Cache-Control": "no-store" },
  });
}
