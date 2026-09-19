import { describe, expect, it } from "vitest";
import { deckUrl } from "./deck-url";

describe("deckUrl", () => {
  it("builds deck links with university and optional course", () => {
    expect(deckUrl("analityka", "dsw")).toBe("/s/analityka?uni=dsw");
    expect(deckUrl("analityka", "dsw", 6)).toBe("/s/analityka?uni=dsw&course=6");
    expect(deckUrl("analityka", "wsb", null)).toBe("/s/analityka?uni=wsb");
  });
});
