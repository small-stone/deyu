# score-grade Specification

## Purpose

Defines the five semester-score grades, their colors, and how student distribution charts, personal bars, and avatars follow those grades.

## Requirements

### Requirement: Five semester score grades
A student semester score SHALL map to exactly one grade: 优秀 at 90 or above, 良好 from 75 up to but not including 90, 及格 from 60 up to but not including 75, 不及格 from 0 up to but not including 60, and 极差 below 0. The comparison MUST use the stored score, including tenths, and MUST NOT round to an integer first.

#### Scenario: Ninety is 优秀
- **WHEN** a student score is 90
- **THEN** the grade is 优秀

#### Scenario: Just below ninety is 良好
- **WHEN** a student score is 89.9
- **THEN** the grade is 良好

#### Scenario: Seventy-five is 良好
- **WHEN** a student score is 75
- **THEN** the grade is 良好

#### Scenario: Just below seventy-five is 及格
- **WHEN** a student score is 74.9
- **THEN** the grade is 及格

#### Scenario: Sixty is 及格
- **WHEN** a student score is 60
- **THEN** the grade is 及格

#### Scenario: Zero is 不及格
- **WHEN** a student score is 0
- **THEN** the grade is 不及格

#### Scenario: A negative score is 极差
- **WHEN** a student score is below 0
- **THEN** the grade is 极差

### Requirement: Matcha bamboo grade colors
Each semester grade SHALL use one solid color that differs from the other four: 极差 `#C17C74`, 不及格 `#D0A56A`, 及格 `#6E98A0`, 良好 `#4E947C`, and 优秀 `#7C9A48`. A student avatar background SHALL use the matching light tint: `#F6EBE8`, `#F8F1E6`, `#E7F2F4`, `#E7F3EE`, and `#F1F5E6`.

#### Scenario: Ninety is bamboo
- **WHEN** a student score is 90 or above
- **THEN** the grade color is `#7C9A48` and the avatar background is `#F1F5E6`

#### Scenario: Eighty-six is matcha
- **WHEN** a student score is 86
- **THEN** the grade color is `#4E947C` and the avatar background is `#E7F3EE`

#### Scenario: Seventy-four is celadon
- **WHEN** a student score is 74
- **THEN** the grade color is `#6E98A0` and the avatar background is `#E7F2F4`

#### Scenario: Twelve is oat
- **WHEN** a student score is 12
- **THEN** the grade color is `#D0A56A` and the avatar background is `#F8F1E6`

#### Scenario: A negative score is bean paste
- **WHEN** a student score is below 0
- **THEN** the grade color is `#C17C74` and the avatar background is `#F6EBE8`

### Requirement: Grade color surfaces
A distribution bar, a personal score bar, a score numeral, and a scored student's avatar SHALL use that student's grade color. Buttons, selected chips, the tab bar, and the score ring MUST stay brand green `#0E8F7A`. A class-average bar below 40 MUST stay the existing orange and MUST NOT use the 不及格 color.

#### Scenario: Distribution and rank share a grade color
- **WHEN** a class board shows both the distribution chart and a student who scores 96
- **THEN** the 优秀 column and that student's numeral and bar are both `#7C9A48`

#### Scenario: Brand chrome stays green
- **WHEN** a parent or teacher screen shows a primary button, the selected tab, and the score ring beside a 良好 score
- **THEN** those chrome elements stay `#0E8F7A` and the 良好 score uses `#4E947C`

#### Scenario: Class average below 40 stays orange
- **WHEN** a class-average ranking row is below 40
- **THEN** that row stays orange and does not use `#D0A56A`

### Requirement: Distribution bars labeled by grade
A student distribution chart SHALL show five columns in this left-to-right order: 极差, 不及格, 及格, 良好, 优秀. Text under each bar MUST be the grade name plus its score range: 极差(&lt;0), 不及格(0-60), 及格(60-75), 良好(75-90), and 优秀(&gt;90). The student count MUST stay above the bar. Each bar MUST use its grade color.

#### Scenario: Labels are grade names
- **WHEN** a class or school student distribution chart is shown
- **THEN** the text under the bars reads 极差(&lt;0), 不及格(0-60), 及格(60-75), 良好(75-90), and 优秀(&gt;90)

### Requirement: Personal bar keeps the number and takes the grade color
A student ranking bar SHALL keep the numeric score beside the name and SHALL color that numeral and the bar with the student's grade color. The grade name MUST NOT replace the numeric score on the ranking row.

#### Scenario: High rank still shows the number
- **WHEN** a ranking row shows a student who scores 96
- **THEN** the row still shows 96, colored `#7C9A48`, and does not replace 96 with 优秀

### Requirement: Student avatar matches grade
A scored student's avatar SHALL use that student's grade color. A class row and a staff avatar MUST NOT be recolored by this grade rule.

#### Scenario: Roster avatar follows the score
- **WHEN** the roster shows a student who scores 96
- **THEN** that student's avatar uses `#7C9A48` / `#F1F5E6`

#### Scenario: Class row stays ungraded
- **WHEN** the admin class list shows a class such as 352
- **THEN** that row is not painted with a student grade color
