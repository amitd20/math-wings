# Authentication Test Design — proposed, NOT APPROVED

**Role:** Test Designer (scenarios only; no executable tests). **Status:** Draft.

| Test | Requirement | Type | Expected outcome |
|---|---|---|---|
| AUTH-T01 | AC-AUTH-001 | Positive | Valid registration creates/pends account via the approved service, without storing password |
| AUTH-T02 | AC-AUTH-001 | Negative | Duplicate/invalid account identifier handled without revealing account presence |
| AUTH-T03 | AC-AUTH-002 | Positive | Valid credentials create authenticated session |
| AUTH-T04 | AC-AUTH-002 | Negative | Incorrect credentials fail with generic error; protected access denied |
| AUTH-T05 | AC-AUTH-003 | Boundary | 7 Unicode code points rejected |
| AUTH-T06 | AC-AUTH-003 | Boundary | 8 Unicode code points accepted unless common/compromised |
| AUTH-T07 | AC-AUTH-003 | Boundary | 64+ characters accepted; whitespace, symbols, Hebrew and non-BMP Unicode supported |
| AUTH-T08 | AC-AUTH-003 | Negative | Unmatched confirmation rejected; compromised/common password rejected |
| AUTH-T09 | AC-AUTH-004 | Security | No passwords, hashes, secrets or long-lived session tokens in Math Wings localStorage |
| AUTH-T10 | AC-AUTH-004 | Security | Repeated invalid login is throttled server-side |
| AUTH-T11 | AC-AUTH-005 | Regression | Existing local players, scores and achievements survive upgrade, sign-in/out |
| AUTH-T12 | AC-AUTH-005 | Privacy | No existing face photos transmitted automatically |
| AUTH-T13 | AC-AUTH-006 | UX / accessibility | RTL and LTR, labels, keyboard, show/hide and password-manager autocomplete |
| AUTH-T14 | AC-AUTH-006 | Session | Logout revokes access without deleting player data |
| AUTH-T15 | AC-AUTH-001 | Failure handling | Provider unavailable yields clear recoverable error and no local fake account |
| AUTH-T16 | AC-AUTH-005 | Minimal change | Existing game-engine test suite remains unchanged and passes |

## Prerequisites for locking
Identity provider, account model, identifier, verification and recovery behaviors are not yet decided. Final expected results must be approved before Test Implementer writes tests. RED verification requires an implementable reference contract and available mock/provider test environment.

## Explicit invariants
No game physics changes, no scoring/achievement semantics changes, no local data deletion, no secret stored in localStorage, no authentication claim based only on client-side checks.

## Evidence required
Trace scenario IDs to stable AC-AUTH IDs, approved plan version/hash, independent reviewer, human approval and unchanged expected results in code review.
