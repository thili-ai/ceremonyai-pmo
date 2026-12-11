---
name: ceremony-export
description: Bundle the brief, review, charter, function design, user flows and mockups into one hand-off pack for a coding agent, after checking that everything traces through and nothing is out of date. Use when the user says "export", "hand-off pack", "hand this to a coding agent" or "get ready to build". Produces pmo/handoff/HANDOFF.md.
---

# Export a hand-off pack

The pack is what a coding agent reads before it builds anything. It says **what to build, what counts as done, what not to build, and what is still undecided.** It does not say how to build it. The coding agent decides that.

Your job is to assemble, check and report. **Copy content from the earlier documents exactly. Do not rewrite it, improve it or add to it.** Keep every ID.

## Before you start

1. List which of these exist: `pmo/brief.md`, `pmo/red-team.md`, `pmo/charter.md`, `pmo/functions.md`, `pmo/flows.md`, `pmo/mockups.md` and `pmo/mockups/`, and `.ceremony/decisions.md`.
2. `pmo/brief.md` and `pmo/functions.md` are required. If either is missing, tell the user which step to do first and stop. Any other missing document is allowed, but it must be named in the pack as "not done".
3. If `pmo/handoff/` exists, ask before replacing it. If they agree, move the old one to `pmo/handoff-previous/` first.

## Check 1: is anything out of date?

Each later document has a "Built from" line with the dates its sources last changed. Compare those dates with the files' real modification times (for example with `stat`).

- If a source changed after a later document was built from it, that later document may be out of date. List each case: "functions.md was built from a brief of 2026-12-06, but the brief changed on 2026-12-08."
- Do not fix anything. Show the list and ask: fix upstream first, or export anyway with these warnings in the pack?

## Check 2: does everything trace through?

Build this table from the documents:

```
In-scope item -> modules (M-IDs) -> journey steps (J-S IDs) -> screens (S-IDs)
```

Then list the gaps:

- In-scope items that no module covers.
- Modules that appear in no journey.
- Journey steps that need a person to see or do something but have no screen, and no "no screen" reason.
- Screens that serve no journey step.
- IDs that are mentioned but do not exist.

Do not fix any of them. Show the list and ask: fix upstream first, or export with these gaps listed in the pack?

## Check 3: what is still undecided?

Collect every open question and placeholder from all documents (for example `[size limit: not set]`). Split them into **blocks building** and **can wait**. If the charter already splits them, use its split. Otherwise propose a split and ask the user to confirm.

## Build order

Propose a build order from the module dependencies in the function design and from any staging the charter or brief states (for example, which role ships first). Show it as a suggestion with the reason for each position. Ask the user to confirm or change it. Do not invent dependencies.

## Write the pack

Write `pmo/handoff/HANDOFF.md`. Its title is `# Hand-off: <short name>`, followed by these sections as `##` headings, with exactly this wording and in this order:

1. **How to use this pack.** Instructions to the coding agent: read this file in full; build one module at a time in the order given; after each module, check its acceptance criteria; do not invent numbers, limits or wording marked as undecided, ask the user instead; do not build anything under "Do not build"; choose the technology yourself and tell the user your choices.
2. **What and why.** The brief's problem, users, outcome and success measures, copied.
3. **Scope.** In scope and out of scope, copied.
4. **Do not build.** Out-of-scope items, plus fixes the user rejected (from `.ceremony/decisions.md`).
5. **Constraints and decisions.** From the charter and the brief.
6. **Build order.** As confirmed.
7. **Modules.** Every module from `pmo/functions.md`, in full: rules, edge cases, acceptance criteria, dependencies.
8. **Journeys.** Every journey from `pmo/flows.md`, in full.
9. **Screens.** The screen table from `pmo/mockups.md`, with the paths to the files in `pmo/handoff/mockups/`.
10. **Traceability.** The table from Check 2, with columns `In-scope item | Modules | Journey steps | Screens`.
11. **Open questions.** Blocks building, then can wait.
12. **Warnings.** Documents not done, documents possibly out of date, and known gaps the user chose to export with.
13. **Built from.** Each source file with its last-changed date (`YYYY-MM-DD`), then a line `Exported: <YYYY-MM-DD>`.

Copy the mockup files into `pmo/handoff/mockups/` so the pack can be moved as one folder.

## Check before you say it is done

- Every required section is present. A section with nothing to say says "None".
- Every module, journey and screen in the source documents is in the pack, unchanged, with IDs intact.
- Every ID used in the pack exists.
- The number of open questions in the pack equals the number across the source documents.
- The mockup files are copied and still contain no references outside themselves.
- Nothing in the pack is new, apart from the build order the user confirmed and the warnings.
- No technology choices appear that the earlier documents did not already state.

Then run `ceremony check handoff` if the `ceremony` command is installed. Fix every problem it reports and run it again until it passes. If a problem is about content only the user can decide, ask them. If the command is not installed, skip this step.

If a check fails, fix it or ask the user. Then tell them where the pack is, and how to use it: open the coding agent in this project and say "Read pmo/handoff/HANDOFF.md and build the first module."
