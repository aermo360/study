"use client";

import { useActionState } from "react";
import { Field, btnCls } from "@/components/panel/ui";
import { changePassword, type PasswordState } from "./actions";

export function PasswordForm() {
  const [state, action, pending] = useActionState<PasswordState, FormData>(changePassword, {});
  return (
    <form action={action} className="grid max-w-md gap-4">
      <Field label="Obecne hasło">
        <input name="current" type="password" autoComplete="current-password" required className="input" />
      </Field>
      <Field label="Nowe hasło (min. 10 znaków)">
        <input name="next" type="password" autoComplete="new-password" minLength={10} required className="input" />
      </Field>
      <Field label="Powtórz nowe hasło">
        <input name="repeat" type="password" autoComplete="new-password" minLength={10} required className="input" />
      </Field>
      {state.error && (
        <p role="alert" className="rounded-lg bg-accent-soft px-3 py-2 text-sm text-ink">
          {state.error}
        </p>
      )}
      {state.ok && (
        <p role="status" className="rounded-lg bg-paper-3 px-3 py-2 text-sm text-ink">
          Hasło zmienione.
        </p>
      )}
      <button type="submit" disabled={pending} className={`${btnCls} justify-self-start disabled:opacity-60`}>
        {pending ? "Zapisuję…" : "Zmień hasło"}
      </button>
    </form>
  );
}
