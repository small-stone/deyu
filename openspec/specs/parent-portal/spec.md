# parent-portal Specification

## Purpose

Lets parents browse children bound to their account and inspect score details with an add/deduct timeline.

## Requirements

### Requirement: Bound children home
The parent portal SHALL show available bound children, a current score ring, initial score, term delta, class rank, and recent records for the selected child. The score presentation MUST keep the numeric score and MUST also show that score's grade name.

#### Scenario: View a bound child
- **WHEN** the parent enters the portal with existing bindings
- **THEN** the system shows the selected child's score, grade, and any recent records

#### Scenario: No bound children
- **WHEN** the parent enters without any child bindings
- **THEN** the system shows an empty state and a binding entry without displaying student data

#### Scenario: Switch child
- **WHEN** the parent taps another bound child
- **THEN** the system updates the score panel and recent records to that child's records

### Requirement: Bind child screen
The parent portal SHALL provide a bind-child form for student name and ID number. Binding requires an existing student record matching both values.

#### Scenario: Open bind from home
- **WHEN** the parent taps the bind entry (chip or tab)
- **THEN** the system shows the bind form (S03) with fields for name and ID number

#### Scenario: Submit matching roster information
- **WHEN** the parent enters a name and ID number matching an existing roster record
- **THEN** the system saves the binding to the parent's account, shows success feedback, and returns to children home with the child selected

#### Scenario: Roster information does not match
- **WHEN** no existing roster record matches the submitted name and ID number
- **THEN** the system explains that the student could not be found and leaves the bindings unchanged

### Requirement: Score timeline detail
The parent portal SHALL provide a full score timeline screen listing the child's add/deduct records with time, delta, reason, and operator name when available. The screen MUST keep the child's numeric score and MUST also show that score's grade name. The child's avatar MUST use the grade color.

#### Scenario: Open full timeline
- **WHEN** the parent taps "查看全部" or navigates to score detail
- **THEN** the system shows the selected child's score and grade with records in reverse chronological order

#### Scenario: Timeline avatar matches the grade
- **WHEN** the parent opens the timeline for a child in the 良好 grade band
- **THEN** the avatar uses `#4E947C` / `#E7F3EE` and the grade shown is 良好

### Requirement: Semester comment on parent score detail
On the parent score timeline / detail path, the system SHALL show a read-only semester comment block above the timeline when a comment exists for the selected child, and MUST hide that block when no comment exists. The parent MUST NOT be offered generate or regenerate actions.

#### Scenario: Show existing comment above timeline
- **WHEN** the parent opens the full score timeline for a child that has a semester comment
- **THEN** the system shows the comment text in a block above the timeline without generate controls

#### Scenario: Hide comment block when empty
- **WHEN** the parent opens the full score timeline for a child with no semester comment
- **THEN** the system MUST NOT render the semester comment block

### Requirement: Parent tab navigation
The parent portal SHALL expose bottom navigation among children home, bind, and profile.

#### Scenario: Switch parent tabs
- **WHEN** the parent taps a bottom tab
- **THEN** the system shows the corresponding parent screen without leaving the parent role
