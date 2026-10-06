# Tasks

## 1. Grade tokens and miniprogram paints

- [x] 1.1 Add the five grade solids and soft tints from design.md to every token block in `miniprogram/app.wxss`, `miniprogram/styles/ui.wxss`, `pages/parent/main/index.wxss`, `pages/teacher/main/index.wxss`, and `pages/admin/main/index.wxss`. Leave `--brand` at `#0E8F7A` and `--coral` at `#E07A5F`. Verify each file contains `--grade-excellent: #7C9A48` and still contains `--brand: #0E8F7A`.
- [x] 1.2 Point grade tone rules (`rose`, `coral`, `sky`, `brand`, `violet` on distribution columns, rank fills, rank numerals, avatars, and score numerals) in `app.wxss` and `styles/ui.wxss` at the grade tokens. Leave `.fill.low`, `.col.low`, `.lo`, and `.score.lo` on `--coral`. Verify `.col.brand .b` uses `var(--grade-good)` and `.fill.low` still uses `var(--coral)`.
- [x] 1.3 Retarget the same grade classes in `components/student-row/student-row.wxss`, `pages/teacher/score/index.wxss`, and `pages/common/student-detail/index.wxss`. Verify those files no longer contain `#6C4FD3` or `#B4233C`, and `.score.lo` in the student row is still `#E07A5F`.

## 2. Design screens

- [x] 2.1 In `designs/index.html`, add the same grade tokens and point `.dist-bars .col.rose|coral|sky|brand|violet` at them, removing the old gradients on those columns. Leave `:root` `--brand` / `--coral` / `--sky` / `--violet` and the palette-board inline colors unchanged. Verify `.col.violet .b` uses `var(--grade-excellent)` and the palette card still contains `#6C4FD3`.
