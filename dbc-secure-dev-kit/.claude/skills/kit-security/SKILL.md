---
name: kit-security
description: "Security check of a risky change's diff, or of a release. Runs the security agent once and returns its verdict. Plan-stage design is secure-me's job, not this one. Not for small or normal work."
---

# Security check

`secure-me` designs the precautions at the plan stage. This skill checks that
the code actually has them, and looks for anything the plan missed.

Use this only for **risky** work: user files and paths, processes, secrets,
auth or licences, packages, CI, release and signing, the network, the app's
startup and IPC code, or anything that calls an AI model or acts on its
output. Use it before every release too.

1. **Brief the `security` agent** (Agent tool; Sonnet by default, Opus for a
   release or a big risky change):
   - what's being checked: a diff (and which slice), or a release;
   - the files involved;
   - `docs/threat-model.md`, if it exists. It checks the Review checklist
     items for this slice (or, for a release, the release gate and every
     item for the shipped slices), including the PHANTOM-B items for any AI
     part, then looks beyond them.
2. **It returns `CLEAR | CONCERNS | BLOCK | NEEDS OUTSIDE REVIEW`.** Severity
   follows **normal use**:
   - BLOCK means something will really leak a secret, lose data or run
     untrusted code;
   - a bypass that needs an agent deliberately writing shell tricks is a note,
     never a block.
3. **Act on it:**
   - **CLEAR:** carry on.
   - **CONCERNS:** fix what's cheap, and put the rest in front of the user as
     a decision.
   - **BLOCK:** stop that step and tell the user.
   - **NEEDS OUTSIDE REVIEW:** tell the user what Codex (or a person) should
     look at, and give them the prompt in full.
4. **One round.** A re-check covers only the BLOCK findings.
5. **If it finds a touchpoint the threat model doesn't cover,** add it with
   `secure-me` (that change only) before the next slice.
