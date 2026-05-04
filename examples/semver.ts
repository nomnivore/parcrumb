import * as p from "../src";

const dot = p.char(".");
const identifier = p.takeWhile1((c) => /[a-zA-Z0-9-]/.test(c));

const prerelease = p.preceded(p.char("-"), p.separatedList1(identifier, dot));
const buildMeta = p.preceded(p.char("+"), p.separatedList1(identifier, dot));

const semver = p
  .tuple(
    p.terminated(p.int, dot),
    p.terminated(p.int, dot),
    p.int,
    prerelease.opt(),
    buildMeta.opt(),
  )
  .map(([major, minor, patch, pre, build]) => ({
    major,
    minor,
    patch,
    prerelease: pre ?? undefined,
    build: build ?? undefined,
  }));

const inputs = [
  "1.0.0",
  "2.3.4-beta.1",
  "0.1.0+build.42",
  "1.2.3-rc.1+sha.abc123",
  "10.20.30",
];

for (const input of inputs) {
  const result = semver.parse(input);
  if (result.isError) {
    console.error(`"${input}" → error: ${result.errors.at(-1)?.msg}`);
  } else {
    console.log(`"${input}" →`, result.result);
  }
}
