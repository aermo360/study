import { describe, expect, it } from "vitest";
import { splitSlides } from "./decks";

describe("splitSlides", () => {
  it("splits on standalone --- lines and drops empty slides", () => {
    expect(splitSlides("# A\n\n---\n\n## B\n---\n\n---\nC")).toEqual(["# A", "## B", "C"]);
  });
  it("keeps table separator rows intact", () => {
    expect(splitSlides("| a |\n| --- |\n| 1 |")).toHaveLength(1);
  });
  it("does not split on --- inside code fences", () => {
    const src = "## YAML\n\n```yaml\n---\ntitle: x\n---\n```\n\n---\n\n## Dalej";
    const slides = splitSlides(src);
    expect(slides).toHaveLength(2);
    expect(slides[0]).toContain("title: x");
  });
});
