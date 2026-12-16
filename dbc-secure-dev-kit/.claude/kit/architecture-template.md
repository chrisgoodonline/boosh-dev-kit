# Architecture map: <PROJECT NAME>

Written by `map-it` after the spec, before `secure-me`. The single source of
truth for how the app is put together. `secure-me` builds its security view on
this diagram. Keep it to about two pages. Render the browser view with
`node .claude/kit/render-map.js`.

## Overview
<Two or three sentences: what the app is, the stack, and where it runs.>

## Diagram

```mermaid
flowchart LR
  %% People, modules, data stores and outside services.
  %% Give every node a short id: user, ui, core, store, ext_api ...
  %% Label each arrow with the data that moves along it.
  %% Mark AI parts with :::ai. Never use the id "end".
  user([User]) -->|speaks| ui[Recorder UI]
  ui -->|audio| core[Transcriber]
  core -->|text| ui
  core -->|settings| store[(Settings file)]
  core -->|audio| stt{{Speech model}}:::ai
  stt -->|text| core
```

Shapes: `([...])` person, `[...]` module, `[(...)]` stored data,
`{{...}}` outside service; add `:::ai` to any AI part. The browser view
colours each kind and shows a key.

## Main flow
What happens, in order, when the user does the main thing. Time runs top to
bottom. Same names as the diagram above. (The browser view shows this
section in its own tab.)

```mermaid
sequenceDiagram
  actor user as User
  participant ui as Recorder UI
  participant core as Transcriber
  participant stt as Speech model (AI)
  user->>ui: holds the key and speaks
  ui->>core: audio
  core->>stt: audio
  stt-->>core: text (untrusted)
  core-->>ui: text
  ui-->>user: text appears
```

## Modules
One job each. If a module needs "and" to describe it, split it.

| Module | Its one job | Talks to | Must never | Built in slice |
|---|---|---|---|---|
| <Recorder UI> | <shows state, starts and stops recording> | <Transcriber> | <touch files directly> | 1 |

## Single source of truth
Every piece of data lives in exactly one place. Everything else reads from it.

| Data | Lives in | Written by | Read by |
|---|---|---|---|
| <user settings> | <settings file> | <Settings module only> | <UI, Transcriber> |

## Contracts between modules
Only the ones that matter: what goes in, what comes out, what happens on
failure.

- **<UI → Transcriber>:** <audio buffer in; text or a typed error out; never throws to the UI>

## Outside touchpoints
Everything that leaves the app or comes into it. `secure-me` starts here.

- <OS permission: microphone>
- <file: settings in ~/Library/Application Support/AppName>
- <AI part: Speech model. Reads: audio. Its output feeds: the text that gets
  typed. It can trigger: keystrokes in another app.>  (one line per AI part)

## Build order
Which slices build which modules. Slice 1 is the tracer bullet: one thin path
through every layer.

| Slice | Modules touched | What you can see or test |
|---|---|---|
| 1 (tracer bullet) | <UI, Transcriber, Paste> | <hold key, speak, text appears> |

## Decisions
- <one line each, linking `docs/adr/` where there is one>
