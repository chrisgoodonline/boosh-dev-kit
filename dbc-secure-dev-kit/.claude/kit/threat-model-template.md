# Threat model: <PROJECT NAME>

Written by the `secure-me` skill at the plan stage, and updated by it when a
change adds a new outside touchpoint. The code review checks the code
against the **Review checklist** below (and so does the security
agent). Keep it to about two pages.

## Scope
<What this covers. App type (web app, API, Electron, CLI ...). Who uses it:
the user only / clients / the public.>

## Assets: what is precious
<User data, client sites, licence keys, payment flow, the signing chain, the
user's accounts: what would hurt most if it leaked, broke or was lost.>

## Data flow and trust boundaries

```mermaid
flowchart LR
  %% The security view: copy the diagram from docs/architecture.md with the
  %% SAME node ids, then wrap each trust zone in a subgraph and dash its
  %% border. Add outside actors the map didn't show (hostile input, a
  %% malicious package) and mark them :::hostile. Number each crossing
  %% B1, B2 ... and label it with the data that moves. AI parts keep :::ai.
  %% About 12 boxes at most. Never use the id "end".
  subgraph mac [Your Mac]
    ui[Recorder UI] -->|audio| core[Transcriber]
  end
  subgraph cloud [Cloud]
    stt{{Speech model}}:::ai
  end
  core -->|B1: audio| stt
  stt -->|B2: text, untrusted| core
  noise([Someone speaking nearby]):::hostile -.->|B3: words the user didn't mean| ui
  class cloud hostile
```

**What comes from outside and must be treated as hostile:** <user input,
uploaded files, fetched URLs, webhooks, imported HTML, AI model output>

## Threats

| # | Boundary | Threat: if this, then that happens to you | Found by | Rating, and why | Precaution (and its test), or accepted because | Slice |
|---|---|---|---|---|---|---|
| T1 | <renderer → main (IPC)> | <if a crafted message reaches main, it writes files outside the project> | <STRIDE: Tampering> | High: <any page the renderer loads could send it> | <validate every IPC argument, resolve paths inside the project. Test: path-traversal cases rejected> | 1 |
| T2 | <B2: Speech model → Transcriber> | <if the transcript contains words that look like a command, the app types or runs them> | <PHANTOM-B: Prompt injection> | High: <anyone in earshot can speak them> | <the transcript is only ever typed as text, never run. Test: a transcript of "rm -rf ~" is typed, not executed> | 1 |

"Found by" is the lens: a STRIDE letter, attacker's eye, privacy, or a
PHANTOM-B letter.

## AI parts (PHANTOM-B)
Only if the app contains or calls an AI model. Every letter, for every AI
part: the threat it led to, or "n/a" with a reason below. Source: Adam
Shostack's PHANTOM-B (https://shostack.org/blog/why-phantom-b/).

| AI part | P: Prompt injection | H: Hallucination | A: Anthropomorphising | N: Non-explainability | T: Training | O: Over-reliance | M: Missing security engineering | B: Bias |
|---|---|---|---|---|---|---|---|---|
| <Speech model> | <T2> | <T3> | <n/a> | <n/a> | <n/a> | <T4> | <T2> | <n/a> |

- <A, N, T, B for the Speech model: n/a because it only turns speech into text, nobody talks to it as a person, and nobody needs to know why it heard a word.>

## Review checklist
Yes/no checks the code review verifies, tagged by slice or ticket and by
threat. `/to-tickets` adds them to each ticket as acceptance criteria; a
ticket that touches an AI part or crosses a trust boundary is risky.

- [ ] (slice 1, T1) <IPC handlers validate every argument>. Test: <unit test with bad arguments>
- [ ] (slice 1, T2) <model output is only ever typed as text, never run>. Test: <unit test with a command-like transcript>
- [ ] (slice 1) <no secrets in the repo, logs or bundle>. Test: <secret scan in the build>

## Secrets (where they live, never what they are)
| Secret | Where | Who can reach it |
|---|---|---|
| <API key> | `.env` (gitignored) / CI secret / keychain | <app server, CI> |

## Protected paths (mirrored in .claude/guard.json)
- `<~/Library/Application Support/AppName>`: the real profile
- `<data/live.db>`: live data

## Extra security triggers for this project
- <for example: "anything touching the licence check", "any change to what the model's output can do">

## Dependency policy
- No new dependency without the user.
- A package must have been out for at least 7 days. Install scripts are
  read. Never run `npm audit fix --force`.
- Enforced by `.npmrc` (or the pnpm / yarn / bun equivalent):
  `min-release-age=7`, `ignore-scripts=true`, `save-exact=true`. The npm
  version is <x.y>, which needs to be 11.10 or newer.
- Packages whose install scripts were approved: <none yet / package - what the script does - date>

## Release gate (checked by kit-security before the user ships)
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
