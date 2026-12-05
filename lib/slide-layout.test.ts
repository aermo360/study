import { describe, expect, it } from "vitest";
import { pageLabel, progressFor, slideFrame } from "./slide-layout";

describe("slideFrame", () => {
  it("detects full-slide layouts by the first element", () => {
    expect(slideFrame('<TitleSlide title="A" />').layout).toBe("title");
    expect(slideFrame('{/* komentarz */}\n\n<Section number="01" title="X" />').layout).toBe("section");
    expect(slideFrame('<Topic title="Linki" />').layout).toBe("topic");
    expect(progressFor(["section", "topic", "content"], 2).segments).toHaveLength(2);
    expect(slideFrame("<Quote author='A'>B</Quote>").layout).toBe("quote");
    expect(slideFrame('<Ask title="?" />').layout).toBe("ask");
    expect(slideFrame('<FullImage alt="x" />').className).toContain("uni-slide--plain");
    expect(slideFrame('<Notes>najpierw notatka</Notes>\n\n<TitleSlide title="A" />').layout).toBe("title");
  });
  it("treats everything else as a content slide with body and footer", () => {
    const f = slideFrame('<Head kicker="K">Tytuł</Head>\n\n- punkt');
    expect(f).toMatchObject({ layout: "content", wrapBody: true, footer: true });
    expect(slideFrame("## Nagłówek\n\n<Section title='x' />").layout).toBe("content");
  });
  it("title slide has no footer", () => {
    expect(slideFrame('<TitleSlide title="A" />').footer).toBe(false);
  });
});

describe("progressFor", () => {
  const layouts = ["title", "content", "section", "content", "section", "content"] as const;
  it("splits into intro + one segment per section", () => {
    expect(progressFor([...layouts], 1).segments).toEqual(["current", "todo", "todo"]);
    expect(progressFor([...layouts], 2).segments).toEqual(["done", "current", "todo"]);
    expect(progressFor([...layouts], 5).segments).toEqual(["done", "done", "current"]);
  });
});

describe("pageLabel", () => {
  it("zero-pads like the design", () => {
    expect(pageLabel(1, 14)).toEqual({ current: "02", total: "14" });
  });
});
