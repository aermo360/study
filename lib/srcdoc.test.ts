import { describe, expect, it } from "vitest";
import { DEMO_BASE, DEMO_SANDBOX, buildSrcDoc, hashSource, rebaseUrls, stripStyles } from "./srcdoc";

describe("rebaseUrls", () => {
  it("moves relative addresses into the base folder", () => {
    const html = '<link rel="stylesheet" href="style.css"><a href="kontakt.html">k</a><img src=\'img/kot.jpg\' alt="">';
    expect(rebaseUrls(html, "/m/")).toBe('<link rel="stylesheet" href="/m/style.css"><a href="/m/kontakt.html">k</a><img src=\'/m/img/kot.jpg\' alt="">');
  });
  it("leaves absolute, anchor, mail and data addresses alone", () => {
    const html = '<a href="https://example.pl/a">a</a><a href="/x">b</a><a href="#top">c</a><a href="mailto:a@b.pl">d</a><a href="tel:+48">e</a><img src="data:image/png;base64,AA"><a href="">f</a>';
    expect(rebaseUrls(html, "/m/")).toBe(html);
  });
  it("rewrites url() in styles", () => {
    expect(rebaseUrls(".a { background: url(img/tlo.jpg); } .b { background: url('https://x.pl/a.png'); }", "/m/")).toBe(
      ".a { background: url(/m/img/tlo.jpg); } .b { background: url('https://x.pl/a.png'); }",
    );
  });
});

describe("buildSrcDoc", () => {
  it("wraps a fragment in a full document with the stylesheet in the head", () => {
    const doc = buildSrcDoc({ html: "<h1>Hej</h1>", css: "h1 { color: red; }" });
    expect(doc).toMatch(/^<!DOCTYPE html>/);
    expect(doc).toContain('<meta charset="utf-8">');
    expect(doc.indexOf("h1 { color: red; }")).toBeLessThan(doc.indexOf("</head>"));
    expect(doc).toContain("<body>\n<h1>Hej</h1>\n</body>");
  });

  it("adds no styles of its own and no <base> (the app CSP would block it in the sandbox)", () => {
    const doc = buildSrcDoc({ html: "<p>x</p>" });
    expect(doc).not.toContain("<style");
    expect(doc).not.toContain("<base");
  });

  it("points relative addresses at the demo folder", () => {
    expect(buildSrcDoc({ html: '<img src="img/gory.jpg" alt="">' })).toContain(`src="${DEMO_BASE}img/gory.jpg"`);
    expect(buildSrcDoc({ html: '<img src="img/gory.jpg" alt="">', base: null })).toContain('src="img/gory.jpg"');
  });

  it("keeps a full document as written and only adds the css block to its head", () => {
    const html = '<!DOCTYPE html>\n<html lang="pl">\n<head>\n<title>T</title>\n</head>\n<body><p>x</p></body>\n</html>';
    expect(buildSrcDoc({ html, base: null })).toBe(html);
    const doc = buildSrcDoc({ html, css: "p { margin: 0; }", base: null });
    expect(doc).toContain("<style>\np { margin: 0; }\n</style>\n</head>");
    expect(doc.match(/<html/g)).toHaveLength(1);
  });

  it("copes with a document that has no head", () => {
    expect(buildSrcDoc({ html: "<html><body>x</body></html>", css: "body{}" })).toContain("<html>\n<head><style>");
  });
});

describe("stripStyles", () => {
  it("removes linked sheets, style blocks and inline styles, nothing else", () => {
    const html = '<head><link rel="stylesheet" href="style.css">\n<link rel="icon" href="f.ico"><style>p{}</style></head><p style="color:red" class="x">a</p>';
    expect(stripStyles(html)).toBe('<head><link rel="icon" href="f.ico"></head><p class="x">a</p>');
  });
});

describe("sandbox", () => {
  it("never allows scripts or the app origin", () => {
    expect(DEMO_SANDBOX).not.toMatch(/allow-same-origin|allow-scripts/);
  });
});

describe("hashSource", () => {
  it("is stable and changes with the text", () => {
    expect(hashSource("abc")).toBe(hashSource("abc"));
    expect(hashSource("abc")).not.toBe(hashSource("abd"));
  });
});
