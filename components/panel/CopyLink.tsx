"use client";

import { useState } from "react";

/** Kopiuje pełny adres (origin + ścieżka) do schowka. */
export function CopyLink({ path, label = "Kopiuj link" }: { path: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-ghost btn-sm"
      onClick={async () => {
        await navigator.clipboard.writeText(`${location.origin}${path}`);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }}
    >
      {copied ? "Skopiowano ✓" : label}
    </button>
  );
}
