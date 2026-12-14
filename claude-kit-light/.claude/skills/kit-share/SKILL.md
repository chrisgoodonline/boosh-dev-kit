---
name: kit-share
description: "Get an app ready to hand to other people, at the end of development. Checks it, then writes the trust page, the list of everything that ships inside it (SBOM), its permissions and connections, and the signing and fingerprint checks, all recorded per version in docs/release/. Use before sharing any build, free or paid, open or closed source."
---

# Get it ready to share

Other people are about to run this on their machines. This skill makes sure
it's safe to hand over, and leaves **proof** they can check: what it touches,
what's inside it, and who stands behind it.

Everything goes in `docs/release/<version>/` and gets committed. The user
builds, signs and uploads; you prepare and check.

## 0. How is it being shared?

Ask the user, with your recommendation first (AskUserQuestion):

- **Public open source:** source on a public repo; anyone can build it.
- **Members-only source:** source in a private repo that members are invited to.
- **Closed:** a signed app (DMG) only, with no source.

And ask which version number this is, if `package.json` doesn't say.

## 1. Re-check the security for sharing

- Rerun `secure-me` **for the shared version only.** Other people's
  machines, files and accounts are now in scope: an update channel, a
  licence check, and anything that reads their files or talks to a server
  matter more now.
- In the Full kit, `kit-release` runs `kit-security` on the release as well.
  In Light, do a careful security pass yourself on everything that changed
  since the last shared version, against the threat model's Review checklist.
- Anything unresolved and rated High stops here: give the user the full
  prompt for an outside review (such as Codex) to paste.

## 2. What ships inside it (SBOM)

- npm projects: run `node .claude/kit/make-sbom.js`. It writes
  `docs/release/<version>/sbom.cdx.json` (the standard format) and `sbom.md`.
- Other stacks: list the shipped dependencies, versions and licences by hand
  in `sbom.md` from the manifest (`Package.resolved`, `Cargo.lock` …).
- Run `npm audit --omit=dev`. Every High or Critical issue is fixed, or
  explained in the trust page with the user's reason.
- **Licences:** anything share-alike (GPL, AGPL …) in a closed app goes to
  the user as a decision. Unknown licences get checked.
- **Install scripts** in shipped packages: each one has a `dependency-check`
  verdict in `docs/dependency-log.md`.

## 3. What it touches

Find out from the code, never from memory:
- **Permissions:** the app's entitlements file and `NS…UsageDescription`
  entries (Info.plist or the build config). Each one gets a plain reason.
- **Connections:** every web address the app contacts. Grep the source for
  URLs and network calls. Each one gets a purpose ("checks the licence",
  "downloads fonts from fonts.googleapis.com when you pick one").
- **Files:** what it reads and writes, and where.
- **What it never does:** the reassurances that are true, and that the code
  backs up ("never sends your designs anywhere", "no tracking").

## 4. Write the trust page

Write `SECURITY.md` in the project root (it's what people look for), with a
copy in `docs/release/<version>/`. Plain English, under a page:

```
# <App> <version>: what it does on your Mac

Made by <name / business>, <website>. Report a problem: <contact>.

## In one line
<what it is>

## What it asks for
- <permission>: <why>      (or: "No special permissions.")

## What it connects to
- <address>: <why, and when>      (or: "Nothing. It works fully offline.")

## What it stores, and where
- <data>: <where>

## What it never does
- <true, checked statement>

## Check it's the real thing
- Signed by: Developer ID Application: <name> (<team id>), notarised by Apple
- SHA-256 of <file>.dmg: <hash>
- What's inside: sbom.md / sbom.cdx.json
<open source: "Build it yourself: <steps>">

## Licence
<MIT for open source / your terms for closed: provided "as is", without warranty>
```

**If any of the app's code is obfuscated** (scrambled to protect licensing),
say so in the trust page, with the reason, and list what the readable main
process lets that code reach: which folders, which commands, which web
addresses. A vetter who finds obfuscation you didn't mention will assume the
worst; one who finds it explained, with limits they can check, usually won't.

Every line must be true **today**, checked against the code. If the user
wants to claim something the code doesn't back up, change the code or drop
the claim.

## 5. Licence and terms

- **Open source** (public or members-only): a `LICENSE` file. MIT is the
  usual choice; it already says "as is, without warranty".
- **Closed:** short terms shipped with the app, including the same "as is,
  without warranty" wording. Recommend the user has their terms checked
  professionally for a paid product. You're not giving legal advice.

## 6. The build (the user does this)

Give the user these one at a time, each with what it does and what they
should see. Fill in the real paths:

1. Their build command for the release, signed with their Developer ID.
2. Notarisation, through their build tool or
   `xcrun notarytool submit <file>.dmg --keychain-profile <profile> --wait`,
   then `xcrun stapler staple <file>.dmg`.
3. Checks, which you run once they paste the path:
   - `codesign --verify --deep --strict --verbose=2 <app>`;
   - `spctl --assess --type execute --verbose=4 <app>` should say
     `accepted` and `source=Notarized Developer ID`;
   - `shasum -a 256 <file>.dmg`: the fingerprint for the trust page.

If they don't have a Developer ID yet, say plainly what that means for
users (macOS warns them, and they have to right-click → Open), and record it
in the trust page.

## 7. Check it like a stranger would

If the `vet-app` kit is available, recommend the user runs it on the finished
DMG. Its verdict should match the trust page. Any difference is a bug in the
app or in the page: fix one of them.

## 8. Record it

`docs/release/<version>/` should now hold:
- `SECURITY.md` (the trust page);
- `sbom.md` and `sbom.cdx.json`;
- `checks.md`: the date, the threat-model result, the audit result, the
  licence decisions, the signing and notarisation output, the fingerprint,
  and the vet-app verdict if run.

List the files by name with a suggested commit message. The user commits,
then uploads the DMG (and SBOM) wherever they share it.
