import assert from "node:assert/strict";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { version } from "../src/cli.js";
import { BLOCK_END, BLOCK_START, INSTRUCTIONS, withInstructions } from "../src/init.js";
import { manifestPath, packageSkillNames } from "../src/setup.js";
import { fakeHome, run } from "./helpers.js";

const SKILLS = packageSkillNames();

function projectDir(): string {
  return mkdtempSync(join(tmpdir(), "ceremony-project-"));
}

// ---- setup -------------------------------------------------------------------

test("setup installs every skill for Claude Code and pi, and records them", async () => {
  const home = fakeHome();
  const r = await run(["setup"], { home });
  assert.equal(r.code, 0, r.out);
  assert.equal(SKILLS.length, 7);
  for (const dir of [".claude/skills", ".agents/skills"]) {
    for (const s of SKILLS) assert.ok(existsSync(join(home, dir, s, "SKILL.md")), `${dir}/${s}`);
  }
  assert.ok(existsSync(join(home, ".agents/skills/ceremony-red-team/personas.md")));
  const m = JSON.parse(readFileSync(manifestPath(home), "utf8"));
  assert.equal(m.version, version());
  assert.equal(Object.keys(m.installed.claude).length, 7);
});

test("setup again is a no-op; an unedited older skill is updated without asking", async () => {
  const home = fakeHome();
  await run(["setup"], { home });
  let r = await run(["setup"], { home });
  assert.equal(r.code, 0);
  assert.match(r.out, /7 already up to date/);

  // Simulate an older release: change both the installed copy and the record of it.
  const p = join(home, ".claude/skills/ceremony-brief/SKILL.md");
  writeFileSync(p, "old version of the skill\n");
  const m = JSON.parse(readFileSync(manifestPath(home), "utf8"));
  const { dirFingerprint } = await import("../src/setup.js");
  m.installed.claude["ceremony-brief"] = dirFingerprint(join(home, ".claude/skills/ceremony-brief"));
  writeFileSync(manifestPath(home), JSON.stringify(m));

  r = await run(["setup"], { home, answers: [] });
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(r.asked, []);
  assert.match(readFileSync(p, "utf8"), /^---\nname: ceremony-brief/);
});

test("setup never replaces an edited skill without asking, and keeps a copy when it does", async () => {
  const home = fakeHome();
  await run(["setup"], { home });
  const p = join(home, ".claude/skills/ceremony-charter/SKILL.md");
  appendFileSync(p, "\nMy own rule.\n");

  // No one to ask: kept, exit 1, told how to replace.
  let r = await run(["setup"], { home });
  assert.equal(r.code, 1);
  assert.match(r.out, /Kept your edited versions of:\n {2}.*ceremony-charter/);
  assert.match(r.out, /ceremony setup --replace-edited/);
  assert.match(readFileSync(p, "utf8"), /My own rule/);

  // Asked, answered no: kept.
  r = await run(["setup"], { home, answers: [false] });
  assert.equal(r.asked.length, 1);
  assert.match(r.asked[0]!, /ceremony-charter has been changed since it was installed/);
  assert.match(readFileSync(p, "utf8"), /My own rule/);

  // Asked, answered yes: replaced, with a backup.
  r = await run(["setup"], { home, answers: [true] });
  assert.equal(r.code, 0, r.out);
  assert.doesNotMatch(readFileSync(p, "utf8"), /My own rule/);
  const backups = readdirSync(join(home, ".ceremony/backups/claude"));
  assert.equal(backups.length, 1);
  assert.match(readFileSync(join(home, ".ceremony/backups/claude", backups[0]!, "SKILL.md"), "utf8"), /My own rule/);
});

test("setup treats a same-named skill it did not install as edited", async () => {
  const home = fakeHome();
  mkdirSync(join(home, ".agents/skills/ceremony-brief"), { recursive: true });
  writeFileSync(join(home, ".agents/skills/ceremony-brief/SKILL.md"), "someone else's skill\n");
  const r = await run(["setup"], { home });
  assert.equal(r.code, 1);
  assert.equal(readFileSync(join(home, ".agents/skills/ceremony-brief/SKILL.md"), "utf8"), "someone else's skill\n");
});

