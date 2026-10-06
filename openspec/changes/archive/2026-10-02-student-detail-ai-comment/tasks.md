# Tasks

## 1. Design mockups

- [x] 1.1 Update `designs/index.html` S07 score-adjust screen with a 「查看详情」 control on the student head card and verify the nav chip list / screen label still match the page chrome
- [x] 1.2 Add a student-detail screen block to `designs/index.html` (head card, comment block above timeline with generate/copy for teacher, timeline list) and verify it is reachable from the page nav
- [x] 1.3 Add a short parent-state note or second state on the detail mock showing empty comment block hidden, and verify the mock text states parent hides when unset

## 2. Demo data and mock generator

- [x] 2.1 Extend `demo-store` with per-student `semesterComment` (null by default), getters/setters, and verify reading/writing in the console or a tiny page load leaves other seeded fields intact
- [x] 2.2 Add a local mock comment generator (templates from name, score, recent log reasons; at least two variants) and verify calling it twice can yield different paragraphs for regenerate

## 3. Teacher score adjust entry

- [x] 3.1 Confirm roster / home student taps open score adjust (fix if any path still defaults to detail only) and verify tapping a roster student lands on score adjust with that student selected
- [x] 3.2 Add 「查看详情」 on `pages/teacher/score` navigating to `pages/common/student-detail` with the current student id and verify the tap opens detail for that student

## 4. Shared student detail + roles

- [x] 4.1 Enhance `pages/common/student-detail` with the comment block above the timeline; show generate/copy/regenerate only when `getRole() === 'teacher'` and verify teacher sees controls while admin does not
- [x] 4.2 Wire generate to mock generator + store, copy via `wx.setClipboardData` with toast, regenerate to replace text, and verify the three actions update UI / clipboard as expected
- [x] 4.3 On parent score timeline (`pages/parent/timeline` or equivalent), show read-only comment above timeline when store has text and hide the block when null; verify both states after teacher generate and after clearing comment

## 5. Integration check

- [x] 5.1 Walk teacher: roster → score adjust → 查看详情 → 生成 → 复制 → switch to parent → open timeline and see comment; clear comment and confirm parent block hidden; admin opens detail with no generate — verify each step in the simulator
