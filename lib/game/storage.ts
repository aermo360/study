/**
 * localStorage odporny na błędy: zablokowany storage (polityka w pracowni, tryb prywatny)
 * albo pełny limit nie może wywrócić gry. Brak zapisu = gra działa, tylko bez pamięci postępu na mapie.
 */
export const store = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* brak miejsca albo zablokowany storage */
    }
  },
};
