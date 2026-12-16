# DBC Secure Dev Kit

By the **[Digital Builders Community](https://digitalbuilderscommunity.com)**.

The kit I use when I build apps with Claude Code. I wanted to work more like a proper developer and be more security-aware, so I put together a process: plan properly, think about security **before** the code exists, then build in small, tested, reviewed pieces.

I'm sharing it in case it helps. It's what I actually use, and it changes as I learn. Take it, adapt it, make it yours.

## It scales to your project

One process, for everything from a script only you run to an app that handles other people's data, money or accounts.

- **A small tool** gets a short map and a short threat model. You'll probably never need the release step.
- **Anything you hand to other people** gets `kit-release` before each version: a security check, a plain-English trust page, a parts list (SBOM) and signing checks.
- **Anything with an AI model in it** gets **PHANTOM-B**, Adam Shostack's eight AI-specific threats, on top of the usual threat model.
- **Small jobs** (styling, copy, a small bug) skip the process: just ask.

## The flow

1. **Grill** `/grill-with-docs`: Claude interviews you until the idea is pinned down.
2. **Spec** `/to-spec`: the written contract for what you're building.
3. **Setup** `kit-setup`: once per project; working rules and the safety layer.
4. **Map** `/map-it`: the parts, what each may touch, where data lives, the main flow, the build order. AI parts are marked in their own colour.
5. **Secure** `/secure-me`: a plain-English threat model. What could go wrong, how likely, what the fix costs, and the test that proves each fix. STRIDE, an attacker's eye and privacy for every app; PHANTOM-B for every AI part. Then a fresh reviewer reads it cold.
6. **Tickets** `/to-tickets`: thin slices; ticket 01 is a tracer bullet. Security checks become acceptance criteria.
7. **Build** `/implement`: per ticket: test first, build, commit, review. Risky tickets, including anything that touches an AI part, also go to the security agent.
8. **Release** `kit-release`, when you hand it to anyone: security gate, parts list (SBOM), licences, a plain-English `SECURITY.md`, signing.

After every step Claude tells you what's next. The map and threat model open in your browser as diagrams (Main flow, Parts map, Security view).

## Install

1. **Read it first.** Skills are instructions Claude will follow. Look through `.claude/` before you use it, as you would any code you run.
2. Copy the **contents** of `dbc-secure-dev-kit/` into your project folder (the dot-folders too: `.claude`, `.npmrc`, `.vscode`).
3. Open the project in Claude Code and follow `START-HERE.md`. `GUIDE.md` explains each step.

You need Claude Code. The safety layer expects npm 11.10 or newer if your project uses npm.

**Make it yours.** The kit works best whole, because its steps feed each other, but it's open source and built to be changed: swap or drop a stage, add your own skills, or update Matt Pocock's skills to his latest. The flow is wired in one file, `.claude/kit/WORKING.md`. See "Make it yours" in `START-HERE.md` for what to keep when you change it.

## What it is, and what it isn't

- A way of working that helps you **think** about security while you build with AI.
- **Not** a security guarantee, an audit or a certification. It can miss things. For anything high-risk (money, health data, other people's accounts), get a professional review.
- Provided as-is, with no warranty (see `LICENSE`).
- The guard hook and deny rules catch an AI's **mistakes**. They are not a sandbox against something deliberately trying to get round them.

## Credits

- **Matt Pocock's skills**: grilling, grill-me, grill-with-docs, domain-modeling, to-spec, to-tickets, implement, tdd, code-review and codebase-design, plus three of his setup files. Unedited copies from [github.com/mattpocock/skills](https://github.com/mattpocock/skills), used under his MIT licence, which is included in the kit at `.claude/kit/third-party/mattpocock-skills.md`. **This kit isn't made or endorsed by him.** They're pinned copies so the kit's steps fit together and can't change under you without you knowing. If his skills help you, star [mattpocock/skills](https://github.com/mattpocock/skills): he made them, and his repo has the latest versions and the rest of his skills.
- **PHANTOM-B** is Adam Shostack's (Shostack + Associates, [White Paper #6](https://adam.shostack.org/files/papers/PHANTOM-B_Whitepaper_Shostack.pdf); [why it exists](https://shostack.org/blog/why-phantom-b/)). `secure-me` asks its eight questions in its own words; it isn't made or endorsed by him.
- **My skills** (Chris Good): kit-setup, map-it, secure-me, kit-security and the security agent, kit-release, kit-share and dependency-check, plus the safety layer (guard hook, deny rules, seven-day package rule). MIT licence, see `LICENSE`; the kit carries a copy at `.claude/kit/LICENSE`, so it travels with the kit without overwriting your project's own licence.

## Updates and help

I update this when a version has settled; see `CHANGELOG.md`. The working version, the course, guides, walkthroughs and help using it on your own apps are in the **[Digital Builders Community](https://digitalbuilderscommunity.com)**.

Issues are welcome. Help and support live in the community.
