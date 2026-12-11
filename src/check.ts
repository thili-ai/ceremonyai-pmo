// The structure checks defined in docs/FORMATS.md. They test headings, tables,
// IDs and links between documents. They do not judge whether content is good.

import { existsSync } from "node:fs";
import { basename, join } from "node:path";
import { readBuiltFrom } from "./builtfrom.js";
import { findIds, IdSet, ownerOf, type IdOwner } from "./ids.js";
import {
  bullets,
  isBlank,
  isNone,
  normalize,
  parseMarkdown,
  subBlocks,
  tables,
  type Block,
  type Doc,
  type Line,
  type Table,
} from "./markdown.js";
import { listHtml, readText, STEP_FILE, type Step } from "./project.js";

export interface Problem {
  file: string;
  line: number;
  message: string;
}

interface Loaded {
  rel: string;
  text: string;
  doc: Doc;
}

interface Spec {
  title: string;
  required: string[];
  builtFrom: string[] | null;
}

const SPEC: Record<Step, Spec> = {
  brief: {
    title: "Brief",
    required: [
      "Problem",
      "Users",
      "Outcome",
      "Success measures",
      "In scope",
      "Out of scope",
      "Constraints",
      "Assumptions",
      "Risks and open questions",
    ],
    builtFrom: null,
  },
  "red-team": {
    title: "Red Team",
    required: ["Verdict", "Agreed risks", "Disagreements", "Withdrawn", "Fixes", "Carry forward"],
    builtFrom: ["pmo/brief.md"],
  },
  charter: {
    title: "Kickoff charter",
    required: [
      "Purpose",
      "Objectives",
      "Scope",
      "People and decisions",
      "Constraints",
      "Milestones and gates",
      "Risks",
      "Assumptions",
      "Open decisions",
      "Handed to later steps",
    ],
    builtFrom: ["pmo/brief.md", "pmo/red-team.md"],
  },
  functions: {
    title: "Function design",
    required: ["Modules", "Review items handled"],
    builtFrom: ["pmo/brief.md", "pmo/red-team.md", "pmo/charter.md"],
  },
  flows: {
    title: "User flows",
    required: ["Personas", "Journeys", "Module coverage"],
    builtFrom: ["pmo/brief.md", "pmo/functions.md"],
  },
  mockups: {
    title: "UI mockups",
    required: ["Look", "Screens", "Step coverage", "Open questions"],
    builtFrom: ["pmo/brief.md", "pmo/flows.md", "pmo/functions.md"],
  },
  handoff: {
    title: "Hand-off",
    required: [
      "How to use this pack",
      "What and why",
      "Scope",
      "Do not build",
      "Constraints and decisions",
      "Build order",
      "Modules",
      "Journeys",
      "Screens",
      "Traceability",
      "Open questions",
      "Warnings",
      "Built from",
    ],
    builtFrom: null,
  },
};

const STATUSES = ["done", "in progress", "not started"];
const PICKUP_STEPS = ["charter", "function design", "user flow", "ui mockup", "export"];
const DECISION = new RegExp(`^(accepted|changed|rejected|moved to (${PICKUP_STEPS.join("|")}))$`, "i");
const BLANK_HINT = "Write Not decided, Not set, Not named, Unknown or None.";

class Checker {
  readonly problems: Problem[] = [];
  private cache = new Map<string, Loaded | null>();

  constructor(readonly root: string) {}

  add(file: string, line: number, message: string): void {
    this.problems.push({ file, line, message });
  }

  load(rel: string): Loaded | null {
    if (!this.cache.has(rel)) {
      const text = readText(this.root, rel);
      this.cache.set(rel, text === null ? null : { rel, text, doc: parseMarkdown(text) });
    }
    return this.cache.get(rel)!;
  }

  // ---- shared structure -------------------------------------------------