test("status says when skills are missing or from another version", async () => {
  const home = fakeHome();
  const dir = projectDir();
  let r = await run(["status", "--dir", dir], { home });
  assert.match(r.out, /Skills are not installed: run ceremony setup/);
  await run(["setup"], { home });
  r = await run(["status", "--dir", dir], { home });
  assert.doesNotMatch(r.out, /Skills/);
  const m = JSON.parse(readFileSync(manifestPath(home), "utf8"));
  m.version = "0.0.1";
  writeFileSync(manifestPath(home), JSON.stringify(m));
  r = await run(["status", "--dir", dir], { home });
  assert.match(r.out, /Skills were installed by version 0.0.1, this CLI is .*: run ceremony setup/);
});

// ---- init --------------------------------------------------------------------

test("init lists what it will do and changes nothing without --yes when no one can answer", async () => {
  const dir = projectDir();
  const r = await run(["init", "--dir", dir]);
  assert.equal(r.code, 1);
  assert.match(r.out, /Create pmo\//);
  assert.match(r.out, /Create CLAUDE.md/);
  assert.match(r.out, /Create AGENTS.md/);
  assert.match(r.out, /ceremony init --yes/);
  assert.deepEqual(readdirSync(dir), []);
});

test("init asks first, and does nothing when the answer is no", async () => {
  const dir = projectDir();
  const r = await run(["init", "--dir", dir], { answers: [false] });
  assert.equal(r.code, 1);
  assert.deepEqual(r.asked, ["Go ahead?"]);
  assert.deepEqual(readdirSync(dir), []);
});

test("init creates pmo/, state and agent instructions; running again changes nothing", async () => {
  const dir = projectDir();
  const home = fakeHome();
  let r = await run(["init", "--dir", dir], { home, answers: [true] });
  assert.equal(r.code, 0, r.out);
  assert.ok(existsSync(join(dir, "pmo")));
  assert.ok(existsSync(join(dir, ".ceremony/state.json")));
  assert.equal(readFileSync(join(dir, "CLAUDE.md"), "utf8"), INSTRUCTIONS);
  assert.equal(readFileSync(join(dir, "AGENTS.md"), "utf8"), INSTRUCTIONS);
  assert.match(r.out, /skills are not installed yet: run ceremony setup/);
  assert.match(r.out, /say "start a brief"/);

  r = await run(["init", "--dir", dir], { home, answers: [] });
  assert.equal(r.code, 0);
  assert.match(r.out, /already set up/);

  const s = await run(["status", "--dir", dir], { home });
  assert.match(s.out, /Next: brief/);
});

test("init in an existing project keeps CLAUDE.md content and adds to it", async () => {
  const dir = projectDir();
  writeFileSync(join(dir, "CLAUDE.md"), "# My project\n\nUse tabs.\n");
  writeFileSync(join(dir, "main.py"), "print('hi')\n");
  const r = await run(["init", "--dir", dir, "--yes"]);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /Add a few lines to the end of CLAUDE.md/);
  assert.match(r.out, /This folder already has files/);
  const text = readFileSync(join(dir, "CLAUDE.md"), "utf8");
  assert.ok(text.startsWith("# My project\n\nUse tabs.\n\n" + BLOCK_START));
  assert.equal(readFileSync(join(dir, "main.py"), "utf8"), "print('hi')\n");
});

test("init updates an old CeremonyAI block in place", () => {
  const old = `# Mine\n\n${BLOCK_START}\nold lines\n${BLOCK_END}\n\nMore of mine.\n`;
  const next = withInstructions(old);
  assert.equal(next?.change, "update");
  assert.equal(next?.text, `# Mine\n\n${INSTRUCTIONS}\nMore of mine.\n`);
  assert.equal(withInstructions(next!.text), null);
});

test("init refuses the home folder", async () => {
  const home = fakeHome();
  const r = await run(["init", "--dir", home, "--yes"], { home });
  assert.equal(r.code, 2);
  assert.match(r.out, /not your home folder/);
});
