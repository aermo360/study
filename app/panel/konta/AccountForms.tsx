"use client";

import { useActionState } from "react";
import { Field, btnCls } from "@/components/panel/ui";
import { createAccount, resetAccountPassword, type AccountState } from "./actions";

function Credentials({ state }: { state: AccountState }) {
  if (state.error) {
    return (
      <p role="alert" className="mt-3 rounded-lg bg-accent-soft px-3 py-2 text-sm text-ink">
        {state.error}
      </p>
    );
  }
  if (!state.created) return null;
  return (
    <div role="status" className="mt-4 rounded-xl border border-line-strong bg-amber-soft px-4 py-3 text-sm">
      <p className="mb-2 font-semibold">Dane logowania — pokazujemy je tylko teraz:</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        <dt className="text-muted">Adres</dt>
        <dd className="num select-all">{typeof window === "undefined" ? "" : window.location.origin}/login</dd>
        <dt className="text-muted">E-mail</dt>
        <dd className="num select-all">{state.created.email}</dd>
        <dt className="text-muted">Hasło</dt>
        <dd className="num select-all font-semibold">{state.created.password}</dd>
      </dl>
      <p className="mt-2 text-xs text-muted">Po zalogowaniu hasło można zmienić w „Moje konto”.</p>
    </div>
  );
}

export function CreateAccountForm() {
  const [state, action, pending] = useActionState<AccountState, FormData>(createAccount, {});
  return (
    <form action={action}>
      <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <Field label="E-mail">
          <input name="email" type="email" required className="input" autoComplete="off" />
        </Field>
        <Field label="Imię i nazwisko (opcjonalnie)">
          <input name="name" className="input" maxLength={120} autoComplete="off" />
        </Field>
        <button type="submit" disabled={pending} className={`${btnCls} disabled:opacity-60`}>
          {pending ? "Tworzę…" : "Utwórz konto"}
        </button>
      </div>
      <Credentials state={state} />
    </form>
  );
}

export function ResetPasswordForm({ userId, email }: { userId: number; email: string }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(resetAccountPassword, {});
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm(`Ustawić nowe hasło dla ${email}? Stare przestanie działać.`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="userId" value={userId} />
      <button type="submit" disabled={pending} className="btn btn-ghost btn-sm">
        Nowe hasło
      </button>
      <Credentials state={state} />
    </form>
  );
}
