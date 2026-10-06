# Spec Delta

## MODIFIED Requirements

### Requirement: Roster management screen
The teacher portal SHALL provide a roster screen with upload zone UI, search field, student list (name, student number, score coloring), and add entry. Each student's avatar and score numeral MUST use that student's semester grade color.

#### Scenario: Open roster
- **WHEN** the teacher opens 花名册
- **THEN** the system shows the roster screen (S06) with mock students including both high and negative scores

#### Scenario: Roster colors follow grades
- **WHEN** the roster includes a student at 96, a student at 86, and a student below 0
- **THEN** their avatars and score numerals are violet, brand green, and darker red respectively

### Requirement: Class ranking board
The teacher portal SHALL show a class board with extremum cards, a five-column student distribution chart labeled 极差(&lt;0), 不及格(0-60), 及格(60-75), 良好(75-90), and 优秀(&gt;90), and a ranked list with medal styling for top places. Counts MUST stay above the bars. Text under the bars MUST be those labels. Each column MUST use that grade's color.

#### Scenario: Open class board
- **WHEN** the teacher opens 看板
- **THEN** the system shows the class board (S08) driven by mock class students, with grade names and score ranges under the distribution bars

### Requirement: Personal score color on the class board
The class board SHALL color each personal score numeral and its progress bar by semester grade: 优秀 violet, 良好 brand green, 及格 sky blue, 不及格 coral, and 极差 a darker red distinct from coral. The numeral MUST remain the numeric score.

#### Scenario: Score below 40 is orange
- **WHEN** a ranked student has a score below 40, including a negative score
- **THEN** a score below 0 uses the darker red, and a score from 0 up to but not including 40 uses coral

#### Scenario: Score of 40 or above is green
- **WHEN** a ranked student has a score of 40 or above
- **THEN** the row follows the grade color: coral below 60, sky blue from 60 up to but not including 75, brand green from 75 up to but not including 90, and violet at 90 or above

#### Scenario: Negative score is darker red
- **WHEN** a ranked student scores below 0
- **THEN** that row's score numeral and progress bar are the darker red, not coral

### Requirement: Demo boards for classes other than 352
Each seeded class other than 352 SHALL have its own demo roster and a non-empty five-grade distribution counted from that roster. The class high and low names MUST be students on that roster. Class 352's seeded student scores MUST stay unchanged, including 林晓 at 96 and 王小明 at -5. Class 352's distribution MUST use the five grade labels, MUST keep a 极差 count of 1, and MUST keep a total count of 42 rather than collapsing to the named roster.

#### Scenario: Open a class other than 352
- **WHEN** the class board is opened for 351, 443, 551, or 244
- **THEN** the board shows five grade columns counted from that class roster, and both the high list and the low list include named students from that class

#### Scenario: Class 352 scores stay seeded
- **WHEN** the class board is opened for 352
- **THEN** the high score is still 林晓 at 96, the low score is still 王小明 at -5, and the distribution is five grade columns totaling 42 with one student in 极差
