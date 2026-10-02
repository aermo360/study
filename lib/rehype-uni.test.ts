import { describe, expect, it } from "vitest";
import rehypeUni, { tokenize } from "./rehype-uni";

const joined = (code: string, lang?: string) =>
  tokenize(code, lang)
    .filter((t) => t.cls)
    .map((t) => `${t.cls}:${t.text}`);

describe("tokenize", () => {
  it("colors a dataLayer push like the design", () => {
    const out = joined('// Zakup\nwindow.dataLayer.push({ event: "purchase", value: 389.90 });');
    expect(out).toContain("c:// Zakup");
    expect(out).toContain("k:event");
    expect(out).toContain('s:"purchase"');
    expect(out).toContain("n:389.90");
    expect(out).toContain("p:{");
  });
  it("treats quoted JSON keys as keys and literals as values", () => {
    const out = joined('{ "items": [true, null] }', "json");
    expect(out).toContain('k:"items"');
    expect(out).toContain("n:true");
    expect(out).toContain("n:null");
  });
  it("uses language-specific comments and keywords", () => {
    expect(joined("SELECT * FROM t -- uwaga", "sql")).toEqual(expect.arrayContaining(["k:SELECT", "k:FROM", "c:-- uwaga"]));
    expect(joined("def f(x):  # komentarz\n  return x", "python")).toEqual(expect.arrayContaining(["k:def", "k:return", "c:# komentarz"]));
  });
  it("keeps keyword sets per language", () => {
    expect(joined("const count = max(a, b);", "js")).toEqual(["k:const", "p:=", "p:(", "p:,", "p:)", "p:;"]);
    expect(joined("if x is None:", "python")).toEqual(["k:if", "k:is", "n:None", "p::"]);
    expect(joined("select count(*) from t", "sql")).toEqual(expect.arrayContaining(["k:select", "k:count", "k:from"]));
  });
  it("round-trips the source text exactly", () => {
    const code = 'const a = { b: "c" }; // x\nlet n = 1.5;';
    expect(tokenize(code).map((t) => t.text).join("")).toBe(code);
  });
});

describe("rehypeUni", () => {
  const el = (tagName: string, children: unknown[] = [], properties: Record<string, unknown> = {}) => ({
    type: "element",
    tagName,
    properties,
    children,
  });
  const text = (value: string) => ({ type: "text", value });

  it("adds list classes only to top-level lists", () => {
    const nested = el("ul", [el("li", [text("b")])]);
    const top = el("ul", [el("li", [text("a"), nested])]);
    const ol = el("ol", [el("li", [text("x")])]);
    rehypeUni()({ type: "root", children: [top, ol] } as never);
    expect(top.properties.className).toEqual(["uni-list"]);
    expect(nested.properties.className).toBeUndefined();
    expect(ol.properties.className).toEqual(["uni-list", "uni-list--num"]);
  });

  it("marks numeric table columns and code blocks", () => {
    const table = el("table", [
      el("thead", [el("tr", [el("th", [text("Metryka")]), el("th", [text("Wartość")])])]),
      el("tbody", [
        el("tr", [el("td", [text("Sesje")]), el("td", [text("128 400")])]),
        el("tr", [el("td", [text("CR")]), el("td", [text("2,4%")])]),
      ]),
    ]);
    const pre = el("pre", [el("code", [text('x = "y"\n')], { className: ["language-python"] })]);
    rehypeUni()({ type: "root", children: [table, pre] } as never);
    expect(table.properties.className).toEqual(["uni-table"]);
    const [head, body] = table.children as ReturnType<typeof el>[];
    const th = (head.children[0] as ReturnType<typeof el>).children as ReturnType<typeof el>[];
    expect(th[0].properties.className).toBeUndefined();
    expect(th[1].properties.className).toEqual(["num"]);
    expect(((body.children[0] as ReturnType<typeof el>).children[1] as ReturnType<typeof el>).properties.className).toEqual(["num"]);
    expect(pre.properties.className).toEqual(["uni-code"]);
  });

  it("exposes the language and the file name from the fence meta", () => {
    const code = { ...el("code", [text("<h1>Hej</h1>\n")], { className: ["language-html"] }), data: { meta: 'title="index.html"' } };
    const pre = el("pre", [code]);
    rehypeUni()({ type: "root", children: [pre] } as never);
    expect(pre.properties).toMatchObject({ dataLang: "html", dataTitle: "index.html" });
  });

  it("passes the raw html and css of a CodeDemo to the component as string props", () => {
    const fence = (lang: string, value: string) => el("pre", [el("code", [text(value)], { className: [`language-${lang}`] })]);
    const demo = {
      type: "mdxJsxFlowElement",
      name: "CodeDemo",
      attributes: [{ type: "mdxJsxAttribute", name: "id", value: "naglowek" }] as { type: string; name: string; value: unknown }[],
      children: [fence("html", "<h1>Hej</h1>\n"), fence("css", "h1 { color: red; }\n"), fence("css", "p { margin: 0; }\n")],
    };
    const seen: unknown[] = [];
    rehypeUni({ onDemo: (d) => seen.push(d) })({ type: "root", children: [demo] } as never);
    const props = Object.fromEntries(demo.attributes.map((a) => [a.name, a.value]));
    expect(props).toEqual({ id: "naglowek", html: "<h1>Hej</h1>", css: "h1 { color: red; }\np { margin: 0; }" });
    expect(seen).toEqual([{ id: "naglowek", title: undefined, html: "<h1>Hej</h1>", css: "h1 { color: red; }\np { margin: 0; }" }]);
    // Bloki zostają dziećmi (kolorowany kod na slajdzie).
    expect(demo.children[0].properties.className).toEqual(["uni-code"]);
  });
});
