# Technical design (draft)

Canonical full proposal: [docs/auth/architecture.md](../../../docs/auth/architecture.md)

## Overview
Use the existing React/hash-router/UI/i18n stack for two account screens. Do not treat existing player objects as authenticated identities. Use a secure external or server-side verifier.

## Key decisions pending
- Account owner and privacy approach for children.
- Hosting/provider, session lifecycle and registration identifiers.
- Email verification and account recovery.
- Data continuity across login/logout/device boundaries.

## Non-goals
No cloud sync of child photos, no game engine refactoring, no fake browser-only authentication, no sign-up launch without approved backend.

## Risks
Deployment on static GitHub Pages, client-only storage, compromised passwords, enumeration, session lifecycle, rate limiting, and child personal data.

## Human review
Not approved. No implementation should start until these decisions are resolved.
