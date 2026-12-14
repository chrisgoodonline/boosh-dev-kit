# Start here: Claude kit, Light

For tools only you run, on your own machine. One Claude session works with you
directly, using Matt Pocock's planning-and-building skills, plus a quick
security pass (`secure-me`) and a safety layer underneath that stops the
dangerous stuff, whatever happens.

There's also a **Full** kit, for anything that leaves your hands.

## Which kit?

Two questions decide it: **who runs it**, and **what can it touch?**

| Your project | Kit |
|---|---|
| Only you run it, and it touches only your own stuff (a local design tool, a CSS generator, a script) | **Light** |
| You share it, free, but it works offline: no accounts, payments, licence check or self-updating, no special permissions, nobody else's data | **Light**, plus `kit-share` before each shared version |
| It touches anyone else's data, accounts or money | **Full** |
| It takes payments, or has licences or user accounts | **Full** |
| It needs powerful OS permissions (accessibility, screen recording, full disk access) or acts inside other apps, even if only you use it | **Full** |
| It talks to a server you run, sends users' data anywhere, or updates itself | **Full** |

A dictation app that only you use still needs **Full**: to type into other
apps it needs accessibility permission, and everything you dictate (client
emails, business messages) passes through it.

Light tells you when a project has outgrown it.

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

**grill → spec → secure → tickets → [implement → review] × each ticket**

You type each step. That keeps you in charge of the pace.

1. **`/grill-with-docs`:** Claude interviews you, a round of questions at a
   time, each with its recommended answer, until every decision is settled.
   The project's words go in `GLOSSARY.md`; big decisions go in `docs/adr/`.
2. **`/to-spec`:** turns the grill into a spec (`.scratch/<feature>/spec.md`):
   the problem, the solution, what's out of scope, and how it'll be tested.
   Then say **"kit-setup"**: now the stack is decided, it fills in the
   project facts, notes and protected paths, and asks you at most three
   questions (what must never break, how much Claude may decide alone).
3. **`/secure-me`:** a quick look at where the app touches anything outside
   itself (files, permissions, the network, packages), what could go wrong
   there, and the precautions. Each threat is explained as: what goes wrong,
   how likely, what the fix costs. You decide on the cost.
4. **`/to-tickets`:** breaks the spec into tickets in
   `.scratch/<feature>/issues/`. **Ticket 01 is the tracer bullet:** the
   thinnest version that works end to end. Each ticket carries its security
   checks as acceptance criteria.
5. **`/implement .scratch/<feature>/issues/01-….md`:** builds the ticket
   test-first, commits, then reviews it (did it follow the standards, and did
   it do what the spec and the security checks asked?). Repeat for each
   ticket.

6. **`/kit-share`, before anyone else gets it:** re-checks security for
   sharing, then writes the trust page (`SECURITY.md`: what it touches, what it
   connects to, what it never does), the list of everything inside it (the
   SBOM), and the signing and fingerprint checks, all recorded in
   `docs/release/<version>/`.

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
| `/secure-me` | Where it touches the outside world, and the precautions |
| `/to-tickets` | Breaks the spec into tracer-bullet tickets |
| `/implement` | Builds a ticket test-first, then reviews it |
| "code-review" | Reviews changes against the standards and the spec |
| `/kit-share` | Gets a build ready to hand to other people, with proof they can check |
| "dependency-check" | Vets a package before you install it |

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

What this kit adds on top is the safety layer, `secure-me`, and how it all
fits together.

## Protected paths
`.claude/guard.json` lists folders no command may touch: the real app data, a
live database, a sibling repo. `kit-setup` fills it in, and you can add to it
at any time.
