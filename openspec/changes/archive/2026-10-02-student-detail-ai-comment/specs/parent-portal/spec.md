# Spec Delta

## ADDED Requirements

### Requirement: Semester comment on parent score detail
On the parent score timeline / detail path, the system SHALL show a read-only semester comment block above the timeline when a comment exists for the selected child, and MUST hide that block when no comment exists. The parent MUST NOT be offered generate or regenerate actions.

#### Scenario: Show existing comment above timeline
- **WHEN** the parent opens the full score timeline for a child that has a semester comment
- **THEN** the system shows the comment text in a block above the timeline without generate controls

#### Scenario: Hide comment block when empty
- **WHEN** the parent opens the full score timeline for a child with no semester comment
- **THEN** the system MUST NOT render the semester comment block
