# Design

## Context

See proposal.md for motivation. Grade paints already go through tone classes (`rose`, `coral`, `sky`, `brand`, `violet`) in `app.wxss`. Those class names are also wired to shared tokens: `--brand` paints buttons, the selected tab, and the score ring; `--coral` paints class-average rows below 40 and deduct markers; `--sky` paints the teacher role accent. `styles/ui.wxss` and the `.shell` token blocks in the three role main pages copy the same variables. `designs/index.html` uses the same class names on distribution columns, with extra gradients.

## Goals / Non-Goals

**Goals:**

- Point every grade surface at the five matcha/bamboo solids and their light tints.
- Leave `--brand` at `#0E8F7A` and leave the below-40 class-average orange on `--coral`.

**Non-Goals:**

- Renaming tone classes or changing `gradeOf` thresholds.
- Recoloring the palette-comparison cards at the top of the design HTML.
- Changing demo counts, labels, or bar widths.

## Decisions

### 1. Add grade tokens instead of rewriting `--brand` and `--coral`

Define these on every existing token block (`app.wxss` `page`, `styles/ui.wxss`, and the three role `.shell` blocks):

| Grade | Solid | Soft |
| --- | --- | --- |
| 极差 | `--grade-poor: #C17C74` | `--grade-poor-soft: #F6EBE8` |
| 不及格 | `--grade-fail: #D0A56A` | `--grade-fail-soft: #F8F1E6` |
| 及格 | `--grade-pass: #6E98A0` | `--grade-pass-soft: #E7F2F4` |
| 良好 | `--grade-good: #4E947C` | `--grade-good-soft: #E7F3EE` |
| 优秀 | `--grade-excellent: #7C9A48` | `--grade-excellent-soft: #F1F5E6` |

Grade rules for distribution columns, rank fills, rank numerals, avatar, and score numerals use these tokens. `.fill.low`, `.lo`, and other non-grade uses of `--coral` / `--brand` / `--sky` stay as they are.

**Why:** 良好 cannot keep using `--brand`, or the score ring and buttons become matcha. 不及格 cannot keep using `--coral`, or class averages below 40 become oat.  
**Alt:** Overwrite the five existing tokens — rejected because chrome and class averages share them.

### 2. Design HTML overrides the column classes only

In `designs/index.html`, the `.dist-bars .col.rose|coral|sky|brand|violet` backgrounds and count colors switch to the grade tokens. Hardcoded gradients such as `#B4233C` and `#6C4FD3` on those columns go away. `:root` `--brand`, `--coral`, `--sky`, and `--violet` stay, so role cards and buttons do not move. The palette board keeps its inline `--bar` colors.

**Why:** Phone screens share those column classes, so one rule updates every distribution chart.  
**Alt:** Edit each phone's inline colors — rejected because a later screen would keep the old purple.

## Risks / Trade-offs

- [A grade class still reads `var(--brand)` or `var(--violet)`] → Search those tone classes in `app.wxss`, `ui.wxss`, and `score/index.wxss` and point them at the grade tokens.
- [`score-grade-bands` still documents violet and brand green] → This change is the color source of truth; do not edit that change's files.
- [良好 `#4E947C` and 优秀 `#7C9A48` are both green] → They stay as specified; the bamboo is yellower and the matcha is deeper, which is the chosen pair.
