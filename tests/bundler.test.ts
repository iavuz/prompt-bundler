import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { BundleError, bundlePrompt } from "../src/bundler.ts";

function workspace(): string {
  return mkdtempSync(join(tmpdir(), "pbundle-"));
}

function write(root: string, path: string, text: string): void {
  mkdirSync(join(root, path, ".."), { recursive: true });
  writeFileSync(join(root, path), text, "utf8");
}

test("resolves a partial and keeps surrounding text", () => {
  const root = workspace();
  try {
    write(root, "partials/header.md", "Header line");
    write(root, "main.md", "Start\n<< include: header >>\nEnd\n");
    const result = bundlePrompt(join(root, "main.md"), { partialsDir: join(root, "partials") });
    assert.equal(result.content, "Start\nHeader line\nEnd\n");
    assert.equal(result.includes, 1);
    assert.equal(result.files.length, 2);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("resolves nested partials and indents included lines", () => {
  const root = workspace();
  try {
    write(root, "partials/sections/zone.md", "zone: one\nrecord: A");
    write(root, "partials/body.md", "body\n  << include: sections/zone >>");
    write(root, "main.md", "<< include: body >>\n");
    const result = bundlePrompt(join(root, "main.md"), { partialsDir: join(root, "partials") });
    assert.equal(result.content, "body\n  zone: one\n  record: A\n");
    assert.equal(result.includes, 2);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("reports a missing partial", () => {
  const root = workspace();
  try {
    write(root, "main.md", "<< include: absent >>\n");
    assert.throws(
      () => bundlePrompt(join(root, "main.md"), { partialsDir: join(root, "partials") }),
      (error: unknown) => error instanceof BundleError && error.message.includes("missing file"),
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("reports an include cycle", () => {
  const root = workspace();
  try {
    write(root, "partials/a.md", "<< include: b >>\n");
    write(root, "partials/b.md", "<< include: a >>\n");
    write(root, "main.md", "<< include: a >>\n");
    assert.throws(
      () => bundlePrompt(join(root, "main.md"), { partialsDir: join(root, "partials") }),
      (error: unknown) => error instanceof BundleError && error.message.includes("include cycle"),
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("rejects a partial name that escapes the directory", () => {
  const root = workspace();
  try {
    write(root, "main.md", "<< include: a/../../secret >>\n");
    assert.throws(
      () => bundlePrompt(join(root, "main.md"), { partialsDir: join(root, "partials") }),
      (error: unknown) => error instanceof BundleError && error.message.includes("invalid partial name"),
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});