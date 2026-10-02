import { describe, expect, it } from "vitest";
import { tokenize, tokenizeCss, tokenizeHtml } from "./highlight";

const joined = (code: string, lang: string) =>
  tokenize(code, lang)
    .filter((t) => t.cls)
    .map((t) => `${t.cls}:${t.text}`);
const text = (tokens: { text: string }[]) => tokens.map((t) => t.text).join("");

describe("tokenizeHtml", () => {
  it("colors tags, attributes, values and text separately", () => {
    expect(joined('<a href="kontakt.html" class="menu">Kontakt</a>', "html")).toEqual([
      "p:<",
      "k:a",
      "a:href",
      "p:=",
      's:"kontakt.html"',
      "a:class",
      "p:=",
      's:"menu"',
      "p:>",
      "p:</",
      "k:a",
      "p:>",
    ]);
  });
  it("handles doctype, void elements and unquoted values", () => {
    expect(joined("<!DOCTYPE html>", "html")).toEqual(["p:<", "k:!DOCTYPE", "a:html", "p:>"]);
    expect(joined("<br />", "html")).toEqual(["p:<", "k:br", "p:/>"]);
    expect(joined("<input type=text required>", "html")).toEqual(["p:<", "k:input", "a:type", "p:=", "s:text", "a:required", "p:>"]);
  });
  it("treats comments and entities as their own tokens", () => {
    const out = joined("<!-- menu: <nav> -->\n<p>Jaś &amp; Małgosia &#169;</p>", "html");
    expect(out).toContain("c:<!-- menu: <nav> -->");
    expect(out).toContain("n:&amp;");
    expect(out).toContain("n:&#169;");
  });
  it("does not read // in a URL as a comment", () => {
    const out = joined('<a href="https://example.pl//a">x</a>', "html");
    expect(out).toContain('s:"https://example.pl//a"');
    expect(out.some((t) => t.startsWith("c:"))).toBe(false);
  });
  it("colors an embedded style block as CSS", () => {
    const out = joined("<style>\nh1 { color: #c00; }\n</style>", "html");
    expect(out).toEqual(expect.arrayContaining(["k:style", "k:h1", "a:color", "n:#c00"]));
  });
  it("keeps a lone < as text", () => {
    expect(joined("<p>2 < 3</p>", "html")).toEqual(["p:<", "k:p", "p:>", "p:</", "k:p", "p:>"]);
  });
  it("round-trips the source, also when unterminated", () => {
    for (const code of [
      '<!DOCTYPE html>\n<html lang="pl">\n  <head><title>A & B</title></head>\n  <body class=x>\n    <img src="a.jpg" alt="">\n  </body>\n</html>\n',
      "<!-- bez końca",
      '<a href="bez końca',
      "<p",
      "<style>p { color: red",
    ]) {
      expect(text(tokenizeHtml(code))).toBe(code);
    }
  });
});

describe("plain text", () => {
  it("leaves text blocks uncoloured", () => {
    expect(tokenize("moja-strona/\n  index.html", "text")).toEqual([{ text: "moja-strona/\n  index.html" }]);
  });
});

describe("tokenizeCss", () => {
  it("colors selectors, properties and values", () => {
    expect(joined(".karta > h2:hover { color: #1a2b3c; margin: 0 auto; }", "css")).toEqual([
      "k:.karta",
      "p:>",
      "k:h2",
      "k::hover",
      "p:{",
      "a:color",
      "p::",
      "n:#1a2b3c",
      "p:;",
      "a:margin",
      "p::",
      "n:0",
      "p:;",
      "p:}",
    ]);
  });
  it("reads an id selector as a selector, not a colour", () => {
    expect(joined("#fab { color: #fab; }", "css")).toEqual(["k:#fab", "p:{", "a:color", "p::", "n:#fab", "p:;", "p:}"]);
  });
  it("handles units, strings, comments and !important", () => {
    const out = joined('/* nagłówek */\nh1 { font: 700 2.5rem/1.2 "Inter", sans-serif !important; width: 50%; }', "css");
    expect(out).toEqual(expect.arrayContaining(["c:/* nagłówek */", "n:700", "n:2.5rem", "n:1.2", 's:"Inter"', "k:!important", "n:50%"]));
  });
  it("handles media queries with nested rules", () => {
    const out = joined("@media (max-width: 700px) {\n  nav a:hover { display: none; }\n}", "css");
    expect(out).toEqual(["k:@media", "p:(", "a:max-width", "p::", "n:700px", "p:)", "p:{", "k:nav", "k:a", "k::hover", "p:{", "a:display", "p::", "p:;", "p:}", "p:}"]);
  });
  it("does not read // in url() as a comment and marks custom properties", () => {
    const out = joined(":root { --kolor: #06f; }\n.hero { background: url(//cdn.pl/x.png); color: var(--kolor); }", "css");
    expect(out).toEqual(expect.arrayContaining(["k::root", "a:--kolor", "s://cdn.pl/x.png", "a:background"]));
    expect(out.filter((t) => t === "a:--kolor")).toHaveLength(2);
    expect(out.some((t) => t.startsWith("c:"))).toBe(false);
  });
  it("round-trips the source, also when unterminated", () => {
    for (const code of [
      "@import url('a.css');\n@font-face { font-family: X; src: url(x.woff2); }\n@keyframes k { from { opacity: 0 } 50% { opacity: .5 } }\n",
      "p { color: red",
      "/* bez końca",
      'a::after { content: "→',
      "}}}",
    ]) {
      expect(text(tokenizeCss(code))).toBe(code);
    }
  });
});
