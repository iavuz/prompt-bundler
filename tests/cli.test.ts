import assert from "node:assert/strict";
import test from "node:test";
import { parseArgs, UsageError } from "../src/cli.ts";

test("parses defaults for a main file", () => {
  const options = parseArgs(["main.md"]);
  assert.equal(options.main, "main.md");
  assert.equal(options.partialsDir, "partials");
  assert.equal(options.check, false);
  assert.equal(options.quiet, false);
});

test("rejects an unknown option", () => {
  assert.throws(
    () => parseArgs(["--nope"]),
    (error: unknown) => error instanceof UsageError,
  );
});
