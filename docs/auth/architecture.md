# Account authentication — design proposal (NOT IMPLEMENTED)

**Status:** Draft · **Pilot issue:** [#1](https://github.com/amitd20/math-wings/issues/1) · **Baseline:** `main` (2026-12-13)

## Objective
Introduce secure account registration and sign-in screens without compromising the existing player experience, requiring unnecessary changes to game logic, or falsely implying that a browser-only password store provides authentication.

## AS-IS
```mermaid
flowchart LR
  V[Visitor] --> M[Main screen]
  M --> U[Create/select local player]
  U --> L[(localStorage: mathwings:data)]
  M --> G[Play game]
  G --> L
```

The app is static (GitHub Pages + Vite), has no account service, and has local child/player profiles (not identities) and local scores. `src/session.ts` only holds last-game result and is not authentication. Face images remain local on the device.

## TO-BE — target after backend/provider selection
```mermaid
flowchart TD
  V[Visitor] --> A{Authenticated account?}
  A -->|No| L[Register / Sign in UI]
  L --> P[Identity service - server-side verification]
  P -->|Success| S[Secure authenticated session]
  A -->|Yes| S
  S --> M[Existing main screen]
  M --> U[Choose local player profile]
  U --> G[Existing game]
  G --> D[(Existing local player / game storage)]
```

## Minimal change analysis
- Reuse `Screen`, form/button styles, `useT`, hash routes and current avatar/player screens.
- Add only account routes and dedicated auth UI, an identity SDK/adapter, session boundary and guarded transitions once identity architecture is approved.
- **Do not** change math engine, game physics, achievements, scoring or avatar semantics.
- Keep account identity separate from player `User` model. A parent/guardian account controlling multiple local player profiles is the proposed option, **not an approved assumption**.
- No code-change option: current player selection already supports device-local multi-profile play; if login is intended only to select a profile, the account/security requirement should be revisited instead of building a backend.
- No production code edits are authorized at this stage; design, tests and experiment artifacts only.

## Identity/security options
1. **Managed auth provider:** Hosted service with server-side verification, password storage, email checks and rate limiting. Less custom security code; ongoing provider/service cost and privacy obligations.
2. **Own backend:** More implementation, deployment, monitoring, recovery and attack-surface costs; not the minimal-change default.
3. **Browser-only password:** **REJECT** for real authentication. localStorage and client-side hashes are not secure user identity verification.
4. **No authentication:** Acceptable only if goal is local player selection rather than persistent secure accounts.

Existing GitHub Pages can continue hosting a static frontend while using a managed authentication provider, subject to provider-domain/session/CORS/PKCE and privacy review.

## Password policy
Requested minimum: **8 characters** (Unicode code points, not UTF-16 length). Prefer 15+ for single-factor accounts and record any 8-char exception. Allow at least 64 characters, Unicode and spaces, no required uppercase/digit/symbol mixtures, reject commonly compromised choices, show password strength and confirmation, support paste and password managers. Server-side policy is authoritative. Do not normalize user input in a way that silently changes a password; if NFC is used, use consistently at registration and verification.

## Security and UX
- No raw passwords, hashes, tokens or secrets in the existing `mathwings:data` storage or logs.
- Proper verifier-side password hashing (e.g. Argon2id if custom server), rate limiting, generic auth failure and secure session lifecycle.
- Accessibility, keyboard input, show/hide toggle and focusable inline errors.
- Hebrew RTL and English strings using existing translation mechanism.
- Preserve local photos/scores; do not automatically send photos to a cloud provider.
- Parent/guardian consent and child-data minimization require deliberate review.

## Open decisions / blocking implementation
- Account owner: parent/guardian or each player?
- Email login, username, or other credential?
- Specific managed identity provider and how account/session binds to local profiles?
- Email verification, password reset/recovery, account deletion, and multi-device data?
- Precise password minimum: eight as requested vs recommended 15 for single-factor.

## Approval gates
The Test Designer produces a test plan only. Test Implementer writes executable tests after plan approval. A separate reviewer independently checks the test implementation; production implementation follows approved RED. The current proposal is not approved for production implementation.
