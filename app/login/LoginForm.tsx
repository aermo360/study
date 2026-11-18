"use client";

import { useActionState } from "react";
import { login, type LoginState } from "./actions";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next ?? "/panel"} />
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-ink-2">E-mail</span>
        <input
          name="email"
          type="email"
          autoComplete="username"
          required
          autoFocus
          className="input"
          aria-invalid={state.error ? true : undefined}
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-ink-2">Hasło</span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="input"
          aria-invalid={state.error ? true : undefined}
        />
      </label>
      {state.error && (
        <p role="alert" className="rounded-lg bg-accent-soft px-3 py-2 text-sm text-ink">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className="btn btn-primary w-full py-2.5 disabled:opacity-60">
        {pending ? "Logowanie…" : "Zaloguj się"}
      </button>
    </form>
  );
}
