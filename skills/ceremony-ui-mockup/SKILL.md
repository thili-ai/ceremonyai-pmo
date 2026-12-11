---
name: ceremony-ui-mockup
description: Design UI mockup screens as HTML files that open in a browser, one screen at a time, from the user flows. Use after pmo/flows.md exists, when the user says "ui mockup", "mockups", "design the screens" or "show me what it looks like". Produces pmo/mockups/*.html and pmo/mockups.md.
---

# UI mockups

A mockup shows **what a person sees and does** at each step of their journey. It is a static HTML page for discussion, not working software. It is built from the user flows, so every screen can be traced to journey steps, and every journey step that needs the person to see or do something is covered.

Work **one screen at a time**.

## Before you start

1. Read `pmo/flows.md` and `pmo/functions.md`. If either is missing, tell the user which step to do first and stop. Read `pmo/brief.md` too.
2. Read `.ceremony/decisions.md`, `pmo/red-team.md` and any knowledge notes if they exist.
3. If `pmo/mockups.md` exists, show its status and **continue with the first unfinished screen**. Ask before changing a finished one.
4. Note the dates the earlier documents last changed. You will record them.

## Step 1: set the look, briefly

Ask once, in at most two questions: which device matters most (desktop, phone or both), and whether there is an existing look to follow (colours, fonts, a style guide). If there is none, use a plain, neutral style. The point is structure and wording, not branding.

## Step 2: agree the screen list

Go through the journeys step by step and decide which steps need a screen.

- Show a table: ID (S1, S2, ...), screen name, purpose, journey steps it serves, modules it shows.
- **Every journey step where a person sees or does something maps to a screen**, or is marked "no screen" with a reason (for example, the product works alone).
- Failure and other paths do not need their own screens. They become **states** of a screen: empty, loading, error, incomplete, success. List the states for each screen.
- Do not add a screen for anything that is out of scope in the brief.

Ask the user to confirm, merge, split or reorder. Save the list as the status table at the top of `pmo/mockups.md`.

## Step 3: build each screen

For the next unfinished screen, ask only what is missing, **at most three questions**, one at a time. Then write `pmo/mockups/<ID>-<name>.html`, with the name in lower case and hyphens (for example `S2-upload-cv.html`), and tell the user the path so they can open it. Ask "Is this right?" and apply changes before moving on.

### Rules for the HTML

- One **self-contained** file: inline CSS, no external fonts, images, scripts or links. It must open offline.
- Show every state of the screen, one after another, each under a heading that starts `State:`, for example "State: file too large". Use the same state names as the States column in `pmo/mockups.md`.
- Use real wording. Where a rule requires a message or a limit, use the rule's meaning. **Where the wording or a number is not decided, show a visible placeholder** such as `[size limit: not set]` and list it as an open question. Do not invent numbers, prices, statistics, testimonials or names.
- Show only what the function design supports. If the user asks for something that is not in the modules, say so in one sentence and ask whether the function design (or brief) should change. Do not add it silently.
- Put a small banner at the top: "Mockup for discussion. Not working software."
- Basic care: sensible headings, labelled form fields, readable contrast, and a viewport tag so it works on a phone.
- At the bottom, a short **"Traces to"** list: the journey steps (J1-S2) the screen serves and the rules or edge cases (M2-R1, M2-E1) it shows. Do not use IDs that do not exist.
- No technology talk on the page (no database, API or framework words).

## The file: `pmo/mockups.md`

```
# UI mockups: <short name>
Built from: pmo/brief.md (last changed <date>), pmo/flows.md (last changed <date>), pmo/functions.md (last changed <date>)

## Look
Device: ... Style: ...

## Screens
| ID | Screen | File | States | Serves steps | Status |

## Step coverage
| Journey step | Screen or "no screen" (reason) |

## Open questions
| Question | Screen | Owner | Needed by |
```

Update both tables each time you save a screen.

## Check before you call a screen done

- The HTML file is self-contained: no `http`, no `src=` or `href=` pointing outside the file, no scripts from elsewhere.
- Every state listed for the screen is shown.
- Every placeholder is also an open question.
- "Traces to" names only IDs that exist.
- If you can run commands, check the file has no unclosed tags.

## Check before you call the whole set done

- Every journey step that needs a person to see or do something maps to a screen, or says why not.
- Every screen serves at least one journey step.
- Every failure or other path a person would notice appears as a state somewhere.
- No screen shows anything outside the brief's In scope.
- All screens are done, or the table says which are not.

Then run `ceremony check mockups` if the `ceremony` command is installed. Do this each time you save a screen, not only at the end. Fix every problem it reports and run it again until it passes. If a problem is about content only the user can decide, ask them. If the command is not installed, skip this step.

If a check fails, fix it or ask the user. Then tell them where the files are: `pmo/mockups/` and `pmo/mockups.md`.
