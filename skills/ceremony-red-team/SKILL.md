---
name: ceremony-red-team
description: Challenge a brief with five critics who review it and then rebut each other, and turn the accepted fixes into changes to the brief. Use after a brief exists, when the user says "red team it", "challenge this brief", "poke holes in it" or "review the brief".
---

# Red Team a brief

Five critics try to find what is wrong with `pmo/brief.md`. They review it, then read each other's points and rebut them. You then combine the result and let the user decide which fixes to accept. The brief changes only for fixes the user accepts.

The critics are described in `personas.md` in this skill's folder. Read it.

## Before you start

1. Read `pmo/brief.md`. If it does not exist, tell the user to write a brief first and stop.
2. Read `.ceremony/decisions.md` if it exists. It lists fixes the user has already rejected, with their reasons. Critics must not raise these again as new.
3. Read any knowledge notes the user keeps, if they exist: `.ceremony/knowledge/` and `~/.ceremony/knowledge/`.
4. If `pmo/red-team.md` exists, ask whether this is a fresh review or a re-check after changes. Do not overwrite it without asking.

## What the critics may see

Give the critics **the brief, the past decisions and the knowledge notes. Nothing else.** Not this conversation, not the interview that produced the brief. They must judge what was written, not what the user meant.

## Round 1: review

Start **five separate subagents at the same time**, one per critic. Give each:

- Their section from `personas.md`.
- The full text of the brief, the past decisions and the knowledge notes.
- These rules:
  - Raise at most **four** concerns, most serious first.
  - For each: what is wrong, **a quote or heading from the brief** that shows it, why it matters, severity (high, medium or low), and **one concrete fix** written as an edit to the brief.
  - If the brief does not say something, say "the brief does not say X". Do not assume an answer.
  - Do not invent facts about the market, the users or the technology.
  - No general advice. A concern that would apply to any brief is not a concern.
  - Say in one line what the brief does well from your point of view.

If subagents are not available, play the critics one after another yourself and tell the user plainly that the review is weaker for it.

## Round 2: rebuttal

Start the five subagents again. Give each critic their own round 1 points and everyone else's. They must:

- For each other critic's concern: **agree**, **disagree** or **partly agree**, with a one-sentence reason.
- For their own concerns: keep, strengthen or **withdraw** any that the others showed to be wrong or trivial.
- Raise a new concern only if another critic's point exposed it. At most one.
- Stay in their role. Do not drift into the other critics' views.

## Combine the result

You write this, using only what the critics said. Add nothing of your own, and keep it traceable by naming who raised each point.

- **Verdict:**
  - **Proceed**: no high-severity concern survives the rebuttal.
  - **Revise**: the problem and users hold up, but the brief has fixable gaps.
  - **Rethink**: the core problem, the users or the value is in real doubt.
- **Risks the critics agree on**: concerns that two or more raised, or that survived the rebuttal. Order by severity.
- **Disagreements**: where critics still disagree after round 2. Show both sides. Do not settle them.
- **Withdrawn**: concerns dropped in round 2, in one line each, so the user can see the review was not just piled up.
- **Proposed fixes**: a numbered list. Each fix is one concrete edit to the brief, says which section it changes, and which critic raised it.

A fix, or part of one, may be about **how to build it** (file types, size limits, rubric detail, technology choices) and not about what to build. Mark such parts "design detail" in the list. The user can accept them into the brief, reject them, or **move them to a later step**.

## Show it to the user, then ask

Show the verdict, the agreed risks, the disagreements and the numbered fixes. Keep it readable: no more than about 12 fixes. Then ask:

"Which fixes should go into the brief? You can accept, reject or change each one. If you reject one, a short reason helps."

Wait for the answer. Do not change the brief before it.

## After the user answers

1. **Accepted fixes.** First save the current brief as `pmo/brief-before-red-team.md`, replacing any earlier copy, so the user can compare. Then edit `pmo/brief.md` for the accepted fixes only. Follow the brief rules: text the user did not say goes under Assumptions, and nothing sits in both a scope list and Assumptions.
2. **Rejected fixes.** Append each to `.ceremony/decisions.md` (create it if needed). If the user gave no reason, write "no reason given". Only rejections go here as rejected. Use exactly this form, newest last:
   ```
   ## <YYYY-MM-DD> Rejected: <the fix, in one line>
   Step: red team. Fix: <n>. Reason: <the user's reason>.
   ```
3. **Moved to a later step.** For anything the user moved to design (or another step), add a row to the **Carry forward** table in `pmo/red-team.md`. Do not drop these. A later step must read this list before it starts. Also append to `.ceremony/decisions.md`, so critics do not raise it as new:
   ```
   ## <YYYY-MM-DD> Moved to <step>: <the item, in one line>
   Step: red team. Fix: <n>. Moved, not rejected.
   ```
4. **Write `pmo/red-team.md`.** Do not include the critics' full transcripts. Use exactly these headings, in this order:
   ```
   # Red Team: <short name>
   Built from: pmo/brief.md (last changed <YYYY-MM-DD>)

   ## Verdict
   ## Agreed risks
   ## Disagreements
   ## Withdrawn
   ## Fixes
   ## Carry forward
   ```
   - The brief date in "Built from" is today's date, after your edits to the brief, so the review is not flagged as out of date by its own fixes.
   - **Verdict** starts with `Proceed`, `Revise` or `Rethink`, then one or two sentences why.
   - **Fixes** is a table with columns `Fix | Section | Raised by | Decision`. Decision is `Accepted`, `Changed`, `Rejected` or `Moved to <step>`.
   - **Carry forward** is a table with columns `Item | From | Picked up by`. From is the fix number and critic. Picked up by is one of `charter`, `function design`, `user flow`, `ui mockup` or `export`.
   - A section with nothing in it says `None`.
5. Tell the user which files changed.

## Check before you say it is done

- Every concern traces to a critic and quotes the brief or says the brief is silent.
- No fix was applied that the user did not accept.
- `pmo/brief.md` still has all its headings, and `pmo/brief-before-red-team.md` holds the version before the changes.
- Rejected fixes are in `.ceremony/decisions.md`, and nothing moved to a later step is filed as rejected.
- Every moved item is in the Carry forward table of `pmo/red-team.md`, with the step that should pick it up.
- `pmo/red-team.md` has every heading above, in order, and every fix in the Fixes table.

Then run `ceremony check red-team` if the `ceremony` command is installed. Fix every problem it reports and run it again until it passes. If a problem is about content only the user can decide, ask them. If the command is not installed, skip this step. Then tell the user which files changed.
