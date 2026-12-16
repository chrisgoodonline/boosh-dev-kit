---
name: map-it
description: "Architecture map, after the spec and before secure-me. Draws the modules, the data flow and the single source of truth for each piece of data, lists the outside touchpoints, and orders the build. Writes docs/architecture.md and a browser view. Use for a new project, or a change that adds or reshapes a module."
---

# Map it

The architecture map is to an app what a sitemap is to a website: plan it as
if it will grow, so the parts have clear jobs and clear edges from day one.
Two diagrams, each answering one question:
- **Parts map:** what are the parts, and what can each one touch?
- **Main flow:** what happens, in order, when the user does the main thing?

A parts map alone can't show order (everything is drawn at once), which is
why people find it confusing on its own. `secure-me` later adds the security
layer on top of the parts map.

Be thorough in your thinking and brief on the page.

## 0. Ground yourself

- Read the spec (`.scratch/<feature>/spec.md`, or wherever the project keeps it), `GLOSSARY.md` and
  `docs/adr/`. If there's no spec and no existing app, stop and tell the user
  to run the grill and spec first.
- For an existing app, read the code's structure (folders, entry points,
  where data is stored) and map what's **there**, then mark what the spec
  changes.
- If `docs/architecture.md` exists, update it for this change. Don't redraw
  it from scratch.

## 1. Find the modules

- Split the app into modules that each have **one job**. Use the glossary's
  words for their names.
- For each module: its job, what it talks to, and one thing it must never do
  (the rule that keeps it in its lane).
- Fewer is better. A small app might have 3 to 6. Don't invent layers the
  spec doesn't need.

## 2. Single source of truth

List every piece of data the app keeps or passes around (settings, user
content, keys, caches, state). For each, exactly one place it **lives**, and
which module is allowed to **write** it. Anything with two homes is a bug
waiting to happen: pick one, and say so.

## 3. Draw it

**Pick the level first.** Default to **major parts** (the app's modules, its
stores and the outside services it talks to): right for most apps and
features. Use a **context** view (the app as one box, plus everything it
touches) only when the question is "what does this even touch?". Zoom to
**detail** (specific endpoints, tables, IPC channels) only for the parts where
a security decision lives, and as a separate small diagram, not by cramming
detail into the main one. Never mix levels in one diagram.

**Parts map:** one Mermaid flowchart: people, modules, data stores and
outside services, with arrows labelled by the data that moves. Give every
node a short id, and keep the ids stable: `secure-me` reuses them for the
security view. Keep build-time things (build scripts, downloads) out of it,
or in their own clearly labelled corner: they don't happen while the app runs.

Use the template's shapes, because the browser view colours each kind and
draws a key: `([person])`, `[part]`, `[(stored data)]`, `{{outside service}}`.
Mark every **AI part** (any model the app contains or calls) with `:::ai`,
for example `stt{{Speech model}}:::ai`, so it stands out in its own colour
here and in the security view. Keep it to about 12 boxes.

Two things break a Mermaid diagram: an id called `end`, and brackets inside a
label without quotes (write `|"keys [Cmd+V]"|`). `render-map.js` quotes
simple cases and warns about `end`, but avoid both.

**Main flow:** one Mermaid `sequenceDiagram` of the app's main job, start to
finish (for example: press key → record → transcribe → paste). Time runs top
to bottom. Use the same names as the parts map for the participants. Keep it
to the happy path, about 8 to 15 arrows; add at most one `alt` block for the
failure that matters most. If the app has two very different main jobs,
draw one sequence for each, but no more than two. If an AI part takes part,
add "(AI)" to its name in the sequence (for example
`participant stt as Speech model (AI)`), so you can see the moment its output
comes back into the app. A ";" in a message ends the line for Mermaid:
`render-map.js` handles it, but a comma reads just as well.

## 4. Contracts and touchpoints

- **Contracts:** only the module-to-module handoffs that matter. What goes in,
  what comes out, what happens on failure.
- **Outside touchpoints:** everything that crosses the app's edge: OS
  permissions, files, network, clipboard, other apps, packages, AI models.
  This list is `secure-me`'s starting point.
- **AI parts:** list every AI model the app contains or calls (an LLM, a
  speech-to-text model, an AI assistant that reads the app's files) as its own
  touchpoint: what it reads, what its output feeds into, and what it can
  trigger. Code that an AI *wrote* is not an AI part. `secure-me` goes
  through PHANTOM-B (eight AI-specific threats) for each one, and the slice
  that first builds or calls it carries those checks.

## 5. Build order

Order the build as slices that `/to-tickets` will turn into tickets. **Slice 1 is a tracer bullet:** one thin
path through every layer, so the whole shape is proven before any part is
polished. If a slice touches many modules at once, suggest splitting it.

## 6. Confirm with the user

Show both diagrams and the modules table. Ask, in one round with your
recommended answers: does the main flow match what you expect to happen,
does each module's job make sense, is any data living in two places, is
anything missing? Explain anything technical in one plain line.
Agree it before moving on.

## 7. Write it

- Write `docs/architecture.md`, using `.claude/kit/architecture-template.md`
  if it exists.
- If `.claude/kit/render-map.js` exists, run
  `node .claude/kit/render-map.js` to build `docs/architecture.html`, and tell
  the user they can open it in their browser: the **Main flow** tab is the
  easiest way in.
- If a decision here is hard to reverse, surprising and a real trade-off,
  record it in `docs/adr/`.
- Commit with the spec, or on its own.

## Rules

- Plain English. Name any jargon once, then explain it in one line.
- Map what the spec needs, not a dream architecture.
- No app code, no installs.
- Rerun for a change that adds a module, moves data to a new home, or adds an
  outside touchpoint. Update; don't rewrite.