  structure(file: string, doc: Doc, spec: Spec): void {
    const want = `# ${spec.title}: <short name>`;
    if (!doc.title || doc.firstContent !== doc.title) {
      this.add(file, doc.firstContent?.n ?? 1, `The first line must be the title "${want}"`);
    } else if (!new RegExp(`^#\\s+${escapeRe(spec.title)}:\\s*\\S`).test(doc.title.text)) {
      this.add(file, doc.title.n, `The title must read "${want}"`);
    }

    if (spec.builtFrom) {
      const bf = readBuiltFrom(doc);
      if (!bf) {
        this.add(
          file,
          (doc.title?.n ?? 0) + 1,
          `Missing "Built from:" line directly under the title. It should list ${spec.builtFrom.join(", ")}`,
        );
      } else {
        for (const e of bf.errors) this.add(file, bf.line, `Built from: ${e}`);
        for (const p of spec.builtFrom) {
          if (!bf.sources.some((s) => s.path === p)) this.add(file, bf.line, `"Built from" does not list ${p}`);
        }
      }
    }

    const names = doc.sections.map((s) => s.heading);
    let last = -1;
    for (const h of spec.required) {
      const idx = names.indexOf(h);
      if (idx === -1) {
        const near = names.findIndex((n) => n.toLowerCase() === h.toLowerCase());
        if (near >= 0) this.add(file, doc.sections[near]!.line, `Heading "## ${names[near]}" must read exactly "## ${h}"`);
        else this.add(file, doc.title?.n ?? 1, `Missing heading "## ${h}"`);
        continue;
      }
      if (idx < last) {
        this.add(file, doc.sections[idx]!.line, `Heading "## ${h}" is out of order. The order is: ${spec.required.join(", ")}`);
      }
      last = Math.max(last, idx);
    }
    for (let i = 0; i < last; i++) {
      const s = doc.sections[i]!;
      if (!spec.required.includes(s.heading) && !spec.required.some((r) => r.toLowerCase() === s.heading.toLowerCase())) {
        this.add(file, s.line, `Heading "## ${s.heading}" comes before the required headings end. Move it after "## ${names[last]}"`);
      }
    }
    for (const s of doc.sections) {
      if (spec.required.includes(s.heading) && isBlank(s.body)) {
        this.add(file, s.line, `Section "## ${s.heading}" is empty. Write None if there is nothing to say.`);
      }
    }
  }

  /** The first table in a section, with its required leading columns and no blank cells. */
  table(
    file: string,
    block: Block | undefined,
    cols: string[],
    opts: { allowNone?: boolean; optional?: boolean } = {},
  ): Table | null {
    if (!block) return null;
    if ((opts.allowNone ?? true) && isNone(block.body)) return null;
    const t = tables(block.body)[0];
    if (!t) {
      if (!opts.optional) this.add(file, block.line, `"## ${block.heading}" needs a table with the columns: ${cols.join(" | ")}`);
      return null;
    }
    const prefixOk = cols.every((c, i) => t.header[i] === c);
    if (!prefixOk) {
      this.add(file, t.line, `The table must start with the columns: ${cols.join(" | ")}. Found: ${t.header.join(" | ")}`);
      return null;
    }
    for (const r of t.rows) {
      t.header.forEach((h, i) => {
        if ((r.cells[i] ?? "") === "") this.add(file, r.line, `Blank cell in column "${h}". ${BLANK_HINT}`);
      });
    }
    return t;
  }

  /** Every ID used must exist in the document that defines it. */
  refs(
    file: string,
    lines: Line[],
    owners: IdOwner[],
    skip: Set<string>,
    registries: Partial<Record<IdOwner, IdSet | null>>,
  ): void {
    const reported = new Set<IdOwner>();
    for (const l of lines) {
      for (const id of findIds(l.text)) {
        if (skip.has(`${l.n}:${id}`)) continue;
        const owner = ownerOf(id);
        if (!owners.includes(owner)) continue;
        const reg = registries[owner];
        if (reg === undefined) continue;
        if (reg === null) {
          if (!reported.has(owner)) {
            this.add(file, l.n, `${id} cannot be checked: ${STEP_FILE[owner as Step]} does not exist`);
            reported.add(owner);
          }
          continue;
        }
        if (!reg.has(id)) this.add(file, l.n, `${id} does not exist in ${reg.file}`);
      }
    }
  }
}

