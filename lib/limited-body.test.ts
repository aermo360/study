import { describe, expect, it } from "vitest";
import { limitedForm } from "./limited-body";

const post = (body: BodyInit, headers?: HeadersInit) => new Request("http://x/", { method: "POST", body, headers, duplex: "half" } as RequestInit);

describe("limit rozmiaru wysyłanego pliku", () => {
  it("przepuszcza mały formularz z plikiem", async () => {
    const f = new FormData();
    f.set("file", new File(["abc"], "a.txt"));
    const r = await limitedForm(post(f), 10_000);
    expect(r).toBeInstanceOf(FormData);
    expect(await ((r as FormData).get("file") as File).text()).toBe("abc");
  });
  it("przerywa czytanie strumienia bez Content-Length zaraz po limicie", async () => {
    let sent = 0;
    const stream = new ReadableStream({
      pull(c) {
        sent += 1;
        if (sent > 1000) c.close();
        else c.enqueue(new Uint8Array(1000));
      },
    });
    expect(await limitedForm(post(stream, { "content-type": "multipart/form-data; boundary=x" }), 10_000)).toBe("too-large");
    expect(sent).toBeLessThan(20);
  });
});
