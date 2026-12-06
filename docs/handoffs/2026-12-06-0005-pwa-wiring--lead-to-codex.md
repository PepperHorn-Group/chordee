# Handoff 0005 — PWA wiring

- **Type:** dispatch
- **Spec / plan:** [spec](../specs/0005-pwa-wiring.md) · [plan](../plans/0005-pwa-wiring.md)
- **Branch:** `orch/0005-pwa-wiring`
- **Application baseline:** `0738c9b64d060d2753a5a6b3df4de3bdeef3b3e1`
- **Worktree:** created by T3

Implement the spec and plan, write the acknowledgement and return proof, and open a draft PR to main. Do not pull locally committed scaffold changes into the runtime diff. No deploy, live testing, secrets or browser automation. Node 22 build artifacts are sufficient for the wiring acceptance; report device and browser checks as unverified. Baseline main has an unrelated Astro docs type error fixed separately in #1.

[Chordee in GBrain](https://github.com/pepperhorn/personal-brain/blob/main/projects/chordee.md) records the initial artifact inspection. Workbox already precaches `/`, so do not change the fallback just because it doesn't list `index.html`.
