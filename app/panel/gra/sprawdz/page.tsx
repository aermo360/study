import Link from "next/link";
import { BankCheck, type CheckItem } from "@/components/game/BankCheck";
import { Card, PageTitle } from "@/components/panel/ui";
import { availablePacks } from "@/lib/game/packs";
import { tasksOf } from "@/lib/game/packs/tasks";
import { extractTargets } from "@/lib/game/public";
import "@/app/gra/gra.css";

export const metadata = { title: "Bank zadań · Gra · Study" };

/**
 * Kontrola banku zadań w prawdziwej przeglądarce: kod startowy każdego zadania z kodem ma NIE przechodzić
 * reguł, a rozwiązanie wzorcowe ma przechodzić wszystkie. Selektor wzorcowy ma trafić dokładnie w cele.
 */
export default function BankCheckPage() {
  const items: CheckItem[] = availablePacks().flatMap((pack) => tasksOf(pack.id)).flatMap((t): CheckItem[] => {
    if (t.type === "code")
      return [{ kind: "code", id: t.id, prompt: t.prompt, rules: t.rules, starter: t.starter, solution: t.solution, widths: t.widths ?? [] }];
    if (t.type === "selector") {
      const { html, targets } = extractTargets(t.html);
      return [{ kind: "selector", id: t.id, prompt: t.prompt, html, css: t.css, targets, solution: t.solution, forbid: t.forbid ?? [] }];
    }
    return [];
  });
  return (
    <>
      <PageTitle eyebrow={<Link href="/panel/gra">← Gry</Link>} sub={`${items.length} zadań z kodem. Lewa kolumna: kod startowy (ma nie przechodzić), prawa: rozwiązanie (ma przechodzić).`}>
        Bank zadań
      </PageTitle>
      <Card>
        <div className="gra-root" style={{ minHeight: 0, background: "transparent" }}>
          <BankCheck items={items} />
        </div>
      </Card>
    </>
  );
}
