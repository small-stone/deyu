# Spec Delta

## Purpose

Defines the five semester-score grades, their colors, and how student distribution charts, personal bars, and avatars follow those grades.

## ADDED Requirements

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

### Requirement: Distinct grade colors
Each grade SHALL use one color that is different from the other four. 优秀 MUST be violet, 良好 MUST be the brand green, 及格 MUST be sky blue, 不及格 MUST be coral, and 极差 MUST be a darker red that is not coral. The same grade MUST use that same color on a distribution bar, a personal score bar, the score numeral, and the student avatar.

#### Scenario: 优秀 and 良好 differ
- **WHEN** one student scores 96 and another scores 86
- **THEN** the first uses violet and the second uses brand green

#### Scenario: 极差 is not coral
- **WHEN** one student scores -5 and another scores 12
- **THEN** the negative score uses the darker red and the 12-point score uses coral

### Requirement: Distribution bars labeled by grade
A student distribution chart SHALL show five columns in this left-to-right order: 极差, 不及格, 及格, 良好, 优秀. Text under each bar MUST be the grade name plus its score range: 极差(&lt;0), 不及格(0-60), 及格(60-75), 良好(75-90), and 优秀(&gt;90). The student count MUST stay above the bar. Each bar MUST use its grade color.

#### Scenario: Labels are grade names
- **WHEN** a class or school student distribution chart is shown
- **THEN** the text under the bars reads 极差(&lt;0), 不及格(0-60), 及格(60-75), 良好(75-90), and 优秀(&gt;90)

### Requirement: Personal bar keeps the number and takes the grade color
A student ranking bar SHALL keep the numeric score beside the name and SHALL color that numeral and the bar with the student's grade color. The grade name MUST NOT replace the numeric score on the ranking row.

#### Scenario: High rank still shows the number
- **WHEN** a ranking row shows a student who scores 96
- **THEN** the row still shows 96, colored violet, and does not replace 96 with 优秀

### Requirement: Student avatar matches grade
A scored student's avatar SHALL use that student's grade color. A class row and a staff avatar MUST NOT be recolored by this grade rule.

#### Scenario: Roster avatar follows the score
- **WHEN** the roster shows a student who scores 96
- **THEN** that student's avatar is violet

#### Scenario: Class row stays ungraded
- **WHEN** the admin class list shows a class such as 352
- **THEN** that row is not painted with a student grade color
