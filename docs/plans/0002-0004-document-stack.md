# Merge plan — 0002 to 0004 chord entry and document transitions

- **Depends on:** the combined Astro/PWA PR #7 on main. Pin the resulting main SHA before dispatch.
- **PR stack:** [#2](https://github.com/pepperhorn/chordee/pull/2) → [#3](https://github.com/pepperhorn/chordee/pull/3) → [#4](https://github.com/pepperhorn/chordee/pull/4).

Merge the current main into #2, the updated #2 into #3, and the updated #3 into #4 without rewriting history. Resolve the known npm lockfile conflict by preserving the verified Astro 7 dependency tree, then regenerating from the combined manifest so the stack keeps its existing Vitest test script and dependency. Run plain npm ci and confirm the resolved Astro and PWA versions remain in place. Dry merge evidence showed an overlapping lockfile with an automatically merged package manifest.

Review each new head against its actual base. Verify the combined #4 tree proves a read-only share can start a new editable chart and that review #3’s guard applies to the shared document. Retain the chord entry, Nashville, and Undo/Redo tests. The Properties panel's older Nashville display may be addressed as a scoped follow-up.

Only land the stack in this order after passing CI and exact-head approval:

1. Merge #4 into #3’s feature branch and verify the resulting #3 head.
2. Merge #3 into #2’s feature branch and verify the resulting #2 head.
3. Merge #2 into main, then rerun install, type check, docs, PWA artifacts, and full tests.

Do not publish the standalone #3 branch to main. Do not alter share ownership or backend permissions. Keep local/browser/service verification boundaries explicit.
