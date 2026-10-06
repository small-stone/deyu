# Spec Delta

## ADDED Requirements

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
