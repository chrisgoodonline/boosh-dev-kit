# Guide: the DBC Secure Dev Kit, step by step

`START-HERE.md` gets you going. This is the reference: what each step is
for, when to run it, when to skip it, and what to check before moving on.

**grill → spec → setup → map → secure → tickets → [implement → review] × each ticket → security check → ship**

One process for every project. It scales: a small tool gets a short map and
threat model, and the release step only matters when you hand the app to
someone.

The rule of thumb: **plan once, properly, then build in small checked
pieces.** Every planning step leaves a file in the project, committed before
the code it describes. Together they're the record of how the thing was
planned.

**Who drives.** The Claude Code session runs the process. After every step it
tells you what's next and what to type. Your job is to answer its questions,
make the decisions only you can make (what the app should do, which risks are
worth paying to fix), and check what you can see. If you want a second
opinion (another chat, Codex, a colleague), take it **one specific
decision**, not every step. Relaying instructions between two AIs turns you
into the middleman, and the process stops being yours.

---

## 1. Grill: `/grill-with-docs`

**For:** making sure you and Claude mean the same thing before anything is
built. Most expensive mistakes are building the wrong thing.
**Run it:** for a new project, or any feature where you can't yet say exactly
what "done" looks like.
**Skip it:** for small, clear jobs.
**Type:** `/grill-with-docs`, then describe the idea in a sentence or two.
**What happens:** Claude asks a round of questions at a time, each with its
recommended answer. Saying "yes" accepts the recommendation. It keeps going
until every decision is settled.
**You get:** `GLOSSARY.md` (the project's words, defined once) and
`docs/adr/` (big decisions and why).
**Check before moving on:**
- you could explain the app to someone else in two minutes;
- nothing important is "we'll see".

Want to think out loud without writing files? Use `/grill-me`.

## 2. Spec: `/to-spec`

**For:** turning the grill into a document everyone (and every future
session) works from.
**Run it:** straight after the grill, in the same session.
**Type:** `/to-spec`
**You get:** `.scratch/<feature>/spec.md`: the problem, the solution, the
user stories, the decisions, how it'll be tested, and what's **out of scope**.
**Check before moving on:**
- the out-of-scope list is generous, because it's what stops scope creep;
- the testing section names the places tests will go (Claude asks you to
  confirm these).

## 3. Setup: `kit-setup` (once per project)

**For:** the project's plumbing: the stack and the run, test and build
commands in `CLAUDE.md`, `docs/notes.md`, the protected paths in
`.claude/guard.json`, and allow rules for your test commands. Not planning:
the grill does that.
**Run it:**
- **New project:** straight after `/to-spec`, because the grill has decided
  the stack by then.
- **Existing project:** first, before anything else, because it reads the
  code. It also maps and threat-models the app as it stands.

**Type:** "kit-setup"
**What happens:** it asks you at most three questions the grill doesn't
usually cover: what must never break or leak, how much Claude may decide on
its own, and how it ships (if the spec doesn't say).
**Check before moving on:**
- the facts in `CLAUDE.md` are right;
- your real data folder (if any) is in `.claude/guard.json`.

## 4. Map: `/map-it`

**For:** the app's sitemap: its parts, how data flows between them, and the
**one place each piece of data lives**. Plan it as if it'll grow.
**Run it:** after the spec. Again whenever a ticket adds a new part, moves
data to a new home, or adds something from outside the app.
**Type:** `/map-it`
**You get:**
- `docs/architecture.md`: the modules, each with one job and one "must
  never" rule; two diagrams; the single-source-of-truth table; the outside
  touchpoints; the build order;
- `docs/architecture.html`: open it in your browser. **Main flow** shows what
  happens, in order, when you use the app (a sequence diagram: time runs top
  to bottom). **Parts map** shows the parts and what each can touch. Start
  with Main flow: the parts map shows everything at once, so it can't show
  order. Each kind of part has its own colour, with a key underneath: AI
  parts are purple.

**Check before moving on:**
- the main flow matches what you expect to happen when you use the app;
- every module's job fits in a sentence without "and";
- no piece of data lives in two places;
- the outside touchpoints list looks complete to you, with every AI model
  listed as its own touchpoint.

## 5. Secure: `/secure-me`

**For:** finding where the app touches the outside world, what could go wrong
there, and agreeing the precautions **before** they're expensive to add.
**Run it:** after the map. Again whenever a ticket adds something new from
outside the app: a cloud API, a permission, payments, a licence check.
**Type:** `/secure-me`
**What happens:**
- Claude draws the security view on top of the map and asks you to confirm
  it.
- It looks for threats through a few lenses: STRIDE (six classic kinds of
  attack), an attacker's eye, privacy, and, for any AI part, **PHANTOM-B**:
  Adam Shostack's eight AI-specific threats (prompt injection,
  hallucination, anthropomorphising, non-explainability, training,
  over-reliance, missing security engineering, bias). Every AI part gets
  all eight: each is a real threat or ruled out with a reason.
  ([Why PHANTOM-B](https://shostack.org/blog/why-phantom-b/))
- Then, for each real threat, it tells you **what goes wrong, how likely it
  is, and what the fix costs.** You decide whether the fix is worth it;
  Claude is responsible for the fix being right.
- Then a **cold read**: a fresh reviewer that wasn't in the conversation
  reads the threat model looking for what was missed or rated too low.
  Claude folds the findings in and brings you only the decisions.

You're not expected to judge whether the threat model is complete; that's
the cold read's job. You can still test that it makes sense: every threat
should read as "if this, then that happens to you"; ask "why that rating?"
of any two and expect a reason, not a label; and the worst thing the app
could do to you should be at the top.

**You get:** `docs/threat-model.md`, with a **Review checklist**. Every
precaution becomes a yes/no check that the reviews tick off later.
**Check before moving on:**
- you understand every High item;
- anything you've accepted has a reason written next to it;
- every precaution names its test;
- the cold read is recorded (or skipped, with the reason);
- if there's an AI part, the PHANTOM-B table has all eight letters filled
  in;
- the Security tab in `docs/architecture.html` shows it.

## 6. Tickets: `/to-tickets`

**For:** cutting the work into pieces that each work end to end.
**Run it:** after secure.
**Type:** `/to-tickets`
**You get:** `.scratch/<feature>/issues/01-….md`, `02-….md`, ….
- **Ticket 01 is the tracer bullet:** the thinnest version that works from
  start to finish, with no polish. It proves the whole shape early.
- Each ticket says what blocks it, and carries its security checks as
  acceptance criteria.
- Tickets that touch a trust boundary or an AI part are marked **risky**.
- An AI part's PHANTOM-B checks go on the ticket that first builds or calls
  it, not a later one.

**Check before moving on:**
- each ticket is something you could see or test on its own;
- none is too big for one session.

## 7. Build: `/implement`, one ticket at a time

**For:** building each ticket test-first, then reviewing it.
**Type:** `/implement .scratch/<feature>/issues/01-….md`
**What happens:**
- Claude agrees with you where the tests go, then writes a failing test,
  then the code that makes it pass, one small step at a time.
- It commits (you approve the commit), then `code-review` checks the work on
  two separate axes:
  - **Standards:** does it follow the project's rules?
  - **Spec:** did it do what the ticket, the spec, the map's rules and the
    security checks asked?
- A **risky** ticket also gets `kit-security`: the security agent checks the
  diff.

**Rules that stop it going in circles:**
- At most two fix rounds on any finding, then Claude brings it to you.
- Small stuff goes on the "Later" list in `docs/notes.md`.

**When a ticket's done,** Claude says so and tells you it's safe to `/clear`, with the next command to type. Clear, then paste that command.

**Check before moving on:**
- run the app and look at it yourself, because you're the visual check;
- then the next ticket. A fresh session per ticket is fine: the files carry
  the state.

## 8. Release: `kit-release` (which runs `kit-share`)

**For:** getting a version out safely, with proof people can check.
**Run it:** whenever you're about to hand a version to anyone, free or paid.
**Skip it:** for a tool only you will ever run.
**Type:** "kit-release"
**What happens:**
1. **The "Later" list:** you decide what's fixed now.
2. **Version and changelog.**
3. **`kit-security` on the release:** the release gate in the threat model,
   the accepted risks, and the whole diff since the last release. Anything
   rated High gets an **outside review**: Claude gives you the full prompt for
   Codex (or similar) to paste.
4. **`kit-share`:**
   - the **SBOM**, a list of every package inside the app, with versions and
     licences;
   - what the app asks for and connects to;
   - the **trust page** (`SECURITY.md`);
   - the licence and terms;
   - all recorded in `docs/release/<version>/`.
5. **Your ship steps, one at a time:** build, sign, notarise, take the
   fingerprint (SHA-256) for the trust page, publish.
6. **Optional:** run the separate `vet-app` kit on your finished DMG. Its
   verdict should match your trust page.

**Check before shipping:**
- every line of `SECURITY.md` is true;
- the fingerprint in it matches the file you're uploading.

---

## Small jobs

Styling, copy, a small bug: just ask. Claude sizes every job out loud
(small, normal or risky) and does only what that size needs.

## When something changes mid-build

New idea? It goes on the "Later" list unless it's a real data-loss or
security problem, and even then it comes to you as a decision. A big change
means going back to the grill for that change, then `/to-spec`, `/map-it`,
`/secure-me` and `/to-tickets` for it alone.

## Files at a glance

| File | Written by | What it is |
|---|---|---|
| `GLOSSARY.md`, `docs/adr/` | grill | The project's words; big decisions and why |
| `.scratch/<feature>/spec.md` | to-spec | What we're building, and what we're not |
| `docs/architecture.md` / `.html` | map-it | The parts, the data flow, where data lives |
| `docs/threat-model.md` | secure-me | Where it touches the outside world, and the checks |
| `.scratch/<feature>/issues/` | to-tickets | The build, in end-to-end pieces |
| `docs/notes.md` | every session | Where things stand, decisions, "Later" |
| `SECURITY.md`, `docs/release/<version>/` | kit-share | The trust page, the SBOM, the release checks |
