import { readBuiltFrom, readHandoffSources, type Source } from "./builtfrom.js";
import { parseMarkdown } from "./markdown.js";
import { fingerprint, lastChanged, readText, STEP_FILE, STEP_SKILL, stepFiles, STEPS, type Step } from "./project.js";
import { readState } from "./state.js";

export type DocCondition = "not started" | "not checked" | "changed since check" | "failed" | "passed";

export interface StepStatus {
  step: Step;
  file: string;
  condition: DocCondition;
  checkedAt?: string;
  problems?: number;
  outOfDate: string[]; // "pmo/brief.md changed 2026-12-08, built from 2026-12-06"
}

export function getStatus(root: string): StepStatus[] {
  const state = readState(root);
  return STEPS.map((step) => {
    const file = STEP_FILE[step];
    const text = readText(root, file);
    if (text === null) return { step, file, condition: "not started", outOfDate: [] };
    const outOfDate = staleSources(root, step, text);
    const s = state.documents[step];
    if (!s) return { step, file, condition: "not checked", outOfDate };
    const base = { step, file, checkedAt: s.checkedAt, problems: s.problems, outOfDate };
    if (fingerprint(root, stepFiles(root, step)) !== s.fingerprint) return { ...base, condition: "changed since check" };
    return { ...base, condition: s.result === "passed" ? "passed" : "failed" };
  });
}

function staleSources(root: string, step: Step, text: string): string[] {
  const doc = parseMarkdown(text);
  let sources: Source[] = [];
  if (step === "handoff") {
    const bf = doc.sections.find((s) => s.heading === "Built from");
    sources = bf ? readHandoffSources(bf.body) : [];
  } else {
    sources = readBuiltFrom(doc)?.sources ?? [];
  }
  const out: string[] = [];
  for (const src of sources) {
    if (!src.date) continue;
    const changed = lastChanged(root, src.path);
    if (changed && changed > src.date) out.push(`${src.path} changed ${changed}, this was built from ${src.date}`);
  }
  return out;
}

export function formatStatus(root: string, list: StepStatus[]): string {
  const out: string[] = [`CeremonyAI PMO  ${root}`, ""];
  const w1 = Math.max(...list.map((s) => s.step.length));
  const w2 = Math.max(...list.map((s) => s.file.length));
  for (const s of list) {
    let what: string;
    switch (s.condition) {
      case "not started":
        what = "not started";
        break;
      case "not checked":
        what = `not checked: run ceremony check ${s.step}`;
        break;
      case "changed since check":
        what = `changed since last check: run ceremony check ${s.step}`;
        break;
      case "failed":
        what = `${s.problems} problem${s.problems === 1 ? "" : "s"} at last check: run ceremony check ${s.step}`;
        break;
      case "passed":
        what = `checked ${s.checkedAt?.slice(0, 10)}`;
        break;
    }
    const shown = s.condition === "not started" ? "-" : s.file;
    out.push(`  ${s.step.padEnd(w1)}  ${shown.padEnd(w2)}  ${what}`);
    for (const o of s.outOfDate) out.push(`  ${"".padEnd(w1)}  ${"".padEnd(w2)}  possibly out of date: ${o}`);
  }
  out.push("");
  const fix = list.find((s) => s.condition === "changed since check" || s.condition === "failed" || s.condition === "not checked");
  const next = list.find((s) => s.condition === "not started");
  if (fix) out.push(`Next: run ceremony check ${fix.step}`);
  else if (next) out.push(`Next: ${next.step}. Ask your agent to use the ${STEP_SKILL[next.step]} skill.`);
  else out.push("All documents are checked.");
  return out.join("\n");
}
