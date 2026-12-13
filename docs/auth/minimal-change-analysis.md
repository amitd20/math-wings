# Minimal Necessary Change — Math Wings authentication pilot

## Observed behavior
- `src/screens/user/UserScreen.tsx` manages local **player** profiles.
- `src/screens/main/MainScreen.tsx` allows selecting a player to play.
- `src/data/store.ts` and `src/data/repository.ts` persist game/profile data locally.
- `src/App.tsx` + `src/router.ts` implement hash navigation.
- `src/i18n/strings.ts` contains all Hebrew and English UI strings.
- `.github/workflows/deploy.yml` publishes the static site to GitHub Pages.

## Could this be solved without code?
- If the intended requirement is only **choosing between local players**, existing functionality already solves it: **no code change**.
- If the intended requirement is **secure account sign-up and sign-in across sessions/devices**, a new identity boundary is necessary: **code change required**.
- UI-only password forms stored in localStorage would create a false security boundary; disallow.

## Smallest safe scope (after approval)
New auth UI screens, routes, translation keys, provider adapter and authenticated session plumbing. Existing player management remains unchanged unless a specific integration path proves necessary. No game engine, physics or scoring changes.

## Strong invariants
Preserve local users, games, achievements and personal face photos, including while logged out; do not merge identities or cloud-upload data without explicit migration/consent design.

## Review checklist
For every proposed changed production file, explain the acceptance criterion it implements and reject unrelated refactors. A larger change is permitted only when required for security/correctness and explicitly approved.
