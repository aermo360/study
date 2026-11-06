import type { KeyboardEvent } from "react";

/**
 * Edytor kodu w zwykłym <textarea>: Tab wstawia dwie spacje, Enter zachowuje wcięcie bieżącej linii.
 * Wspólne dla piaskownicy (Playground) i zadań z kodem w grze (CodeViews). Zwraca true, gdy obsłużyło klawisz.
 */
export function indentOnKey(e: KeyboardEvent<HTMLTextAreaElement>, set: (value: string) => void): boolean {
  const plain = !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey;
  if (!plain || (e.key !== "Tab" && e.key !== "Enter")) return false;
  const el = e.currentTarget;
  const { selectionStart: start, selectionEnd: end, value } = el;
  const insert = e.key === "Tab" ? "  " : `\n${/^[ \t]*/.exec(value.slice(value.lastIndexOf("\n", start - 1) + 1, start))![0]}`;
  e.preventDefault();
  // insertText zachowuje historię cofania (Ctrl+Z); gdy przeglądarka go nie obsługuje, podmieniamy tekst sami.
  if (!document.execCommand("insertText", false, insert)) {
    set(value.slice(0, start) + insert + value.slice(end));
    requestAnimationFrame(() => el.setSelectionRange(start + insert.length, start + insert.length));
  }
  return true;
}
