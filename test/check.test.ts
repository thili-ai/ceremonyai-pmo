import assert from "node:assert/strict";
import { rmSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { checkStep, type Problem } from "../src/check.js";
import { STEPS, type Step } from "../src/project.js";
import { edit, exampleProject } from "./helpers.js";

function problems(root: string, step: Step): Problem[] {
  const p = checkStep(root, step);
  assert.ok(p, `${step} document should exist`);
  return p;
}

function expectProblem(root: string, step: Step, pattern: RegExp): void {
  const ps = problems(root, step);
  assert.ok(
    ps.some((p) => pattern.test(p.message)),
    `expected a problem matching ${pattern}, got:\n${ps.map((p) => `  ${p.file}:${p.line} ${p.message}`).join("\n") || "  (none)"}`,
  );
}

test("the example project passes every check", () => {
  const root = exampleProject();
  for (const step of STEPS) {
    assert.deepEqual(problems(root, step), [], `${step} should pass`);
  }
});

test("a missing document returns null", () => {
  const root = exampleProject();
  unlinkSync(join(root, "pmo/charter.md"));
  assert.equal(checkStep(root, "charter"), null);
});

test("brief: missing heading, wrong wording, empty section, no evidence", () => {
  let root = exampleProject();
  edit(root, "pmo/brief.md", "## Out of scope\n- Choosing the next book\n- Payments\n\n", "");
  expectProblem(root, "brief", /Missing heading "## Out of scope"/);

  root = exampleProject();
  edit(root, "pmo/brief.md", "## In scope", "## In Scope");
  expectProblem(root, "brief", /must read exactly "## In scope"/);

  root = exampleProject();
  edit(root, "pmo/brief.md", "## Constraints\nNone\n", "## Constraints\n\n");
  expectProblem(root, "brief", /"## Constraints" is empty/);

  root = exampleProject();
  edit(root, "pmo/brief.md", "Evidence: The organiser", "The organiser");
  expectProblem(root, "brief", /Evidence:/);
});

test("brief: wrong title and headings out of order", () => {
  let root = exampleProject();
  edit(root, "pmo/brief.md", "# Brief: Book club scheduler", "# Book club scheduler");
  expectProblem(root, "brief", /title must read "# Brief: <short name>"/);

  root = exampleProject();
  edit(root, "pmo/brief.md", "## Users\n", "## Notes\nSome notes.\n\n## Users\n");
  expectProblem(root, "brief", /"## Notes" comes before the required headings end/);
});

test("tables: wrong columns and blank cells", () => {
  let root = exampleProject();
  edit(root, "pmo/brief.md", "| Measure | Starting value | Target |", "| Measure | Baseline | Target |");
  expectProblem(root, "brief", /must start with the columns: Measure \| Starting value \| Target/);

  root = exampleProject();
  edit(root, "pmo/charter.md", "| Members ignore the request | Red Team | Not decided | Organiser |", "| Members ignore the request | Red Team |  | Organiser |");
  expectProblem(root, "charter", /Blank cell in column "Response"/);
});

test("built from: missing line, missing source, bad date", () => {
  let root = exampleProject();
  edit(root, "pmo/charter.md", "Built from: pmo/brief.md (last changed 2026-12-01), pmo/red-team.md (2026-12-01)\n", "");
  expectProblem(root, "charter", /Missing "Built from:" line/);

  root = exampleProject();
  edit(root, "pmo/charter.md", ", pmo/red-team.md (2026-12-01)", "");
  expectProblem(root, "charter", /does not list pmo\/red-team.md/);

  root = exampleProject();
  edit(root, "pmo/charter.md", "pmo/red-team.md (2026-12-01)", "pmo/red-team.md (2026-02-30)");
  expectProblem(root, "charter", /not a real date/);

  root = exampleProject();
  edit(root, "pmo/charter.md", "pmo/red-team.md (2026-12-01)", 'pmo/red-team.md ("not done")');
  assert.deepEqual(problems(root, "charter"), []);
});

test("red team: verdict, decision values, moved fixes need a carry forward row", () => {
  let root = exampleProject();
  edit(root, "pmo/red-team.md", "Revise. The problem", "Mostly fine. The problem");
  expectProblem(root, "red-team", /Proceed, Revise or Rethink/);

  root = exampleProject();
  edit(root, "pmo/red-team.md", "| Skeptic | Accepted |", "| Skeptic | Maybe |");
  expectProblem(root, "red-team", /Decision "Maybe"/);

  root = exampleProject();
  edit(root, "pmo/red-team.md", "| Limit on how many dates can be proposed | Fix 2, Engineer | function design |", "| Something else | Fix 1, Skeptic | function design |");
  expectProblem(root, "red-team", /Fix 2 was moved .* no row in "## Carry forward"/);

  root = exampleProject();
  edit(root, "pmo/red-team.md", "Fix 2, Engineer | function design", "Fix 2, Engineer | design");
  expectProblem(root, "red-team", /"Picked up by" must be one of/);
});

test("charter: scope word for word, numbered objectives, carry forward handed on", () => {
  let root = exampleProject();
  edit(root, "pmo/charter.md", "- Collect members' answers", "- Collect answers");
  expectProblem(root, "charter", /In scope item from the brief is not in "## Scope" word for word: "Collect members' answers"/);

  root = exampleProject();
  edit(root, "pmo/charter.md", "1. Cut meetings", "Cut meetings");
  expectProblem(root, "charter", /numbered list/);

  root = exampleProject();
  edit(root, "pmo/charter.md", "- Limit on how many dates can be proposed: function design.", "- Nothing.");
  expectProblem(root, "charter", /Carry forward item .* "Limit on how many dates can be proposed"/);
});

test("functions: criteria, sources, edge cases, IDs", () => {
  let root = exampleProject();
  edit(root, "pmo/functions.md", "- M1-A2 (for M1-R2)", "- M1-A2 (for M1-R1)");
  expectProblem(root, "functions", /M1-R2 has no acceptance criterion/);

  root = exampleProject();
  edit(root, "pmo/functions.md", "proposed.  (source: user)", "proposed.");
  expectProblem(root, "functions", /M1-R2 has no "\(source: \.\.\.\)"/);

  root = exampleProject();
  edit(root, "pmo/functions.md", "- M2-E1 A member answers after the date is fixed -> the answer is kept but not counted.\n", "");
  expectProblem(root, "functions", /M2 is done but has no edge case/);

  root = exampleProject();
  edit(root, "pmo/functions.md", "### Depends on\nM1", "### Depends on\nM3");
  expectProblem(root, "functions", /M3 does not exist in pmo\/functions.md/);

  root = exampleProject();
  edit(root, "pmo/functions.md", "- M2-R1 A member", "- M1-R1 A member");
  expectProblem(root, "functions", /M1-R1 is defined twice/);

  root = exampleProject();
  edit(root, "pmo/functions.md", "- M1-E1 The organiser", "- M1-R3 The organiser");
  expectProblem(root, "functions", /M1-R3 is under "### Edge cases and failures"/);

  root = exampleProject();
  edit(root, "pmo/functions.md", "| M2 | Answers | done |", "| M2 | Answers | in progress |");
  expectProblem(root, "functions", /M2 says "done" here but "in progress" in the Modules table/);

  root = exampleProject();
  edit(root, "pmo/functions.md", "| M2 | Answers | done | 1 | 0 |\n", "");
  expectProblem(root, "functions", /M2 has a section but is not in the Modules table/);

  root = exampleProject();
  edit(root, "pmo/functions.md", "| M2 | Answers | done | 1 | 0 |\n", "| M2 | Answers | done | 1 | 0 |\n| M3 | Reminders | done | 0 | 0 |\n");
  expectProblem(root, "functions", /M3 is done but has no "## M3 <name>" section/);
});

test("functions: modules listed but not designed yet need no section, and can be referred to", () => {
  const root = exampleProject();
  edit(root, "pmo/functions.md", "| M2 | Answers | done | 1 | 0 |\n", "| M2 | Answers | done | 1 | 0 |\n| M3 | Reminders | not started | 0 | 0 |\n");
  edit(root, "pmo/functions.md", "| open question in M1 |", "| Pending (M3) |");
  assert.deepEqual(problems(root, "functions"), []);
});

test("functions: a module in progress is not held to the done rules", () => {
  const root = exampleProject();
  edit(root, "pmo/functions.md", "| M2 | Answers | done |", "| M2 | Answers | in progress |");
  edit(root, "pmo/functions.md", "## M2 Answers\nStatus: done", "## M2 Answers\nStatus: in progress");
  edit(root, "pmo/functions.md", "- M2-A1 (for M2-R1) Given", "- M2-A1 Given");
  assert.deepEqual(problems(root, "functions"), []);
});

test("flows: references into functions, other paths, coverage", () => {
  let root = exampleProject();
  edit(root, "pmo/flows.md", "| Records the answer | M2-R1 |", "| Records the answer | M2-R9 |");
  expectProblem(root, "flows", /M2-R9 does not exist in pmo\/functions.md/);

  root = exampleProject();
  edit(root, "pmo/flows.md", "- J1-S1a The organiser proposes no dates -> nothing is sent and they are told why   (M1-E1)\n", "");
  expectProblem(root, "flows", /J1 is done but has no other path/);

  root = exampleProject();
  edit(root, "pmo/flows.md", "| M2 | J1 |\n", "");
  expectProblem(root, "flows", /does not list M2/);

  root = exampleProject();
  rmSync(join(root, "pmo/functions.md"));
  expectProblem(root, "flows", /cannot be checked: pmo\/functions.md does not exist/);
});

test("mockups: self-contained, states, placeholders, traces, file names", () => {
  let root = exampleProject();
  edit(root, "pmo/mockups/S2-answers.html", "<title>", '<link rel="stylesheet" href="https://example.com/x.css"><title>');
  expectProblem(root, "mockups", /Links outside the file are not allowed/);

  root = exampleProject();
  edit(root, "pmo/mockups/S2-answers.html", "<title>", '<script src="app.js"></script><title>');
  expectProblem(root, "mockups", /"app.js" points outside the file/);

  root = exampleProject();
  edit(root, "pmo/mockups/S1-propose-dates.html", "<h2>State: sent</h2>", "<h2>Sent</h2>");
  expectProblem(root, "mockups", /No "State: sent" heading/);

  root = exampleProject();
  edit(root, "pmo/mockups.md", "| Most dates allowed | S1 | Organiser | Not decided |", "| Something else | S1 | Organiser | Not decided |");
  expectProblem(root, "mockups", /Placeholder "\[most dates allowed: not set\]" is not listed/);

  root = exampleProject();
  edit(root, "pmo/mockups/S2-answers.html", "<li>M2-R1</li>", "<li>M2-R7</li>");
  expectProblem(root, "mockups", /M2-R7 does not exist in pmo\/functions.md/);

  root = exampleProject();
  edit(root, "pmo/mockups.md", "| J1-S3 | S2 |", "| J1-S3 | the answers page |");
  expectProblem(root, "mockups", /Screen must be a screen ID/);

  root = exampleProject();
  edit(root, "pmo/mockups.md", "| J1-S3 | S2 |", "| J1-S3 | S9 |");
  expectProblem(root, "mockups", /S9 does not exist in pmo\/mockups.md/);

  root = exampleProject();
  edit(root, "pmo/mockups.md", "mockups/S2-answers.html |", "mockups/S2_Answers.html |");
  expectProblem(root, "mockups", /should be named S2-<name>.html/);
});

test("handoff: mockups copied and Exported line", () => {
  let root = exampleProject();
  rmSync(join(root, "pmo/handoff/mockups/S2-answers.html"));
  expectProblem(root, "handoff", /pmo\/mockups\/S2-answers.html was not copied/);

  root = exampleProject();
  edit(root, "pmo/handoff/HANDOFF.md", "Exported: 2026-12-01", "");
  expectProblem(root, "handoff", /Exported: YYYY-MM-DD/);

  root = exampleProject();
  edit(root, "pmo/handoff/HANDOFF.md", "| M2 | J1-S2, J1-S3 | S2 |", "| M4 | J1-S2, J1-S3 | S2 |");
  expectProblem(root, "handoff", /M4 does not exist/);
});

test("headings inside code blocks are ignored", () => {
  const root = exampleProject();
  edit(root, "pmo/brief.md", "## Constraints\nNone", "## Constraints\n```\n## Not a heading\n```");
  assert.deepEqual(problems(root, "brief"), []);
});
