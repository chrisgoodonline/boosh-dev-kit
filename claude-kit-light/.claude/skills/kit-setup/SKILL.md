---
name: kit-setup
description: "Set up the kit's project files: the project facts in CLAUDE.md, docs/notes.md, protected paths and allow rules. New project: run after /to-spec, once the stack is decided. Existing project: run first, as it reads the code."
---

# Set up the project

Keep this to one short session. Don't build anything.

## 1. Read (with Read, Grep and Glob only)
- **New project:** the spec (`.scratch/<feature>/spec.md`), `GLOSSARY.md`
  and `docs/adr/`. The grill and the spec have already decided the stack,
  who it's for and what's out of scope: don't re-ask any of it.
- **Existing project:** `README`, `package.json` (scripts, engines), the
  folder structure, the test setup, CI files, `.gitignore`, and any existing
  `CLAUDE.md` or `AGENTS.md`.
- Note where secrets would live (a `.env` file, a real app profile), but
  **never** open them.
- Check `npm --version`. `.npmrc`'s 7-day rule needs 11.10 or newer.

## 2. Ask
Use AskUserQuestion, with **at most three** questions, only about what the
spec and the repo can't answer. Put your recommended option first. These
are standing rules the grill doesn't usually cover:
- what must never break or leak;
- how much you may decide on your own (for example: small changes inside
  the agreed spec, yes; the spec, packages or anything outside the project
  folder, ask first);
- how it ships, and who ships it, if the spec doesn't say.

## 3. Write
- **`CLAUDE.md`:**
  - If it exists, add the line `@.claude/kit/WORKING.md` near the top, the
    "Agent skills" section from the kit's `CLAUDE.md` (issue tracker: local
    markdown in `.scratch/`; domain docs: single context), and a short
    "Project facts" section: the stack and the run, test and build
    commands; the platforms; how it ships; where the real data lives.
  - Never rewrite the user's existing rules.
  - If there is no `CLAUDE.md`, create one with that line, the "Agent
    skills" section and those facts.
- **`docs/agents/`:** make sure `issue-tracker.md` and `domain.md` are there
  (they come with the kit).
- **`docs/notes.md`:** the goal, the decisions from the answers, a "Later"
  section, and "How the user likes it". Under 60 lines to start with.
- **`.claude/guard.json`:** the real app profile or data folder, live
  databases, token files, and any sibling repo that must not be touched. Add
  only; never remove.
- **`.claude/settings.json`:** allow rules for this project's real test,
  typecheck and lint commands, written exactly. Never use a wildcard that
  could take a config flag.
- **`.claude/settings.local.json`** (make sure `.gitignore` lists it): any
  folder outside the project the user reads often, in
  `additionalDirectories`. Never commit a path that's only on this Mac.
- **`.gitignore`:** covers `.env*` (except `.env.example`), build output,
  installers and `.claude/settings.local.json`.
- **Security:**
  - **Existing project:** run `secure-me` on the app as it stands, to write
    `docs/threat-model.md`. Copy its protected paths into
    `.claude/guard.json`.
  - **New project:** don't. `secure-me` runs next.
  - **Either way:** if the brief or the answers show it's not a Light project
    (see "Move to Full" in `WORKING.md`), say so now and recommend the Full
    kit.

## 4. Finish
List the files by name, with a suggested commit message. The user commits.

Then say what's next: for a new project, **`/secure-me`** (then
`/to-tickets`, `/implement`); for an existing one, just ask for the next job.
