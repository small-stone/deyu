# Spec Delta

## MODIFIED Requirements

### Requirement: School overview
The admin portal SHALL show a school overview with metric cards (student count, class count, today changes, average, high, low), a low-score attention section, and a class list showing each class average plus high/low scores. Each student avatar in low-score attention MUST use that student's grade color. Class-list rows MUST NOT be recolored as student grades.

#### Scenario: Enter admin overview
- **WHEN** the user enters as admin
- **THEN** the system shows the school overview (S09) populated from school-wide mock data

#### Scenario: Open class from list
- **WHEN** the admin taps a class row
- **THEN** the system navigates to a class detail view equivalent to the teacher ready home / board for that class using mock data

#### Scenario: Low-attention avatars are not one color
- **WHEN** low-score attention includes both a negative score and a non-negative score below 60
- **THEN** those avatars use darker red and coral respectively

### Requirement: Class average ranking board
The admin portal SHALL provide a ranking board dimension for class average rank, with extremum cards, a school-wide student distribution chart of five grade columns with counts, and a ranked list of classes. Class-average rows MUST keep the numeric average and MUST NOT replace it with a grade name.

#### Scenario: View class average rank
- **WHEN** the admin opens 排名 with class-average dimension selected
- **THEN** the system shows the class average ranking board (S10), the distribution labels are the five grade names, and each class row still shows its numeric average

### Requirement: Individual score ranking board
The admin portal SHALL allow switching the ranking dimension to individual student scores, including high-score list and low-score attention mode, with school-wide distribution counts by the five grades.

#### Scenario: Switch to individual rank
- **WHEN** the admin switches ranking dimension to 个人分数
- **THEN** the system shows the individual ranking board (S10b) with mock students labeled by name and class

#### Scenario: Toggle low-score attention on individual board
- **WHEN** the admin selects 低分关注 on the individual board
- **THEN** the system lists students ordered by ascending score using mock data

### Requirement: Personal score color and scale on the school rank
The individual ranking board SHALL use the same personal score grade colors and bar scale as the class board. Bar width MUST use the fixed 0–100 scale. A score of 0 or below MUST use only the shortest visible bar, and a higher score MUST NOT have a shorter bar than a lower score. The ranking numeral MUST remain the numeric score, colored by grade.

#### Scenario: Low-score attention matches the shared scale
- **WHEN** the admin views 低分关注 containing scores -8, -5, and 12
- **THEN** -8 and -5 are darker red, 12 is coral, the 12-point bar is short rather than full, and the -8 bar is not longer than the -5 bar

#### Scenario: High scores stay green and long
- **WHEN** the admin views 高分榜 for a student scoring 90 or above
- **THEN** that row's numeral and bar are violet, the numeral is still the numeric score, and the bar is near the full track

### Requirement: School demo ranks beyond class 352
The school individual high list, low list, and overview low-attention list SHALL include students from more than one class and SHALL contain more rows than the previous three- or four-row samples. Each non-352 class card's high and low names MUST be students in that class. Class 352's seeded high and low names and scores MUST stay unchanged. The school student distribution MUST use the five grade labels, MUST keep a 极差 count of 12, and MUST keep a total count of 756.

#### Scenario: Low-score list spans classes
- **WHEN** the admin opens 低分关注
- **THEN** the list shows more than three students and includes students from at least two classes

#### Scenario: A non-352 class card matches its roster
- **WHEN** the admin views 351, 443, 551, or 244 on the overview or class list
- **THEN** that class's high and low names are students who belong to that class

#### Scenario: School distribution is five grades
- **WHEN** the admin views the school student distribution
- **THEN** the columns are 极差(&lt;0), 不及格(0-60), 及格(60-75), 良好(75-90), and 优秀(&gt;90), 极差 shows 12 students, and the five counts sum to 756
