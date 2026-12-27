import { describe, expect, it } from "vitest";
import { copyFor, dropCopy, saveCopy } from "./local-copy";

const store = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
};

describe("kopia szkicu w przeglądarce", () => {
  it("druga karta nie kasuje niezapisanych zmian pierwszej", () => {
    const s = store();
    saveCopy(s, "k", "A", 3, { x: 1 });
    dropCopy(s, "k", "B");
    expect(copyFor(s, "k", 3)).toEqual({ x: 1 });
    dropCopy(s, "k", "A");
    expect(copyFor(s, "k", 3)).toBeNull();
  });
  it("kopia starszej rewizji nie nadpisuje nowszej wersji z serwera", () => {
    const s = store();
    saveCopy(s, "k", "A", 3, { x: 1 });
    expect(copyFor(s, "k", 4)).toBeNull();
  });
  it("kopia w starym formacie nadal wraca, uszkodzona nie", () => {
    const s = store();
    s.setItem("k", JSON.stringify({ x: 2 }));
    expect(copyFor(s, "k", 9)).toEqual({ x: 2 });
    s.setItem("k", "{");
    expect(copyFor(s, "k", 9)).toBeNull();
  });
});
