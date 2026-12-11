// A small Markdown reader: just enough structure for the checks in docs/FORMATS.md.

export interface Line {
  n: number; // 1-based line number
  text: string;
  fenced: boolean; // inside a ``` or ~~~ block
}

export interface Block {
  heading: string;
  line: number;
  body: Line[];
}

export interface Doc {
  lines: Line[];
  title: Line | null;
  firstContent: Line | null; // first non-blank line of the file
  preamble: Line[]; // between the title and the first ## heading
  sections: Block[]; // one per ## heading
}

export interface Row {
  line: number;
  cells: string[];
}

export interface Table {
  line: number;
  header: string[];
  rows: Row[];
}

export function parseMarkdown(text: string): Doc {
  const raw = text.replace(/\r\n?/g, "\n").split("\n");
  const lines: Line[] = [];
  let fence: string | null = null;
  raw.forEach((t, i) => {
    const m = /^\s*(```|~~~)/.exec(t);
    if (m) {
      if (fence === null) fence = m[1]!;
      else if (m[1] === fence) fence = null;
      lines.push({ n: i + 1, text: t, fenced: true });
      return;
    }
    lines.push({ n: i + 1, text: t, fenced: fence !== null });
  });

  let title: Line | null = null;
  const preamble: Line[] = [];
  const sections: Block[] = [];
  let cur: Block | null = null;
  for (const l of lines) {
    if (!l.fenced && title === null && cur === null && /^#\s/.test(l.text)) {
      title = l;
      continue;
    }
    if (!l.fenced && /^##\s/.test(l.text)) {
      cur = { heading: l.text.replace(/^##\s+/, "").trim(), line: l.n, body: [] };
      sections.push(cur);
      continue;
    }
    if (cur) cur.body.push(l);
    else if (title) preamble.push(l);
  }
  const firstContent = lines.find((l) => l.text.trim() !== "") ?? null;
  return { lines, title, firstContent, preamble, sections };
}

/** Split a section body at ### headings. Lines before the first ### get heading "". */
export function subBlocks(body: Line[]): Block[] {
  const out: Block[] = [];
  let cur: Block | null = null;
  for (const l of body) {
    if (!l.fenced && /^###\s/.test(l.text)) {
      cur = { heading: l.text.replace(/^###\s+/, "").trim(), line: l.n, body: [] };
      out.push(cur);
      continue;
    }
    if (!cur) {
      cur = { heading: "", line: l.n, body: [] };
      out.push(cur);
    }
    cur.body.push(l);
  }
  return out;
}

const SEPARATOR = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;

export function splitRow(text: string): string[] {
  let s = text.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|") && !s.endsWith("\\|")) s = s.slice(0, -1);
  return s.split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));
}

export function tables(body: Line[]): Table[] {
  const out: Table[] = [];
  for (let i = 0; i < body.length; i++) {
    const l = body[i]!;
    const next = body[i + 1];
    if (l.fenced || !l.text.trim().startsWith("|") || !next || next.fenced || !SEPARATOR.test(next.text)) continue;
    const t: Table = { line: l.n, header: splitRow(l.text), rows: [] };
    let j = i + 2;
    while (j < body.length && !body[j]!.fenced && body[j]!.text.trim().startsWith("|")) {
      t.rows.push({ line: body[j]!.n, cells: splitRow(body[j]!.text) });
      j++;
    }
    out.push(t);
    i = j - 1;
  }
  return out;
}

export function isBlank(body: Line[]): boolean {
  return body.every((l) => l.text.trim() === "");
}

/** The body is the single word None (allowed for a section with nothing in it). */
export function isNone(body: Line[]): boolean {
  const text = body.map((l) => l.text).join("\n").trim().replace(/[*_.]/g, "");
  return /^none$/i.test(text);
}

/** Collapse whitespace, for word-for-word comparisons. */
export function normalize(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

/** Text of each bullet item ("- x" or "* x"). */
export function bullets(body: Line[]): { line: number; text: string }[] {
  const out: { line: number; text: string }[] = [];
  for (const l of body) {
    if (l.fenced) continue;
    const m = /^\s*[-*]\s+(.*)$/.exec(l.text);
    if (m) out.push({ line: l.n, text: m[1]!.trim() });
  }
  return out;
}
