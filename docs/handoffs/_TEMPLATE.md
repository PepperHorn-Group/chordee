# Handoff: K — <title> (<from> → <to>)

- **Date:** YYYY-MM-DD
- **Type:** dispatch | quick | return | review | park | human
- **Ledger:** NNNN · **Spec:** <path> · **Plan:** <path> (task Tn)
- **Branch:** orch/K-<slug> · **Worktree:** <path or "created by T3">
- **PR:** <url once opened>
- **Base commit:** <main HEAD before this handoff was committed>
- **Port (if running a server):** <PORT_BASE + NNNN*10 + N>
- **Status:** open | acked | closed

## Goal
<!-- One paragraph. What "done" looks like. -->
<!-- Type `quick`: fill in only Goal, Files you own, Acceptance criteria, and Verify with. -->

## Context you need
<!-- Links first. Inline only what removes ambiguity. Assume zero chat history. -->

## Scope
- **In:**
- **Out:**
- **Files you own:**
- **Do not touch:**

## Acceptance criteria
- [ ]

## Verify with
<!-- Map commands or manual checks to the acceptance criteria. For a changed user journey, name the entry point, role or fixture, and expected end state. Use the project's existing browser runner or preview. -->
```bash
```

## Known gotchas / decisions already made
<!-- Include relevant GBrain pages by name, or `GBrain: unavailable`. -->

## Open questions
<!-- For the receiver to answer, or for the sender to resolve before work starts. -->

---
## Receiver ack
<!-- Implementer fills this in FIRST and commits it on its branch (reviewers acknowledge in their PR comment instead): a restatement of the goal in their own words, plus any questions. "Blocked: <q>" is a valid ack. -->

---
## Return (implementer → lead; fill in when done, or in a separate …-to-lead.md)
- **Outcome:** done | partial | blocked
- **PR:** <url>
- **Commits:** <sha range>
- **What changed:**
- **Proof of done**
  - <Criterion> — <pass | fail | not run> on <tested SHA and environment> — <check, observed result, and evidence link or output>
  <!-- One entry per criterion. For click-throughs, include actions, observed end state, and viewport if relevant. Attach a trace or screenshot when useful. A screenshot alone does not prove a transition or persistence. -->
  <!-- For not run, say why. Report partial if a required pre-merge criterion remains unproven, or blocked if work cannot proceed. Name any separate staging, live, or device checks still pending. -->
- **Decisions made:** <anything a reviewer would ask "why?" about; flag any that deserve an ADR>
- **Out-of-scope issues found:**
- **Follow-ups:**
- **For GBrain (lead to promote):** <lessons or gotchas worth remembering across projects>
