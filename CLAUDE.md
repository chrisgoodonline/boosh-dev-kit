# DBC Secure Dev Kit: this repo

This repo is the source of the **DBC Secure Dev Kit**, by the Digital
Builders Community: a Claude Code kit that people copy into their own
projects. The kit itself is in `dbc-secure-dev-kit/`. Its `CLAUDE.md` and
`.claude/kit/WORKING.md` are for the projects it gets copied into, not for
work on this repo.

## Rules for changing this repo

1. **Matt Pocock's files are never changed.** They're unedited, pinned copies
   from github.com/mattpocock/skills, used under his MIT licence:
   - the skills `grilling`, `grill-me`, `grill-with-docs`, `domain-modeling`,
     `to-spec`, `to-tickets`, `implement`, `tdd`, `code-review` and
     `codebase-design` (every file in those folders);
   - `docs/agents/domain.md`, `docs/agents/issue-tracker.md` and
     `docs/agents/triage-labels.md`;
   - his licence and credits, in
     `dbc-secure-dev-kit/.claude/kit/third-party/mattpocock-skills.md`.

   To change how they behave, change our files around them (`WORKING.md`,
   our skills, the templates). To update one, replace it with a newer
   unedited copy from his repo, and record the version in the third-party
   file. The credits in `README.md` and the licence stay.
2. **Every change gets a `CHANGELOG.md` entry,** under today's date, newest
   first, in plain English: what changed and why it matters to someone using
   the kit.
3. **Keep the two licence copies the same:** `LICENSE` at the root and
   `dbc-secure-dev-kit/.claude/kit/LICENSE`.
4. **Keep the README's honesty section** ("What it is, and what it isn't"):
   the kit helps you think about security while you build; it's no security
   guarantee, audit or certification, and it's provided as-is.

## Also

- Keep every file consistent with the others: the flow and its order, the
  next-step table, and which skills exist must match across `README.md`,
  `START-HERE.md`, `GUIDE.md`, `WORKING.md` and `KIT_VERSION`.
- Credit outside ideas (such as Adam Shostack's PHANTOM-B) in the README.
- After changing a hook, run `node dbc-secure-dev-kit/.claude/hooks/team-guard-test.js`.
  After changing `render-map.js`, render a sample map and open it.
- Never push. Chris pushes, tags and publishes.
