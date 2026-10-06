# Spec Delta

## MODIFIED Requirements

### Requirement: Personal score color and scale on the school rank
The individual ranking board SHALL use the same personal score grade colors and bar scale as the class board. Bar width MUST use the fixed 0–100 scale. A score of 0 or below MUST use only the shortest visible bar, and a higher score MUST NOT have a shorter bar than a lower score. The ranking numeral MUST remain the numeric score, colored by grade: 极差 `#C17C74`, 不及格 `#D0A56A`, 及格 `#6E98A0`, 良好 `#4E947C`, and 优秀 `#7C9A48`.

#### Scenario: Low-score attention matches the shared scale
- **WHEN** the admin views 低分关注 containing scores -8, -5, and 12
- **THEN** -8 and -5 use `#C17C74`, 12 uses `#D0A56A`, the 12-point bar is short rather than full, and the -8 bar is not longer than the -5 bar

#### Scenario: High scores use bamboo and stay long
- **WHEN** the admin views 高分榜 for a student scoring 90 or above
- **THEN** that row's numeral and bar use `#7C9A48`, the numeral is still the numeric score, and the bar is near the full track
