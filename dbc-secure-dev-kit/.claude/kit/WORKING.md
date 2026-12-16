# How we work (DBC Secure Dev Kit)

This file is imported into `CLAUDE.md`. It applies to every session in this
project.

**One process for every project, from a tool only the user runs to an app
that handles other people's data, money or accounts.** It scales to the
project: a small app gets a short map and threat model, and the release
steps only matter when the user hands the app to someone.

## The flow

**grill → spec → setup → map → secure → tickets → [implement → review] × each ticket → security check → ship**

| Step | Who starts it | Writes |
|---|---|---|
| Grill | the user: `/grill-with-docs` | `GLOSSARY.md`, `docs/adr/` |
| Spec | the user: `/to-spec` | `.scratch/<feature>/spec.md` |
| Setup | `kit-setup` (once per project) | `CLAUDE.md` project facts, `docs/notes.md`, `.claude/guard.json` |
| Map | `/map-it` | `docs/architecture.md`, `docs/architecture.html` |
| Secure | `/secure-me` (builds on the map; PHANTOM-B for any AI part) | `docs/threat-model.md` |
| Tickets | the user: `/to-tickets` | `.scratch/<feature>/issues/NN-*.md`, ticket 01 the tracer bullet |
| Implement | the user: `/implement <ticket>` | code and tests; runs `tdd`, then `code-review` (plus `kit-security` for risky tickets) |
| Security check | `kit-security` on the release | a verdict; High items go to an outside review (Codex) |
| Ship | `kit-release`; the user runs the ship steps | |

Matt Pocock's skills are user-invoked by design, so the user stays in charge
of the pace. Small and clear jobs skip straight to building.

## One session does the work

You are the one agent working with the user. You plan, build, test and report
yourself. There is no standing team. The `security` agent in
`.claude/agents/` runs **only** through `kit-security`.

| Skill | Use it when |
|---|---|
| `kit-setup` | New project: after `/to-spec`, once the stack is decided. Existing project: first. Or when `docs/notes.md` is missing |
| `map-it` | After the spec; or when a ticket adds a module, moves data to a new home, or adds an outside touchpoint |
| `secure-me` | After `map-it`; or when a ticket adds an outside touchpoint not in `docs/threat-model.md` |
| `kit-security` | Checking the diff of a **risky** ticket, or a release |
| `dependency-check` | Any package is added, upgraded or removed |
| `kit-release` | Getting any version ready to hand to anyone, free or paid. It runs `kit-security`, then `kit-share` |
| `kit-share` | Only through `kit-release`: the trust page, the SBOM and the signing checks |
| Matt Pocock's skills | The flow above. Also `/grill-me` (a grill that writes no files) and `tdd`, `code-review`, `codebase-design` on their own when they fit |

## Size the job, out loud, before starting

- **Small:** UI, styling, copy, docs, test data, a contained bug. Do it, run
  the related tests, show the user, commit.
- **Normal:** changes behaviour, but none of the risky things below. A short
  plan in chat if it helps, build it, run `code-review` once, commit.
- **Risky:**
  - writing, moving or deleting user files;
  - paths built from input;
  - starting or stopping processes;
  - secrets, auth or licences;
  - packages;
  - OS permissions, or acting inside other apps;
  - CI, release, signing or updates;
  - calling an AI model, or acting on its output;
  - anything that leaves the machine.

  Plan it. If it adds a module or an outside touchpoint, update the map
  (`map-it`) and run `secure-me` before building. Build, then `code-review`
  and `kit-security` on the diff, then commit.

If a job grows past its size, stop and tell the user. Don't quietly grow it.

## Matt Pocock's skills, in this kit

His files are unedited copies (see `.claude/kit/third-party/`). How they fit
here:

- **User-only skills:** `grill-me`, `grill-with-docs`, `to-spec`,
  `to-tickets` and `implement` are marked so only the user can start them.
  They won't appear in your skill list, and that's intended. If the user asks
  you to run one, tell them the exact thing to type. The one exception is the
  grill: run `grilling` and `domain-modeling` yourself, because that is what
  `/grill-with-docs` does (see "Starting a new project").
- **Issue tracker:** local markdown in `.scratch/`, as `CLAUDE.md` and
  `docs/agents/issue-tracker.md` say. No GitHub needed. `.scratch/` is
  committed: it's the record of what was planned.
- **Grilling:** look facts up yourself with Read, Grep and Glob. Start a
  sub-agent only for a search too broad for a few reads.
- **`to-tickets`:** follow the map's build order. Ticket 01 is always the
  tracer bullet: the thinnest path through every layer. Add each ticket's
  Review checklist items from `docs/threat-model.md` as acceptance criteria on
  that ticket, PHANTOM-B items included, and mark a ticket **risky** if it
  touches a trust boundary or an AI part.
- **`code-review`:** treat the ticket's threat-model checklist items, and the
  map's module rules ("Must never", and where each piece of data lives), as
  part of the spec, so the Spec reviewer checks them.
- **`implement`** commits, then reviews. The user approves each commit when
  asked. When it calls `code-review`, the fixed point is the commit
  before the ticket started: say which one. For a risky ticket, run `kit-security` on the diff after
  `code-review`.
- **`codebase-design`'s "Design it twice"** starts 3+ sub-agents. Use it only
  when the user asks.

## Starting a new project

At the start of a session, if there's no spec in `.scratch/` and no
`docs/notes.md`, this is a new project. Greet the user and, in three or four
short lines, say how the flow works and that you'll tell them the next step
each time. Then ask what they want to build.

