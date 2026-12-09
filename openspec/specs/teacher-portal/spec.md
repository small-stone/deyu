# teacher-portal Specification

## Purpose

Supports class creation, manual roster entry, the class home, roster search, score adjustment, and the class ranking board for a teacher's assigned class. Class data is saved in the cloud.

## Requirements

### Requirement: Empty-state create class
When the teacher has no class, the teacher portal SHALL show a create-class guide requiring a class code before class management features become available.

#### Scenario: Teacher with no class
- **WHEN** the teacher has no assigned class
- **THEN** the system shows the create-class screen

#### Scenario: Submit create class
- **WHEN** the teacher submits a valid class code
- **THEN** the system creates the class and opens its roster tab

### Requirement: Empty roster and first student
When a class has zero students, the roster SHALL show an empty state and allow the teacher to add a student manually.

#### Scenario: Class with zero students
- **WHEN** the teacher opens a newly created class roster
- **THEN** the roster shows no students and offers an add entry

#### Scenario: Add a student manually
- **WHEN** the teacher saves a valid student name
- **THEN** one student is added to the current class and appears in the roster

### Requirement: Class home
The teacher portal SHALL show the current class with its average, today's changes, high and low scores, a student attention list, and shortcuts to the roster and board. The class home SHALL represent an empty class without numeric averages or extrema.

#### Scenario: Enter the home of a class with students
- **WHEN** the teacher opens the class home after recording students or adjusting scores
- **THEN** the system shows the current student count and score statistics for that class

### Requirement: Roster management screen
The teacher portal SHALL provide a roster screen with name search, a student list showing names and scores, and a manual add entry. Each student's avatar and score numeral MUST use that student's semester grade color. Excel import SHALL match on student names and stop when duplicate names make the match ambiguous.

#### Scenario: Open roster
- **WHEN** the teacher opens 花名册
- **THEN** the system shows the students currently recorded in the class

#### Scenario: Roster colors follow grades
- **WHEN** the roster includes a student at 96, a student at 86, and a student below 0
- **THEN** their avatars and score numerals use `#7C9A48`, `#4E947C`, and `#C17C74` respectively

### Requirement: Score adjust screen
The teacher portal SHALL provide a score adjust flow: selected student, add/deduct mode, a mode-specific preset list placed above the amount field, a positive amount, a required reason, and confirmation that saves the updated score and new log together in the cloud. Add mode MUST list only these presets, in this order: 月内无迟到早退 +2, 月内跑操全勤 +2, 积极劳动 +0.1, 文明宿舍 +1. Deduct mode MUST list only these presets, in this order: 跑操课间操缺勤 -2, 迟到早退 -1, 旷课 -2, 集体活动缺席 -2, 上课睡觉 -1, 乱扔垃圾 -2, 卫生不合格 -1. The screen MUST NOT list 助人为乐, 值日优秀, 拾金不昧, 迟到, or 课堂违纪. Tapping a preset MUST write its absolute value into the amount and its name into the reason, replacing any previous preset fill. The teacher MUST still be able to edit the amount and reason before confirm. Switching mode MUST clear the selected preset, the amount, and the reason. Opening the screen MUST start with no preset selected and with empty amount and reason. The amount field SHALL accept positive numbers with at most one decimal place; stored score and log delta MUST keep one-decimal precision. A preset name SHALL be a valid reason even when it is shorter than 4 characters. A hand-typed reason that is not a preset name MUST contain at least 4 characters.

#### Scenario: Add mode lists only add presets
- **WHEN** the teacher opens score adjust in add mode
- **THEN** the preset list above the amount field shows 月内无迟到早退 +2, 月内跑操全勤 +2, 积极劳动 +0.1, and 文明宿舍 +1, and does not show any deduct preset or the old tags 助人为乐, 值日优秀, 拾金不昧, 迟到, or 课堂违纪

#### Scenario: Deduct mode lists only deduct presets
- **WHEN** the teacher switches to deduct mode
- **THEN** the preset list shows only 跑操课间操缺勤 -2, 迟到早退 -1, 旷课 -2, 集体活动缺席 -2, 上课睡觉 -1, 乱扔垃圾 -2, and 卫生不合格 -1

#### Scenario: Tap a preset fills amount and reason
- **WHEN** the teacher taps 文明宿舍 +1 in add mode
- **THEN** the amount becomes 1 and the reason becomes 文明宿舍

#### Scenario: Another tap replaces the fill
- **WHEN** the teacher has tapped 文明宿舍 and then taps 积极劳动
- **THEN** the amount becomes 0.1 and the reason becomes 积极劳动

#### Scenario: Edited values are what get submitted
- **WHEN** the teacher taps 文明宿舍, changes the amount to 2 and the reason to 文明宿舍加分, and confirms
- **THEN** the system applies +2 with reason 文明宿舍加分

#### Scenario: Switching mode clears the form
- **WHEN** the teacher has filled an add preset and then switches to deduct
- **THEN** no preset is selected and both the amount and the reason are empty

#### Scenario: Screen opens empty
- **WHEN** the teacher opens score adjust
- **THEN** no preset is selected, the amount is empty, and the reason is empty

#### Scenario: Submit a one-decimal preset
- **WHEN** the teacher taps 积极劳动 and confirms
- **THEN** the system applies +0.1, stores the score and log delta at one-decimal precision, and shows success feedback

