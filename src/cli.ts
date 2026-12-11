import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { checkStep } from "./check.js";
import { init } from "./init.js";
import { findRoot, fingerprint, readText, STEP_FILE, STEP_SKILL, stepFiles, STEPS, toStep, type Step } from "./project.js";
import { setup, skillsNotice } from "./setup.js";
import { readState, STATE_FILE, writeState } from "./state.js";
import { formatStatus, getStatus } from "./status.js";

const HELP = `ceremony: plan a product as Markdown documents in pmo/

Usage:
  ceremony setup                  Install the skills for Claude Code and pi (once per user)
  ceremony init                   Prepare this folder as a project
  ceremony status                 What is done, missing, changed or out of date
  ceremony check <step>           Check one document's format and record the result
  ceremony check                  Check every document that exists

Steps: ${STEPS.join(", ")}

Options:
  --dir <path>        Project folder (default: this folder, or for check and
                      status the nearest folder above it with pmo/)
  --yes               init: go ahead without asking
  --replace-edited    setup: replace skills you have edited (a copy is kept)
  -h, --help          Show this help
  -v, --version       Show the version

Formats: docs/FORMATS.md in the ceremonyai-pmo package.`;

export interface Io {
  write: (s: string) => void;
  /** Ask a yes/no question; null when no one can answer (not a terminal). */
  ask: ((question: string) => Promise<boolean>) | null;
  home: string;
}

export function version(): string {
  const pkg = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8")) as { version: string };
  return pkg.version;
}

export async function main(argv: string[], io: Partial<Io> = {}): Promise<number> {
  const write = io.write ?? ((s: string) => process.stdout.write(s + "\n"));
  const ask = io.ask === undefined ? null : io.ask;
  const home = io.home ?? process.env.CEREMONY_HOME ?? homedir();

  const args: string[] = [];
  let dir: string | null = null;
  let yes = false;
  let replaceEdited = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (a === "-h" || a === "--help") {
      write(HELP);
      return 0;
    }
    if (a === "-v" || a === "--version") {
      write(version());
      return 0;
    }
    if (a === "--yes" || a === "-y") {
      yes = true;
      continue;
    }
    if (a === "--replace-edited") {
      replaceEdited = true;
      continue;
    }
    if (a === "--dir") {
      const v = argv[++i];
      if (!v) {
        write("--dir needs a path");
        return 2;
      }
      dir = v;
      continue;
    }
    if (a.startsWith("-")) {
      write(`Unknown option ${a}\n\n${HELP}`);
      return 2;
    }
    args.push(a);
  }

  const [cmd, ...rest] = args;
  const here = dir ?? process.cwd();
  switch (cmd) {
    case "setup":
      return setup({ home, version: version(), replaceEdited, ask, write });
    case "init":
      return init({ dir: here, home, yes, ask, write });
    case "status": {
      const root = findRoot(here);
      const notice = skillsNotice(home, version());
      if (notice) write(`${notice}\n`);
      write(formatStatus(root, getStatus(root)));
      return 0;
    }
    case "check":
      return runCheck(findRoot(here), rest, write);
    case undefined:
      write(HELP);
      return 0;
    default:
      write(`Unknown command "${cmd}"\n\n${HELP}`);
      return 2;
  }
}

function runCheck(root: string, rest: string[], write: (s: string) => void): number {
  let steps: Step[];
  if (rest.length === 0) {
    steps = STEPS.filter((s) => readText(root, STEP_FILE[s]) !== null);
    if (steps.length === 0) {
      write(`No documents in ${root}/pmo yet. Start with the ${STEP_SKILL.brief} skill.`);
      return 1;
    }
  } else {
    const step = toStep(rest[0]!);
    if (!step || rest.length > 1) {
      write(`Unknown step "${rest.join(" ")}". Steps: ${STEPS.join(", ")}`);
      return 2;
    }
    steps = [step];
  }

  const state = readState(root);
  let failed = false;
  for (const step of steps) {
    const problems = checkStep(root, step);
    if (problems === null) {
      write(`${STEP_FILE[step]} does not exist. Write it with the ${STEP_SKILL[step]} skill.`);
      failed = true;
      continue;
    }
    for (const p of problems) write(`${p.file}:${p.line}  ${p.message}`);
    state.documents[step] = {
      checkedAt: new Date().toISOString(),
      fingerprint: fingerprint(root, stepFiles(root, step)),
      result: problems.length === 0 ? "passed" : "failed",
      problems: problems.length,
    };
    if (problems.length === 0) write(`${step}: passed`);
    else {
      write(`${step}: ${problems.length} problem${problems.length === 1 ? "" : "s"}`);
      failed = true;
    }
  }
  writeState(root, state);
  write(`Recorded in ${STATE_FILE}`);
  return failed ? 1 : 0;
}
