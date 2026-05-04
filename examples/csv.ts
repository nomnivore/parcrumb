import * as p from "../src";

// Quoted field: "foo, bar" — double-quote to escape: ""
const escapedQuote = p.tag('""').value('"');
const quotedChar = escapedQuote.or(p.noneOf('"'));
const quotedField = p.delimited(p.char('"'), p.many(quotedChar).map((cs) => cs.join("")), p.char('"'));

// Bare field: anything up to a comma or line ending
const bareField = p.takeWhile((c) => c !== "," && c !== "\n" && c !== "\r");

const field = quotedField.or(bareField);
const row = p.separatedList(field, p.char(","));

// Parses into { headers, records } — first row becomes column names
const csv = p.separatedList(row, p.lineEnding).map((rows) => {
  const headers = rows[0] ?? [];
  const records = rows.slice(1).map((fields) =>
    Object.fromEntries(headers.map((h, i) => [h, fields[i] ?? ""])),
  );
  return { headers, records };
});

const input = `name,age,city
Alice,30,New York
Bob,25,London
"Charlie, Jr.",35,"San Francisco"
"She said ""hello""",40,Austin`;

const result = csv.parse(input);
if (result.isError) {
  console.error("error:", result.errors.at(-1)?.msg);
} else {
  console.log("headers:", result.result.headers);
  console.log("records:");
  for (const record of result.result.records) {
    console.log(" ", record);
  }
}
