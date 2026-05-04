import * as p from "../src";

// Keys: letters, digits, underscores
const key = p.takeWhile1((c) => /[A-Za-z0-9_]/.test(c));

// Values: either double-quoted or bare text to end of line
const quotedValue = p.delimited(p.char('"'), p.isNot('"'), p.char('"'));
const bareValue = p.notLineEnding;
const value = quotedValue.or(bareValue);

const comment = p.preceded(
  p.preceded(p.space0, p.char("#")),
  p.notLineEnding,
).value(null);

const assignment = p.preceded(p.space0, p.separatedPair(key, p.char("="), value));

// Each line is an assignment, a comment (ignored), or blank (ignored)
const line = p.alt(assignment, comment, p.success(null));

// separatedList handles files with or without a trailing newline
const dotenv = p
  .separatedList(line, p.lineEnding)
  .map((lines) =>
    lines
      .filter((l): l is [string, string] => l !== null)
      .reduce<Record<string, string>>((env, [k, v]) => {
        env[k] = v;
        return env;
      }, {}),
  );

const input = `# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=myapp

# Auth
SECRET_KEY="super secret value"
DEBUG=true
EMPTY=`;

const result = dotenv.parse(input);
if (result.isError) {
  console.error("error:", result.errors.at(-1)?.msg);
} else {
  console.log(result.result);
}
