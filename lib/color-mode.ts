/**
 * Motyw panelu: „system” (za ustawieniem systemu), „light” albo „dark”. Wybór zostaje w localStorage tej przeglądarki
 * i trafia na <html data-color-mode>, zanim strona się namaluje (skrypt w app/layout.tsx), więc nie ma mignięcia.
 */
export type ColorMode = "system" | "light" | "dark";

export const COLOR_MODE_KEY = "study:color-mode";

export function parseColorMode(value: unknown): ColorMode {
  return value === "light" || value === "dark" ? value : "system";
}

/** Skrypt inline do <head>: ustawia atrybut przed pierwszym malowaniem. Celowo bez zależności. */
export const colorModeScript = `(function(){try{var m=localStorage.getItem(${JSON.stringify(COLOR_MODE_KEY)});if(m==="light"||m==="dark")document.documentElement.setAttribute("data-color-mode",m)}catch(e){}})()`;

/** Zapisuje wybór i od razu przełącza stronę. */
export function applyColorMode(mode: ColorMode): void {
  const root = document.documentElement;
  if (mode === "system") root.removeAttribute("data-color-mode");
  else root.setAttribute("data-color-mode", mode);
  try {
    if (mode === "system") localStorage.removeItem(COLOR_MODE_KEY);
    else localStorage.setItem(COLOR_MODE_KEY, mode);
  } catch {
    /* zablokowany storage: motyw działa do odświeżenia strony */
  }
}

export function readColorMode(): ColorMode {
  try {
    return parseColorMode(localStorage.getItem(COLOR_MODE_KEY));
  } catch {
    return "system";
  }
}
