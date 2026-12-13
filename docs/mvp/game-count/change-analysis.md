# MVP-001 — Change Analysis

**Decision:** CODE_CHANGE · **Base revision:** `main@5346fb2453096d889b8908196bb4ff8654e58a73` · **Status:** Proposed experimental scope.

## AS-IS
`src/screens/main/MainScreen.tsx` lists players and their names/avatars, but displays no game count. `src/data/schema.ts` already defines `GameRecord.userId`. `src/data/store.ts` stores completed game records and rerenders subscribed screens; `src/screens/user/UserScreen.tsx` already exposes `userStats(...).gamesPlayed` on the detailed profile page.

## TO-BE
Every existing player-selection card displays completed game count, including 0, in the active UI language, without requiring navigation to profile details. Counts use existing `data.games`, only records matching that player.

## Alternatives and necessity
- **NO_CHANGE:** insufficient if the home screen needs to display the count; it appears only in detailed profile.
- **CONFIG_ONLY:** no configuration controls home-card content.
- **CODE_CHANGE:** justified, bounded to card rendering, translation keys and a small pure count query with tests.

## Scope
Likely: `src/screens/main/MainScreen.tsx`, `src/data/selectors.ts`, `src/i18n/strings.ts`; test: `src/data/data.test.ts`.
Do not change: `src/game/**`, `src/math/**`, scoring, saved data schema, player creation or delete flows.

## Uncertainties
This is a display-only child-friendly feature; no new provider, data collection or schema. No substantive product/security blocker.

## Handoff
The user authorized a small working vertical-slice experiment. Record TDD RED then GREEN before requesting independent PR review. Approval for merging main is **not** implied.
