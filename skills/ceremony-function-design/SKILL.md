---
name: ceremony-function-design
description: Design the functions of a product, one module at a time, from a reviewed brief. Use after a brief exists (and ideally a Red Team review and charter), when the user says "function design", "design the modules", "what are the functions" or "write the rules and acceptance criteria". Produces pmo/functions.md.
---

# Function design

Function design says **what the product does**, module by module: the rules, the edge cases and how to tell it works. It does not say how to build it (no databases, frameworks or interfaces), and it does not draw screens or journeys. Those are later steps.

Work **one module at a time**, so each stays small and nothing is lost in a long conversation.

## Before you start

1. Read `pmo/brief.md`. If it does not exist, tell the user to write a brief first and stop.
2. Read `pmo/red-team.md` if it exists: the agreed risks and the **Carry forward** table. Everything marked for Function Design must end up in a rule, an edge case or an open question.
3. Read `pmo/charter.md`, `.ceremony/decisions.md` and any knowledge notes (`.ceremony/knowledge/`, `~/.ceremony/knowledge/`) if they exist.
4. If `pmo/functions.md` exists, show its status table and **continue with the first unfinished module**. Do not start over. Ask before changing a finished module.
5. Note the date the brief last changed. You will record it.

## Step 1: agree the module list

Propose a list of modules before designing any of them.

- A module is one coherent capability with a clear purpose, not a screen or a technical layer.
- Build the list from the brief's **In scope** items. Every in-scope item must belong to at least one module. If an item fits none, say so.
- Add modules that cross-cutting constraints or carried-forward items need (for example data handling or input checking), and say why.
- Show a table: Module, Purpose, In-scope items it covers. Give each module an ID: M1, M2, and so on.
- Ask the user to confirm, rename, merge, split or reorder. Do not design anything until they agree.

Save the agreed list as the status table at the top of `pmo/functions.md`.

## Step 2: design each module

For the next unfinished module, draft it from the brief and the review. Then ask only about what is missing, **at most three questions**, one at a time. Show the draft, apply changes, and save it only when the user says it is right. Then move to the next module, or stop if the user wants a break.

Use this template for each module:

```
## M1 <name>
Status: done | in progress | not started

Purpose: one sentence.
Serves: in-scope items from the brief, in the brief's words, and the success measures it affects.
Used by: who or what triggers it.
Needs: what comes in. Gives: what comes out.

### Rules
- M1-R1 <rule>  (source: brief | review fix N | user)
### Edge cases and failures
- M1-E1 <situation> -> <what happens>
### Acceptance criteria
- M1-A1 (for M1-R1) Given <situation>, when <action>, then <result a person could check>.
### Depends on
Other modules by ID, or "none".
### Open questions
- <question>, owner, needed by (or "not decided")
```

### Rules for writing modules

- **Number every rule, edge case and criterion** with the IDs above. Later steps point at them.
- A rule is something the product must do or never do, stated so it can be checked. "Fast" or "easy" is not a rule.
- Every rule needs at least one acceptance criterion. Every module needs at least one edge case.
- Every rule names its source. Do not add a rule the brief, the review or the user did not give you.
- **Numbers, limits and thresholds** (sizes, counts, times, score cutoffs) come from the user. If they have none, record an open question. Do not pick a plausible value.
- If something is unknown, put it under Open questions. Do not turn a guess into a rule.
- No technology or design choices. If the user raises one, note it as a constraint to pass on and keep the rule about behaviour.
- If an answer contradicts the brief, say so in one sentence and ask whether the brief should change. Do not edit the brief yourself.

## The file: `pmo/functions.md`

```
# Function design: <short name>
Built from: pmo/brief.md (last changed <date>), pmo/red-team.md (<date> or "not done"), pmo/charter.md (<date> or "not done")

## Modules
| ID | Module | Status | Rules | Open questions |

## Review items handled
| Item | Where it went |

(modules follow, one section each, once designed)
```

Update the table counts each time you save a module.

## Check before you call a module done

- Every rule has a source and at least one acceptance criterion.
- It has at least one edge case.
- It names no technology, screen or sequence of screens.
- Every number in it came from the user or is an open question.
- Its dependencies exist in the module list.

## Check before you call the whole design done

- Every in-scope item in the brief is covered by a module, and the "Serves" lines use the brief's words.
- Every item carried forward to Function Design appears in the "Review items handled" table, in a rule, an edge case or an open question.
- Every agreed risk about behaviour is answered by a rule or listed as an open question.
- All modules are done, or the table says which are not.

Then run `ceremony check functions` if the `ceremony` command is installed. Do this each time you save a module, not only at the end. Fix every problem it reports and run it again until it passes. If a problem is about content only the user can decide, ask them. If the command is not installed, skip this step.

If a check fails, fix it or ask the user. Then tell them where the file is: `pmo/functions.md`.
