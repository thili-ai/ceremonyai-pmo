# Document formats

This page defines the format of every document CeremonyAI PMO writes into `pmo/` and `.ceremony/`. The skills write to this format, and `ceremony check` tests against it. If you edit a document by hand, keep to it and run `ceremony check <step>` afterwards.

`ceremony check` tests **structure only**: headings, IDs, links between documents and the "Built from" line. It does not judge whether the content is good. That is the skills' job, and yours.

## Contents

1. [General rules](#general-rules)
2. [IDs](#ids)
3. [The Built from line](#the-built-from-line)
4. [pmo/brief.md](#pmobriefmd)
5. [pmo/red-team.md](#pmored-teammd)
6. [pmo/charter.md](#pmochartermd)
7. [pmo/functions.md](#pmofunctionsmd)
8. [pmo/flows.md](#pmoflowsmd)
9. [pmo/mockups.md and pmo/mockups/](#pmomockupsmd-and-pmomockups)
10. [pmo/handoff/](#pmohandoff)
11. [.ceremony/decisions.md](#ceremonydecisionsmd)
12. [What ceremony check reports](#what-ceremony-check-reports)

## General rules

- Files are Markdown, UTF-8, in `pmo/` at the project root.
- Each document starts with one `#` title in the form `# <Kind>: <short name>`, for example `# Brief: Payment retries`.
- The `##` headings listed for each document are **required, in the order shown, with the exact wording shown**. You may add your own `##` headings after the required ones, and any `###` headings anywhere.
- A required section must not be empty. If there is nothing to say, write `None`.
- Dates are written `YYYY-MM-DD`.
- Tables use ordinary Markdown pipes. Required column names must match exactly. You may add columns at the end.
- Wherever a value is not decided, write `Not decided`, `Not set`, `Not named` or `Unknown`. Never leave a cell blank.
- A placeholder inside text, such as in a mockup, is written in square brackets with a colon: `[size limit: not set]`.

## IDs

IDs let later documents point at earlier ones. `ceremony check` checks that every ID is unique in its document and that every ID used in a later document exists.

| ID | Means | Defined in | Example |
|---|---|---|---|
| `M<n>` | Module | functions.md | `M2` |
| `M<n>-R<n>` | Rule of a module | functions.md | `M2-R3` |
| `M<n>-E<n>` | Edge case or failure | functions.md | `M2-E1` |
| `M<n>-A<n>` | Acceptance criterion | functions.md | `M2-A4` |
| `J<n>` | Journey | flows.md | `J1` |
| `J<n>-S<n>` | Journey step | flows.md | `J1-S2` |
| `J<n>-S<n><letter>` | Other path that branches from a step | flows.md | `J1-S3a` |
| `S<n>` | Screen | mockups.md | `S4` |

- Numbers start at 1 and have no leading zeros.
- An ID is defined once, at the start of its line or table cell. Everywhere else it is a reference.
- Once a document has been checked, do not renumber. If a rule is removed, leave a gap. A removed ID may still be mentioned as `removed`.

## The Built from line

Every document after the brief has a line directly under its title saying which documents it was built from and when those last changed:

```
Built from: pmo/brief.md (last changed 2026-12-06), pmo/red-team.md (2026-12-07)
```

- Each source is a path followed by a date in brackets. A source that was skipped says `("not done")`.
- `ceremony status` compares these dates with the sources' real last-change dates. If a source changed later, the document is shown as **possibly out of date**.

| Document | Built from |
|---|---|
| brief.md | none |
| red-team.md | brief.md |
| charter.md | brief.md, red-team.md |
| functions.md | brief.md, red-team.md, charter.md |
| flows.md | brief.md, functions.md |
| mockups.md | brief.md, flows.md, functions.md |
| handoff/HANDOFF.md | every document above (in its Built from section) |

## pmo/brief.md

```
# Brief: <short name>

## Problem
## Users
## Outcome
## Success measures
## In scope
## Out of scope
## Constraints
## Assumptions
## Risks and open questions
```

- **Problem** has a line starting `Evidence:`. If there is none, `Evidence: None given`.
- **Success measures** is a table with columns `Measure | Starting value | Target`.
- **In scope** and **Out of scope** are bullet lists. Later documents refer to these items **in the same words**, so edit them with care.

`pmo/brief-before-red-team.md` is the brief as it stood before the last Red Team changes. It is a copy, and is not checked.

## pmo/red-team.md

```
# Red Team: <short name>
Built from: pmo/brief.md (last changed <date>)

## Verdict
## Agreed risks
## Disagreements
## Withdrawn
## Fixes
## Carry forward
```

- **Verdict** starts with one of `Proceed`, `Revise` or `Rethink`.
- **Fixes** is a table with columns `Fix | Section | Raised by | Decision`. Decision is one of `Accepted`, `Changed`, `Rejected` or `Moved to <step>`.
- **Carry forward** is a table with columns `Item | From | Picked up by`. From names the fix number and critic. Picked up by is a step name: `charter`, `function design`, `user flow`, `ui mockup` or `export`.
- Every fix marked `Moved to <step>` has a row in Carry forward.

## pmo/charter.md

```
# Kickoff charter: <short name>
Built from: pmo/brief.md (last changed <date>), pmo/red-team.md (<date> or "not done")

## Purpose
## Objectives
## Scope
## People and decisions
## Constraints
## Milestones and gates
## Risks
## Assumptions
## Open decisions
## Handed to later steps
```

- **Objectives** is a numbered list. Each objective names a measure from the brief with the same target.
- **Scope** repeats the brief's In scope and Out of scope items word for word.
- **Risks** is a table with columns `Risk | Raised by | Response | Owner`.
- **Open decisions** is a table with columns `Decision | Owner | Needed by`.
- **Handed to later steps** lists every Carry forward item from red-team.md with the step that picks it up.

## pmo/functions.md

```
# Function design: <short name>
Built from: pmo/brief.md (last changed <date>), pmo/red-team.md (<date> or "not done"), pmo/charter.md (<date> or "not done")

## Modules
## Review items handled
## M1 <name>
## M2 <name>
...
```

- **Modules** is a table with columns `ID | Module | Status | Rules | Open questions`. It defines the module IDs, so a module can be listed before it is designed. Every module marked `done` has its own section, and every module section is in the table.
- **Review items handled** is a table with columns `Item | Where it went`. Where it went names an ID or `open question`.
- Status is one of `done`, `in progress` or `not started`.

Each module section:

```
## M1 <name>
Status: done | in progress | not started

Purpose: ...
Serves: ...
Used by: ...
Needs: ... Gives: ...

### Rules
- M1-R1 <rule>  (source: brief | review fix <n> | user)
### Edge cases and failures
- M1-E1 <situation> -> <what happens>
### Acceptance criteria
- M1-A1 (for M1-R1) Given ..., when ..., then ...
### Depends on
### Open questions
```

For a module with status `done`:

- Every rule has a `(source: ...)`.
- Every rule is named by at least one acceptance criterion's `(for ...)`.
- There is at least one edge case.
- **Depends on** names only module IDs that exist, or says `None`.

## pmo/flows.md

```
# User flows: <short name>
Built from: pmo/brief.md (last changed <date>), pmo/functions.md (last changed <date>)

## Personas
## Journeys
## Module coverage
## J1 <name>
## J2 <name>
...
```

- **Personas** is a table with columns `Persona | Goal | Situation | Assumed?`.
- **Journeys** is a table with columns `ID | Persona | Goal | Modules | Status`.
- **Module coverage** is a table with columns `Module | Journeys that use it`. It lists every module in functions.md.

Each journey section:

```
## J1 <name>
Persona: <role>. Goal: <goal>.
Starts when: <trigger>. Ends well when: <result>.

| Step | Who | What they do | What the product does | Module and rule |
|---|---|---|---|---|
| J1-S1 | ... | ... | ... | M1-R1 |

### Other paths
- J1-S3a <what if> -> <what happens>   (M1-E1)
### Assumptions
### Open questions
```

For a journey with status `done`, there is at least one other path, and every ID in the **Module and rule** column and in the other paths exists in functions.md.

## pmo/mockups.md and pmo/mockups/

```
# UI mockups: <short name>
Built from: pmo/brief.md (last changed <date>), pmo/flows.md (last changed <date>), pmo/functions.md (last changed <date>)

## Look
## Screens
## Step coverage
## Open questions
```

- **Screens** is a table with columns `ID | Screen | File | States | Serves steps | Status`.
- **Step coverage** is a table with columns `Journey step | Screen`. The Screen cell is a screen ID or `no screen (<reason>)`.
- **Open questions** is a table with columns `Question | Screen | Owner | Needed by`.

Each screen is a file `pmo/mockups/<ID>-<name>.html`, where the name is lower case with hyphens, for example `S2-upload-cv.html`. For a screen with status `done`, the file:

- Exists and is named in the File column.
- Is self-contained: no `http:` or `https:` links, and no `src` or `href` pointing outside the file.
- Has a heading `State: <name>` for each state listed in the States column.
- Ends with a **Traces to** list whose IDs all exist.
- Has every `[...: ...]` placeholder also listed under Open questions.

## pmo/handoff/

`pmo/handoff/HANDOFF.md` has these headings, in order:

```
# Hand-off: <short name>

## How to use this pack
## What and why
## Scope
## Do not build
## Constraints and decisions
## Build order
## Modules
## Journeys
## Screens
## Traceability
## Open questions
## Warnings
## Built from
```

- **Traceability** is a table with columns `In-scope item | Modules | Journey steps | Screens`.
- **Built from** lists each source file with its last-changed date, then a line `Exported: <date>`.
- Mockups are copied into `pmo/handoff/mockups/`, and the Screens section points at those copies.

The pack is a copy of the earlier documents. Edit the sources and export again, rather than editing the pack.

## .ceremony/decisions.md

One entry per decision, newest last:

```
## 2026-12-07 Rejected: <the fix, in one line>
Step: red team. Fix: 6. Reason: <the user's reason, or "no reason given">.

## 2026-12-07 Moved to function design: <the item, in one line>
Step: red team. Fix: 4. Moved, not rejected.
```

- The heading is `## <date> <Rejected | Moved to <step> | Decided>: <one line>`.
- `Decided` records any other choice worth remembering, with its reason.

## What ceremony check reports

`ceremony check <step>` reads one document and reports, for each problem, the file, the line and what is wrong. It reports:

- A required heading missing, out of order or empty.
- A required table missing a column.
- A missing or malformed Built from line.
- An ID defined twice, or a reference to an ID that does not exist.
- A completeness rule for a `done` module, journey or screen that is not met.
- A brief scope item that does not appear word for word where it should (charter Scope).

If there are no problems, the document is recorded in `.ceremony/state.json` with the time of the check and a fingerprint of the file. `ceremony status` uses the fingerprint to notice when a document has been edited since. `state.json` never holds document content: if you delete it, run `ceremony check` again on each document to rebuild it. The steps are: `brief`, `red-team`, `charter`, `functions`, `flows`, `mockups`, `handoff`.
