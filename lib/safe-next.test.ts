import { describe, expect, it } from "vitest";
import { safeNext } from "./safe-next";

describe("powrót po zalogowaniu", () => {
  it("przepuszcza tylko strony tej aplikacji", () => {
    for (const ok of ["/panel", "/panel/testy?x=1", "/symulator/reklamy", "/s/pem-ppc?uni=pwr&view=presenter#12"]) expect(safeNext(ok)).toBe(ok);
    for (const bad of [null, "", "https://zly.pl", "//zly.pl", "/panelzly.pl", "/\\zly.pl", "/s\\zly", "/login", "/panel\n/x", ["/panel"]]) expect(safeNext(bad)).toBe("/panel");
  });
});
