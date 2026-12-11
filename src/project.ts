import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

export const STEPS = ["brief", "red-team", "charter", "functions", "flows", "mockups", "handoff"] as const;
export type Step = (typeof STEPS)[number];

export const STEP_FILE: Record<Step, string> = {
  brief: "pmo/brief.md",
  "red-team": "pmo/red-team.md",
  charter: "pmo/charter.md",
  functions: "pmo/functions.md",
  flows: "pmo/flows.md",
  mockups: "pmo/mockups.md",
  handoff: "pmo/handoff/HANDOFF.md",
};

export const STEP_SKILL: Record<Step, string> = {
  brief: "ceremony-brief",
  "red-team": "ceremony-red-team",
  charter: "ceremony-charter",
  functions: "ceremony-function-design",
  flows: "ceremony-user-flow",
  mockups: "ceremony-ui-mockup",
  handoff: "ceremony-export",
};

const ALIASES: Record<string, Step> = {
  redteam: "red-team",
  "function-design": "functions",
  function: "functions",
  "user-flow": "flows",
  "user-flows": "flows",
  "ui-mockup": "mockups",
  "ui-mockups": "mockups",
  export: "handoff",
};

export function toStep(name: string): Step | undefined {
  const s = name.toLowerCase();
  if ((STEPS as readonly string[]).includes(s)) return s as Step;
  return ALIASES[s];
}

/** Extra files that belong to a step and count towards its fingerprint. */
export function stepFiles(root: string, step: Step): string[] {
  const files = [STEP_FILE[step]];
  const htmlDir = step === "mockups" ? "pmo/mockups" : step === "handoff" ? "pmo/handoff/mockups" : null;
  if (htmlDir) files.push(...listHtml(root, htmlDir));
  return files;
}

export function listHtml(root: string, rel: string): string[] {
  const dir = join(root, rel);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.toLowerCase().endsWith(".html"))
    .sort()
    .map((f) => `${rel}/${f}`);
}

/**
 * The project root: the nearest folder, from start upwards, that has a pmo/ folder
 * or a .ceremony/state.json. (Not just .ceremony/, which the home folder also has.)
 * Falls back to start.
 */
export function findRoot(start: string): string {
  let dir = resolve(start);
  for (;;) {
    if (existsSync(join(dir, "pmo")) || existsSync(join(dir, ".ceremony", "state.json"))) return dir;
    const up = dirname(dir);
    if (up === dir) return resolve(start);
    dir = up;
  }
}

export function readText(root: string, rel: string): string | null {
  const p = join(root, rel);
  if (!existsSync(p)) return null;
  return readFileSync(p, "utf8");
}

export function fingerprint(root: string, rels: string[]): string {
  const h = createHash("sha256");
  for (const rel of rels) {
    const p = join(root, rel);
    if (!existsSync(p)) continue;
    h.update(rel);
    h.update("\0");
    h.update(readFileSync(p));
    h.update("\0");
  }
  return `sha256:${h.digest("hex")}`;
}

/** Local date (YYYY-MM-DD) a file last changed, or null if it does not exist. */
export function lastChanged(root: string, rel: string): string | null {
  const p = join(root, rel);
  if (!existsSync(p)) return null;
  return localDate(statSync(p).mtime);
}

export function localDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
