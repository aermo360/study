import { describe, expect, it } from "vitest";
import { clearDraft, draftKey, loadDraft, saveDraft, type Draft, type DraftStore } from "./playground-store";

function memory(): DraftStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}
const throwing: DraftStore = {
  getItem: () => {
    throw new Error("denied");
  },
  setItem: () => {
    throw new Error("quota");
  },
  removeItem: () => {
    throw new Error("denied");
  },
};
const draft: Draft = { html: "<h1>Hej</h1>", css: "h1 { color: red; }", starter: "abc", t: 1_790_000_000_000 };

describe("playground drafts", () => {
  it("round-trips a draft under a namespaced key", () => {
    const store = memory();
    expect(saveDraft(store, "html-cw-1/szkielet", draft)).toBe(true);
    expect([...store.data.keys()]).toEqual([draftKey("html-cw-1/szkielet")]);
    expect(loadDraft(store, "html-cw-1/szkielet")).toEqual(draft);
    clearDraft(store, "html-cw-1/szkielet");
    expect(loadDraft(store, "html-cw-1/szkielet")).toBeNull();
  });

  it("ignores corrupt or foreign data", () => {
    const store = memory();
    store.data.set(draftKey("a"), "{not json");
    store.data.set(draftKey("b"), JSON.stringify({ html: 1, css: "", starter: "", t: 0 }));
    store.data.set(draftKey("c"), "null");
    expect(loadDraft(store, "a")).toBeNull();
    expect(loadDraft(store, "b")).toBeNull();
    expect(loadDraft(store, "c")).toBeNull();
  });

  it("survives storage that throws or is missing", () => {
    expect(loadDraft(throwing, "a")).toBeNull();
    expect(saveDraft(throwing, "a", draft)).toBe(false);
    expect(() => clearDraft(throwing, "a")).not.toThrow();
    expect(loadDraft(null, "a")).toBeNull();
    expect(saveDraft(null, "a", draft)).toBe(false);
  });

  it("refuses drafts that are too large", () => {
    const store = memory();
    expect(saveDraft(store, "a", { ...draft, html: "x".repeat(250_000) })).toBe(false);
    expect(store.data.size).toBe(0);
  });
});
