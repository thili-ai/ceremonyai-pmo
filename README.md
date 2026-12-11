<div align="center">

<img src="docs/images/thili-ai-mark.png" alt="Thili.AI" width="96">

# CeremonyAI PMO

**Your PMO office inside your coding agent.**

Take an idea to a reviewed brief, charter, function design, user flows and UI mockups,<br>
then hand it to your coding agent to build.

[![npm](https://img.shields.io/npm/v/ceremonyai-pmo?color=f5b800)](https://www.npmjs.com/package/ceremonyai-pmo)
[![License: Apache 2.0](https://img.shields.io/badge/license-Apache%202.0-ff6b35)](LICENSE)
[![Node](https://img.shields.io/badge/node-%E2%89%A520-555)](https://nodejs.org)

[Quick start](#quick-start) · [The steps](#the-steps) · [How it works](#how-it-works) · [FAQ](#faq) · [Formats](docs/FORMATS.md)

</div>

---

## Why

- **Coding agents build fast, and they build what you asked for.** When the plan is vague, they build the wrong thing quickly.
- **CeremonyAI PMO gives you a reviewed plan first.** Your agent interviews you, five critics challenge the brief, and each later step builds on the one before. CeremonyAI PMO defines **what** to build; your coding agent decides **how**.
- **Everything stays yours.** Plain Markdown in your project folder, on your machine, with your own agent and model. No account, no server.

```
Brief → Red Team → Charter → Function design → User flows → UI mockups → Hand-off
```

## Quick start

You need Node.js 20 or newer and a coding agent that reads skills: [Claude Code](https://claude.com/claude-code) (tested), or another such as [pi](https://github.com/earendil-works/pi) with a strong hosted model. See [Which agents and models](#which-agents-and-models).

```sh
npm install -g ceremonyai-pmo
ceremony setup          # once: installs the skills for your agents
```

Then, for each idea, make a folder and start:

```sh
mkdir book-club && cd book-club
ceremony init           # shows what it will create and asks first
claude                  # or start your own agent, such as pi
```

Ask: **"Start a brief for a book club scheduler."**

![Claude Code loads the ceremony-brief skill and asks the first interview question](docs/images/briefstart.png)

Your agent interviews you one question at a time and writes `pmo/brief.md`. When the brief is done, ask it to **"red team it"**, then **"write the charter"**, and so on through the steps below. In a new conversation, ask **"Where were we?"**

You can also run `ceremony init` in an existing project to plan a new feature there.

## The steps

| Step | Ask your agent | It writes | What it covers |
|---|---|---|---|
| Brief | "Start a brief for …" | `pmo/brief.md` | The problem, the users, what is in and out of scope |
| Red Team | "Red team it" | `pmo/red-team.md` | Five critics challenge the brief, then rebut each other |
| Charter | "Write the charter" | `pmo/charter.md` | Objectives, scope, decisions, risks, success measures |
| Function design | "Design the modules" | `pmo/functions.md` | Modules, rules, edge cases, acceptance criteria |
| User flows | "Map the user journeys" | `pmo/flows.md` | Personas and their journeys, step by step |
| UI mockups | "Design the screens" | `pmo/mockups/*.html` | Screens you open in a browser |
| Hand-off | "Export it" | `pmo/handoff/HANDOFF.md` | One pack your coding agent can build from |

Each step builds on the ones before it. Every document is plain Markdown that you can read, edit and commit.

<details>
<summary><b>See a Red Team verdict</b></summary>

![The Red Team verdict: the risks the five critics agree on, the disagreements still open, and the fixes proposed for the brief](docs/images/redteamverdict.png)

*A Red Team verdict: what the critics agree on, where they still disagree, and the fixes they propose. You accept, reject or change each fix.*

</details>

## How it works

CeremonyAI PMO has two parts:

- **Skills:** one for each step. A skill tells your agent how to interview you and how to write the document. `ceremony setup` installs them in `~/.claude/skills/` and `~/.agents/skills/`.
- **The `ceremony` command:** it checks each document's structure and tells you where the project stands. It does not call a model. Your agent does all the writing.

### Checks

Every document follows a fixed format: set headings, tables and IDs that link one document to the next. After writing a document, your agent runs `ceremony check`, fixes what it reports and runs it again until it passes.

```
$ ceremony check brief
pmo/brief.md:1  Missing heading "## Users"
pmo/brief.md:7  Heading "## Who" comes before the required headings end. Move it after "## Risks and open questions"
brief: 2 problems
```

The checks cover structure only. Whether the content is right is up to you and the interview. The formats are described in [docs/FORMATS.md](docs/FORMATS.md).

### Status

`ceremony status` shows what is done, what was edited since its last check, and what may be out of date because something it was built from has changed:

```
$ ceremony status
CeremonyAI PMO  ~/book-club

  brief      pmo/brief.md            changed since last check: run ceremony check brief
  red-team   pmo/red-team.md         checked 2026-12-11
                                     possibly out of date: pmo/brief.md changed 2026-12-03, this was built from 2026-12-01
  charter    pmo/charter.md          checked 2026-12-11
                                     possibly out of date: pmo/brief.md changed 2026-12-03, this was built from 2026-12-01
  functions  pmo/functions.md        checked 2026-12-11
                                     possibly out of date: pmo/brief.md changed 2026-12-03, this was built from 2026-12-01
  flows      -                       not started
  mockups    -                       not started
  handoff    -                       not started

Next: run ceremony check brief
```

## FAQ

**Does `ceremony` call a model?**
No. Your coding agent does all the writing, with the model you already use. The `ceremony` command only checks documents and reports status.

**Where does my data go?**
Nowhere new. Your documents stay in your project folder. Your model provider receives what your agent sends it, as with any other work in your agent.

**Can I edit the documents by hand?**
Yes. They are plain Markdown. `ceremony status` notices the edit, and `ceremony check` tells you if the structure needs fixing.

**What if the brief changes after later steps are written?**
`ceremony status` marks the later documents as possibly out of date, so you can ask your agent to update them.

**Can I use it in an existing project?**
Yes. Run `ceremony init` in the project folder and plan the new feature there. It only adds `pmo/`, `.ceremony/` and a short section in `CLAUDE.md` and `AGENTS.md`, and asks first.

**Which agents does it work with?**
See [Which agents and models](#which-agents-and-models).

## Which agents and models

- **Claude Code:** tested.
- **Other agents that read skills from `~/.agents/skills/`**, such as [pi](https://github.com/earendil-works/pi): these should work with a strong hosted model. The Red Team step works best in agents that can run each critic separately.
- **Small local models:** not supported yet. In our tests they loaded the skills but skipped the interview and made up the content.

## Reference

### Commands

| Command | What it does |
|---|---|
| `ceremony setup` | Installs or updates the skills. Run it once, and again after upgrading. It asks before replacing a skill you have edited and keeps a copy |
| `ceremony init` | Prepares the current folder: creates `pmo/` and `.ceremony/`, and adds a short section to `CLAUDE.md` and `AGENTS.md`. It asks first |
| `ceremony status` | What is done, missing, changed or out of date, and what to do next |
| `ceremony check [step]` | Checks one document, or every document if no step is given |

Run `ceremony --help` for the options.

### Where your files go

| Folder | Holds |
|---|---|
| `pmo/` | Your documents, to read, share and commit |
| `.ceremony/` | The tool's records: the last check of each document and the decisions made along the way |
| `~/.ceremony/` | Which skill version you have installed, and copies of skills it replaced |

Nothing is sent anywhere by `ceremony`. Your model provider receives what your agent sends it.

## Not in version 0.1

- A web interface, team sharing or accounts
- Architecture design, sprint planning or code generation
- Approval workflows and audit trails
- Connectors of its own. Tools such as GitHub or Atlassian work through your agent's own MCP support

## License

[Apache License 2.0](LICENSE). Copyright 2026 Thili Dot AI Private Limited.

The license does not grant rights to the CeremonyAI or Thili.AI names or logos.

<div align="center">
<br>
Made by <a href="https://thili.ai">Thili.AI</a>
</div>
