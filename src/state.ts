import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Step } from "./project.js";

// .ceremony/state.json: per document, only the last check time, the file's
// fingerprint at that time, and the result. Never document content.

export interface DocState {
  checkedAt: string; // ISO time
  fingerprint: string;
  result: "passed" | "failed";
  problems: number;
}

export interface State {
  version: 1;
  documents: Partial<Record<Step, DocState>>;
}

export const STATE_FILE = ".ceremony/state.json";

export function readState(root: string): State {
  const p = join(root, STATE_FILE);
  if (!existsSync(p)) return { version: 1, documents: {} };
  try {
    const s = JSON.parse(readFileSync(p, "utf8")) as State;
    if (s && typeof s === "object" && s.documents && typeof s.documents === "object") return s;
  } catch {
    // A damaged state file holds nothing of value: start again.
  }
  return { version: 1, documents: {} };
}

export function writeState(root: string, state: State): void {
  mkdirSync(join(root, ".ceremony"), { recursive: true });
  const p = join(root, STATE_FILE);
  const tmp = `${p}.tmp`;
  writeFileSync(tmp, JSON.stringify(state, null, 2) + "\n");
  renameSync(tmp, p);
}
