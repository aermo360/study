"use client";

import type { ReactNode } from "react";

/**
 * Przycisk wysyłający formularz po potwierdzeniu (archiwizacja, usuwanie z programu).
 * `formAction` pozwala użyć go wewnątrz innego formularza.
 */
export function ConfirmButton({
  message,
  children,
  className = "btn btn-ghost btn-sm",
  formAction,
  title,
  ariaLabel,
}: {
  message: string;
  children: ReactNode;
  className?: string;
  formAction?: (formData: FormData) => void | Promise<void>;
  title?: string;
  ariaLabel?: string;
}) {
  return (
    <button
      type="submit"
      className={className}
      formAction={formAction}
      formNoValidate={formAction ? true : undefined}
      title={title}
      aria-label={ariaLabel}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
