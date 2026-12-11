// ceremony setup: install the skills once per user, for Claude Code and for pi.
// Skills the user has edited are never replaced without asking, and a copy is kept.

import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

export const PACKAGE_SKILLS = fileURLToPath(new URL("../../skills/", import.meta.url));

export interface Target {
  key: "claude" | "agents";
  dir: string;
  label: string;
}

export function targets(home: string): Target[] {
  return [
    { key: "claude", dir: join(home, ".claude", "skills"), label: "Claude Code" },
    { key: "agents", dir: join(home, ".agents", "skills"), label: "pi and other agents" },
  ];
}

/** ~/.ceremony/skills.json: which version installed the skills, and each skill's fingerprint as installed. */
export interface Manifest {
  version: string;
  installed: Partial<Record<Target["key"], Record<string, string>>>;
}

export function manifestPath(home: string): string {
  return join(home, ".ceremony", "skills.json");
}

export function readManifest(home: string): Manifest | null {
  const p = manifestPath(home);
  if (!existsSync(p)) return null;
  try {
    const m = JSON.parse(readFileSync(p, "utf8")) as Manifest;
    if (m && typeof m.version === "string" && m.installed && typeof m.installed === "object") return m;
  } catch {
    // treat a damaged manifest as missing
  }
  return null;
}

function writeManifest(home: string, m: Manifest): void {
  mkdirSync(join(home, ".ceremony"), { recursive: true });
  const p = manifestPath(home);
  writeFileSync(`${p}.tmp`, JSON.stringify(m, null, 2) + "\n");
  renameSync(`${p}.tmp`, p);
}

export function packageSkillNames(skillsDir = PACKAGE_SKILLS): string[] {
  return readdirSync(skillsDir)
    .filter((n) => existsSync(join(skillsDir, n, "SKILL.md")))
    .sort();
}

/** A fingerprint of every file in a folder, by relative path and content. */
export function dirFingerprint(dir: string): string {
  const h = createHash("sha256");
  const walk = (d: string) => {
    for (const name of readdirSync(d).sort()) {
      if (name === ".DS_Store") continue;
      const p = join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else {
        h.update(relative(dir, p).split("\\").join("/"));
        h.update("\0");
        h.update(readFileSync(p));
        h.update("\0");
      }
    }
  };
  walk(dir);
  return `sha256:${h.digest("hex")}`;
}

export interface SetupOptions {
  home: string;
  version: string;
  skillsDir?: string;
  replaceEdited: boolean;
  ask: ((question: string) => Promise<boolean>) | null;
  write: (s: string) => void;
  now?: Date;
}

export async function setup(o: SetupOptions): Promise<number> {
  const skillsDir = o.skillsDir ?? PACKAGE_SKILLS;
  const names = packageSkillNames(skillsDir);
  const old = readManifest(o.home);
  const manifest: Manifest = { version: o.version, installed: {} };
  const stamp = (o.now ?? new Date()).toISOString().replace(/[:.]/g, "-");
  const kept: string[] = [];

  o.write(`Installing ${names.length} skills (version ${o.version})`);
  for (const t of targets(o.home)) {
    mkdirSync(t.dir, { recursive: true });
    const record: Record<string, string> = {};
    manifest.installed[t.key] = record;
    const counts = { installed: 0, updated: 0, current: 0 };
    for (const name of names) {
      const src = join(skillsDir, name);
      const dest = join(t.dir, name);
      const fp = dirFingerprint(src);
      if (!existsSync(dest)) {
        cpSync(src, dest, { recursive: true });
        record[name] = fp;
        counts.installed++;
        continue;
      }
      const current = dirFingerprint(dest);
      if (current === fp) {
        record[name] = fp;
        counts.current++;
        continue;
      }
      const wasOurs = old?.installed[t.key]?.[name] === current;
      if (wasOurs) {
        rmSync(dest, { recursive: true, force: true });
        cpSync(src, dest, { recursive: true });
        record[name] = fp;
        counts.updated++;
        continue;
      }
      // Edited by the user, or a skill of the same name that we did not install.
      const replace =
        o.replaceEdited ||
        (o.ask !== null &&
          (await o.ask(`${dest} has been changed since it was installed. Replace it? (A copy of yours is kept.)`)));
      if (replace) {
        const backup = join(o.home, ".ceremony", "backups", t.key, `${name}-${stamp}`);
        mkdirSync(join(backup, ".."), { recursive: true });
        cpSync(dest, backup, { recursive: true });
        rmSync(dest, { recursive: true, force: true });
        cpSync(src, dest, { recursive: true });
        record[name] = fp;
        counts.updated++;
        o.write(`  Replaced ${dest}. Your version is in ${backup}`);
      } else {
        const prev = old?.installed[t.key]?.[name];
        if (prev) record[name] = prev;
        kept.push(dest);
      }
    }
    const parts = [
      counts.installed && `${counts.installed} installed`,
      counts.updated && `${counts.updated} updated`,
      counts.current && `${counts.current} already up to date`,
    ].filter(Boolean);
    o.write(`  ${t.label}: ${t.dir}  ${parts.join(", ") || "nothing to do"}`);
  }
  writeManifest(o.home, manifest);

  if (kept.length) {
    o.write("");
    o.write("Kept your edited versions of:");
    for (const k of kept) o.write(`  ${k}`);
    o.write("They may not match this version of the CLI. To replace them, run: ceremony setup --replace-edited");
    return 1;
  }
  o.write("");
  o.write("Done. In a project folder, run: ceremony init");
  return 0;
}

/** A line for ceremony status when the skills are missing or older than the CLI, or null. */
export function skillsNotice(home: string, version: string): string | null {
  const m = readManifest(home);
  if (!m) return "Skills are not installed: run ceremony setup";
  if (m.version !== version) return `Skills were installed by version ${m.version}, this CLI is ${version}: run ceremony setup`;
  return null;
}
