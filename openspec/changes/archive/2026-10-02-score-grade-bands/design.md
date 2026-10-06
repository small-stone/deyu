# Design

## Context

See proposal.md for motivation. Live screens are the tab components inside `pages/teacher/main`, `pages/admin/main`, and `pages/parent/main` (`styleIsolation: shared`, so chart styles come from `app.wxss`). Admin class taps open the registered page `pages/teacher/board`. Unregistered copies (`pages/teacher/home`, `pages/teacher/roster`, `pages/admin/rank`, `pages/admin/overview`, `pages/parent/home`) still mirror those tabs.

Distribution today is five numeric buckets in `demo-store.js` (`<0`, `0-40`, `41-60`, `61-80`, `81+`). Personal bars use `isLowScore` (`score < 40`) plus `personalBarWidth`. Avatars use `tone` of `coral` or `sky`, otherwise brand green. Class 352’s chart is a 42-person fixture, not its six named students. The school chart is a 756-person fixture.

## Goals / Non-Goals

**Goals:**

- One grade function shared by charts, bars, avatars, and parent labels
- Five visible colors, including a new darker red for 极差
- Roster-backed class charts counted from students; 352 and school charts stay fixtures with new labels

**Non-Goals:**

- Changing `personalBarWidth` or the class-average bar rule (orange only when the average is below 40)
- Replacing ranking numerals with grade words
- Rebuilding the 352 or school fixture from the short named roster
- Cloud functions or persisted grades

## Decisions

### 1. Extend `score-bar.js` instead of a new module

Add `gradeOf(score)` beside `personalBarWidth`. It returns the grade key, the Chinese label, and a tone name. Keep `isLowScore` only for class-average rows.

Thresholds, using the stored number and not a rounded integer:

| Score | Label | Tone |
| --- | --- | --- |
| ≥ 90 | 优秀 | `violet` |
| ≥ 75 and < 90 | 良好 | `brand` |
| ≥ 60 and < 75 | 及格 | `sky` |
| ≥ 0 and < 60 | 不及格 | `coral` |
| < 0 | 极差 | `rose` |

**Why:** Call sites already import this file. A second helper would drift.  
**Alt:** Fold grades into `isLowScore` — rejected because class averages still use the old “below 40” rule.

### 2. Reuse four existing tokens and add rose for 极差

优秀 violet `#6C4FD3` with `--violet-soft: #EFEAFF`, 良好 brand `#0E8F7A`, 及格 sky `#4A90A4`, 不及格 coral `#E07A5F`, 极差 `--rose: #B4233C` with `--rose-soft: #F8E4E7`. Avatar background uses the matching soft token; bars and numerals use the solid token. The existing `--gold` token stays on role cards and non-grade decorations.

Add the variables everywhere the token block is copied: `app.wxss`, `styles/ui.wxss`, and the `page` blocks in `pages/teacher/main`, `pages/admin/main`, and `pages/parent/main`. Add tone classes for distribution columns, `.bar .fill`, rank numerals, and `student-row` avatars and scores. Leave `.low` in place for class-average rows.

**Why:** Violet stays distinct from brand green, sky, coral, and rose. The old gold token stays on role cards so this grade does not repaint them.  
**Alt:** Keep 优秀 on the existing gold token — rejected because that mustard reads dull on the teal background and sits too close to the warm fail colors.

### 3. Distribution columns carry a tone, not a `low` flag

`DIST_LABELS` stays the bare names `极差`, `不及格`, `及格`, `良好`, `优秀` so counts still key off `gradeOf().label`. Each column is `{ label, range, count, height, tone }`. Chart text under the bar is the name plus `range`: `(<0)`, `(0-60)`, `(60-75)`, `(75-90)`, `(>90)`. Height stays `max(8, round(count / max * 52))`.

Non-352 classes keep using `distributionFromStudents`. Class 352 and the school chart stay handwritten fixtures. 极差 stays 1 and 12. The other counts are a demo split that preserves the old totals, because the old buckets do not line up with 60 / 75 / 90:

- 352 (total 42): 极差 1, 不及格 11, 及格 8, 良好 13, 优秀 9
- School (total 756): 极差 12, 不及格 162, 及格 200, 良好 230, 优秀 152

Named scores do not change: 352 high/low remain 林晓 96 and 王小明 -5.

**Why:** The 42- and 756-person charts are illustrations. Recomputing them from the named roster would empty most columns and contradict the existing demo scale.  
**Alt:** Map old buckets onto new labels — rejected because 61–80 and 81+ each cross a grade boundary.

### 4. Where the grade word is added

Parent home score ring and parent timeline keep the digits and add the grade label under or beside them. Ranking rows, roster scores, student detail, and the score-adjust header keep the number and only change color. Class-list rows and the teacher’s own avatar are not graded.

Update both the live tab and its unregistered mirror when a mirror exists, plus `pages/teacher/board`, `pages/parent/timeline`, `pages/common/student-detail`, and `pages/teacher/score`.

**Why:** The parent request is to add a label where the score is shown. Rank rows still need the number to tell 96 from 91.  
**Alt:** Put the grade word under every personal bar — rejected because that hides the score the rank is sorted by.

## Risks / Trade-offs

- [352 and school column counts are a chosen split, not a census] → Spec only locks the 极差 count and the total. Document the other four numbers here so implementation does not invent a second split.
- [A page that redeclares tokens without `--rose` paints 极差 as transparent] → Add the variable to every existing token block, not only `app.wxss`.
- [Updating a tab and forgetting its page copy leaves an old five-bucket chart] → Tasks list each live file and its mirror.
- [Class-average rows share the rank-row markup] → Set `tone` only for student rows; class rows keep `low` from `isLowScore`.

## Migration Plan

Demo-only. No stored grade field and no cloud deploy. Rollback is reverting the change. Existing student scores stay as they are; only the derived label and color change.

## Open Questions

None. Boundary scores, the five colors, and the fixture counts are fixed above.
