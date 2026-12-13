## ADDED Requirements

### Requirement: AC-AUTH-001 Account registration form
The application SHALL provide a localized registration form with account identifier, password, confirmation and accessible validation feedback. Registration SHALL be performed through an approved server-backed identity service.

#### Scenario: Valid registration
- **WHEN** a visitor submits a valid, unregistered account identifier and matching acceptable passwords
- **THEN** registration is sent securely to the approved identity service and a confirmation or verification state is displayed

#### Scenario: Duplicate identifier
- **WHEN** a visitor submits an identifier that already exists
- **THEN** the system handles it without disclosing sensitive account information

### Requirement: AC-AUTH-002 Account sign-in
The application SHALL authenticate account credentials through the identity service and manage a secure session.

#### Scenario: Successful sign-in
- **WHEN** valid account credentials are submitted
- **THEN** the user enters an authenticated account session and the existing player-selection experience remains available

#### Scenario: Incorrect credentials
- **WHEN** invalid credentials are submitted
- **THEN** authentication fails with a non-enumerating error and access is not granted

### Requirement: AC-AUTH-003 Password policy
The system SHALL reject passwords shorter than eight Unicode code points and SHALL accept at least 64 characters, including spaces, symbols and Unicode text, without imposing character-class composition requirements. The server-side verifier SHALL enforce the same policy and SHALL reject compromised/common secrets.

#### Scenario: Seven characters rejected
- **WHEN** a visitor submits a seven-character password
- **THEN** registration is rejected with a clear length error

#### Scenario: Eight Unicode characters accepted when otherwise valid
- **WHEN** a visitor submits an eight-code-point Unicode password not present on a blocklist
- **THEN** it satisfies the character and length policy

#### Scenario: Strong passphrase supported
- **WHEN** a visitor submits a long passphrase with spaces, Hebrew letters and symbols
- **THEN** no character-class rule rejects it

### Requirement: AC-AUTH-004 Credential security and rate limiting
The system SHALL verify credentials on an approved server-backed identity service, SHALL NOT store raw passwords or password hashes in localStorage, and SHALL apply rate limiting to repeated failed sign-in attempts.

#### Scenario: Client data inspected
- **WHEN** a tester examines localStorage and persistent browser application data after registration
- **THEN** no password or password verifier appears in Math Wings data

#### Scenario: Repeated invalid attempts
- **WHEN** sign-in failures exceed the configured threshold
- **THEN** the identity system throttles further attempts without disclosing account existence

### Requirement: AC-AUTH-005 Local player compatibility
The system SHALL preserve existing local player records, scores, achievements, and face-photo privacy across the introduction of account login, and SHALL NOT upload face images without explicit consent.

#### Scenario: Existing device-local profile
- **GIVEN** a device already contains players and games
- **WHEN** the account feature is added or used
- **THEN** existing records remain intact unless an explicit migration is approved

### Requirement: AC-AUTH-006 Accessibility, localization, and session controls
The application SHALL provide Hebrew RTL and English UI, accessible form labels, show/hide password controls, password manager autocomplete hints, logout and safe error display.

#### Scenario: Hebrew registration
- **WHEN** the interface language is Hebrew
- **THEN** the form presents correctly localized and RTL labels while password entry remains usable

#### Scenario: Logout
- **WHEN** a signed-in account logs out
- **THEN** authenticated access is revoked and local game records are not automatically deleted
