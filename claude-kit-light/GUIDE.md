# Guide: the Light kit, step by step

`START-HERE.md` gets you going. This is the reference: what each step is
for, when to run it, when to skip it, and what to check before moving on.

**grill → spec → secure → tickets → [implement → review] × each ticket → share (only if others will run it)**

The rule of thumb: **plan once, then build in small checked pieces.** Every
planning step leaves a file in the project, committed before the code it
describes. Together they're the record of how the thing was planned.

**Who drives.** The Claude Code session runs the process. After every step it
tells you what's next and what to type. Your job is to answer its questions,
make the decisions only you can make (what the app should do, which risks are
worth paying to fix), and check what you can see. If you want a second
opinion (another chat, Codex, a colleague), take it **one specific
decision**, not every step. Relaying instructions between two AIs turns you
into the middleman, and the process stops being yours.

---

## Setup: `kit-setup` (once per project)

**For:** the project's plumbing: the stack and the run, test and build
commands in `CLAUDE.md`, `docs/notes.md`, the protected paths in
`.claude/guard.json`, and allow rules for your test commands. Not planning:
the grill does that.
**Run it:**
- **New project:** straight after `/to-spec` (step 2), because the grill has
  decided the stack by then.
- **Existing project:** first, because it reads the code.

**Type:** "kit-setup"
**What happens:** it asks you at most three questions the grill doesn't
usually cover: what must never break or leak, how much Claude may decide on
its own, and how it ships (if the spec doesn't say). It
also tells you if the project really needs the Full kit.
**Check before moving on:**
- the facts in `CLAUDE.md` are right;
- your real data folder (if any) is in `.claude/guard.json`.

## 1. Grill: `/grill-with-docs`

**For:** making sure you and Claude mean the same thing before anything is
built.
**Run it:** for a new project, or a feature where you can't yet say what
"done" looks like.
**Skip it:** for small, clear jobs.
**Type:** `/grill-with-docs`, then describe the idea in a sentence or two.
**What happens:** a round of questions at a time, each with Claude's
recommended answer. "Yes" accepts it. It keeps going until every decision is
settled.
**You get:** `GLOSSARY.md` (the project's words) and `docs/adr/` (big
decisions and why).
**Check before moving on:** nothing important is still "we'll see".

Want to think out loud without writing files? Use `/grill-me`.

## 2. Spec: `/to-spec`

**For:** turning the grill into a document every future session works from.
**Type:** `/to-spec`, straight after the grill.
**You get:** `.scratch/<feature>/spec.md`: the problem, the solution, the
decisions, how it'll be tested, and what's **out of scope**.
**Check before moving on:** the out-of-scope list is generous. It's what
stops scope creep.

Then run `kit-setup` (see Setup above).

## 3. Secure: `/secure-me`

**For:** a quick look at where the app touches anything outside itself
(files, permissions, the network, packages), what could go wrong there, and
the precautions.
**Run it:** after the spec. Again whenever a ticket adds something new from
outside the app.
**Type:** `/secure-me`
**What happens:** for each real threat, Claude tells you **what goes wrong,
how likely it is, and what the fix costs.** You decide whether it's worth
it. For a small local tool this is short, and that's fine. If anything is
rated High, a fresh reviewer then reads it cold for what was missed; Claude
brings you only the decisions. You're not expected to judge whether it's
complete, just that each threat reads as "if this, then that happens to you".
**You get:** `docs/threat-model.md`, with a Review checklist the reviews tick
off.
**Check before moving on:**
- if anything is rated **High**, or the app needs powerful permissions, it
  probably belongs in the Full kit;
- Claude will say so.

## 4. Tickets: `/to-tickets`

**For:** cutting the work into pieces that each work end to end.
**Type:** `/to-tickets`
**You get:** `.scratch/<feature>/issues/01-….md`, `02-….md` ….
- **Ticket 01 is the tracer bullet:** the thinnest version that works from
  start to finish.
- Each ticket carries its security checks as acceptance criteria.

**Check before moving on:** each ticket is something you could see or test
on its own.

## 5. Build: `/implement`, one ticket at a time

**Type:** `/implement .scratch/<feature>/issues/01-….md`
**What happens:**
- Test-first, in small steps.
- Then a commit (you approve it), then `code-review` on two separate axes:
  - **Standards:** does it follow the project's rules?
  - **Spec:** did it do what the ticket and its security checks asked?
- At most two fix rounds on anything, then Claude brings it to you.

**When a ticket's done,** Claude says so and tells you it's safe to `/clear`,
with the next command to type. Clear, then paste that command.

**Check before moving on:** run it and look at it yourself. Then the next
ticket.

## 6. Share: `/kit-share`, only if others will run it

**For:** handing a build to someone else safely, with proof they can check.
**Run it:** before every version you share. Not needed for tools only you
use.
**What happens:**
1. A security re-check for other people's machines.
2. The **SBOM:** a list of every package inside the app, with versions and
   licences.
3. What the app asks for and connects to.
4. The **trust page** (`SECURITY.md`) and a licence.
5. Your build, signing and fingerprint steps, one at a time.
6. Everything recorded in `docs/release/<version>/`.

Optionally, run the separate `vet-app` kit on your finished app: its verdict
should match your trust page.
**Check before sharing:**
- every line of `SECURITY.md` is true;
- the fingerprint matches the file you're sharing.

---

## Small jobs

Just ask. Claude sizes every job out loud (small, normal or risky) and does
only what that size needs.

## When it's time for Full

Claude tells you, but the signs are:
- it touches other people's data, accounts or money;
- it takes payments, or has licences or accounts;
- it needs powerful permissions (accessibility, screen recording) or acts
  inside other apps, even if only you use it;
- it talks to a server you run, sends data anywhere, or updates itself.

## Files at a glance

| File | Written by | What it is |
|---|---|---|
| `GLOSSARY.md`, `docs/adr/` | grill | The project's words; big decisions and why |
| `.scratch/<feature>/spec.md` | to-spec | What we're building, and what we're not |
| `docs/threat-model.md` | secure-me | Where it touches the outside world, and the checks |
| `.scratch/<feature>/issues/` | to-tickets | The build, in end-to-end pieces |
| `docs/notes.md` | every session | Where things stand, decisions, "Later" |
| `SECURITY.md`, `docs/release/<version>/` | kit-share | The trust page, the SBOM, the checks |