// ---- IDs defined by each document --------------------------------------

const SUB_KIND: Record<string, "R" | "E" | "A"> = {
  Rules: "R",
  "Edge cases and failures": "E",
  "Acceptance criteria": "A",
};
const KIND_NAME = { R: "rules", E: "edge cases", A: "acceptance criteria" };

function functionIds(c: Checker | null, file: string, doc: Doc): IdSet {
  const ids = new IdSet(file);
  const report = (line: number, msg: string) => c?.add(file, line, msg);
  for (const s of doc.sections) {
    const m = /^(M[1-9]\d*)\s+\S/.exec(s.heading);
    if (!m) continue;
    const mod = m[1]!;
    const dup = ids.define(mod, s.line);
    if (dup !== undefined) report(s.line, `${mod} is defined twice (also line ${dup})`);
    for (const sb of subBlocks(s.body)) {
      const expected = SUB_KIND[sb.heading];
      for (const l of sb.body) {
        if (l.fenced) continue;
        const d = /^\s*[-*]\s+(M[1-9]\d*-([REA])[1-9]\d*)\b/.exec(l.text);
        if (!d) continue;
        const id = d[1]!;
        if (!id.startsWith(`${mod}-`)) report(l.n, `${id} is in the section for ${mod}, so it should be numbered ${mod}-...`);
        if (expected && d[2] !== expected) {
          report(l.n, `${id} is under "### ${sb.heading}", which holds ${KIND_NAME[expected]} (${mod}-${expected}1, ...)`);
        }
        const dup2 = ids.define(id, l.n);
        if (dup2 !== undefined) report(l.n, `${id} is defined twice (also line ${dup2})`);
      }
    }
  }
  // The Modules table also defines module IDs: modules not designed yet have no section.
  const table = section(doc, "Modules");
  for (const r of (table ? tables(table.body)[0]?.rows : undefined) ?? []) {
    const id = r.cells[0] ?? "";
    if (!/^M[1-9]\d*$/.test(id)) continue;
    if (ids.has(id)) ids.defSites.add(`${r.line}:${id}`);
    else ids.define(id, r.line);
  }
  return ids;
}

function flowIds(c: Checker | null, file: string, doc: Doc): IdSet {
  const ids = new IdSet(file);
  const report = (line: number, msg: string) => c?.add(file, line, msg);
  const def = (id: string, line: number, journey: string) => {
    if (!id.startsWith(`${journey}-`)) report(line, `${id} is in the section for ${journey}, so it should be numbered ${journey}-S...`);
    const dup = ids.define(id, line);
    if (dup !== undefined) report(line, `${id} is defined twice (also line ${dup})`);
  };
  for (const s of doc.sections) {
    const m = /^(J[1-9]\d*)\s+\S/.exec(s.heading);
    if (!m) continue;
    const j = m[1]!;
    const dup = ids.define(j, s.line);
    if (dup !== undefined) report(s.line, `${j} is defined twice (also line ${dup})`);
    for (const t of tables(s.body)) {
      for (const r of t.rows) {
        const cell = r.cells[0] ?? "";
        if (/^J[1-9]\d*-S[1-9]\d*[a-z]?$/.test(cell)) def(cell, r.line, j);
      }
    }
    for (const b of bullets(s.body)) {
      const d = /^(J[1-9]\d*-S[1-9]\d*[a-z]?)\b/.exec(b.text);
      if (d) def(d[1]!, b.line, j);
    }
  }
  return ids;
}

