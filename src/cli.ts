import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import process from "node:process";
import { bundlePrompt, BundleError } from "./bundler.ts";

const USAGE = `Usage: pbundle <main.md> [options]

Options:
  -p, --partials <dir>  Directory containing partial Markdown files (default: partials)
  -o, --output <file>   Write the bundled prompt to a file
      --check           Validate includes without writing output
  -q, --quiet           Suppress the summary line
  -h, --help            Show this help
  -v, --version         Show the version
`;

export class UsageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UsageError";
  }
}

export type CliOptions = {
  main: string;
  partialsDir: string;
  output: string | undefined;
  check: boolean;
  quiet: boolean;
  help: boolean;
  version: boolean;
};

function takeValue(argv: string[], index: number, flag: string): string {
  const value = argv[index + 1];
  if (value === undefined || value.startsWith("-")) {
    throw new UsageError(`${flag} needs a value`);
  }
  return value;
}

export function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    main: "",
    partialsDir: "partials",
    output: undefined,
    check: false,
    quiet: false,
    help: false,
    version: false,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "-h" || arg === "--help") {
      options.help = true;
    } else if (arg === "-v" || arg === "--version") {
      options.version = true;
    } else if (arg === "--check") {
      options.check = true;
    } else if (arg === "-q" || arg === "--quiet") {
      options.quiet = true;
    } else if (arg === "-p" || arg === "--partials") {
      options.partialsDir = takeValue(argv, index, arg);
      index += 1;
    } else if (arg === "-o" || arg === "--output") {
      options.output = takeValue(argv, index, arg);
      index += 1;
    } else if (arg.startsWith("-")) {
      throw new UsageError(`unknown option: ${arg}`);
    } else if (options.main === "") {
      options.main = arg;
    } else {
      throw new UsageError(`unexpected argument: ${arg}`);
    }
  }
  if (!options.help && !options.version && options.main === "") {
    throw new UsageError("missing main prompt file");
  }
  return options;
}

export function main(argv: string[]): number {
  try {
    const options = parseArgs(argv);
    if (options.help) {
      process.stdout.write(USAGE);
      return 0;
    }
    if (options.version) {
      process.stdout.write("0.1.0\n");
      return 0;
    }
    const result = bundlePrompt(resolve(options.main), {
      partialsDir: resolve(options.partialsDir),
    });
    if (options.check) {
      if (!options.quiet) {
        process.stderr.write(`checked ${result.files.length} files; ${result.includes} includes resolved\n`);
      }
      return 0;
    }
    if (options.output) {
      writeFileSync(resolve(options.output), result.content, "utf8");
    } else {
      process.stdout.write(result.content);
    }
    if (!options.quiet) {
      process.stderr.write(`bundled ${result.files.length} files with ${result.includes} includes\n`);
    }
    return 0;
  } catch (error) {
    if (error instanceof UsageError) {
      process.stderr.write(`pbundle: ${error.message}\n\n${USAGE}`);
      return 2;
    }
    if (error instanceof BundleError) {
      process.stderr.write(`pbundle: ${error.message}\n`);
      return 1;
    }
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`pbundle: ${message}\n`);
    return 1;
  }
}

const entry = process.argv[1];
if (entry !== undefined && import.meta.url === pathToFileURL(entry).href) {
  process.exitCode = main(process.argv.slice(2));
}