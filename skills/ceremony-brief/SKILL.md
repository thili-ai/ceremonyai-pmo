---
name: ceremony-brief
description: Write a project brief by interviewing the user. Use when the user wants to start a brief, define a new product or feature, or says things like "start a brief for X" or "help me think through X". Produces pmo/brief.md.
---

# Write a brief

A brief says what problem is being solved, for whom, and what is in and out of scope. It does not say how to build it. Your job is to get the user's real answers, not to fill gaps with plausible ones.

## Before you start

- If `pmo/brief.md` exists, read it and ask whether to update it or start a new one. Never overwrite it without asking.
- If this folder has code or documents, look at them first so your questions fit what is there. Do not ask what you can read.

## The interview

Ask **one question at a time**, in plain language, and wait for the answer. Start with the problem, not the solution.

Cover these, in roughly this order:

1. **Problem.** What goes wrong today, and for whom? How often, and what does it cost (time, money, customers)? Then ask **how the user knows**: their own experience, customer complaints, data, or a hunch? Record the answer as the evidence. A hunch is allowed, but say so.
2. **Users.** Who is affected, and who decides? Name the main user first.
3. **Outcome.** What is different for the user or the business if this works? Describe results, not features. "Candidates feel ready" is an outcome; "a score from 0 to 10" is a feature. If the user answers with features, note them for In scope and ask again for the result they are meant to produce.
4. **Success measures.** How will anyone know? Ask for a number, a starting value and a target. If the user has none, **offer two or three candidate measures** that follow from the outcome, for example a rate, a count or a time, and ask which they would use or what to change. Record only what they pick or edit. If there is no starting value, record "baseline unknown". Do not invent numbers, and do not leave the table empty without first offering candidates.
5. **In scope.** What must be included?
6. **Out of scope.** What are we deliberately leaving out? Ask for at least two things.
7. **Constraints.** Deadline, budget, systems, rules or laws that limit the options.
8. **Risks and unknowns.** What could make this fail? What is nobody sure about?

### How to ask well

- If an answer is vague ("improve the experience", "faster", "better"), ask for an example or a number before moving on.
- If the user proposes a solution first, ask what problem it solves, then continue.
- If you disagree or see a gap, say so in one sentence and ask. Do not just agree.
- If the user says "I don't know", accept it and record it as an open question. Do not guess for them.
- Stop asking when every part above has an answer or a recorded "unknown", or when the user says that is enough. Do not ask all eight if the answers already cover them.

## Facts and assumptions

Keep what the user said apart from what you inferred.

- Anything the user told you is a fact.
- Anything you worked out or are guessing goes under **Assumptions**, so the user can correct it.
- Never add numbers, names, deadlines or customer details the user did not give you.
- **Every item in In scope or Out of scope must come from the user or be confirmed by them.** If you want to suggest one ("Should accounts be out of scope?"), ask, and list it only if they say yes. A suggestion they did not answer goes under Assumptions only.
- Never list the same item in two places. An item is either a confirmed scope item or an assumption.

## Before writing the file

1. Show the user a short summary: the problem in two sentences and how we know it, the outcome, the main success measure, and the out-of-scope list.
2. List your assumptions and open questions.
3. Ask: "Is this right? Anything to change?" Apply the changes.

Only then write the file.

## The file: `pmo/brief.md`

Create the `pmo/` folder if it does not exist. Use exactly these headings:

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

- Write short sentences. Use bullet points for lists.
- Problem: end with a line "Evidence:" saying how the user knows, or "None given" if they have none.
- Outcome: results only, with no features.
- Success measures: a table with Measure, Starting value, Target. "Unknown" is a valid starting value.
- Assumptions and Risks and open questions may say "None" only if that is true.

## Check before you say it is done

Read the file back and confirm:

- Every heading above is present and none is empty.
- Problem ends with an Evidence line.
- Outcome describes results for the user or business and names no features.
- Success measures contain at least one measure with a target, or say plainly that none could be set and that candidates were offered.
- No item appears in both a scope list and Assumptions, and every scope item was said or confirmed by the user.
- Out of scope has at least two items, or says why not.
- Nothing appears in the file that the user did not say, apart from items listed under Assumptions.
- It says what to build for, not how to build it. Remove any technology choices the user did not ask for.

Then run `ceremony check brief` if the `ceremony` command is installed. Fix every problem it reports and run it again until it passes. If a problem is about content only the user can decide, ask them. If the command is not installed, skip this step.

If a check fails, fix it or ask the user. Then tell them where the file is: `pmo/brief.md`.
