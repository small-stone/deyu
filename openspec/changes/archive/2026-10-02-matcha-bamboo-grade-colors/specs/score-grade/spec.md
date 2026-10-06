# Spec Delta

## Purpose

Defines the five semester-score grade colors so charts, bars, numerals, and avatars share the matcha and bamboo palette.

## ADDED Requirements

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
