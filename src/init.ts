// ceremony init: prepare one project. Lists what it will create or change, and asks first.

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { readManifest } from "./setup.js";
import { STATE_FILE, writeState } from "./state.js";

export const BLOCK_START = "<!-- ceremony:start -->";
export const BLOCK_END = "<!-- ceremony:end -->";

export const INSTRUCTIONS = `${BLOCK_START}
## CeremonyAI PMO

This project is planned with CeremonyAI PMO. The planning documents are Markdown files in \`pmo/\`, written with the ceremony skills: ceremony-brief, ceremony-red-team, ceremony-charter, ceremony-function-design, ceremony-user-flow, ceremony-ui-mockup and ceremony-export.

- Before planning work, run \`ceremony status\` to see what exists, what changed and what comes next.
- After writing or editing a document in \`pmo/\`, run \`ceremony check <step>\` and fix what it reports.
- The documents follow fixed formats. Keep their headings and IDs.
- \`.ceremony/\` holds the tool's state, past decisions and project knowledge. Do not edit \`.ceremony/state.json\`.
${BLOCK_END}
`;

interface Action {
  describe: string;
  apply: () => void;
}

export interface InitOptions {
  dir: string;
  home: string;
  yes: boolean;
  ask: ((question: string) => Promise<boolean>) | null;
  write: (s: string) => void;
}

/** New content for CLAUDE.md or AGENTS.md, and what changes; null if nothing does. */
export function withInstructions(existing: string | null): { text: string; change: "create" | "add" | "update" } | null {
  if (existing === null) return { text: INSTRUCTIONS, change: "create" };
  const start = existing.indexOf(BLOCK_START);
  const end = existing.indexOf(BLOCK_END);
  if (start === -1 || end === -1 || end < start) {
    const sep = existing.length === 0 || existing.endsWith("\n\n") ? "" : existing.endsWith("\n") ? "\n" : "\n\n";
    return { text: existing + sep + INSTRUCTIONS, change: "add" };
  }
  const after = end + BLOCK_END.length + (existing[end + BLOCK_END.length] === "\n" ? 1 : 0);
  const text = existing.slice(0, start) + INSTRUCTIONS + existing.slice(after);
  return text === existing ? null : { text, change: "update" };
}

export async function init(o: InitOptions): Promise<number> {
  const dir = resolve(o.dir);
  if (dir === resolve(o.home)) {
    o.write("Run ceremony init inside a project folder, not your home folder.");
    return 2;
  }
  if (!existsSync(dir)) {
    o.write(`${dir} does not exist. Create the folder first.`);
    return 2;
  }

  const actions: Action[] = [];
  if (!existsSync(join(dir, "pmo"))) {
    actions.push({ describe: "Create pmo/ for the planning documents", apply: () => mkdirSync(join(dir, "pmo")) });
  }
  if (!existsSync(join(dir, STATE_FILE))) {
    actions.push({
      describe: `Create ${STATE_FILE} (the tool's record of checks)`,
      apply: () => writeState(dir, { version: 1, documents: {} }),
    });
  }
  for (const name of ["CLAUDE.md", "AGENTS.md"]) {
    const p = join(dir, name);
    const next = withInstructions(existsSync(p) ? readFileSync(p, "utf8") : null);
    if (!next) continue;
    const what = {
      create: `Create ${name} with a few lines telling the agent where the documents are`,
      add: `Add a few lines to the end of ${name} telling the agent where the documents are`,
      update: `Update the CeremonyAI lines in ${name}`,
    }[next.change];
    actions.push({ describe: what, apply: () => writeFileSync(p, next.text) });
  }

  if (actions.length === 0) {
    o.write(`${dir} is already set up.`);
    finalNotes(o, dir, false);
    return 0;
  }

  o.write(`ceremony init will, in ${dir}:`);
  for (const a of actions) o.write(`  - ${a.describe}`);
  o.write("Nothing else is changed.");

  if (!o.yes) {
    if (o.ask === null) {
      o.write("");
      o.write("Nothing has been changed yet. To go ahead, run: ceremony init --yes");
      return 1;
    }
    if (!(await o.ask("Go ahead?"))) {
      o.write("Nothing changed.");
      return 1;
    }
  }
  for (const a of actions) a.apply();
  o.write("Done.");
  finalNotes(o, dir, true);
  return 0;
}

function finalNotes(o: InitOptions, dir: string, fresh: boolean): void {
  if (!readManifest(o.home)) o.write("The skills are not installed yet: run ceremony setup");
  if (fresh) {
    const own = readdirSync(dir).filter((n) => !n.startsWith(".") && !["pmo", "CLAUDE.md", "AGENTS.md"].includes(n));
    if (own.length) o.write("This folder already has files. The skills will read them before asking you questions.");
  }
  o.write("");
  o.write('Next: open your agent in this folder (for example, claude or pi) and say "start a brief".');
}