function screenIds(c: Checker | null, file: string, doc: Doc): IdSet {
  const ids = new IdSet(file);
  const screens = section(doc, "Screens");
  const t = screens ? tables(screens.body)[0] : undefined;
  for (const r of t?.rows ?? []) {
    const id = r.cells[0] ?? "";
    if (!/^S[1-9]\d*$/.test(id)) {
      c?.add(file, r.line, `"${id}" is not a screen ID (S1, S2, ...)`);
      continue;
    }
    const dup = ids.define(id, r.line);
    if (dup !== undefined) c?.add(file, r.line, `${id} is defined twice (also line ${dup})`);
  }
  return ids;
}

function registryFor(c: Checker, owner: IdOwner): IdSet | null {
  const rel = STEP_FILE[owner as Step];
  const d = c.load(rel);
  if (!d) return null;
  if (owner === "functions") return functionIds(null, rel, d.doc);
  if (owner === "flows") return flowIds(null, rel, d.doc);
  return screenIds(null, rel, d.doc);
}

// ---- one check per document ---------------------------------------------

function checkBrief(c: Checker, file: string, doc: Doc): void {
  const problem = section(doc, "Problem");
  if (problem && !isBlank(problem.body)) {
    const has = problem.body.some((l) => /^[\s>*_-]*evidence:/i.test(l.text));
    if (!has) c.add(file, problem.line, `"## Problem" needs a line starting "Evidence:" ("Evidence: None given" if there is none)`);
  }
  c.table(file, section(doc, "Success measures"), ["Measure", "Starting value", "Target"], { optional: true });
}

function checkRedTeam(c: Checker, file: string, doc: Doc): void {
  const verdict = section(doc, "Verdict");
  const first = verdict?.body.find((l) => l.text.trim() !== "");
  if (verdict && first && !/^(proceed|revise|rethink)\b/i.test(first.text.replace(/^[\s>*_-]+/, ""))) {
    c.add(file, first.n, `The verdict must start with Proceed, Revise or Rethink`);
  }

  const fixes = c.table(file, section(doc, "Fixes"), ["Fix", "Section", "Raised by", "Decision"]);
  const moved: { n: string; line: number }[] = [];
  for (const r of fixes?.rows ?? []) {
    const decision = r.cells[3] ?? "";
    if (decision && !DECISION.test(decision)) {
      c.add(file, r.line, `Decision "${decision}" must be Accepted, Changed, Rejected or Moved to <step> (${PICKUP_STEPS.join(", ")})`);
    }
    if (/^moved to/i.test(decision)) {
      const n = /\d+/.exec(r.cells[0] ?? "")?.[0];
      if (n) moved.push({ n, line: r.line });
    }
  }

  const carryBlock = section(doc, "Carry forward");
  const carry = c.table(file, carryBlock, ["Item", "From", "Picked up by"]);
  for (const r of carry?.rows ?? []) {
    const step = (r.cells[2] ?? "").toLowerCase();
    if (step && !PICKUP_STEPS.includes(step)) {
      c.add(file, r.line, `"Picked up by" must be one of: ${PICKUP_STEPS.join(", ")}`);
    }
  }
  for (const m of moved) {
    const found = (carry?.rows ?? []).some((r) => new RegExp(`\\b${m.n}\\b`).test(r.cells[1] ?? ""));
    if (!found) c.add(file, m.line, `Fix ${m.n} was moved to a later step but has no row in "## Carry forward"`);
  }
}

