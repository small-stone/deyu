# Spec Delta

## MODIFIED Requirements

### Requirement: Score adjust screen
The teacher portal SHALL provide a score adjust flow: selected student, add/deduct mode, a mode-specific preset list placed above the amount field, a positive amount, a required reason, and confirm that updates the local demo score and log. Add mode MUST list only these presets, in this order: 月内无迟到早退 +2, 月内跑操全勤 +2, 积极劳动 +0.1, 文明宿舍 +1. Deduct mode MUST list only these presets, in this order: 跑操课间操缺勤 -2, 迟到早退 -1, 旷课 -2, 集体活动缺席 -2, 上课睡觉 -1, 乱扔垃圾 -2, 卫生不合格 -1. The screen MUST NOT list 助人为乐, 值日优秀, 拾金不昧, 迟到, or 课堂违纪. Tapping a preset MUST write its absolute value into the amount and its name into the reason, replacing any previous preset fill. The teacher MUST still be able to edit the amount and reason before confirm. Switching mode MUST clear the selected preset, the amount, and the reason. Opening the screen MUST start with no preset selected and with empty amount and reason. The amount field SHALL accept positive numbers with at most one decimal place; stored score and log delta MUST keep one-decimal precision. A preset name SHALL be a valid reason even when it is shorter than 4 characters. A hand-typed reason that is not a preset name MUST contain at least 4 characters.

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
- **THEN** the system updates that student's local score, appends a score log, and shows success feedback
