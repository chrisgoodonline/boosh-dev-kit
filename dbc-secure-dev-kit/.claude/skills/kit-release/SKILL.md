---
name: kit-release
description: Get a release ready for the user to ship. Covers the Later list, version and changelog, a security check, kit-share (trust page, SBOM, signing checks), scans and the hand-test list, and the user's ship commands one at a time. The user pushes, tags and publishes.
---

# Release

1. **Step back.** Say in a line or two:
   - what's in this release;
   - whether anything is stuck or half done;
   - what becomes public: the files in the package, the release notes, the
     repo history.
2. **The "Later" list** in `docs/notes.md`: go through it with the user. For
   each item, the user decides: fix it now, keep it for later, or accept it
   with a written reason.
3. **Version and changelog:**
   - bump the version everywhere it lives;
   - date the changelog entry;
   - write plain customer notes with no `@`.
4. **`kit-security` on the release:**
   - the release gate and Review checklist in `docs/threat-model.md`;
   - the accepted risks: are they still acceptable?
   - the diff since the last release;
   - no secrets in what ships;
   - the dependency changes since then;
   - any workflow or signing changes.

   Any High-rated threat, or a NEEDS OUTSIDE REVIEW verdict: give the user the
   full prompt for an outside review (such as Codex) before they ship.
5. **`kit-share`:** the SBOM, what the app touches, the trust page
   (`SECURITY.md`), the licence and terms, and the record in
   `docs/release/<version>/`. Its security re-check is step 4 here. Its
   build, signing and fingerprint checks happen in step 8.
6. **Full test suite and typecheck,** once.
7. **Commit** the release prep, adding files by name.
8. **Give the user their steps one at a time,** each with what it does and
   what they should see. Wait for each result before giving the next:
   - push and tag;
   - check the CI build;
   - signing and notarisation (`kit-share` step 6), then the fingerprint into
     the trust page;
   - hashes and scans of the exact built files (a rebuild invalidates them);
   - optionally, `vet-app` on the finished DMG: its verdict should match the
     trust page;
   - the hand tests on each platform;
   - publish.
9. **After shipping,** update `docs/notes.md`: the release, what went
   wrong, and what moves to "Later".
