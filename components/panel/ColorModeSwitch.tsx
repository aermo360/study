"use client";

import { useState, useSyncExternalStore } from "react";
import { applyColorMode, readColorMode, type ColorMode } from "@/lib/color-mode";

const OPTIONS: { mode: ColorMode; label: string; icon: string }[] = [
  { mode: "light", label: "Jasny", icon: "M12 4V2M12 22v-2M4 12H2M22 12h-2M5.6 5.6 4.2 4.2M19.8 19.8l-1.4-1.4M5.6 18.4l-1.4 1.4M19.8 4.2l-1.4 1.4M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8" },
  { mode: "dark", label: "Ciemny", icon: "M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5" },
  { mode: "system", label: "Jak w systemie", icon: "M3 5h18v11H3zM8 20h8M12 16v4" },
];

const noSubscribe = () => () => {};

/** Przełącznik motywu panelu: jasny / ciemny / jak w systemie. */
export function ColorModeSwitch({ compact = false }: { compact?: boolean }) {
  // Wybór zna tylko przeglądarka; na serwerze (i przed hydracją) żaden przycisk nie jest zaznaczony.
  const isClient = useSyncExternalStore(noSubscribe, () => true, () => false);
  const [picked, setPicked] = useState<ColorMode | null>(null);
  const mode = picked ?? (isClient ? readColorMode() : null);

  return (
    <div className="inline-flex gap-0.5 rounded-lg bg-paper-3 p-0.5" role="group" aria-label="Motyw">
      {OPTIONS.map((o) => (
        <button
          key={o.mode}
          type="button"
          aria-pressed={mode === o.mode}
          title={o.label}
          onClick={() => {
            applyColorMode(o.mode);
            setPicked(o.mode);
          }}
          className={`grid place-items-center rounded-md transition-colors ${compact ? "size-7" : "size-8"} ${
            mode === o.mode ? "bg-paper-2 text-ink shadow-[var(--shadow)] ring-1 ring-line" : "text-muted hover:text-ink"
          }`}
        >
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d={o.icon} />
          </svg>
          <span className="sr-only">{o.label}</span>
        </button>
      ))}
    </div>
  );
}
