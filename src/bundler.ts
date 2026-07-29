import { readFileSync } from "node:fs";
import { basename, isAbsolute, relative, resolve } from "node:path";

export class BundleError extends Error {
  file: string | undefined;

  constructor(message: string, file?: string) {
    super(message);
    this.name = "BundleError";
    this.file = file;
  }
}

export type BundleOptions = {
  partialsDir: string;
  maxDepth?: number;
};

export type BundleResult = {
  content: string;
  includes: number;
  files: string[];
};

type State = {
  includes: number;
  files: Set<string>;
  maxDepth: number;
};

const INCLUDE_LINE = /^\s*<<\s*include\s*:\s*([A-Za-z0-9][A-Za-z0-9._/-]*)\s*>>\s*$/;

function readText(filePath: string): string {
  try {
    return readFileSync(filePath, "utf8");
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "ENOENT") {
      throw new BundleError(`missing file: ${filePath}`, filePath);
    }
    throw new BundleError(`cannot read file: ${filePath}`, filePath);
  }
}

function resolvePartial(partialsDir: string, name: string): string {
  if (name.includes("..")) {
    throw new BundleError(`invalid partial name: ${name}`);
  }
  const root = resolve(partialsDir);
  const target = resolve(root, `${name}.md`);
  const rel = relative(root, target);
  if (rel.startsWith("..") || isAbsolute(rel)) {
    throw new BundleError(`partial escapes partials directory: ${name}`);
  }
  return target;
}

function resolveFile(filePath: string, options: BundleOptions, stack: string[], state: State): string {
  const absolute = resolve(filePath);
  if (stack.includes(absolute)) {
    const cycle = [...stack, absolute].map((item) => basename(item)).join(" -> ");
    throw new BundleError(`include cycle: ${cycle}`, absolute);
  }
  if (stack.length > state.maxDepth) {
    throw new BundleError(`include depth exceeded: ${state.maxDepth}`, absolute);
  }
  const text = readText(absolute);
  state.files.add(absolute);
  const output: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const match = INCLUDE_LINE.exec(line);
    if (!match) {
      output.push(line);
      continue;
    }
    const name = match[1];
    const indent = line.slice(0, line.indexOf("<<"));
    const childPath = resolvePartial(options.partialsDir, name);
    const child = resolveFile(childPath, options, [...stack, absolute], state);
    state.includes += 1;
    output.push(child.split("\n").map((part) => (part.length > 0 ? indent + part : part)).join("\n"));
  }
  return output.join("\n");
}

export function bundlePrompt(mainFile: string, options: BundleOptions): BundleResult {
  const state: State = {
    includes: 0,
    files: new Set<string>(),
    maxDepth: options.maxDepth ?? 20,
  };
  const content = resolveFile(mainFile, options, [], state);
  return {
    content,
    includes: state.includes,
    files: [...state.files].sort(),
  };
}