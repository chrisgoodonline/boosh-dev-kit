# Third-party skills: Matt Pocock

These skill folders are unedited copies from Matt Pocock's skills repo,
https://github.com/mattpocock/skills (main branch), copied on 9 and 10
December 2026. They're Matt Pocock's skills, used under the MIT licence
below. This kit isn't made or endorsed by him.

The folders:

- `.claude/skills/grilling/`
- `.claude/skills/grill-me/`
- `.claude/skills/grill-with-docs/`
- `.claude/skills/domain-modeling/` (with GLOSSARY-FORMAT.md, ADR-FORMAT.md)
- `.claude/skills/to-spec/`
- `.claude/skills/to-tickets/`
- `.claude/skills/implement/`
- `.claude/skills/tdd/` (with tests.md, mocking.md)
- `.claude/skills/code-review/`
- `.claude/skills/codebase-design/` (with DEEPENING.md, DESIGN-IT-TWICE.md)

And three configuration files from his `setup-matt-pocock-skills` skill,
choosing local markdown tickets and a single glossary:

- `docs/agents/issue-tracker.md` (his `issue-tracker-local.md`)
- `docs/agents/domain.md`
- `docs/agents/triage-labels.md` (the default labels; tickets use `Status: ready-for-agent`)

The "Agent skills" section in `CLAUDE.md` follows the block his setup skill
writes. That's why you don't need to run `/setup-matt-pocock-skills`; it isn't
included. Nor are `implement-spec` and `wayfinder`, which run many sub-agents
in parallel.

The kit pins these copies on purpose, so an upstream change can't alter how
your project works without you knowing. Where the kit uses them differently
(looking facts up directly instead of starting sub-agents, adding security
checks to tickets and reviews), that's said in `.claude/kit/WORKING.md`, not
by editing Matt's files.

## Updating

Newer versions may exist upstream. If you update:

1. Read the new `SKILL.md` (and any files beside it) before swapping it in. A
   skill is instructions Claude will follow.
2. Check the dependencies still hold: `grill-me` calls `grilling`;
   `grill-with-docs` calls `grilling` and `domain-modeling`; `implement` calls
   `tdd` and `code-review`; `tdd` calls `codebase-design`.
3. Update the date above.

## Licence

MIT License

Copyright (c) 2026 Matt Pocock

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
