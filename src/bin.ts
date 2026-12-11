#!/usr/bin/env node
import { createInterface } from "node:readline/promises";
import { main } from "./cli.js";

// When the reader of our output goes away (for example `ceremony status | head -1`),
// stop quietly instead of crashing with an EPIPE stack trace.
for (const stream of [process.stdout, process.stderr]) {
  stream.on("error", (err: NodeJS.ErrnoException) => {
    if (err.code === "EPIPE") process.exit(process.exitCode ?? 0);
    throw err;
  });
}

const interactive = Boolean(process.stdin.isTTY && process.stdout.isTTY);

async function ask(question: string): Promise<boolean> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await rl.question(`${question} [y/N] `);
    return /^y(es)?$/i.test(answer.trim());
  } finally {
    rl.close();
  }
}

main(process.argv.slice(2), { ask: interactive ? ask : null }).then(
  (code) => {
    process.exitCode = code;
  },
  (err: unknown) => {
    process.stderr.write(`ceremony: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exitCode = 1;
  },
);
