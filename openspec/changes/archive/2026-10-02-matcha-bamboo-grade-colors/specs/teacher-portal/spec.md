# Spec Delta

## MODIFIED Requirements

### Requirement: Personal score color on the class board
The class board SHALL color each personal score numeral and its progress bar by semester grade, using the same colors as the distribution chart: 极差 `#C17C74`, 不及格 `#D0A56A`, 及格 `#6E98A0`, 良好 `#4E947C`, and 优秀 `#7C9A48`. The numeral MUST remain the numeric score.

#### Scenario: Score below 40 follows the grade
- **WHEN** a ranked student has a score below 40, including a negative score
- **THEN** a score below 0 uses `#C17C74`, and a score from 0 up to but not including 40 uses `#D0A56A`

#### Scenario: Score of 40 or above follows the grade
- **WHEN** a ranked student has a score of 40 or above
- **THEN** the row uses `#D0A56A` below 60, `#6E98A0` from 60 up to but not including 75, `#4E947C` from 75 up to but not including 90, and `#7C9A48` at 90 or above