function checkCharter(c: Checker, file: string, doc: Doc): void {
  const objectives = section(doc, "Objectives");
  if (objectives && !isBlank(objectives.body) && !objectives.body.some((l) => /^\s*\d+[.)]\s+\S/.test(l.text))) {
    c.add(file, objectives.line, `"## Objectives" must be a numbered list`);
  }

  const scope = section(doc, "Scope");
  const brief = c.load(STEP_FILE.brief);
  if (scope) {
    if (!brief) {
      c.add(file, scope.line, `Cannot compare Scope with the brief: ${STEP_FILE.brief} does not exist`);
    } else {
      const have = normalize(scope.body.map((l) => l.text).join(" "));
      for (const h of ["In scope", "Out of scope"]) {
        for (const b of bullets(section(brief.doc, h)?.body ?? [])) {
          if (/^none\.?$/i.test(b.text)) continue;
          if (!have.includes(normalize(b.text))) {
            c.add(file, scope.line, `${h} item from the brief is not in "## Scope" word for word: "${b.text}"`);
          }
        }
      }
    }
  }

  c.table(file, section(doc, "Risks"), ["Risk", "Raised by", "Response", "Owner"]);
  c.table(file, section(doc, "Open decisions"), ["Decision", "Owner", "Needed by"]);

  const handed = section(doc, "Handed to later steps");
  const redTeam = c.load(STEP_FILE["red-team"]);
  if (handed && redTeam) {
    const have = normalize(handed.body.map((l) => l.text).join(" "));
    const carry = section(redTeam.doc, "Carry forward");
    const t = carry && !isNone(carry.body) ? tables(carry.body)[0] : undefined;
    for (const r of t?.rows ?? []) {
      const item = r.cells[0] ?? "";
      if (item && !have.includes(normalize(item))) {
        c.add(file, handed.line, `Carry forward item from ${STEP_FILE["red-team"]} is not in "## Handed to later steps": "${item}"`);
      }
    }
  }
}

function checkFunctions(c: Checker, file: string, doc: Doc): void {
  const ids = functionIds(c, file, doc);
  const modules = doc.sections.filter((s) => /^M[1-9]\d*\s+\S/.test(s.heading));
  const sectionIds = new Map(modules.map((s) => [s.heading.split(/\s+/)[0]!, s]));

  const table = c.table(file, section(doc, "Modules"), ["ID", "Module", "Status", "Rules", "Open questions"], {
    allowNone: false,
  });
  const tableStatus = new Map<string, string>();
  for (const r of table?.rows ?? []) {
    const id = r.cells[0] ?? "";
    const st = (r.cells[2] ?? "").toLowerCase();
    tableStatus.set(id, st);
    if (!/^M[1-9]\d*$/.test(id)) c.add(file, r.line, `"${id}" is not a module ID (M1, M2, ...)`);
    if (st && !STATUSES.includes(st)) c.add(file, r.line, `Status must be done, in progress or not started`);
    if (st === "done" && !sectionIds.has(id)) c.add(file, r.line, `${id} is done but has no "## ${id} <name>" section`);
  }
  for (const [id, s] of sectionIds) {
    if (table && !tableStatus.has(id)) c.add(file, s.line, `${id} has a section but is not in the Modules table`);
  }
  c.table(file, section(doc, "Review items handled"), ["Item", "Where it went"]);

  for (const [mod, s] of sectionIds) {
    const statusLine = s.body.find((l) => /^\s*status:/i.test(l.text));
    const status = statusLine?.text.replace(/^\s*status:\s*/i, "").trim().toLowerCase() ?? "";
    if (!statusLine) {
      c.add(file, s.line, `${mod} needs a line "Status: done | in progress | not started"`);
      continue;
    }
    if (!STATUSES.includes(status)) {
      c.add(file, statusLine.n, `Status must be done, in progress or not started`);
      continue;
    }
    const inTable = tableStatus.get(mod);
    if (inTable !== undefined && inTable !== status) {
      c.add(file, statusLine.n, `${mod} says "${status}" here but "${inTable}" in the Modules table`);
    }
    if (status !== "done") continue;

    const subs = new Map(subBlocks(s.body).map((b) => [b.heading, b]));
    for (const h of ["Rules", "Edge cases and failures", "Acceptance criteria", "Depends on", "Open questions"]) {
      if (!subs.has(h)) c.add(file, s.line, `${mod} is done but has no "### ${h}"`);
    }
    const rules: { id: string; line: number; removed: boolean }[] = [];
    for (const b of bullets(subs.get("Rules")?.body ?? [])) {
      const d = /^(M[1-9]\d*-R[1-9]\d*)\b/.exec(b.text);
      if (!d) continue;
      const removed = /\bremoved\b/i.test(b.text);
      rules.push({ id: d[1]!, line: b.line, removed });
      if (!removed && !/\(source:\s*[^)]+\)/i.test(b.text)) c.add(file, b.line, `${d[1]} has no "(source: ...)"`);
    }
    const covered = new Set<string>();
    for (const b of bullets(subs.get("Acceptance criteria")?.body ?? [])) {
      const d = /^(M[1-9]\d*-A[1-9]\d*)\b/.exec(b.text);
      if (!d) continue;
      const forPart = /\(for\s+([^)]*)\)/i.exec(b.text);
      if (!forPart) {
        if (!/\bremoved\b/i.test(b.text)) c.add(file, b.line, `${d[1]} does not say which rule it checks: add "(for ${mod}-R1)"`);
        continue;
      }
      for (const id of findIds(forPart[1]!)) covered.add(id);
    }
    for (const r of rules) {
      if (!r.removed && !covered.has(r.id)) c.add(file, r.line, `${r.id} has no acceptance criterion "(for ${r.id})"`);
    }
    const edges = bullets(subs.get("Edge cases and failures")?.body ?? []).filter((b) => /^M[1-9]\d*-E[1-9]\d*\b/.test(b.text));
    if (edges.length === 0) c.add(file, s.line, `${mod} is done but has no edge case (${mod}-E1)`);
    const deps = subs.get("Depends on");
    if (deps && !isNone(deps.body)) {
      const named = findIds(deps.body.map((l) => l.text).join(" ")).filter((id) => /^M[1-9]\d*$/.test(id));
      if (named.length === 0) c.add(file, deps.line, `"### Depends on" must name module IDs (M2) or say None`);
    }
  }

  c.refs(file, doc.lines, ["functions"], ids.defSites, { functions: ids });
}

