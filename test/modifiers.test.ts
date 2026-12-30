import { expect, test, describe } from "bun:test";
import { cond, recognize } from "../src/parsers/modifiers";
import { float } from "../src/parsers/extras";
import { tag } from "../src/parsers/primitives";

describe("recognize", () => {
  test("should return the consumed input of the parser", () => {
    const parser = recognize(float);

    expect(parser.parse("1.23").result).toBeTypeOf("string");
    expect(parser.parse("1.23a").result).toBe("1.23");
  });
});

describe("cond", () => {
  test("accepts boolean conditions", () => {
    expect(tag("a").cond(true).parse("a").result).toBe("a");
    expect(cond(tag("a"), false).parse("a").isError).toBe(true);
  });

  test("evaluates the condition on each parse", () => {
    let enabled = false;
    const parser = tag("a").cond(() => enabled);

    expect(parser.parse("a").isError).toBe(true);
    enabled = true;
    expect(parser.parse("a").result).toBe("a");
  });
});
