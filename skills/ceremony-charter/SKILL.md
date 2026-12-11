---
name: ceremony-charter
description: Write a kickoff charter from a reviewed brief. Use after a brief exists (ideally red-teamed), when the user says "write the charter", "kickoff charter", "project charter" or "turn the brief into a plan to start". Produces pmo/charter.md.
---

# Write a kickoff charter

The brief says what problem is being solved. The charter turns it into a commitment: who owns it, who decides, what is promised, what stops it, and what is still undecided. It does not add features and does not say how to build anything.

Most of the charter comes from earlier documents. Your questions are only for what they leave open.

## Before you start

1. Read `pmo/brief.md`. If it does not exist, tell the user to write a brief first and stop.
2. Read `pmo/red-team.md` if it exists: the agreed risks, the disagreements, and the **Carry forward** table. If it does not exist, say the brief has not been red-teamed and ask whether to go on anyway.
3. Read `.ceremony/decisions.md` and any knowledge notes (`.ceremony/knowledge/`, `~/.ceremony/knowledge/`) if they exist.
4. If `pmo/charter.md` exists, ask whether to update it or start again. Never overwrite it without asking.
5. Note the date the brief was last changed. You will record it in the charter.

## Find the gaps

Compare what a charter needs with what the brief and review already say. A charter needs:

- An **owner** and decision-maker, and who pays or sponsors.
- Who is on the team, or who will be.
- **Milestones and dates**, and a budget if there is one.
- **Go and stop rules**: what happens if a success measure is not met.
- An owner and a date for each open decision that blocks building.

List what is missing. Do not guess any of it.

## Ask only about the gaps

Ask **one question at a time**, most important first, in plain language. At most six questions. Typical order:

1. Who owns this and makes the final call? Who pays or sponsors it?
2. What happens if the key success measure is not met: stop, change, or go on?
3. When must the first version exist, and is there a budget?
4. Who else is involved, and in what role?
5. Which open decisions must be settled before building starts, who settles each, and by when?

Rules:

- If the user says "not decided" or "later", accept it. Record it as an open decision. Do not fill it in.
- If an answer contradicts the brief, say so in one sentence and ask whether the **brief** should change. Do not edit the brief yourself.
- Never invent names, dates, amounts or owners.

## Before writing the file

Show a short summary: the purpose in two sentences, the objectives, the owner and gates, and the list of open decisions. Ask: "Is this right? Anything to change?" Apply the changes, then write the file.

## The file: `pmo/charter.md`

Use exactly these headings:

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

- **Purpose:** two or three sentences from the brief's Problem and Outcome.
- **Objectives:** a numbered list. Each ties to a success measure in the brief and keeps its starting value and target. A measure with no target stays "not set".
- **Scope:** In scope and Out of scope, copied from the brief in the same words.
- **People and decisions:** owner, sponsor or payer, team, and who decides scope changes and go or stop. "Not named" is allowed.
- **Milestones and gates:** dates and gates the user gave. For each gate, what happens if it fails. "Not decided" is allowed.
- **Risks:** a table with Risk, Raised by, Response, Owner. Take risks from the brief and the review's agreed risks. A Response must come from the user or an accepted fix, otherwise write "Not decided".
- **Assumptions:** carried from the brief, with any new ones you made.
- **Open decisions:** a table with Decision, Owner, Needed by. Include everything marked unknown that blocks building.
- **Handed to later steps:** the Carry forward items from the review, each with the step that picks it up.

Short sentences. No scoring of risks, and no numbers the user did not give.

## Check before you say it is done

- Every in-scope and out-of-scope item from the brief appears in the charter, in the same words.
- Every success measure in the brief appears as part of an objective, with the same target.
- Every agreed risk from the review appears under Risks or Open decisions.
- Every Carry forward item appears under Handed to later steps.
- Nothing in the charter is new except what the user told you in this conversation, and those items say so.
- No technology, design or feature has been added.

Then run `ceremony check charter` if the `ceremony` command is installed. Fix every problem it reports and run it again until it passes. If a problem is about content only the user can decide, ask them. If the command is not installed, skip this step.

If a check fails, fix it or ask the user. Then tell them where the file is: `pmo/charter.md`.
