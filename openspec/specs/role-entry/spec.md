# role-entry Specification

## Purpose

Provides a local class demo, optional WeChat sign-in, role switching and sign-out.

## Requirements

### Requirement: Local class demo
Without a saved sign-in preference, the mini program SHALL open a clearly labeled demo class with a roster, score records and rankings. Demo operations SHALL stay in memory and MUST NOT call cloud services.

#### Scenario: Start a demo
- **WHEN** a user opens the mini program for the first time or after signing out
- **THEN** the class home appears immediately and 我的 offers 微信登录

#### Scenario: Cancel sign-in
- **WHEN** the user returns from the login screen before entering an authorized role
- **THEN** the current demo edits remain available and automatic sign-in stays off

#### Scenario: Enter an authorized role
- **WHEN** WeChat identification, role authorization and business data loading succeed
- **THEN** cloud data replaces the demo without uploading demo edits and the device remembers the sign-in preference

#### Scenario: Sign out
- **WHEN** the user selects 退出登录
- **THEN** the system clears the local sign-in preference and in-memory account data and opens a fresh demo class

### Requirement: Role entry welcome screen
The system SHALL identify the account through WeChat when the user chooses 微信登录 or has previously signed in on this device without signing out. The server SHALL grant and select only the teacher role when it creates a new account at login. The admin role SHALL require separate authorization. Logging in again SHALL preserve existing grants and revocations.

#### Scenario: First sign-in with a new account
- **WHEN** a new WeChat user saves a nickname
- **THEN** the teacher portal opens directly at class creation without a role selection step

#### Scenario: Open class creation before login
- **WHEN** a visitor opens class creation in demo mode
- **THEN** the page offers 微信登录 and 进入体验班 without creating a class or requesting cloud data

#### Scenario: Select a role for the first time
- **WHEN** a recognized account with a saved nickname has no saved role
- **THEN** the system presents the available role options

#### Scenario: Choose a nickname during login
- **WHEN** a recognized account has no saved nickname
- **THEN** the welcome screen provides the nickname input above the 微信登录 button, and saves the submitted nickname before entering a role

#### Scenario: Return to a previously selected role
- **WHEN** automatic sign-in is enabled and the account's saved role remains authorized
- **THEN** the system enters that role without requiring another role selection

#### Scenario: No role has been granted
- **WHEN** the account has a saved nickname but no authorized role
- **THEN** both roles are unavailable and the user can tap "刷新权限" to check for new grants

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
