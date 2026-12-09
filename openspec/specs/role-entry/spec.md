# role-entry Specification

## Purpose

Provides WeChat account entry and switching among the roles authorized for that account.

## Requirements

### Requirement: Role entry welcome screen
The system SHALL present the 德育通 welcome screen and identify the account through WeChat. The entry screen SHALL offer the parent role and show the teacher and admin entry options. Teacher and admin SHALL require authorization for the current WeChat account.

#### Scenario: Select a role for the first time
- **WHEN** a recognized account with a saved nickname has no saved role
- **THEN** the system presents the available role options

#### Scenario: Choose a nickname during login
- **WHEN** a recognized account has no saved nickname
- **THEN** the welcome screen provides the nickname input above the 微信登录 button, and saves the submitted nickname before entering a role

#### Scenario: Return to a previously selected role
- **WHEN** an account with a saved nickname reopens the mini program and its saved role remains authorized
- **THEN** the system enters that role without requiring another role selection

#### Scenario: Select parent role
- **WHEN** the user taps "我是家长"
- **THEN** the system navigates into the parent portal home

#### Scenario: Select teacher role
- **WHEN** an authorized teacher selects "我是班主任"
- **THEN** the system loads the account's class from the cloud and opens the teacher portal, starting at class creation when the account has no assigned class

#### Scenario: Select admin role
- **WHEN** an authorized administrator selects "我是管理员"
- **THEN** the system navigates into the admin school overview

#### Scenario: Attempt to enter an ungranted role
- **WHEN** the WeChat account has not been granted the teacher or admin role
- **THEN** that role is unavailable and the entry screen shows how to request access

### Requirement: Switch authorized roles
The system SHALL allow a recognized WeChat account to return to role selection from account settings. Role access SHALL be checked against the account grants, and the chosen role SHALL be saved for the next launch.

#### Scenario: Request role switch
- **WHEN** the user chooses to switch identity in 我的 or 设置
- **THEN** the system allows choosing an authorized role or returning to the still-authorized current role

#### Scenario: Return from class creation
- **WHEN** a teacher without a class chooses to switch identity from class creation
- **THEN** the system opens role selection without requiring a class to be created
