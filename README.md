# Claude Kits: Light and Full

The kits I use when I build apps with Claude Code. I wanted to work more like a proper developer and be more security-aware, so I put together a process: plan properly, think about security **before** the code exists, then build in small, tested, reviewed pieces.

I'm sharing it in case it helps. It's what I actually use, and it changes as I learn. Take it, adapt it, make it yours.

## Which kit?

| | Light | Full |
|---|---|---|
| For | Tools only you run, or free offline tools you share | Anything that touches other people's data, money or accounts; payments or licences; powerful OS permissions (accessibility, keystrokes, screen); servers, sending data or self-updating |
| Flow | grill → spec → secure → tickets → build | grill → spec → map → secure → tickets → build → release |

If in doubt, start with Light. It tells you when a project should move to Full.

## The flow (Full)

1. **Grill** `/grill-with-docs`: Claude interviews you until the idea is pinned down.
2. **Spec** `/to-spec`: the written contract for what you're building.
3. **Setup** `kit-setup`: once per project; working rules and the safety layer.
4. **Map** `/map-it`: the parts, what each may touch, where data lives, the main flow, the build order.
5. **Secure** `/secure-me`: a plain-English threat model. What could go wrong, how likely, what the fix costs, and the test that proves each fix. Then a fresh reviewer reads it cold.
6. **Tickets** `/to-tickets`: thin slices; ticket 01 is a tracer bullet. Security checks become acceptance criteria.
7. **Build** `/implement`: per ticket: test first, build, commit, review. Risky tickets also go to the security agent.
8. **Release** `kit-release`: security gate, parts list (SBOM), licences, a plain-English `SECURITY.md`, signing.

After every step Claude tells you what's next.

## Install

1. **Read it first.** Skills are instructions Claude will follow. Look through `.claude/` before you use it, as you would any code you run.
2. Copy the **contents** of `claude-kit-light/` or `claude-kit-full/` into your project folder (the dot-folders too: `.claude`, `.npmrc`, `.vscode`).
3. Open the project in Claude Code and follow `START-HERE.md`. `GUIDE.md` explains each step.

You need Claude Code. The safety layer expects npm 11.10 or newer if your project uses npm.

## What it is, and what it isn't

- A way of working that helps you **think** about security while you build with AI.
- **Not** a security guarantee, an audit or a certification. It can miss things. For anything high-risk (money, health data, other people's accounts), get a professional review.
- Provided as-is, with no warranty (see `LICENSE`).
- The guard hook and deny rules catch an AI's **mistakes**. They are not a sandbox against something deliberately trying to get round them.

## Credits

- **Matt Pocock's skills**: grilling, grill-me, grill-with-docs, domain-modeling, to-spec, to-tickets, implement, tdd, code-review and codebase-design, plus three of his setup files. Unedited copies from [github.com/mattpocock/skills](https://github.com/mattpocock/skills), used under his MIT licence, which is included in each kit at `.claude/kit/third-party/mattpocock-skills.md`. **These kits aren't made or endorsed by him.** They're pinned copies so the kit's steps fit together and can't change under you without you knowing. If his skills help you, star [mattpocock/skills](https://github.com/mattpocock/skills): he made them, and his repo has the latest versions and the rest of his skills.
- **My skills** (Chris Good): kit-setup, map-it, secure-me, kit-security and the security agent, kit-release, kit-share and dependency-check, plus the safety layer (guard hook, deny rules, seven-day package rule). MIT licence, see `LICENSE`.

## Updates and help

I update this when a version has settled; see `CHANGELOG.md`. The working version, the course, guides, walkthroughs and help using it on your own apps are in the **[Digital Builders Community](https://digitalbuilderscommunity.com)**.

Issues are welcome. Help and support live in the community.
