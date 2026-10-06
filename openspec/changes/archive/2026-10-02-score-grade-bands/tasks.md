# Tasks

## 1. Grade helper and colors

- [x] 1.1 Add `gradeOf(score)` to `miniprogram/utils/score-bar.js`, returning label and tone for the five bands, and keep `personalBarWidth` and `isLowScore`. Verify with `node -e` that 90 is 优秀/`gold`, 89.9 and 75 are 良好/`brand`, 74.9 and 60 are 及格/`sky`, 0 and 12 are 不及格/`coral`, -0.1 and -5 are 极差/`rose`, `personalBarWidth(-8)` is 8, and `isLowScore(39)` is true while `isLowScore(40)` is false.
- [x] 1.2 Add `--rose: #B4233C` and `--rose-soft: #F8E4E7` to every existing token block (`app.wxss`, `styles/ui.wxss`, `pages/teacher/main/index.wxss`, `pages/admin/main/index.wxss`, `pages/parent/main/index.wxss`), and add `gold` / `brand` / `sky` / `coral` / `rose` classes for distribution columns, rank fills, rank numerals, and student-row avatars and scores. Verify each token file contains `--rose`, the five tone classes exist, and `.col.low` / `.fill.low` are still present for class averages.

## 2. Distribution data and requirement text

- [x] 2.1 Point `demo-store.js` buckets at the five grade labels via `gradeOf`. Count non-352 class charts from the roster. Rewrite the 352 fixture to 极差 1、不及格 11、及格 8、良好 13、优秀 9 and the school fixture to 极差 12、不及格 162、及格 200、良好 230、优秀 152, each column carrying `tone`. Verify with `node -e` that 443’s 极差 includes 刘可 and 优秀 includes 钱进, 352 sums to 42 with 极差 1, the school sums to 756 with 极差 12, and 林晓 is still 96 and 王小明 is still -5.
- [x] 2.2 Update the two distribution lines in `docs/德育分数小程序-需求文档.md` (the score-distribution bullet and the matching table row) so they name the five grades and say the label under the bar is the grade, with the count still above the bar. Verify those lines no longer contain `<0`, `0–40`, or `81+`.

## 3. Student distribution and ranking bars

- [x] 3.1 On `components/tabs/teacher-board` and `pages/teacher/board`, color each distribution column by `tone`, put the grade name under the bar, and color the ranking numeral and bar by grade while still rendering `item.score`. Verify both wxml files show `item.label` under the bar, still show `item.score` on the rank row, and no longer use only `item.low` for student bars.
- [x] 3.2 On `components/tabs/admin-rank` and `pages/admin/rank`, use grade tones for individual rows and keep `isLowScore` / `low` plus the numeric average for class-average rows. Verify a class row still binds the average number and `low`, and an individual row binds the numeric score with a grade tone.
- [x] 3.3 Update the student `dist-bars` blocks in `designs/index.html` to five grade labels and five colors, counts still above the bars. Verify those blocks no longer contain `<0`, `0-40`, or `81+`.

## 4. Student avatars and score colors

- [x] 4.1 Pass `gradeOf` tones from `components/tabs/teacher-roster`, `pages/teacher/roster`, `components/tabs/teacher-home`, and `pages/teacher/home` into `student-row`, and color the row score with that tone instead of `score < 40`. Verify a 96-point student gets `gold` and a negative score gets `rose` in the data passed to the row.
- [x] 4.2 On `components/tabs/admin-overview` and `pages/admin/overview`, color each low-attention avatar by that student’s grade, and leave class-list rows without a grade tone. Verify the low-attention `tone` is no longer the literal `coral` for every row, and class rows still do not receive a grade tone.
- [x] 4.3 Color the avatar and current-score numeral on `pages/common/student-detail` and `pages/teacher/score` by grade, without adding a grade word. Verify both pages bind a grade tone and the visible score is still the number.

## 5. Parent grade label

- [x] 5.1 On `components/tabs/parent-home` and `pages/parent/home`, keep the score-ring number and show the grade from `gradeOf`. Verify 陈一诺 renders 86 and 良好, and switching to 陈一然 renders 74 and 及格.
- [x] 5.2 On `pages/parent/timeline`, keep the numeric score, show the grade beside it, and color the child avatar by grade. Verify 陈一诺 shows 86, 良好, and the brand tone.

## 6. Integration

- [x] 6.1 In the simulator, open 352 看板 and confirm the five grade labels, 林晓 96 in gold, and 王小明 -5 in darker red on a short bar; open 443 from admin and confirm 钱进 is gold and 刘可 is darker red; open the parent home and confirm 陈一诺 shows 86 and 良好; on class-average rank confirm a row still shows a numeric average such as 78.6.
