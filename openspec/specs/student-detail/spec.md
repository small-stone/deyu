# student-detail Specification

## Purpose

Provides a shared student detail screen with current score, add/deduct timeline, and semester comment actions based on the signed-in account's active role.

## Requirements

### Requirement: Shared student detail layout
The system SHALL present a student detail screen with the student's name, class, current score, and a reverse-chronological add/deduct history. When visible for the current role, the semester comment block SHALL appear above the timeline.

#### Scenario: Open student detail
- **WHEN** a user opens student detail for a known student
- **THEN** the system shows the head card (name, class, score) and the score timeline for that student

### Requirement: Teacher can generate semester comment
When the active role is teacher and the student is in the current class, the student detail screen SHALL show a semester comment block with a control to generate a one-paragraph comment based on that student's semester score records. After generation it SHALL offer copy and MAY offer regenerate.

#### Scenario: Generate comment as teacher
- **WHEN** the teacher taps generate on student detail with score logs present
- **THEN** the system shows a one-paragraph comment in the block above the timeline and enables copy

#### Scenario: Copy comment
- **WHEN** the teacher taps copy on a generated comment
- **THEN** the system copies the comment text to the clipboard and shows success feedback

#### Scenario: Regenerate comment
- **WHEN** the teacher taps regenerate after a comment exists
- **THEN** the system replaces the comment text with a newly generated paragraph

### Requirement: Admin sees detail without generate
When the active role is admin, the student detail screen SHALL show the same layout and timeline as the teacher view but MUST NOT offer generate or regenerate comment actions.

#### Scenario: Admin opens student detail
- **WHEN** the admin opens a student's detail from ranking or another admin entry
- **THEN** the system shows name, class, score, and timeline, and MUST NOT show a generate-comment control

#### Scenario: Admin reads an existing comment
- **WHEN** the admin opens a student's detail with a saved semester comment
- **THEN** the comment appears above the timeline as read-only text

#### Scenario: Admin opens a detail without a comment
- **WHEN** the student has no saved semester comment
- **THEN** the system hides the comment block from the admin
