import { expect, test, describe } from "bun:test";
import { expectTypeOf } from "expect-type";
import {
  alt,
  count,
  createParser,
  delimited,
  digit,
  isNot,
  many,
  many1,
  manyTimes,
  manyUntil,
  pair,
  type Parser,
  permutation,
  separatedList,
  separatedList1,
  space0,
  tag,
  tuple,
} from "../src";

describe("pair", () => {
  test("run both parsers correctly", () => {
    const parser = pair(tag("count: "), digit);

    const state = parser.parse("count: 5");

    expect(state.result).toBeDefined();

    expect(state.result && state.result[0]).toBe("count: ");
    expect(state.result && state.result[1]).toBe("5");
  });

  test("bubble errors up when one parser errors", () => {
    const parser = pair(tag("hello"), tag("world"));

    const state = parser.parse("fooworld");

    expect(state.result).toBeUndefined();
    expect(state.isError).toBeTrue();
    expect(state.errors.length).toBeGreaterThan(0);
  });
});

describe("tuple", () => {
  test("run all parsers correctly", () => {
    const parser = tuple(
      tag("score: "),
      digit.map((x) => parseInt(x)),
      tag(" points"),
    );

    const state = parser.parse("score: 5 points");

    expect(state.result).toBeDefined();
    expect(state.result && state.result[0]).toBe("score: ");
    expect(state.result && state.result[1]).toBe(5);
    expect(state.result && state.result[2]).toBe(" points");
  });
});

describe("alt", () => {
  test("run and return the first parser that matches", () => {
    const parser = alt(tag("foo"), tag("bar"));

    expect(parser.parse("foobar").result).toBe("foo");
    expect(parser.parse("barfoo").result).toBe("bar");
    expect(parser.parse("baz").isError).toBeTrue();
  });

  test("properly extract the type of the result", () => {
    const parser = alt(tag("count: "), digit.map(parseInt));

    expectTypeOf<ReturnType<typeof parser.parse>["result"]>().toEqualTypeOf<
      string | number | undefined
    >();
  });
});

describe("permutation", () => {
  test("run all parsers in any order", () => {
    const parser = permutation(tag("foo"), tag("bar"), tag("baz"));

    expect(parser.parse("barbazfoo").result).toEqual(["foo", "bar", "baz"]);
    expect(parser.parse("bazfoobar").result).toEqual(["foo", "bar", "baz"]);
    expect(parser.parse("foobarbaz1").result).toEqual(["foo", "bar", "baz"]);
    expect(parser.parse("bazfoo").isError).toBeTrue();
  });
});

describe("delimited", () => {
  test("return the result of the middle parser if all succeed", () => {
    const parser = delimited(tag("("), digit, tag(")"));

    expect(parser.parse("(5)").result).toBe("5");
    expect(parser.parse("(foo)").isError).toBeTrue();
    expect(parser.parse("5").isError).toBeTrue();
    expect(parser.parse("(5").isError).toBeTrue();
  });

  test("should work with a variable-length parser", () => {
    const parser = delimited(tag("["), isNot("]"), tag("]"));

    expect(parser.parse("[foo]").result).toBe("foo");

    expect(parser.parse("[foo bar]").result).toBe("foo bar");
  });
});

// TODO: tests for preceded, terminated, separatedPair

// Fail fast if a repetition keeps matching at the same index.
function limitCalls<T>(parser: Parser<T>, limit: number) {
  let calls = 0;
  return createParser<T>((state) => {
    if (++calls > limit) throw new Error("Parser called too many times");
    return parser.transform(state);
  });
}

describe("separatedList", () => {
  test("stop only when the separator and item together consume nothing", () => {
    const parser = separatedList(limitCalls(digit.opt(), 3), space0);
    const state = parser.parse("12x");

    expect(state.result).toEqual(["1", "2"]);
    expect(state.index).toBe(2);
  });

  test("keep empty fields when the separator consumes input", () => {
    const parser = separatedList1(digit.opt(), tag(","));
    const state = parser.parse(",1,,");

    expect(state.result).toEqual([null, "1", null, null]);
    expect(state.index).toBe(4);
  });
});

describe("count", () => {
  test("apply the parser n number of times", () => {
    const parser = count(digit, 5);

    expect(parser.parse("12345").result).toHaveLength(5);
    expect(parser.parse("123456").result).toHaveLength(5);
    expect(parser.parse("111").isError).toBeTrue();
  });
});

describe("manyTimes", () => {
  test("stop at an empty match when the maximum is infinite", () => {
    const parser = manyTimes(limitCalls(space0, 2), 1, Infinity);
    const state = parser.parse("  x");

    expect(state.result).toEqual(["  "]);
    expect(state.index).toBe(2);
  });

  test("allow empty matches up to a finite maximum", () => {
    expect(manyTimes(space0, 2, 2).parse("").result).toEqual(["", ""]);
  });
});

describe("manyUntil", () => {
  test("fail when the parser stops advancing before the terminator", () => {
    const parser = manyUntil(limitCalls(digit.opt(), 2), tag("!"));
    const state = parser.parse("1x");

    expect(state.isError).toBeTrue();
    expect(state.index).toBe(1);
  });

  test("allow the terminator to succeed without consuming input", () => {
    const state = manyUntil(digit, tag("!").peek()).parse("12!");

    expect(state.result).toEqual([["1", "2"], "!"]);
    expect(state.index).toBe(2);
  });
});

describe("many", () => {
  test("stop without collecting a match that consumes no input", () => {
    const parser = many(limitCalls(tag("a").opt(), 3));
    const state = parser.parse("aab");

    expect(state.result).toEqual(["a", "a"]);
    expect(state.index).toBe(2);
  });

  test("apply the parser zero or more times", () => {
    const parser = many(digit);

    expect(parser.parse("12345").result).toHaveLength(5);
    expect(parser.parse("").result).toHaveLength(0);
    expect(parser.parse("foo").result).toHaveLength(0);
    expect(parser.parse("zero").isError).toBeFalse();
  });
});

describe("many1", () => {
  test("fail if the first match consumes no input", () => {
    const parser = many1(limitCalls(digit.peek(), 1));

    expect(parser.parse("1").isError).toBeTrue();
  });

  test("error if the parser fails to match at least once", () => {
    const parser = many1(digit);

    expect(parser.parse("12345").result).toHaveLength(5);

    expect(parser.parse("").isError).toBeTrue();
  });
});
