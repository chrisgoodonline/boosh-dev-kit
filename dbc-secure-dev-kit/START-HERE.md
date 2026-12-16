# Start here: DBC Secure Dev Kit

By the Digital Builders Community. One Claude session works with you
directly, using Matt Pocock's planning-and-building skills, plus an
architecture map, a threat model (with an extra lens for any AI part), a
security agent on risky changes, and a release gate with an outside review.
A safety layer underneath stops the dangerous stuff, whatever happens.

## It scales to your project

There's one process, for everything from a script only you run to an app
that handles other people's data, money or accounts:
- **a small tool** gets a short map and a short threat model, and you'll
  probably never need the release step;
- **anything you hand to other people** gets `kit-release` before each
  version: the security check, the trust page, the parts list and the
  signing checks;
- **anything with an AI model in it** (a chatbot, speech-to-text, an
  assistant that reads your files) gets PHANTOM-B, eight extra questions
  about what can go wrong with the AI part.

Small jobs (styling, copy, a small bug) skip all of it: just ask.

This kit helps you **think** about security while you build. It isn't a
security guarantee: see the README.

Every step, in detail (what it's for, when to skip it, what to check): `GUIDE.md`.

**You need:** VS Code, Claude Code (`claude`), Node.js 18+ (npm 11.10+), Git.

## New project
1. Unzip the kit. Rename the folder to your project's name and move it to
   where you keep projects.
2. Open it in VS Code with **File → Open Folder**. Trust the folder when asked.
3. Open the terminal with **Terminal → New Terminal**, and run `git init`,
   then `claude`.
4. Type **`/grill-with-docs`** and describe your idea in a sentence or two.
   Then follow the flow below. There's no form to fill in first: the grill
   does that job.

## Existing project
Copy these into the project's root:
- the `.claude` folder (if the project already has one, merge them: ask
  Claude to do it);
- the `docs/agents` folder;
- `.npmrc` (or add its three lines to yours).

Then add these near the top of your `CLAUDE.md` (copy them from this kit's
`CLAUDE.md`): the line `@.claude/kit/WORKING.md` and the "Agent skills"
section.

Run `claude`, and say: **"Set up this project with kit-setup."**

Finder hides dot-folders: press **Cmd+Shift+.** to show them.

## The flow

**grill → spec → setup → map → secure → tickets → [implement → review] × each ticket → security check → ship**

1. **`/grill-with-docs`:** Claude interviews you, a round of questions at a
   time, each with its recommended answer, until every decision is settled.
   The project's words go in `GLOSSARY.md`; big decisions go in `docs/adr/`.
2. **`/to-spec`:** turns the grill into a spec (`.scratch/<feature>/spec.md`):
   the problem, the solution, what's out of scope, and how it'll be tested.
   Then say **"kit-setup"**: now the stack is decided, it fills in the
   project facts, notes and protected paths, and asks you at most three
   questions (what must never break, how much Claude may decide alone).
3. **`/map-it`:** the app's sitemap, in `docs/architecture.md`. Its modules
   and what each one does, how data flows between them, the one place each
   piece of data lives, and the build order. Open `docs/architecture.html` in
   your browser to see it drawn.
4. **`/secure-me`:** the security layer on top of the map, in
   `docs/threat-model.md`. Where the app touches anything outside itself, what
   could go wrong there, and the precautions. Each threat is explained as:
   what goes wrong, how likely, what the fix costs. You decide on the cost;
   Claude is responsible for the fix being right. If the app has an AI part,
   each one also gets PHANTOM-B's eight questions. It shows as the Security
   tab in the same browser page.
5. **`/to-tickets`:** breaks the spec into tickets in
   `.scratch/<feature>/issues/`, following the map's build order. **Ticket 01
   is the tracer bullet:** the thinnest version that works end to end. Each
   ticket carries its security checks as acceptance criteria.
6. **`/implement .scratch/<feature>/issues/01-….md`:** builds the ticket
   test-first, commits, then reviews it against the standards, the spec, the
   map and the security checks. A risky ticket also gets the security agent.
   Repeat for each ticket.
7. **Security check, then ship (`kit-release`), when you hand it to anyone:** the security agent goes
   through the release gate. Anything rated High gets an outside review (such
   as Codex): Claude gives you the full prompt to paste. It then runs
   `kit-share`: the trust page (`SECURITY.md`), the list of everything inside
   the app (the SBOM), and the signing and fingerprint checks, all recorded in
   `docs/release/<version>/`.

`map-it` and `secure-me` run again only when a ticket adds a new part or
something new from outside the app: a cloud API, a new permission, payments,
a licence check.

Every step leaves a file, committed before the code it describes. That's your
record of how the thing was planned.

Small jobs skip all this: just ask.

## Skills you can use by name
| Say | What happens |
|---|---|
| "kit-setup" | Fills in the project's facts and rules (once: after `/to-spec` for a new project, first for an existing one) |
| `/grill-with-docs` | The grill, writing the glossary and decision records |
| `/grill-me` | Just the grill, with no files written |
| `/to-spec` | Turns the conversation into a spec |
| `/map-it` | The architecture map and its browser view |
| `/secure-me` | The threat model, layered on the map |
| `/to-tickets` | Breaks the spec into tracer-bullet tickets |
| `/implement` | Builds a ticket test-first, then reviews it |
| "code-review" | Reviews changes against the standards and the spec |
| "kit-security" | The security agent checks a risky change, or a release |
| "dependency-check" | Vets a package before you install it |
| "kit-release" | Gets a release ready, then gives you the ship steps one at a time |
| "kit-share" | The trust page, SBOM and signing checks (kit-release runs it for you) |

## Prompts
Every prompt tells you what it does and why:
`READ-ONLY: … → Yes (…)`, `TEST:`, `CHANGES YOUR PROJECT:`, `OTHER:`.

- Reading and searching use Claude's built-in tools, which never prompt.
- Typing "approved" in the chat changes nothing: only a prompt or a settings
  rule can.
- Never choose "don't ask again", and never switch on auto mode.

## What Claude never does
- Push, tag, publish or deploy.
- Install packages.
- Connect to servers.
- Read your passwords, keys or `.env` files.

You do those, one command at a time.

The guard (`.claude/hooks/team-guard.js`) blocks them anyway. To check it
works, run `node .claude/hooks/team-guard-test.js`: it should end with
`182 passed, 0 failed`.

## Packages
- **Every package is vetted first** with the `dependency-check` skill: its
  age, every newer release's notes, advisories and install scripts. You get
  one verdict: install, wait until a date, or don't use it.
- **`.npmrc` enforces the worst cases** even for your own installs: a 7-day
  minimum age, no install scripts, exact versions.
- **You can override it for your own installs.** Claude never suggests doing
  so.

## Matt Pocock's skills
The planning and building chain (`grilling`, `grill-me`, `grill-with-docs`,
`domain-modeling`, `to-spec`, `to-tickets`, `implement`, `tdd`,
`code-review`, `codebase-design`) is Matt Pocock's
(github.com/mattpocock/skills, MIT licence), included as unedited, pinned
copies. That way the kit works the moment you unzip it, and an upstream change
can't alter your project without you knowing. They're set up to keep tickets
as local files in `.scratch/`, so there's no GitHub needed. Newer versions may
exist: if you update one, read the new `SKILL.md` first. Details and the
licence are in `.claude/kit/third-party/mattpocock-skills.md`.

What this kit adds on top: `kit-setup`, the architecture map (`map-it`), the
threat model (`secure-me`, with PHANTOM-B for AI parts), the security agent
(`kit-security`), the release steps (`kit-release`, `kit-share`),
`dependency-check`, the safety layer, and how it all fits together.

## Protected paths
`.claude/guard.json` lists folders no command may touch: the real app data, a
live database, a sibling repo. `kit-setup` fills it in, and you can add to it
at any time.

## Make it yours

The kit is open source (MIT), so change whatever suits how you work. It's
built to be changed: the skills each do one job, and **one file wires them
together**.

**Where the flow lives.** `.claude/kit/WORKING.md` sets the order of the
steps, the "after this, do that" table, which skill runs when, and what
counts as a risky job. Change the flow there, not inside the skills. The
same flow is described for people in this file, `GUIDE.md` and
`.claude/kit/KIT_VERSION`: update those too, so they don't contradict it.

**Swapping or dropping a stage.** Change its row in both tables in
`WORKING.md`. Then check that what it hands to the next step still arrives:
- the threat model's **Review checklist**, tagged by slice, is what puts
  security checks on each ticket and in each review. Any replacement for
  `secure-me` needs to produce one, or the build stops checking security;
- the map's module rules ("Must never", where each piece of data lives) are
  what the reviews check the code against;
- the browser view (`render-map.js`) reads `docs/architecture.md` and
  `docs/threat-model.md`. Keep those names and the `## Main flow` heading,
  or change the script.

**Updating Matt Pocock's skills.** Replace a skill's whole folder with a
newer copy from github.com/mattpocock/skills, read its new `SKILL.md` for
changes to how it works, and record the date in
`.claude/kit/third-party/mattpocock-skills.md`. The kit never edits his
files: everything it needs from them is said in `WORKING.md`, so an update
doesn't undo the kit's changes. If his new version renames a skill or
changes what it writes, update `WORKING.md` to match.

**Adding your own skill.** Put it in `.claude/skills/<name>/SKILL.md`, then
give it a row in `WORKING.md` saying when it runs, and in the next-step
table if it's part of the flow.

**Think twice before loosening the safety net.** The guard hook
(`.claude/hooks/team-guard.js`), the deny rules in `.claude/settings.json`
and `.npmrc`'s package rules are what stop a mistake doing real damage. Loosen
one only on purpose, for a reason you've written down. After changing the
hook, run `node .claude/hooks/team-guard-test.js`.

**The licence.** The kit is MIT: its licence is in `.claude/kit/LICENSE`
(kept there so it never overwrites your own project's `LICENSE`). Keep that
notice in anything you share that includes the kit. Matt Pocock's skills are MIT too: keep his licence in
`.claude/kit/third-party/` and his credit. PHANTOM-B is Adam Shostack's;
keep the credit in `secure-me`.
