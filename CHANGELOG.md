# Changelog

## 2026-12-16 (later)
- `START-HERE.md`: a "Make it yours" section, covering:
  - where the flow is wired (`WORKING.md`);
  - how to swap or drop a stage without breaking what the next step needs;
  - how to update Matt Pocock's skills safely and add your own;
  - why to think twice before loosening the safety net;
  - which licence notices to keep.
- README: a short "Make it yours" note under Install, pointing to it.
- The kit now carries its own MIT licence at `.claude/kit/LICENSE`, so the notice reaches every project it's copied into. It isn't at the top of the kit folder, where it would overwrite the project's own `LICENSE`.

## 2026-12-16
**One kit: the DBC Secure Dev Kit, by the Digital Builders Community.**

- The Light kit is gone. The Full kit is now the only kit, in `dbc-secure-dev-kit/`, with one flow for every project. It scales: small tools get a short map and threat model, and `kit-release` runs only when you hand a version to someone.
- `secure-me`: an AI-parts lens (Adam Shostack's PHANTOM-B) that switches on only when the app contains or calls an AI model. All eight areas are covered for every AI part, each a real threat or ruled out with a reason. Links to the white paper and Shostack's explainer.
- PHANTOM-B runs through the whole flow:
  - `map-it` lists each AI model as its own touchpoint and marks it `:::ai`;
  - the security view gives each AI part its own trust boundary;
  - the threat model has a PHANTOM-B table, and every threat records the lens that found it;
  - each AI part's checks go on the ticket that first builds or calls it, and that ticket is risky;
  - the security agent has an AI section.
- Diagrams (`render-map.js`):
  - fixed the "Syntax error in text" on the Main flow: a ";" in a sequence-diagram message ended the line for Mermaid, and it is now written so it draws;
  - brackets inside labels are quoted automatically;
  - an id called `end` gives a warning;
  - a diagram that still can't be drawn shows which line is wrong, instead of Mermaid's bomb;
  - parts are coloured by kind (person, part, stored data, outside service, AI part, hostile), with a key;
  - trust zones are dashed, and hostile zones are tinted red;
  - cleaner theme and spacing.
- Fixed contradictions between files:
  - `kit-setup` is now in the flow line, and GUIDE puts Setup between Spec and Map;
  - `kit-share` runs only through `kit-release`;
  - the security agent runs after the ticket's commit and `code-review`, as `implement` does;
  - removed the old "team" wording;
  - removed every leftover mention of Light.
- Renamed the kit everywhere it named itself (`WORKING.md`, `START-HERE.md`, `GUIDE.md`, `KIT_VERSION`, `.npmrc`, `make-sbom.js`, `render-map.js`).
- README: "Which kit?" is now "It scales to your project", and PHANTOM-B is credited. The honesty section is unchanged.
- Repo: a root `CLAUDE.md` with the rules for changing this repo, and `.gitignore` now covers local Claude settings and Finder files.

## 2026-12-14
First public version.

- Light and Full kits built on Matt Pocock's skill chain.
- `map-it`: parts map plus a main-flow sequence diagram, drawn at the "major parts" level by default; browser view with Main flow, Parts map and Security view tabs.
- `secure-me`: the four questions of threat modelling; STRIDE, an attacker's eye and privacy questions; plain-English threats with a reason for every rating and a test for every precaution; a worst-day check; a cold read by a fresh reviewer before tickets.
- `kit-share` and `kit-release` for anything other people will run.
