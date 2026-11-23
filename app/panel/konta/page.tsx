import { connection } from "next/server";
import { Card, PageTitle } from "@/components/panel/ui";
import { requireOwner } from "@/lib/auth-guard";
import { formatWarsawDay } from "@/lib/time";
import { listUsers } from "@/lib/users";
import { setAccountActive, setGamesAccess } from "./actions";
import { CreateAccountForm, ResetPasswordForm } from "./AccountForms";

export const metadata = { title: "Konta · Study" };

export default async function AccountsPage() {
  await connection();
  await requireOwner();
  const accounts = await listUsers();

  return (
    <>
      <PageTitle
        eyebrow="Administracja"
        sub="Każde konto ma własne przedmioty, grupy, zajęcia, stawki, zarobki i prezentacje. Gry i symulator włączasz kontu przyciskiem; każde konto widzi wtedy tylko swoje gry i swoich graczy."
      >
        Konta
      </PageTitle>

      <Card i={1} title="Nowe konto">
        <CreateAccountForm />
      </Card>

      <Card i={2} title="Konta" aside={`${accounts.length}`}>
        <ul className="divide-y divide-line">
          {accounts.map((a) => (
            <li key={a.id} className="flex flex-wrap items-start gap-x-4 gap-y-2 py-3">
              <div className="min-w-0 flex-1">
                <div className="font-medium">
                  {a.email}
                  {a.role === "owner" && <span className="ml-2 text-xs text-muted">właściciel</span>}
                  {!a.isActive && <span className="ml-2 text-xs text-muted">wyłączone</span>}
                  {a.role === "member" && a.canGames && <span className="ml-2 text-xs text-muted">gry i symulator</span>}
                </div>
                <div className="text-xs text-muted">
                  {a.name && `${a.name} · `}od {formatWarsawDay(a.createdAt)}
                </div>
              </div>
              {a.role === "member" && (
                <div className="flex flex-wrap items-start gap-2">
                  <ResetPasswordForm userId={a.id} email={a.email} />
                  <form action={setGamesAccess.bind(null, a.id, !a.canGames)}>
                    <button type="submit" className="btn btn-ghost btn-sm">
                      {a.canGames ? "Zabierz gry i symulator" : "Daj gry i symulator"}
                    </button>
                  </form>
                  <form action={setAccountActive.bind(null, a.id, !a.isActive)}>
                    <button type="submit" className="btn btn-ghost btn-sm">
                      {a.isActive ? "Wyłącz" : "Włącz"}
                    </button>
                  </form>
                </div>
              )}
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
