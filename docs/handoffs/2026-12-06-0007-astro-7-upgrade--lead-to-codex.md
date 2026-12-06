# Handoff 0007 — Upgrade Chordee to Astro 7.4.14

- **Type:** dispatch
- **Spec / plan:** [spec](../specs/0007-astro-7-upgrade.md) · [plan](../plans/0007-astro-7-upgrade.md)
- **Branch:** `orch/0007-astro-7-upgrade`
- **Base:** pinned PWA head `e8297448a15f1385e730575cdc88fc58cdf4f558`; integrate docs/CI at `6a1ec5615491fbe2bd6d90d6da7a9597fb4ed0a8`
- **Worktree:** T3 isolated

Implement AC1–AC4. Verify remote pins before beginning and do not rebase or push to either prerequisite branch. Node 22.23.5 is installed locally. Preserve feature behaviors and output. The upgrade may need changes that reflect a documented API or generated artifact difference, but don't relax a guard to make it green. Keep plain lockfile install as the default. Open a draft targeting the PWA branch locally as a stack, and record exact checks and limits. No secrets, deployment, Directus queries, or browser automation. If a true compatibility blocker remains, return results and alternatives rather than silently pinning Astro 6.

GBrain [Chordee](https://github.com/pepperhorn/personal-brain/blob/main/projects/chordee.md) records the old install conflict and intended fixes. The section titled Workflow baseline is historical, not an instruction to keep `--legacy-peer-deps` after this upgrade.
