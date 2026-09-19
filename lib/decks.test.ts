import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { getDeck, splitSlides } from "./decks";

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

describe("content/decks", () => {
  // Błąd w frontmatterze (np. niecytowany dwukropek w opisie) po cichu gubi tytuł — wtedy tytułem zostaje slug.
  const slugs = fs.readdirSync(path.join(process.cwd(), "content/decks")).filter((f) => f.endsWith(".mdx")).map((f) => f.slice(0, -4));
  it.each(slugs)("%s has a title from frontmatter", async (slug) => {
    const deck = await getDeck(slug);
    expect(deck?.title).toBeTruthy();
    expect(deck?.title).not.toBe(slug);
  });
});
