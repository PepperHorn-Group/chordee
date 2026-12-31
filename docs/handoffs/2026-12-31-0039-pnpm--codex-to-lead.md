# Handoff 0039 — move from npm to pnpm

- **Date:** 2026-12-31
- **Type:** return
- **Branch:** `orch/0039-pnpm`
- **PR base:** `main`
- **Dispatch:** [Lead handoff](2026-12-31-0039-pnpm--lead-to-codex.md)

## Return

- **Outcome:** done
- **PR:** [Draft for orch/0039-pnpm](https://github.com/PepperHorn-Group/chordee/pulls?q=is%3Apr+head%3Aorch%2F0039-pnpm)
- **Commits:** `9be9e01..b606b64` plus this handoff
- **Self-check:** 0 found and fixed
- **What changed:** pnpm 10.33.0 now installs, checks, builds and tests the project in CI and Docker. The Astro build resolves the sampler from `chordl-react` before naming its chunk. The PWA check verifies that the named chunk exists and stays out of the first install.

### Proof of done

- **AC1 — pass.** Compared the npm lock at `9be9e01` and pnpm lock at `b606b64`. All 589 separately fetched name/version pairs and their tarball integrities match, including 98 packages constrained by OS or CPU. The 40 direct resolutions match the previous npm install, including the newly declared Rolldown. All matched dependency and peer edges resolve to the same versions, with the lock representation differences below. pnpm records glibc or musl constraints for 42 Linux entries that npm's lock leaves implicit.
  - npm itemizes six dependencies inside `@tailwindcss/oxide-wasm32-wasi@4.2.4`. pnpm records the bundle by tarball integrity. Verified these internal manifests in that same tarball: `@emnapi/core@1.8.1`, `@emnapi/runtime@1.8.1`, `@emnapi/wasi-threads@1.1.0`, `@napi-rs/wasm-runtime@1.1.1`, `@tybys/wasm-util@0.10.1`, and `tslib@2.8.1`.
  - pnpm records Sharp's optional `@types/node@25.6.0` binding from its peer metadata. npm records only the optional peer metadata in Sharp's entry and resolves the same type package at the root. The version and native binaries match.
- **AC2 — pass.** Checked the bare source, script and config imports, Astro type references, and CSS imports. Declared the browser layout runner's existing `rolldown@1.3.4` as a dev dependency. The optional Playwright runner keeps its documented separate install. Astro resolves its own optional Sharp 0.35.6 and loads the prebuilt Linux native library from the pnpm install. The workspace adds no hoisting settings and allows zero dependency build scripts. The macOS `fsevents` tarball also contains its prebuilt binary.
- **AC3 — pass on clean clone of `b606b64`.** Ran the frozen install and the full pnpm check sequence on Node 22.23.5. Astro checked 204 files with zero errors and warnings. The docs index linked all seven articles, the PWA check passed, and Vitest passed 411 tests across 24 files. An unmatched filter and a package with a missing test script both exited nonzero.
- **AC4 — pass on Docker Linux amd64.** Built `chordee-0039-main` from `9be9e01` and `chordee-0039-candidate` from the clean clone. Both reached healthy and served all 49 files, including nine Astro pages and nginx's error page, on ports 5590 and 5591. Both had the same normalized file inventory and the same ordered 39-entry worker precache list. Four icon entries occur both with and without a leading slash, so the browser cached 35 distinct URLs.
  - After normalizing filenames and worker revisions, only `ChordChartEditor.js`, `select.js` and `PdfExportDialog.js` differed in content. A Rolldown module inventory showed the editor and select chunks shared five duplicate copies of Radix Slot and one of Radix Primitive. PDF kept the same module inventory and received new minified bindings for its imports from those chunks. The static payload fell from 4,193,289 to 4,187,469 bytes. The image fell from 80,359,841 to 80,350,756 bytes, with the delta confined to the static asset layer.
  - At 1280×800 in Chromium, both images hydrated the editor, opened View options, accepted Zoom In, installed the worker without fetching the deferred sampler or PDF, and reloaded the editor and a docs article offline. Both direct high-port mappings emitted the same nginx redirect that dropped the mapped port. The browser replay used a local proxy to keep those redirects on the browser's origin.
- **AC5 — pass.** The static build has no Astro image endpoint. On both images, `/_image` with an icon resize query returned the editor HTML fallback.
- **AC6 — pass on the pnpm-installed clean clone.** All four npm-form merge commands passed. Vitest passed the same 411 tests across 24 files.
- **Must-not-break — pass.** On the pnpm install with the original Astro chunk rule, the build produced 40 precache entries. The new PWA check failed at `Expected one chordl-smplr chunk so the worker can exclude it from precache`. With the fixed rule, the check passed and the worker manifest returned to 39 entries.
- **Reverification.** Reviewed the full diff, ran orch-deslop with no code cleanup needed, and reran the frozen install, Astro check, docs, PWA, Vitest and Docker build. Scope audit found only the listed files and the two handoffs.

### Decisions made

- The import would have rebound `cmdk@1.1.1` to Radix Primitive 2.1.4. A scoped override preserves its npm binding at 2.1.3.
- `check:docs` calls Astro directly so both package managers can run it using the same local binary.
- The only global npm install in CI and Docker bootstraps the pinned pnpm CLI.
- Assumptions: none.

### Out-of-scope issues found

- nginx drops the mapped port from absolute directory redirects when the container is tested through a bare high-port mapping. The baseline and candidate behaved the same way.

### Follow-ups

- Draft review and CI at the opened PR are the remaining merge gates.

### For GBrain (lead to promote)

- `pnpm import` may select a different already-locked version for a transitive consumer. Compare each dependency edge as well as the version inventory.
