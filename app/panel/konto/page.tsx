import { Card, PageTitle } from "@/components/panel/ui";
import { requireUser } from "@/lib/auth-guard";
import { PasswordForm } from "./PasswordForm";

export const metadata = { title: "Moje konto · Study" };

export default async function MyAccountPage() {
  const user = await requireUser();
  return (
    <>
      <PageTitle eyebrow="Moje konto" sub={user.name || undefined}>
        {user.email}
      </PageTitle>
      <Card i={1} title="Hasło">
        {user.role === "owner" ? (
          <p className="text-sm text-muted">
            Konto właściciela loguje się danymi z pliku <code>.env</code> na serwerze (ADMIN_EMAIL, ADMIN_PASSWORD_HASH).
            Nowe hasło: <code>npm run hash-password</code>, wpis w <code>.env</code> i restart aplikacji.
          </p>
        ) : (
          <PasswordForm />
        )}
      </Card>
    </>
  );
}
