import * as p from "../src";

type Unit = "ms" | "s" | "m" | "h" | "d";

const MS_PER: Record<Unit, number> = {
  ms: 1,
  s: 1_000,
  m: 60_000,
  h: 3_600_000,
  d: 86_400_000,
};

// "ms" must come before "m" so alt doesn't short-circuit
const unit = p
  .alt(p.tag("ms"), p.tag("d"), p.tag("h"), p.tag("m"), p.tag("s"))
  .map((u) => u as Unit);

const component = p.tuple(p.int, unit);

const duration = p
  .many1(component)
  .allConsuming()
  .map((parts) =>
    parts.reduce((total, [value, unit]) => total + value * MS_PER[unit], 0),
  );

const inputs = ["1h30m", "500ms", "2d12h30m", "90s", "1h30m45s500ms"];

for (const input of inputs) {
  const result = duration.parse(input);
  if (result.isError) {
    console.error(`"${input}" → error: ${result.errors.at(-1)?.msg}`);
  } else {
    console.log(`"${input}" → ${result.result}ms`);
  }
}
