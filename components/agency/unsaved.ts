/**
 * Czeka, aż autozapis przyjmie ostatnie zmiany (useWorkspace trzyma ich kopię w localStorage, dopóki serwer ich nie zapisze).
 * Po `maxMs` rezygnuje: bez połączenia nie blokujemy oddania sterów.
 */
export async function waitForSaved(unsaved: () => boolean, maxMs = 4000, stepMs = 100): Promise<boolean> {
  for (let waited = 0; unsaved(); waited += stepMs) {
    if (waited >= maxMs) return false;
    await new Promise((r) => setTimeout(r, stepMs));
  }
  return true;
}

/** Czy w tej przeglądarce są zmiany kampanii, których serwer jeszcze nie ma (klucz jak w components/ads/useWorkspace.ts). */
export function hasUnsaved(campaignId: number): boolean {
  try {
    return window.localStorage.getItem(`ads-unsaved:${window.location.pathname}:${campaignId}`) !== null;
  } catch {
    return false;
  }
}
