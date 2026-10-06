# Design

## Context

See proposal.md for motivation. The live form is `miniprogram/pages/teacher/score`. `onLoad` currently seeds amount `3`, reason `课堂助人为乐，主动帮助同桌整理文具`, and the flat `reasonTags` list from `demo-store.js`. `pickTag` writes only the tag into the reason. `setMode` changes the mode and leaves the form as-is. `adjustScore` rejects any reason shorter than 4 characters, which blocks the preset name 旷课. The amount field already keeps one decimal and submit stores the absolute value with the sign taken from the mode. S07 in `designs/index.html` and F-T03 in the requirements doc still show the old mixed tags under the reason field.

## Goals / Non-Goals

**Goals:**

- One preset catalog shared by the form, with add and deduct lists kept apart
- Tap fills both fields; the amount box stays a positive number
- Preset names pass the reason check, including 旷课

**Non-Goals:**

- Rewriting seeded score logs or semester-comment samples
- Changing one-decimal storage, the student header, or 查看详情
- Letting one tap add several presets together
- Cloud persistence

## Decisions

### 1. Replace `reasonTags` with signed preset lists

Store `scorePresets` on demo state as two arrays, in the order from the spec. Each item is `{ name, points }` where `points` is a positive number (`2`, `0.1`, `1`). Drop `reasonTags`. The page reads the list for the current mode and renders `name` plus a sign: `+` in add mode, `-` in deduct mode. `0.1` stays `0.1`, and whole numbers stay without a trailing `.0`.

**Why:** The old string list cannot carry a point value or a mode.  
**Alt:** Keep two string arrays and a separate point map — rejected because the name and the points would drift.

### 2. The amount box stores the absolute value

`pickTag` sets `amount` to the preset's positive `points` as text, `reason` to `name`, and `activeTag` to `name`. A later tap overwrites all three. Submit still does `mode === 'add' ? value : -value`. The existing digit filter stays, so a minus sign never lands in the box.

**Why:** Deduct mode already negates a positive amount. Writing `-2` into the box would be stripped or double-negated.  
**Alt:** Put the signed number in the box — rejected because `onAmount` removes non-digits.

### 3. Mode switch and first open clear the form

`onLoad` sets `amount` and `reason` to `''` and `activeTag` to `''`. `setMode` does the same clear whenever the mode actually changes. Manual edits after a tap do not clear the highlight; submit uses whatever is in the two fields.

**Why:** Leaving an add preset in deduct mode would submit the wrong sign. The current sample sentence is not in the new catalog.  
**Alt:** Keep the filled values across a mode switch — rejected by the spec.

### 4. Preset names skip the 4-character check

`adjustScore` accepts a trimmed reason when it equals any preset `name` in either list. Every other non-empty reason still needs at least 4 characters. Empty reasons still fail. 旷课 is the only preset under 4 characters, so typing that exact name also succeeds.

**Why:** The catalog name is the reason the teacher is asked to submit. Raising 旷课 to a longer sentence would not match the spec.  
**Alt:** Lower the minimum to 2 for every reason — rejected because a one-off word like 迟到 would then pass.

### 5. Move the chip block above 分值

In `index.wxml`, order becomes: mode switch, preset label and chips, 分值, 事由, buttons. The label is 加分事项 or 减分事项. Chip `wx:key` is the preset name. S07 shows the add-mode order and the four add chips, with no sample amount or sample reason. F-T03 replaces the old tag examples with this catalog and says a tap fills both fields.

**Why:** The teacher picks the item first, then sees the filled score.  
**Alt:** Leave 事由 above the chips — rejected because the request puts 事项 above 分值, and the reason is filled by the tap.

## Risks / Trade-offs

- [Switching mode throws away a half-edited reason] → The spec requires a clear. The teacher re-picks on the other mode.
- [A hand-typed 旷课 passes even in add mode] → Only that exact preset name is short enough to matter; other short text still fails.
- [Seven deduct chips wrap to two rows and push 事由 down] → The reason field already flexes. Do not shrink the chip text to one line.
- [`0.1` becomes `0.10000000000000001` in the input] → Format from the stored number with at most one decimal, not from raw float text.

## Migration Plan

Local demo only. Replace the tag list in place. Leave existing `logs` untouched. No rollback data step: restoring the old tags is a code revert.

## Open Questions

None.
