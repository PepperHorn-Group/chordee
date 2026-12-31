# Handoff: 0039 — move from npm to pnpm (lead → codex)

- **Date:** 2026-12-31
- **Type:** quick
- **Ledger:** 0039 · **Spec:** none (quick) · **Plan:** none (quick)
- **Branch:** orch/0039-pnpm · **Worktree:** created by T3
- **PR:** none yet
- **Base commit:** d82ce0f · **PR base:** main
- **Port (if running a server):** 5590 and 5591
- **Lead thread:** mcp:launch:a45dd072ed29b484c8899e10e2ebaca1cbd83bb975e6d593a613cfe9ed91f81f
- **Bulletin:** `docs/handoffs/0039-notes.md` on the main branch. Missing means no notes yet
- **Status:** closed

## Goal
The project installs, builds, tests and ships with pnpm 10.33.0 instead of npm. The built site is the same as the one `main` builds. No dependency is upgraded, added beyond what the code already imports, or removed. The human approved this change of dependency tool.

## Files you own
`package.json`, `package-lock.json` (delete), `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `Dockerfile`, `.dockerignore`, `.github/workflows/ci.yml`, `astro.config.mjs`, `docs/verification.md`, `scripts/check-editor-browser.md`, the usage comments at the top of `scripts/check-editor-browser.mjs` and `scripts/check-compact-view.mjs`, and `scripts/check-pwa.mjs` (only to add an assertion, see below).

Change nothing else. `nginx.conf` should not need a change. Do not touch Coolify or any deployment.

## Requirements
- Create `pnpm-lock.yaml` with `pnpm import`, then delete `package-lock.json`. Set `packageManager` to `pnpm@10.33.0`.
- Compare **every** resolved version and peer binding with the old lockfile, because `pnpm import` can drop or rebind some. Include optional and platform packages. Fix differences without upgrading anything.
- Keep strict `node_modules`: no hoisting options. Declare each package the code or config really imports, at the version already installed. Don't pin Astro or adapter internals. `sharp` often needs declaring: check, don't assume.
- Allow install scripts only where needed (`onlyBuiltDependencies`). Any npm `overrides` belong in `pnpm-workspace.yaml`.
- pnpm passes flags straight through, so drop the `--` in pnpm commands you write. An empty test glob must still fail.
- Scripts that call `npm run` inside (`check:docs`) need a form that works under both npm and pnpm. Keep all script names.
- Docker: install the pinned pnpm through npm, not Corepack. Use `--frozen-lockfile`.
- CI: keep `ubuntu-latest` and the existing job name `verify`. Pin pnpm to 10.33.0. Keep every check it runs, and don't let the test step pass when the script is missing.
- This repo is public. Keep private project names, hosts, and private network addresses out of commits, the handoff and the PR.

## Known trap
`astro.config.mjs` names the `chordl-smplr` chunk by matching `/@pepperhorn/chordl-react/node_modules/smplr/` in the module path. pnpm's paths are different, so the rule would silently stop matching. The service worker would then precache that chunk, and `scripts/check-pwa.mjs` would still pass, because it only rejects the new name. The nested copy is smplr 0.18.1 and the root one is 0.20.0. Keep them told apart, and add an assertion to `check-pwa.mjs` that fails when the rename stops working. Look for other code that assumes a flat `node_modules`.

## Acceptance criteria
- [ ] AC1: every version and peer binding matches the old lockfile, or each difference is listed with the reason it can't be avoided.
- [ ] AC2: every bare import in source, scripts and config is a declared dependency. No hoisting options.
- [ ] AC3: from a clean clone of the branch, `pnpm install --frozen-lockfile` and all the checks below pass.
- [ ] AC4: the production image builds from a clean clone and serves. Compare it with an image built from `main`: the same pages, the same assets (ignoring content hashes), the same service worker precache list (ignoring hashes), and image size. Explain every difference. Run the containers on ports 5590 and 5591, then remove only the containers and images you made (name them `chordee-0039-*`). No production secrets or data.
- [ ] AC5: state whether the site serves Astro's `/_image`. If it does, request a real one from the built image.
- [ ] AC6: `npm run check`, `npm run check:docs`, `node scripts/check-pwa.mjs` and `npm test` also work on the pnpm install, because the merge gate still runs `main`'s npm form.

## Verify with
```bash
pnpm install --frozen-lockfile
pnpm run check
pnpm run check:docs
node scripts/check-pwa.mjs
pnpm test
docker build -t chordee-0039-candidate .
```
Must-not-break check: the first worker install skips the unused chordl code. With `astro.config.mjs` left unchanged on the pnpm install, your new `check-pwa.mjs` assertion should fail. With the fix it should pass.

Use Node 22.23.5.

---
## Receiver ack

I will migrate the install, build, test, CI and image workflows to pnpm 10.33.0 within the listed files. I will compare the dependency graphs and production images, verify npm-form merge checks, and prove the PWA check catches a lost chunk name. I will return the evidence on a draft PR against main.

---
## Return (implementer → lead; write it in a separate …-codex-to-lead.md)
