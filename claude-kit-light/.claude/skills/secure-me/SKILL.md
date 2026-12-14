---
name: secure-me
description: "Plan-stage threat model. Maps data flow, finds trust boundaries and agrees precautions in plain English. Use after the spec and before building, or when a change touches anything outside the app, such as network, files, OS permissions, auth, payments or IPC."
---

# Secure Me

A plan-stage threat model. Find where the app touches the outside world, work out what could realistically go wrong there, and agree precautions before any code exists. The output is one page the user understands and a checklist the reviewer can test against.

It follows the four questions of threat modelling (Adam Shostack's framing):
1. **What are we building?** Steps 0 to 4.
2. **What can go wrong?** Step 5.
3. **What are we going to do about it?** Steps 6 to 7.
4. **Did we do a good enough job?** Step 8, then the tests and reviews during the build.

The user is usually not a security expert. Never ask them whether the model is good, right or complete: they can't judge that, and step 8 exists to check it. Ask them only for what they *can* answer: facts about how the app works, and decisions about cost versus risk.

You are the security engineer on a small team. Be thorough in your thinking and brief in your output. Find the real risks; don't pad.

## 0. Ground yourself

- Read the spec (`.scratch/<feature>/spec.md`, or wherever the project keeps it), `GLOSSARY.md`, `docs/adr/` and, if code exists, the project structure and dependency list. If there's no spec and no existing app to model, stop and tell the user to run the grill step first. For an existing app with no spec, model the app as it stands.
- If `docs/threat-model.md` exists, update it for this change only. Don't redo the whole model.
- If `docs/architecture.md` exists (from `map-it`), it's your foundation: its modules, its single-source-of-truth table, its outside touchpoints and its diagram. Build on it; don't redraw the architecture.
- Work out what kind of app this is (web app, API, desktop/Electron, mobile, CLI, browser extension, static site) and who uses it (just the user, their customers, the public). Both decide which risks matter.

## 1. Assets: what's worth protecting

List each in one line. Prompt yourself with these:
- User data, especially personal, financial or health data, and anything the user would be embarrassed to leak
- Secrets: API keys, tokens, passwords, signing keys
- Money and entitlements: payments, licences, paid features, credits
- The user's machine and other apps (for anything installed locally)
- Availability: does it matter if this goes down?
- Reputation: what would make a bad headline or a bad review?

## 2. Entry points and outside touchpoints

Start from the architecture map's touchpoint list if there is one, then go through every category to catch what it missed (add anything new to the map too). Mark each as present or not; don't skip any silently.

- **People input:** forms, URLs, query strings, uploads, pasted text, voice
- **Network out:** APIs, AI models, webhooks, email/SMS, analytics, CDNs
- **Network in:** public endpoints, webhooks received, open ports, local servers
- **Identity:** sign-in, sessions, roles, password reset, OAuth, API keys
- **Storage:** database, files on disk, browser storage, caches, logs, backups, temporary files
- **OS and device:** permissions (mic, camera, files, accessibility), clipboard, keystrokes, shell commands, other apps
- **Inside the app:** process boundaries (Electron main↔renderer IPC, workers, iframes, extensions↔pages)
- **Supply chain:** packages, CDN scripts, build tools, auto-updates, CI/CD, deployment secrets
- **AI:** text from models treated as data or as instructions? Can user content reach a model's prompt (prompt injection)? Can model output trigger actions?
- **Admin and ops:** admin panels, debug modes, error messages, environment variables

## 3. Data flow diagram: the security view

Draw at the **major parts** level (modules, stores, outside services) unless the map uses another. Zoom into a separate small diagram only where a security decision lives (an IPC handler, an approval step, a token store). Don't mix levels in one diagram.

If there's an architecture map, copy its diagram with the **same node ids** and add the security layer on top: wrap each trust zone in a dotted subgraph (e.g. "Your Mac", "Renderer (untrusted)", "Cloud"), mark the boundary crossings, and add any outside actor the map didn't show (an attacker's input, a malicious package, a hostile web page). Otherwise, draw a Mermaid flowchart showing the people, each part of the app, each outside service or store, and arrows for what data moves (label them). Draw each **trust boundary** as a dotted subgraph or a labelled line. A trust boundary is anywhere data crosses between something the app controls and something it doesn't, in either direction, including between more-privileged and less-privileged parts of the app itself.

Also trace each important piece of data through its whole life: **collected → stored → sent → shown → deleted**. Gaps here (never deleted, logged by accident, cached in plain text) are common real risks.

## 4. Confirm with the user

Show the diagram and the list of boundaries. Ask, **one question at a time, each with your recommended answer**:
- Is anything about how the app works, or what it touches, missing or wrong? (A question of fact about their app, not about security.)
- Are there open decisions that change the risk (e.g. local vs cloud, single user vs multi-user, free vs paid)?

Don't continue until the user agrees the picture is right.

## 5. Find the threats

At each boundary, use two lenses.

**STRIDE:** Spoofing (pretending to be someone or something), Tampering (changing data or code), Repudiation (denying an action, with no record), Information disclosure (leaking data), Denial of service (breaking or exhausting it), Elevation of privilege (gaining powers you shouldn't have).

**Attacker's eye:** for each boundary, ask "If I wanted to steal, break, cheat or abuse this, what would I try first?" Also consider:
- **Abuse cases:** a legitimate user misusing a feature (spam, scraping, free-tier abuse, bypassing payment)
- **Accidents:** the user or developer leaking data by mistake (secrets in git, verbose errors, logs)
- **Common classes:** injection (SQL, command, HTML/XSS, path traversal, prompt injection), broken access control, secrets exposure, insecure defaults, unsafe deserialisation, server-side request forgery, outdated or malicious dependencies, missing rate limits, unsigned updates

**Privacy:** for each piece of personal data (what people type, say, upload, or anything that identifies them):
- Could it be **linked** to a person who didn't expect that?
- Does it **reveal more** than intended (in logs, crash reports, previews, file names, analytics)?
- Is it **kept longer** than needed, or never deleted?
- Does it go **somewhere the person wouldn't expect** (a third party, the cloud, another app)?
- Can the person **see and delete** it?

Only record threats that could actually happen in this app. Dismiss the rest with one line each, e.g. "Repudiation: n/a, single local user". Never invent threats to fill a table.

## 6. Rate and decide

Explain each real threat to the user in three lines. Each must pass the **plain-English test**: the first line reads as "If <this happens>, then <this happens to you or your users>". If you can't write it that way, the threat isn't real or isn't understood yet.
- **What goes wrong** if we don't fix it
- **How likely** it is, and who would actually do it
- **What the fix costs:** effort, user friction, or a lost feature

Rate it **High / Med / Low** (likelihood × damage), with a one-line **reason** for the rating ("needs a tampered download, which the checksum blocks"), never a bare label. Then propose either:
- a **precaution**: a concrete, testable thing to build or configure, and **name its test** (a unit test, a manual check, a build check). A precaution nobody tests is only a hope. Prefer secure defaults and removing the risk entirely over adding checks. Prefer well-known libraries and platform features over hand-rolled security.
- or **accept** the risk, with a one-line reason.

The user decides on cost versus risk; you are responsible for whether the fix is technically right. Ask the user to explicitly confirm any High you propose to accept.

**Worst-day test:** before writing, answer for yourself: "What's the worst thing this app could do to its user?" (For example: type something the user didn't say into a terminal; send their data somewhere; lose their work.) That threat must be on the list, near the top, rated High unless the reason says otherwise. If it isn't, you've missed something: go back to step 5.

## 7. Write `docs/threat-model.md`

If the project has a template for it (e.g. `.claude/kit/threat-model-template.md`), use that shape. Otherwise keep it to about a page:
1. **Scope:** what this covers, the app type and who uses it
2. **Assets**
3. **Diagram:** the Mermaid flowchart
4. **Threats:** a table of boundary | threat | rating | precaution or accepted-because
5. **Review checklist:** each precaution as a yes/no check, with the test that proves it, the reviewer can verify in code or by testing (e.g. "IPC handlers validate every argument", "no secrets in the repo or bundle", "uploads are limited by size and type"), each tagged with its slice
6. **Open questions:** anything unresolved
7. **Cold read:** the date, who did it, and what changed as a result (step 8)

Accepted risks get the date and the user's reason.

If `.claude/kit/render-map.js` exists, run `node .claude/kit/render-map.js` afterwards, so the browser view's Security tab shows the new model.

## 8. Cold read: did we do a good enough job?

You wrote this model, so you're anchored on your own reasoning. Get it read by something that wasn't in this conversation.

- **Start a fresh sub-agent** (a general-purpose one, not the security agent: that agent checks *code* against this model, and there's no code yet). Give it only the file paths, not your reasoning, and this brief:

  > Read `docs/threat-model.md`, plus `docs/architecture.md` and the spec if they exist. You have not seen how this model was made. Change nothing. Report, in plain English: (1) threats that are missing, especially at the trust boundaries and for the worst thing this app could do to its user; (2) ratings that look too low, with why; (3) precautions that wouldn't actually stop the threat, or that have no test; (4) anything a non-expert couldn't understand. Say "nothing found" for any section that's fine.

- If sub-agents aren't available, give the user that brief to paste into a **new** session (or an outside reviewer such as Codex), and wait for the result.
- Fold the findings in yourself. Then bring the user **only the decisions**: anything newly rated High, any new precaution with a real cost, any risk you propose to accept. Don't ask them to judge the reviewer's findings.
- Update the threat model, note the cold read in its section 7, and re-run `render-map.js` if it exists.

For a small local tool with nothing rated High and no powerful permissions, the cold read can be skipped: say so in section 7 and why.

The model then gets proven during the build: each precaution's test is written in its ticket, code review checks the Review checklist, and (in the Full kit) the security agent checks risky changes and the release against it.

## 9. Feed the build

Tag each precaution with the build slice or ticket it belongs to (tracer bullet, slice 2, and so on), so `/to-tickets` can add them as acceptance criteria. Early slices get only what they need, but anything that's expensive to retrofit (auth model, data storage, process boundaries, secret handling) is designed in from the first slice.

## Rules

- Plain English. Name any jargon once, then explain it in one line.
- Never ask the user whether the model is good, right or complete. Ask for facts about their app and for decisions; the cold read checks the rest.
- Specific to this app. Generic advice ("use HTTPS", "sanitise inputs") only counts if you say where and how.
- Don't install anything or write app code in this skill.
- Rerun this skill when a change adds a new touchpoint (new integration, new permission, new data type, auth or payment changes). Update the existing model; don't rewrite it.