#### Scenario: Submit a short preset name
- **WHEN** the teacher chooses deduct, taps 旷课, and confirms
- **THEN** the system applies -2 with reason 旷课 and shows success feedback

#### Scenario: Accept one-decimal amount
- **WHEN** the teacher enters an amount such as `1.5` in add or deduct mode and confirms with a valid reason
- **THEN** the system applies a delta of ±1.5 and updates the student score using one-decimal precision

#### Scenario: Block submit without reason
- **WHEN** the teacher attempts to confirm without a reason
- **THEN** the system MUST NOT apply the score change and prompts for a reason

#### Scenario: Block a short hand-typed reason
- **WHEN** the teacher types a reason shorter than 4 characters that is not a preset name, enters an amount, and confirms
- **THEN** the system MUST NOT apply the score change and prompts that the reason is too short

#### Scenario: Submit deduct with reason
- **WHEN** the teacher selects a student, chooses deduct, enters an amount and a reason of at least 4 characters, and confirms
- **THEN** the system saves the student's updated score and new score log together and shows success feedback

### Requirement: Class ranking board
The teacher portal SHALL show a class board with extremum cards, a five-column student distribution chart labeled 极差(&lt;0), 不及格(0-60), 及格(60-75), 良好(75-90), and 优秀(≥90), and a ranked list with medal styling for top places. Counts MUST stay above the bars. Text under the bars MUST be those labels. Each column MUST use that grade's color.

#### Scenario: Open class board
- **WHEN** the teacher opens 看板
- **THEN** the board counts grades from the current class roster and shows grade names and score ranges under the distribution bars

#### Scenario: Open a board without students
- **WHEN** the teacher opens the board for a class with an empty roster
- **THEN** the board shows that there is no ranking and displays no numeric highest or lowest score

### Requirement: Teacher tab navigation
The teacher portal SHALL expose bottom navigation among 本班, 学生, 看板, and 我的 after class creation.

#### Scenario: Switch teacher tabs
- **WHEN** the teacher taps a bottom tab after class creation
- **THEN** the system shows the corresponding teacher screen

### Requirement: Personal score color on the class board
The class board SHALL color each personal score numeral and its progress bar by semester grade, using the same colors as the distribution chart: 极差 `#C17C74`, 不及格 `#D0A56A`, 及格 `#6E98A0`, 良好 `#4E947C`, and 优秀 `#7C9A48`. The numeral MUST remain the numeric score.

#### Scenario: Score below 40 follows the grade
- **WHEN** a ranked student has a score below 40, including a negative score
- **THEN** a score below 0 uses `#C17C74`, and a score from 0 up to but not including 40 uses `#D0A56A`

#### Scenario: Score of 40 or above follows the grade
- **WHEN** a ranked student has a score of 40 or above
- **THEN** the row uses `#D0A56A` below 60, `#6E98A0` from 60 up to but not including 75, `#4E947C` from 75 up to but not including 90, and `#7C9A48` at 90 or above

### Requirement: Fixed personal score bar scale
The class board SHALL size each personal score bar on a fixed 0–100 scale, where 100 points fills the track. A score of 0 or below MUST use only the shortest visible bar. The same score MUST have the same width on 高分榜 and 低分关注. A higher score MUST NOT have a shorter bar than a lower score.

#### Scenario: A low positive score stays short
- **WHEN** 低分关注 lists a student with 12 points next to students with negative scores
- **THEN** the 12-point bar is a short portion of the track and is not stretched to full width

#### Scenario: A more negative score is not longer
- **WHEN** the list contains both -8 and -5
- **THEN** the -8 bar is not longer than the -5 bar

#### Scenario: The same score keeps the same width
- **WHEN** the same student score is shown on 高分榜 and on 低分关注
- **THEN** both rows use the same bar width

### Requirement: Class board row opens score adjust
Tapping a row on the teacher class board 高分榜 or 低分关注 SHALL open the score adjust screen for that student. The shared student detail remains reachable from score adjust via 「查看详情」. An admin preview of the class board MAY keep opening the read-only detail instead.

#### Scenario: Tap a ranked student
- **WHEN** the teacher taps a ranking row on 高分榜 or 低分关注
- **THEN** the system opens the score adjust screen with that student preselected

### Requirement: Student tap opens score adjust
From the teacher roster, ready-home student shortcuts, or class board ranking rows, tapping a student SHALL open the score adjust screen for that student (not student detail as the default landing).

#### Scenario: Open score adjust from roster
- **WHEN** the teacher taps a student row on the roster (or an equivalent home shortcut that targets a student)
- **THEN** the system opens the score adjust screen with that student preselected

#### Scenario: Open score adjust from class board
- **WHEN** the teacher taps a ranking row on the class board 高分榜 or 低分关注
- **THEN** the system opens the score adjust screen with that student preselected

### Requirement: View detail from score adjust
The score adjust screen SHALL provide a 「查看详情」 control that opens the shared student detail for the current student.

#### Scenario: Open detail from score adjust
- **WHEN** the teacher taps 「查看详情」 on the score adjust screen for a selected student
- **THEN** the system navigates to student detail for that student where the teacher can generate a semester comment

### Requirement: Class board uses only class roster records
The class board SHALL compute its extrema, distribution, and lists from the selected class roster. Ranked students MUST belong to that class, and the five distribution counts MUST total the class roster size.

#### Scenario: Class board reflects a newly recorded score
- **WHEN** the teacher adjusts a student's score and opens the class board
- **THEN** the selected class's results reflect the new score and include only its own students
