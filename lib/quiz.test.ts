import { describe, expect, it } from "vitest";
import { parseQuiz, splitCode } from "./quiz";

describe("parseQuiz", () => {
  it("splits answers and turns the 1-based number into an index", () => {
    expect(parseQuiz(" ul | ol |li ", "2")).toEqual({ answers: ["ul", "ol", "li"], correct: 1 });
  });
  it("marks an out-of-range or missing correct answer", () => {
    expect(parseQuiz("a|b", "3").correct).toBe(-1);
    expect(parseQuiz("a|b", "0").correct).toBe(-1);
    expect(parseQuiz("a|b", "x").correct).toBe(-1);
  });
  it("drops empty answers", () => {
    expect(parseQuiz("a||b|", "2")).toEqual({ answers: ["a", "b"], correct: 1 });
  });
});

describe("splitCode", () => {
  it("separates backtick code from text", () => {
    expect(splitCode("Znacznik `<h1>` to nagłówek")).toEqual([
      { code: false, text: "Znacznik " },
      { code: true, text: "<h1>" },
      { code: false, text: " to nagłówek" },
    ]);
  });
  it("leaves text without backticks alone", () => {
    expect(splitCode("zwykły tekst")).toEqual([{ code: false, text: "zwykły tekst" }]);
  });
});
