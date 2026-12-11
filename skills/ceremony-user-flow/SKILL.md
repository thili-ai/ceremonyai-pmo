---
name: ceremony-user-flow
description: Write user personas and journeys from a function design, one journey at a time. Use after pmo/functions.md exists, when the user says "user flows", "personas", "journeys", "map the user journey" or "how will people use this". Produces pmo/flows.md.
---

# User flows

A user flow shows **how a person moves through the product** to reach a goal, step by step, including where things go wrong. It connects the people in the brief to the modules in the function design. It does not draw screens (that is the UI mockup) and does not say how anything is built.

Work **one journey at a time**.

## Before you start

1. Read `pmo/functions.md`. If it does not exist, tell the user to do the function design first and stop. Read `pmo/brief.md` too.
2. Read `pmo/red-team.md` (agreed risks, especially about users), `.ceremony/decisions.md`, and any knowledge notes if they exist.
3. If `pmo/flows.md` exists, show its status and **continue with the first unfinished journey**. Ask before changing a finished one.
4. Note the dates the brief and the function design last changed. You will record them.

## Step 1: agree the personas

Propose the people who use the product, from the brief's **Users** and from anyone the function design or the review shows is involved (for example a reviewer, an administrator or a user who misuses it).

For each persona give: a role label, their goal, their situation, and what they do and do not know. Use role labels, not made-up personal names. Do not invent ages, jobs or motives the brief does not support. If you need to assume something, mark it **assumed**.

Show a table and ask the user to confirm, add, remove or change. Do not go on until they agree.

## Step 2: agree the journey list

A journey is one persona trying to reach one goal. Propose the list:

- Every persona has at least one journey.
- **Every module in `pmo/functions.md` appears in at least one journey.** If a module fits none, say so and ask.
- Add a journey for a problem the review raised about users (misuse, abandonment, a failed check), if there is one. Say why.
- Give each journey an ID: J1, J2, and so on. Show: ID, persona, goal, modules it touches.

Ask the user to confirm, merge, split or reorder. Save the list as the status table at the top of `pmo/flows.md`.

## Step 3: write each journey

For the next unfinished journey, draft it from the documents. Ask only about what is missing, **at most three questions**, one at a time. Show the draft, apply changes, and save only when the user says it is right.

Template:

```
## J1 <name>
Persona: <role>. Goal: <what they want>.
Starts when: <trigger>. Ends well when: <the result they wanted>.

| Step | Who | What they do | What the product does | Module and rule |
|---|---|---|---|---|
| J1-S1 | ... | ... | ... | M1-R1 |

### Other paths
- J1-S3a <what if> -> <what happens>   (module edge case M1-E1)
### Assumptions
- <anything about the person's behaviour that nobody stated>
### Open questions
```

### Rules for writing journeys

- Number every step (J1-S1). Later steps point at them.
- A step describes what the person does and what the product does in response. Do not name screens, buttons, colours or layout.
- Every step that uses a module names the module and the rule or edge case it relies on, using the IDs from the function design. Do not refer to an ID that does not exist.
- Every journey has the happy path and **at least one other path**: a failure, a refusal or a person who gives up. Use the module edge cases for these.
- Do not invent user behaviour. If you must assume something, list it under Assumptions.
- If the journey shows a gap or a contradiction in the function design (a rule that cannot work, a missing edge case), say so in one sentence and ask whether the function design should change. Do not edit it yourself.
- No technology.

## The file: `pmo/flows.md`

```
# User flows: <short name>
Built from: pmo/brief.md (last changed <date>), pmo/functions.md (last changed <date>)

## Personas
| Persona | Goal | Situation | Assumed? |

## Journeys
| ID | Persona | Goal | Modules | Status |

## Module coverage
| Module | Journeys that use it |

(journeys follow, one section each)
```

Update the coverage table each time you save a journey.

## Check before you call a journey done

- Every step has an ID, and every module, rule and edge case it names exists.
- It has the happy path and at least one other path.
- No screens, controls or technology are named.
- Assumptions about behaviour are listed, not buried in steps.

## Check before you call the whole set done

- Every persona has a journey and every module appears in at least one.
- Every module edge case that a person would notice appears in some journey step, or is marked "not visible to the user".
- Every risk the review raised about users is covered by a journey or an open question.
- All journeys are done, or the table says which are not.

Then run `ceremony check flows` if the `ceremony` command is installed. Do this each time you save a journey, not only at the end. Fix every problem it reports and run it again until it passes. If a problem is about content only the user can decide, ask them. If the command is not installed, skip this step.

If a check fails, fix it or ask the user. Then tell them where the file is: `pmo/flows.md`.
