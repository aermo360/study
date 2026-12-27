import { beforeAll, describe, expect, it } from "vitest";
import { withoutNotes } from "./deck-notes";
import { openQuiz, sealQuiz } from "./quiz-seal";

describe("klucz quizu dla osób bez logowania", () => {
  beforeAll(() => {
    process.env.SESSION_SECRET = "test-secret-test-secret-test-secret-1234";
  });

  it("nie zdradza odpowiedzi, a serwer umie go otworzyć", () => {
    const sealed = sealQuiz({ correct: 2, why: "Bo tak działa CTR" });
    expect(Buffer.from(sealed, "base64url").toString("latin1")).not.toMatch(/correct|CTR/);
    expect(openQuiz(sealed)).toEqual({ correct: 2, why: "Bo tak działa CTR" });
  });

  it("odrzuca śmieci i przerobiony klucz", () => {
    const sealed = sealQuiz({ correct: 1 });
    expect(openQuiz("abc")).toBeNull();
    expect(openQuiz(`${sealed.slice(0, -3)}AAA`)).toBeNull();
  });

  it("slajd dla studenta nie ma notatek", () => {
    expect(withoutNotes("## Tytuł\n\n<Notes>\n\ntajne\n\n</Notes>\n\n<Notes>drugie</Notes>")).toBe("## Tytuł\n\n\n\n");
  });
});
