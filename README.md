# prompt-bundler

A small TypeScript prompt bundler. It reads a Markdown prompt, resolves `<< include: name >>` lines from a partials directory, and writes one combined prompt file. Nested includes work, cycles are rejected, and include names cannot escape the partials directory.

## Quick start

Install Node 22 or newer. There are no npm dependencies.

```sh
node --experimental-strip-types src/cli.ts prompts/main.md --partials prompts/partials -o dist/main.md
```

Sample output on stderr:

```text
bundled 4 files with 3 includes
```

The bundled prompt is written to `dist/main.md`. To validate includes without writing a file:

```sh
node --experimental-strip-types src/cli.ts prompts/main.md --partials prompts/partials --check
```

Checked output looks like:

```text
checked 4 files; 3 includes resolved
```

## Include syntax

Put an include line on its own line:

```md
You are reviewing DNS records.

<< include: dns-rules >>

<< include: output-format >>
```

The name `dns-rules` loads `partials/dns-rules.md`. Nested names such as `sections/zone` load `partials/sections/zone.md`. If the include line is indented, the included text is indented by the same amount. Includes can be nested, but a file cannot include itself directly or through another partial.

## Options

| Flag | Meaning |
| --- | --- |
| `-p, --partials <dir>` | Partial directory. Default: `partials` |
| `-o, --output <file>` | Write the bundle to a file instead of stdout |
| `--check` | Resolve includes and report counts without writing output |
| `-q, --quiet` | Suppress the summary line |
| `-h, --help` | Show usage |
| `-v, --version` | Show the version |

Exit codes: `0` for success, `1` for bundle errors such as a missing partial or cycle, `2` for bad CLI usage.

## Project layout

```text
src/bundler.ts        include parser and resolver
src/cli.ts            argument parsing and file output
tests/bundler.test.ts node:test coverage for include behavior
```

## Development

Run the test suite:

```sh
npm test
```

Run a syntax check on the TypeScript files:

```sh
npm run check
```

The tests create temporary directories, so they do not need fixture files in the repository.

## Limitations

The include syntax is line based. Inline includes inside a paragraph are left untouched. The bundler does not evaluate variables or conditionals; it only resolves partials. When `--output` is omitted, the bundle goes to stdout, so it can be piped. Output is plain UTF-8 text.

## License

MIT. See [LICENSE](LICENSE).

Source: https://github.com/iavuz/prompt-bundler
