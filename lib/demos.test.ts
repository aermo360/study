import { describe, expect, it } from "vitest";
import { collectDemos, findDemo } from "./demos";

const fence = "```";
const slide = (id: string, html: string, css = "") =>
  `## Tytuł\n\n<CodeDemo id="${id}" title="T ${id}">\n\n${fence}html\n${html}\n${fence}\n\n${css ? `${fence}css\n${css}\n${fence}\n\n` : ""}</CodeDemo>`;

describe("demos", () => {
  it("collects the raw source of a demo exactly as written", async () => {
    const [demo] = await collectDemos(slide("karta", '<p class="a">{x} &amp; y</p>', "p { color: red; }"));
    expect(demo).toEqual({ id: "karta", title: "T karta", html: '<p class="a">{x} &amp; y</p>', css: "p { color: red; }" });
  });

  it("finds a demo by id anywhere in the deck, also nested in another component", async () => {
    const nested = `<Exercise title="Zadanie">\n\n1. Krok\n\n${slide("w-zadaniu", "<h1>Z</h1>").replace("## Tytuł\n\n", "")}\n\n</Exercise>`;
    const deck = { slug: "d", title: "D", slides: ["## Bez dema", slide("pierwsze", "<h1>A</h1>"), nested] };
    expect((await findDemo(deck, "pierwsze"))?.html).toBe("<h1>A</h1>");
    expect((await findDemo(deck, "w-zadaniu"))?.html).toBe("<h1>Z</h1>");
    expect(await findDemo(deck, "nie-ma")).toBeNull();
  });

  it("does not expose demos without an id by address", async () => {
    const noId = `<CodeDemo>\n\n${fence}html\n<p>x</p>\n${fence}\n\n</CodeDemo>`;
    expect((await collectDemos(noId))[0].id).toBeUndefined();
    expect(await findDemo({ slug: "d", title: "D", slides: [noId] }, "undefined")).toBeNull();
  });
});
