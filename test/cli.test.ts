import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { edit, exampleProject, run, setDate } from "./helpers.js";

test("check records the result in .ceremony/state.json without document content", async () => {
  const root = exampleProject();
  const r = await run(["check", "brief", "--dir", root]);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /brief: passed/);
  const state = JSON.parse(readFileSync(join(root, ".ceremony/state.json"), "utf8"));
  assert.equal(state.documents.brief.result, "passed");
  assert.match(state.documents.brief.fingerprint, /^sha256:[0-9a-f]{64}$/);
  assert.equal(state.documents.brief.problems, 0);
  assert.ok(!JSON.stringify(state).includes("Book club"), "state must not hold document content");
});

test("check with problems prints file:line and exits 1", async () => {
  const root = exampleProject();
  edit(root, "pmo/brief.md", "Evidence: The organiser", "The organiser");
  const r = await run(["check", "brief", "--dir", root]);
  assert.equal(r.code, 1);
  assert.match(r.out, /^pmo\/brief.md:\d+ {2}.*Evidence:/m);
  assert.match(r.out, /brief: 1 problem\b/);
});

test("check with no step checks every document; skill names work as steps", async () => {
  const root = exampleProject();
  const all = await run(["check", "--dir", root]);
  assert.equal(all.code, 0, all.out);
  for (const s of ["brief", "red-team", "charter", "functions", "flows", "mockups", "handoff"]) {
    assert.match(all.out, new RegExp(`${s}: passed`));
  }
  const alias = await run(["check", "function-design", "--dir", root]);
  assert.equal(alias.code, 0, alias.out);
  assert.match(alias.out, /functions: passed/);
});

test("check of a missing document names the skill to use", async () => {
  const root = exampleProject();
  rmSync(join(root, "pmo/charter.md"));
  const r = await run(["check", "charter", "--dir", root]);
  assert.equal(r.code, 1);
  assert.match(r.out, /pmo\/charter.md does not exist. Write it with the ceremony-charter skill/);
});

test("unknown step or command exits 2", async () => {
  const root = exampleProject();
  assert.equal((await run(["check", "nonsense", "--dir", root])).code, 2);
  assert.equal((await run(["frobnicate", "--dir", root])).code, 2);
});

test("status: not checked, passed, changed since check, failed", async () => {
  const root = exampleProject();
  let r = await run(["status", "--dir", root]);
  assert.equal(r.code, 0);
  assert.match(r.out, /brief\s+pmo\/brief.md\s+not checked: run ceremony check brief/);

  await run(["check", "--dir", root]);
  r = await run(["status", "--dir", root]);
  assert.match(r.out, /brief\s+pmo\/brief.md\s+checked \d{4}-\d{2}-\d{2}/);
  assert.match(r.out, /All documents are checked/);

  // A hand edit is spotted by fingerprint, even with the old date kept.
  edit(root, "pmo/charter.md", "Owner: the organiser.", "Owner: the club organiser.");
  r = await run(["status", "--dir", root]);
  assert.match(r.out, /charter\s+pmo\/charter.md\s+changed since last check: run ceremony check charter/);
  assert.match(r.out, /Next: run ceremony check charter/);

  // Editing a mockup counts as changing the mockups step.
  edit(root, "pmo/mockups/S2-answers.html", "Nobody has answered yet.", "No answers yet.");
  r = await run(["status", "--dir", root]);
  assert.match(r.out, /mockups\s+pmo\/mockups.md\s+changed since last check/);

  edit(root, "pmo/brief.md", "Evidence: The organiser", "The organiser");
  await run(["check", "brief", "--dir", root]);
  r = await run(["status", "--dir", root]);
  assert.match(r.out, /brief\s+pmo\/brief.md\s+1 problem at last check/);
});

test("status: a source changed after a document was built from it", async () => {
  const root = exampleProject();
  setDate(root, "pmo/brief.md", new Date(2026, 11, 5, 12));
  const r = await run(["status", "--dir", root]);
  assert.match(r.out, /possibly out of date: pmo\/brief.md changed 2026-12-05, this was built from 2026-12-01/);
  const flagged = r.out.split("\n").filter((l) => l.includes("possibly out of date")).length;
  // red-team, charter, functions, flows, mockups and handoff are all built from the brief.
  assert.equal(flagged, 6);
});

test("status: empty folder suggests the brief", async () => {
  const root = mkdtempSync(join(tmpdir(), "ceremony-empty-"));
  mkdirSync(join(root, "pmo"));
  const r = await run(["status", "--dir", root]);
  assert.match(r.out, /Next: brief. Ask your agent to use the ceremony-brief skill./);
  assert.ok(!existsSync(join(root, ".ceremony")), "status must not write anything");
});

test("the project root is found from a subfolder", async () => {
  const root = exampleProject();
  const r = await run(["check", "brief", "--dir", join(root, "pmo", "mockups")]);
  assert.equal(r.code, 0, r.out);
  assert.ok(existsSync(join(root, ".ceremony/state.json")));
});

test("output to a closed pipe ends quietly, without an EPIPE crash", async () => {
  const { spawn } = await import("node:child_process");
  const { fileURLToPath } = await import("node:url");
  const bin = fileURLToPath(new URL("../src/bin.js", import.meta.url));
  for (let i = 0; i < 5; i++) {
    const child = spawn(process.execPath, [bin, "--help"], { stdio: ["ignore", "pipe", "pipe"] });
    child.stdout.destroy(); // the reader goes away before anything is written
    let stderr = "";
    child.stderr.on("data", (d: Buffer) => (stderr += d.toString()));
    const code = await new Promise<number | null>((done) => child.on("close", done));
    assert.doesNotMatch(stderr, /EPIPE|Unhandled/);
    assert.equal(code, 0);
  }
});