function checkFlows(c: Checker, file: string, doc: Doc): void {
  const fids = registryFor(c, "functions");
  const ids = flowIds(c, file, doc);
  const journeys = doc.sections.filter((s) => /^J[1-9]\d*\s+\S/.test(s.heading));
  const sectionIds = new Map(journeys.map((s) => [s.heading.split(/\s+/)[0]!, s]));

  c.table(file, section(doc, "Personas"), ["Persona", "Goal", "Situation", "Assumed?"], { allowNone: false });
  const jt = c.table(file, section(doc, "Journeys"), ["ID", "Persona", "Goal", "Modules", "Status"], { allowNone: false });
  const status = new Map<string, string>();
  for (const r of jt?.rows ?? []) {
    const id = r.cells[0] ?? "";
    const st = (r.cells[4] ?? "").toLowerCase();
    status.set(id, st);
    if (st && !STATUSES.includes(st)) c.add(file, r.line, `Status must be done, in progress or not started`);
    if (!sectionIds.has(id)) c.add(file, r.line, `${id} is in the Journeys table but has no "## ${id} <name>" section`);
  }
  for (const [id, s] of sectionIds) {
    if (jt && !status.has(id)) c.add(file, s.line, `${id} has a section but is not in the Journeys table`);
  }

  const mc = c.table(file, section(doc, "Module coverage"), ["Module", "Journeys that use it"], { allowNone: false });
  if (mc && fids) {
    const listed = new Set(mc.rows.map((r) => r.cells[0] ?? ""));
    for (const id of fids.defs.keys()) {
      if (/^M[1-9]\d*$/.test(id) && !listed.has(id)) c.add(file, mc.line, `"## Module coverage" does not list ${id}`);
    }
  }

  for (const [j, s] of sectionIds) {
    c.table(file, s, ["Step", "Who", "What they do", "What the product does", "Module and rule"], { allowNone: false });
    if (status.get(j) !== "done") continue;
    const other = subBlocks(s.body).find((b) => b.heading === "Other paths");
    const paths = bullets(other?.body ?? []).filter((b) => /^J[1-9]\d*-S[1-9]\d*[a-z]?\b/.test(b.text));
    if (paths.length === 0) c.add(file, s.line, `${j} is done but has no other path under "### Other paths" (${j}-S1a ...)`);
  }

  c.refs(file, doc.lines, ["functions", "flows"], ids.defSites, { functions: fids, flows: ids });
}

