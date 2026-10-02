import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { getDeck, splitSlides } from "./decks";
import { collectDemos } from "./demos";
import { DEMO_ID_RE } from "./srcdoc";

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

  // Błąd składni MDX w jednym slajdzie wywraca całą prezentację dopiero przy otwarciu — tu wychodzi w teście.
  it.each(slugs)("%s compiles and its demos are addressable", async (slug) => {
    const deck = (await getDeck(slug))!;
    const ids: string[] = [];
    for (const [i, slide] of deck.slides.entries()) {
      const demos = await collectDemos(slide).catch((e: unknown) => {
        throw new Error(`${slug}, slajd ${i + 1}: ${e instanceof Error ? e.message : String(e)}`);
      });
      for (const demo of demos) {
        expect(demo.html.trim(), `${slug}, slajd ${i + 1}: CodeDemo bez bloku html`).not.toBe("");
        if (demo.id === undefined) continue;
        expect(demo.id, `${slug}, slajd ${i + 1}`).toMatch(DEMO_ID_RE);
        ids.push(demo.id);
      }
    }
    expect(ids, `${slug}: powtórzone id dema`).toEqual([...new Set(ids)]);
  });

  // Link do pliku, którego nie ma w public/, na slajdzie wygląda dobrze, a studentom daje 404.
  it.each(slugs)("%s links only to materials that exist", async (slug) => {
    const deck = (await getDeck(slug))!;
    const paths = deck.slides.flatMap((s) => [...s.matchAll(/["'(]\/(materialy\/[\w./-]+)/g)].map((m) => m[1]));
    for (const p of new Set(paths)) {
      expect(fs.existsSync(path.join(process.cwd(), "public", p)), `${slug}: brak pliku public/${p}`).toBe(true);
    }
  });
});
