import { describe, expect, it } from "vitest";
import { deckUrl } from "./deck-url";

describe("deckUrl", () => {
  it("builds deck links with university and optional course", () => {
    expect(deckUrl("analityka", "dsw")).toBe("/s/analityka?uni=dsw");
    expect(deckUrl("analityka", "dsw", 6)).toBe("/s/analityka?uni=dsw&course=6");
    expect(deckUrl("analityka", "wsb", null)).toBe("/s/analityka?uni=wsb");
  });
  it("adds the print flag for the PDF version", () => {
    expect(deckUrl("analityka", "dsw", 6, { print: true })).toBe("/s/analityka?uni=dsw&course=6&print=1");
    expect(deckUrl("analityka", "pwr", null, { print: true })).toBe("/s/analityka?uni=pwr&print=1");
  });
});
