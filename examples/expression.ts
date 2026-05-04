import * as p from "../src";
import type { Parser } from "../src/parser";

// Grammar (precedence low → high):
//   expr   = addSub
//   addSub = mulDiv (('+' | '-') mulDiv)*
//   mulDiv = unary (('*' | '/' | '%') unary)*
//   unary  = '-' unary | atom
//   atom   = '(' expr ')' | number

const ws = p.space0;

// expr is forward-declared so atom can refer to it recursively via lazy()
const expr: Parser<number> = p.lazy(() => addSub);

const number = p.float;

const atom: Parser<number> = p.alt(
  p.delimited(p.terminated(p.char("("), ws), expr, p.preceded(ws, p.char(")"))),
  number,
);

const unary: Parser<number> = p.alt(
  p.preceded(p.terminated(p.char("-"), ws), p.lazy(() => unary)).map((n) => -n),
  atom,
);

const mulOp = p.delimited(ws, p.alt(p.char("*"), p.char("/"), p.char("%")), ws);
const addOp = p.delimited(ws, p.alt(p.char("+"), p.char("-")), ws);

const mulDiv: Parser<number> = p
  .tuple(unary, p.many(p.tuple(mulOp, unary)))
  .map(([first, rest]) =>
    rest.reduce((acc, [op, val]) => {
      if (op === "*") return acc * val;
      if (op === "/") return acc / val;
      return acc % val;
    }, first),
  );

const addSub: Parser<number> = p
  .tuple(mulDiv, p.many(p.tuple(addOp, mulDiv)))
  .map(([first, rest]) =>
    rest.reduce((acc, [op, val]) => (op === "+" ? acc + val : acc - val), first),
  );

const calculator = expr.allConsuming();

const inputs = [
  "1 + 2",
  "10 - 3 * 2",
  "(10 - 3) * 2",
  "100 / 5 / 4",
  "-5 + 3",
  "2 * (3 + (4 - 1))",
  "17 % 5",
];

for (const input of inputs) {
  const result = calculator.parse(input);
  if (result.isError) {
    console.error(`"${input}" → error: ${result.errors.at(-1)?.msg}`);
  } else {
    console.log(`"${input}" → ${result.result}`);
  }
}
