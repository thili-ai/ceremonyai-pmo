// IDs from docs/FORMATS.md: M1, M1-R1, M1-E1, M1-A1, J1, J1-S1, J1-S1a, S1.

export const ID_PATTERN =
  /\b(M[1-9]\d*-[REA][1-9]\d*|J[1-9]\d*-S[1-9]\d*[a-z]?|M[1-9]\d*|J[1-9]\d*|S[1-9]\d*)\b/g;

export type IdOwner = "functions" | "flows" | "mockups";

export function ownerOf(id: string): IdOwner {
  if (id.startsWith("M")) return "functions";
  if (id.startsWith("J")) return "flows";
  return "mockups";
}

export function findIds(text: string): string[] {
  return [...text.matchAll(ID_PATTERN)].map((m) => m[1]!);
}

export function isId(s: string): boolean {
  return new RegExp(`^(?:${ID_PATTERN.source})$`).test(s);
}

/** Where each ID is defined. */
export class IdSet {
  readonly defs = new Map<string, number>();
  /** "line:id" for each definition, so the reference check can skip it. */
  readonly defSites = new Set<string>();

  constructor(readonly file: string) {}

  /** Returns the line of an earlier definition if this is a duplicate. */
  define(id: string, line: number): number | undefined {
    const earlier = this.defs.get(id);
    this.defSites.add(`${line}:${id}`);
    if (earlier !== undefined) return earlier;
    this.defs.set(id, line);
    return undefined;
  }

  has(id: string): boolean {
    return this.defs.has(id);
  }
}
