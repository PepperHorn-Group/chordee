# Handoff 0001 — Docs and CI

- **Type:** dispatch
- **Spec / plan:** [spec](../specs/0001-docs-and-ci.md) · [plan](../plans/0001-docs-and-ci.md)
- **PR:** https://github.com/pepperhorn/chordee/pull/1
- **Pinned PR head:** `1ba0a470b09e02fb07eff2e2d0ba15150a807598`
- **Main baseline:** `0738c9b64d060d2753a5a6b3df4de3bdeef3b3e1`
- **Branch:** `codex/astro6-docs` (use a distinctly named local branch)

Claude approved the existing docs fix. The original route check only requires one article and no automation runs it. Implement AC1–AC3. Integrate current main into the pinned branch so the new head is current. Fail if either remote SHA changed before starting or there are conflicts. Use a regular fast-forward push to the same PR branch. Do not push main, amend reviewed commits, enable deployments, or use secrets. Leave the PR draft. Note exact proof and scoped file audit in your return handoff.

Known gotcha: [GBrain Chordee](https://github.com/pepperhorn/personal-brain/blob/main/projects/chordee.md). A clean plain npm ci fails because the locked PWA plugin only declares Astro 1–5 peers. Use Node 22 and the existing Docker-compatible flag, not a dependency upgrade in this PR.
