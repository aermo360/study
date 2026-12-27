import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GtmDoc } from "@/lib/gtm/model";

const act = vi.hoisted(() => ({ gtmOpen: vi.fn(), gtmProgress: vi.fn(), gtmPublish: vi.fn(), gtmReset: vi.fn(), gtmSave: vi.fn() }));
vi.mock("@/app/gra/gtm-actions", () => act);
import { createRevisions, gameGtmBackend } from "./backend";

describe("publikacja wysyła wersję szkicu, którą zna ta karta", () => {
  const doc = {} as GtmDoc;
  const meta = { name: "", description: "" };
  const sent = () => act.gtmPublish.mock.lastCall![4];
  beforeEach(() => vi.clearAllMocks());

  it("po otwarciu, zapisie, konflikcie i publikacji", async () => {
    const rev = createRevisions();
    const b = gameGtmBackend("KOD", "Ola", rev);
    rev.set("s", 3);
    act.gtmPublish.mockResolvedValue({ ok: false, error: "x" });
    await b.publish("s", doc, meta);
    expect(sent()).toBe(3);
    act.gtmSave.mockResolvedValueOnce({ ok: true, revision: 4 });
    await b.save("s", 3, doc);
    await b.publish("s", doc, meta);
    expect(sent()).toBe(4);
    act.gtmSave.mockResolvedValueOnce({ ok: false, conflict: true, error: "x", revision: 9, draft: doc });
    await b.save("s", 4, doc);
    act.gtmPublish.mockResolvedValueOnce({ ok: true, revision: 10 });
    await b.publish("s", doc, meta);
    expect(sent()).toBe(9);
    await b.publish("s", doc, meta);
    expect(sent()).toBe(10);
  });
});