When they describe it, or ask you to start, run the grill yourself: call the
`grilling` skill and the `domain-modeling` skill together. That is exactly
what `/grill-with-docs` does, so the user doesn't have to type it. (They can
still type `/grill-with-docs <idea>` themselves.)

## After every step: say what's next

The user follows the flow step by step. When any step in it finishes, Matt
Pocock's included, end with one line naming the next step and the exact
thing to type:
`Done: <step>. Next: <command>  (<what it does, in a few words>)`

| After | Next |
|---|---|
| `/grill-with-docs` (agreed) | `/to-spec` |
| `/to-spec` | `kit-setup` (new project) |
| `kit-setup` | `/map-it` |
| `/map-it` | open `docs/architecture.html` (Main flow tab first), then `/secure-me` |
| `/secure-me` | refresh the browser view (Security tab), then `/to-tickets` |
| `/to-tickets` | `/implement .scratch/<feature>/issues/01-….md` |
| each ticket | `/clear`, then `/implement` the next ticket |
| the last ticket | `kit-release` when the user hands it to anyone; otherwise done |

A small or clear job outside the flow needs no line.

## After each ticket: tell the user to clear

You can't clear your own context; the user can. When a ticket is
implemented, reviewed and committed:
1. Update `docs/notes.md` (where things stand, anything for "Later") and the
   ticket file's status.
2. Tell the user, in one line:
   `Ticket <NN> done and committed. Notes updated. Safe to /clear. Next: /implement .scratch/<feature>/issues/<next ticket file>`
   If it was the last ticket, say so, and name the next step instead.

Also suggest `/clear` (after updating notes) if the session gets long
mid-ticket, or if you notice yourself re-asking something already settled.

## The user is the visual check

For anything visual, **the user looks at it.** After each chunk, give them the
one command to see it, and adjust to what they say. Never build tooling just
so an agent can see the work, unless the user asks for it.

## Keep it moving

- **Review findings:**
  - **Fix:** a missing or wrong requirement on the Spec axis, an unmet
    threat-model item, a breach of the map's module rules, a hard breach of a
    documented standard, or a `kit-security` BLOCK.
  - **Judgement:** code smells. Fix if quick; otherwise note under "Later" in
    `docs/notes.md`.
  - Anything that could lose or corrupt user data, or expose a secret, is
    always a fix, however rare.
  - Review "Later" with the user before each release: fix it, keep it for
    later, or accept it with a written reason.
- **At most two fix rounds** on any finding, then take it to the user with
  your recommendation. Outside reviews (such as Codex) get at most two rounds
  per piece of work, unless one finds something serious.
- **Time limits.** Every long command gets one. Anything past twice its normal
  time is stopped by its own PID and reported. Never sit waiting.
- **Fixed scope.** Once the spec is agreed, new finds go under "Later" unless
  they are real data loss or a real security hole. Even then, they go to the
  user as a decision.
- **Commit small and often.** Add files by name; never push.

## Permission prompts

The user works in manual mode and must never see a bare 1 / 2 / 3.

- **Read and search with the built-in Read, Grep and Glob tools.** They never
  prompt. Never use `cat`, `grep`, `ls`, `find` or `head` in the terminal.
- **Every Bash description** reads
  `<TAG>: <what it does, in plain words> → Yes (<why it's part of the job>)`,
  with TAG one of `READ-ONLY:`, `TEST:`, `CHANGES YOUR PROJECT:` or `OTHER:`.
  Terminal commands are one plain command each: no pipes, `&&`, `;`,
  redirects, `cd` or `-C`.
- **Typing "approved" in chat changes no permission.** If something keeps
  prompting and is safe, propose a precise rule for `.claude/settings.json`.
  A path that only exists on this Mac goes in `.claude/settings.local.json`,
  which is gitignored.
- Never suggest "don't ask again" or auto mode.

## Standing safety rules

- **The user pushes, tags, publishes, deploys, installs packages and signs
  in.** You give them the command, one at a time, with what it does and what
  they should see.
- `git add` by name. Never amend, reset, rebase, stash, clean or `--force`.
- `rm -rf` only on a `"${VAR:?}"` scratch folder made by `mktemp`. Stop only
  your own processes, by PID.
- **Packages:** `dependency-check` first, then the user decides and runs the
  install. `.npmrc` enforces a 7-day minimum age and no install scripts. Never
  suggest an override.
- **Secrets** are never read, printed or copied: `.env`, keys, tokens, the
  keychain, the real app profile. Tests use throwaway folders and profiles.
- A test expectation changes only if you state the case and why.
- Build output and installers are never committed. Customer-facing text stays
  plain, with no `@`.
- **`team-guard`** (`.claude/hooks/team-guard.js`) catches mistakes, not
  determined attackers. If it blocks a step you really need, explain it to the
  user and let them run it. Never work round it.

## Memory

The project's documents carry the state between sessions:
- `.scratch/<feature>/spec.md` and `.scratch/<feature>/issues/`: what we're
  building, and the tickets;
- `docs/architecture.md`: the modules, the data flow and where each piece of
  data lives. Its browser view, `docs/architecture.html`, is generated from it
  and the threat model by `node .claude/kit/render-map.js`: never edit the
  .html;
- `docs/threat-model.md`: the trust boundaries, threats (each with the lens
  that found it), the PHANTOM-B table for AI parts, precautions, review
  checklist and release gate;
- `SECURITY.md` and `docs/release/<version>/`: the trust page, what ships
  inside each release (SBOM), and its checks;
- `GLOSSARY.md` and `docs/adr/`: the project's words, and the big decisions.

`docs/notes.md` is the running memory: the current goal and where it stands,
decisions and why, "Later", and how the user likes things done. Read it at
the start of a session and update it at the end of each piece of work. Keep it
under about 150 lines.
