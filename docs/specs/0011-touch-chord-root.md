# 0011 — Edit an entered chord's root on the touch keypad

Status: approved for implementation on user report.

A tap on G while Ebmaj7b9 is selected highlights G but does not update the
written chord. The displayed chord, mobile keypad header and playback should
all use the stored edit, without requiring another quality tap.

## Acceptance

- On an existing written Ebmaj7b9, tapping G immediately produces Gmaj7b9.
  Choosing a new letter starts at natural, consistent with the keypad's
  existing new-letter behavior. Choosing sharp, flat or natural changes the
  accidental directly on an existing chord.
- A root or accidental edit preserves quality, extensions, any explicit bass
  spelling, and other slot flags. One Undo restores the prior written chord.
  Tapping the already-active spelling creates no Undo frame.
- Empty, inherited and N.C. slots still need an explicit root and quality to
  write a chord. Changing selection never writes an old root draft into
  another beat. Read-only stays unchanged.
- Preserve direct quality edits and the existing six-size browser suite.
  Keep data format and visible accidental tokens unchanged for this fix.

Source: operator phone report. GBrain: `projects/chordee`.
