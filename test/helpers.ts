import { cpSync, mkdtempSync, readdirSync, readFileSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { main } from "../src/cli.js";

// dist/test/helpers.js -> test/fixtures
const FIXTURES = fileURLToPath(new URL("../../test/fixtures/", import.meta.url));

/** A fresh copy of the made-up example project, with every file dated 2026-12-01. */
export function exampleProject(): string {
  const root = mkdtempSync(join(tmpdir(), "ceremony-test-"));
  cpSync(join(FIXTURES, "book-club"), root, { recursive: true });
  setDate(root, "pmo", new Date(2026, 11, 1, 12));
  return root;
}

export function setDate(root: string, rel: string, d: Date): void {
  const p = join(root, rel);
  if (statSync(p).isDirectory()) {
    for (const f of readdirSync(p)) setDate(root, `${rel}/${f}`, d);
  } else {
    utimesSync(p, d, d);
  }
}

/** Replace text in a project file, keeping its 2026-12-01 date. Fails if the text is not there. */
export function edit(root: string, rel: string, from: string, to: string): void {
  const p = join(root, rel);
  const text = readFileSync(p, "utf8");
  if (!text.includes(from)) throw new Error(`"${from}" not found in ${rel}`);
  writeFileSync(p, text.replace(from, to));
  setDate(root, rel, new Date(2026, 11, 1, 12));
}

/** An empty home folder, so tests never touch the real one. */
export function fakeHome(): string {
  return mkdtempSync(join(tmpdir(), "ceremony-home-"));
}

/**
 * Run the CLI. answers: replies to yes/no questions in order; omit for "no one to ask".
 * Returns the exit code, the output and the questions asked.
 */
export async function run(argv: string[], opts: { home?: string; answers?: boolean[] } = {}) {
  const out: string[] = [];
  const asked: string[] = [];
  const answers = opts.answers ? [...opts.answers] : null;
  const code = await main(argv, {
    write: (s) => out.push(s),
    home: opts.home ?? fakeHome(),
    ask: answers
      ? async (q) => {
          asked.push(q);
          const a = answers.shift();
          if (a === undefined) throw new Error(`unexpected question: ${q}`);
          return a;
        }
      : null,
  });
  return { code, out: out.join("\n"), asked };
}
