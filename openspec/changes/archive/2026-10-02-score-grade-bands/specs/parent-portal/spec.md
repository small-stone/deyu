# Spec Delta

## MODIFIED Requirements

### Requirement: Bound children home
The parent portal SHALL show a children home screen with child switcher chips, a prominent current score presentation (score ring), side stats (initial score, term delta, class rank), and a recent records preview matching design mock content. The score presentation MUST keep the numeric score and MUST also show that score's grade name.

#### Scenario: View default child
- **WHEN** the parent enters the portal with mock bindings present
- **THEN** the system shows the selected child (default 陈一诺) with score 86, grade 良好, and recent timeline preview items from mock data

#### Scenario: Switch child
- **WHEN** the parent taps another child chip (陈一然)
- **THEN** the system updates the score panel and recent records to that child's mock data, showing score 74 and grade 及格

### Requirement: Score timeline detail
The parent portal SHALL provide a full score timeline screen listing add/deduct records with time, delta, reason, and operator name from mock data. The screen MUST keep the child's numeric score and MUST also show that score's grade name. The child's avatar MUST use the grade color.

#### Scenario: Open full timeline
- **WHEN** the parent taps "查看全部" or navigates to score detail
- **THEN** the system shows the timeline screen (S04) for the selected child with mock records in reverse chronological order, the numeric score, and the matching grade name

#### Scenario: Timeline avatar matches the grade
- **WHEN** the parent opens the timeline for 陈一诺 at score 86
- **THEN** the avatar uses brand green and the grade shown is 良好
