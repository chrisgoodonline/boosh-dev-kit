# Threat model: <PROJECT NAME>

Written by the `secure-me` skill at the plan stage, and updated by it when a
change adds a new outside touchpoint. The code review checks the code
against the **Review checklist** below. Keep it to about two pages.

## Scope
<What this covers. App type (web app, API, Electron, CLI ...). Who uses it:
the user only / clients / the public.>

## Assets: what is precious
<User data, client sites, licence keys, payment flow, the signing chain, the
user's accounts: what would hurt most if it leaked, broke or was lost.>

## Data flow and trust boundaries

```mermaid
flowchart LR
  %% Draw the app's parts, the people who use it, and anything outside it
  %% (files, the network, packages, other apps). Wrap each trust zone in a
  %% subgraph and dash its border. Add outside actors (hostile input, a
  %% malicious package). Label each crossing with the data that moves.
  subgraph mac [Your Mac]
    ui[Recorder UI] -->|audio| core[Transcriber]
  end
  core -->|audio| ext_api{{Outside service}}
  style mac stroke-dasharray: 6 4
```

**What comes from outside and must be treated as hostile:** <user input,
uploaded files, fetched URLs, webhooks, imported HTML, AI model output>

## Threats

| Boundary | Threat: if this, then that happens to you | Rating, and why | Precaution (and its test), or accepted because | Slice |
|---|---|---|---|---|
| <renderer → main (IPC)> | <if a crafted message reaches main, it writes files outside the project> | High: <any page the renderer loads could send it> | <validate every IPC argument; resolve paths inside the project. Test: path-traversal cases rejected> | 1 |

## Review checklist
Yes/no checks the code review verifies, tagged by slice or ticket. `/to-tickets` adds them to each ticket as acceptance criteria.

- [ ] (slice 1) <IPC handlers validate every argument>. Test: <unit test with bad arguments>
- [ ] (slice 1) <no secrets in the repo, logs or bundle>. Test: <secret scan in the build>

## Secrets (where they live, never what they are)
| Secret | Where | Who can reach it |
|---|---|---|
| <API key> | `.env` (gitignored) / CI secret / keychain | <app server, CI> |

## Protected paths (mirrored in .claude/guard.json)
- `<~/Library/Application Support/AppName>`: the real profile
- `<data/live.db>`: live data

## Extra security triggers for this project
- <for example: "anything touching the licence check">

## Dependency policy
- No new dependency without the user.
- A package must have been out for at least 7 days. Install scripts are
  read. Never run `npm audit fix --force`.
- Enforced by `.npmrc` (or the pnpm / yarn / bun equivalent):
  `min-release-age=7`, `ignore-scripts=true`, `save-exact=true`. The npm
  version is <x.y>, which needs to be 11.10 or newer.
- Packages whose install scripts were approved: <none yet / package - what the script does - date>

## Before anyone else runs it
If that day comes, move the project to the Full kit, which checks a release
gate here. Until then, leave this section empty.

## Release gate (Full kit)
- [ ] Diff since the last release reviewed.
- [ ] Every Review checklist item for the shipped slices is met.
- [ ] No secrets in what ships.
- [ ] Dependency changes since the last release checked.
- [ ] Workflow / signing changes checked.
- [ ] Hashes and scans are for this exact build.
- [ ] <project-specific: hand tests on each platform>

## Accepted risks (date, risk, the user's reason)
- <YYYY-MM-DD> <risk>: accepted by the user because <reason>

## Open questions
- <anything unresolved>

## Cold read
- <YYYY-MM-DD> <who read it cold: fresh sub-agent, new session, Codex>: <what it found, and what changed>. Or: skipped because <reason>.