function checkMockups(c: Checker, file: string, doc: Doc): void {
  const regs: Partial<Record<IdOwner, IdSet | null>> = {
    functions: registryFor(c, "functions"),
    flows: registryFor(c, "flows"),
  };
  const ids = screenIds(c, file, doc);
  regs.mockups = ids;

  const screens = c.table(file, section(doc, "Screens"), ["ID", "Screen", "File", "States", "Serves steps", "Status"], {
    allowNone: false,
  });
  const coverage = c.table(file, section(doc, "Step coverage"), ["Journey step", "Screen"], { allowNone: false });
  for (const r of coverage?.rows ?? []) {
    const cell = r.cells[1] ?? "";
    if (!cell || /^no screen\s*\(.+\)$/i.test(cell)) continue;
    const parts = cell.split(/\s*,\s*/);
    if (!parts.every((p) => /^S[1-9]\d*$/.test(p))) {
      c.add(file, r.line, `Screen must be a screen ID (S1) or "no screen (<reason>)"`);
    }
  }
  const oq = section(doc, "Open questions");
  c.table(file, oq, ["Question", "Screen", "Owner", "Needed by"]);
  const openText = oq && !isNone(oq.body) ? normalize(oq.body.map((l) => l.text).join(" ")).toLowerCase() : "";

  const listed = new Set<string>();
  for (const r of screens?.rows ?? []) {
    const id = r.cells[0] ?? "";
    const f = r.cells[2] ?? "";
    const st = (r.cells[5] ?? "").toLowerCase();
    if (st && !STATUSES.includes(st)) c.add(file, r.line, `Status must be done, in progress or not started`);
    if (!f) continue;
    const rel = f.includes("/") ? `pmo/${f.replace(/^pmo\//, "")}` : `pmo/mockups/${f}`;
    listed.add(rel);
    const name = basename(rel);
    if (!/^S[1-9]\d*-[a-z0-9]+(-[a-z0-9]+)*\.html$/.test(name) || !name.startsWith(`${id}-`)) {
      c.add(file, r.line, `File "${name}" should be named ${id}-<name>.html, lower case with hyphens`);
    }
    if (st !== "done") continue;
    const html = readText(c.root, rel);
    if (html === null) {
      c.add(file, r.line, `${rel} does not exist`);
      continue;
    }
    const states = (r.cells[3] ?? "").split(/\s*,\s*/).filter((s) => s && !/^none$/i.test(s));
    checkHtml(c, rel, html, states, openText, regs);
  }
  for (const rel of listHtml(c.root, "pmo/mockups")) {
    if (screens && !listed.has(rel)) c.add(rel, 1, `This file is not in the Screens table of ${file}`);
  }

  c.refs(file, doc.lines, ["functions", "flows", "mockups"], ids.defSites, regs);
}

