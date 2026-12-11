import type { Doc, Line } from "./markdown.js";

export interface Source {
  path: string;
  date: string | null; // null when "not done"
}

export interface BuiltFrom {
  line: number;
  sources: Source[];
  errors: string[];
}

const ENTRY = /^(pmo\/\S+)\s*\(\s*(?:last changed\s+)?(?:(\d{4}-\d{2}-\d{2})|"?(not done)"?)\s*\)$/i;

/** The "Built from:" line directly under the title, or null if there is none. */
export function readBuiltFrom(doc: Doc): BuiltFrom | null {
  const first = doc.preamble.find((l) => l.text.trim() !== "");
  if (!first || !/^built from:/i.test(first.text.trim())) return null;
  return parseBuiltFromLine(first);
}

export function parseBuiltFromLine(l: Line): BuiltFrom {
  const rest = l.text.trim().replace(/^built from:\s*/i, "");
  const out: BuiltFrom = { line: l.n, sources: [], errors: [] };
  for (const part of rest.split(/,\s*(?=pmo\/)/)) {
    const m = ENTRY.exec(part.trim());
    if (!m) {
      out.errors.push(`cannot read "${part.trim()}": expected "pmo/<file> (last changed YYYY-MM-DD)" or "pmo/<file> (not done)"`);
      continue;
    }
    const date = m[2] ?? null;
    if (date && !isRealDate(date)) out.errors.push(`"${date}" is not a real date`);
    out.sources.push({ path: m[1]!, date });
  }
  return out;
}

/** Hand-off packs list sources in their "Built from" section: any line naming pmo/<file> and a date. */
export function readHandoffSources(body: Line[]): Source[] {
  const out: Source[] = [];
  for (const l of body) {
    const m = /(pmo\/\S+?)\)?\s*\(?(?:last changed\s+)?(\d{4}-\d{2}-\d{2})/i.exec(l.text);
    if (m) out.push({ path: m[1]!, date: m[2]! });
  }
  return out;
}

export function isRealDate(s: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!));
  return d.getUTCFullYear() === +m[1]! && d.getUTCMonth() === +m[2]! - 1 && d.getUTCDate() === +m[3]!;
}