function checkHtml(
  c: Checker,
  rel: string,
  html: string,
  states: string[],
  openText: string,
  regs: Partial<Record<IdOwner, IdSet | null>>,
): void {
  const lines: Line[] = html.split(/\r?\n/).map((text, i) => ({ n: i + 1, text, fenced: false }));
  for (const l of lines) {
    if (/https?:/i.test(l.text)) c.add(rel, l.n, `Links outside the file are not allowed: the mockup must open offline`);
    for (const m of l.text.matchAll(/\b(?:src|href)\s*=\s*["']?([^"'\s>]*)/gi)) {
      const v = m[1] ?? "";
      if (v && !v.startsWith("#") && !/^data:/i.test(v) && !/^https?:/i.test(v)) {
        c.add(rel, l.n, `"${v}" points outside the file: the mockup must be self-contained`);
      }
    }
    for (const m of l.text.matchAll(/url\(\s*['"]?([^'")]+)/gi)) {
      const v = m[1] ?? "";
      if (!v.startsWith("#") && !/^data:/i.test(v) && !/^https?:/i.test(v)) {
        c.add(rel, l.n, `"${v}" points outside the file: the mockup must be self-contained`);
      }
    }
    for (const m of stripTags(l.text).matchAll(/\[([^\][:]+):[^\]]*\]/g)) {
      const label = normalize(m[1]!).toLowerCase();
      if (!openText.includes(label)) c.add(rel, l.n, `Placeholder "${m[0]}" is not listed under "## Open questions" in pmo/mockups.md`);
    }
  }
  const text = normalize(decode(stripTags(html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")))).toLowerCase();
  for (const st of states) {
    if (!text.includes(`state: ${normalize(st).toLowerCase()}`)) {
      c.add(rel, 1, `No "State: ${st}" heading, but pmo/mockups.md lists that state`);
    }
  }
  if (!text.includes("traces to")) c.add(rel, 1, `No "Traces to" list at the bottom`);
  c.refs(rel, lines, ["functions", "flows", "mockups"], new Set(), regs);
}

function checkHandoff(c: Checker, file: string, doc: Doc): void {
  c.table(file, section(doc, "Traceability"), ["In-scope item", "Modules", "Journey steps", "Screens"]);
  const bf = section(doc, "Built from");
  if (bf && !bf.body.some((l) => /^\s*Exported:\s*\d{4}-\d{2}-\d{2}\s*$/.test(l.text))) {
    c.add(file, bf.line, `"## Built from" must end with a line "Exported: YYYY-MM-DD"`);
  }
  for (const l of doc.lines) {
    for (const m of l.text.matchAll(/\bmockups\/([\w.-]+\.html)\b/g)) {
      if (!existsSync(join(c.root, "pmo/handoff/mockups", m[1]!))) {
        c.add(file, l.n, `mockups/${m[1]} is not in pmo/handoff/mockups/`);
      }
    }
  }
  for (const rel of listHtml(c.root, "pmo/mockups")) {
    if (!existsSync(join(c.root, "pmo/handoff/mockups", basename(rel)))) {
      c.add(file, 1, `${rel} was not copied into pmo/handoff/mockups/`);
    }
  }
  const regs: Partial<Record<IdOwner, IdSet | null>> = {
    functions: registryFor(c, "functions"),
    flows: registryFor(c, "flows"),
    mockups: registryFor(c, "mockups"),
  };
  c.refs(file, doc.lines, ["functions", "flows", "mockups"], new Set(), regs);
}

const STEP_CHECK: Record<Step, (c: Checker, file: string, doc: Doc) => void> = {
  brief: checkBrief,
  "red-team": checkRedTeam,
  charter: checkCharter,
  functions: checkFunctions,
  flows: checkFlows,
  mockups: checkMockups,
  handoff: checkHandoff,
};

/** Check one document. Returns null if it does not exist. */
export function checkStep(root: string, step: Step): Problem[] | null {
  const c = new Checker(root);
  const file = STEP_FILE[step];
  const d = c.load(file);
  if (!d) return null;
  c.structure(file, d.doc, SPEC[step]);
  STEP_CHECK[step](c, file, d.doc);
  return dedupe(c.problems).sort((a, b) => (a.file === b.file ? a.line - b.line : a.file < b.file ? -1 : 1));
}

// ---- helpers -------------------------------------------------------------

function section(doc: Doc, heading: string): Block | undefined {
  return doc.sections.find((s) => s.heading === heading);
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function stripTags(s: string): string {
  return s.replace(/<[^>]*>/g, " ");
}

function decode(s: string): string {
  return s
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");
}

function dedupe(ps: Problem[]): Problem[] {
  const seen = new Set<string>();
  return ps.filter((p) => {
    const k = `${p.file}:${p.line}:${p.message}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
