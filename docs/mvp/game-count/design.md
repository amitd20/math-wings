# MVP-001 — Technical design

**Phase:** experimental vertical slice; approved scope by user's instruction to proceed with a small change. Not approval to merge.

## AS-IS
```mermaid
flowchart LR
  A[Home player card] --> B[Avatar and player name]
  C[Local game records] --> D[Profile details statistics]
```

## TO-BE
```mermaid
flowchart LR
  C[Local game records] --> E[Pure completed-game counter by userId]
  A[Home player card] --> B[Avatar and player name]
  A --> E
  E --> F[Localized count label]
```

## Design decisions
- Reuse the existing `data.games` records, `useAppData()` subscription and Hebrew/English i18n mechanism.
- Add `gamesPlayedForUser(userId, games)` pure helper; no changes to the record schema or game lifecycle.
- Render localized summary inside the existing player-card selection button; it updates on app state changes.
- For non-matching `userId`, no count is included. Empty records show `0`.
- No external packages, framework expansion, authentication changes, CSS redesign or backend.

## Exit gates
1. Test scenarios approved for this pilot; implement unit tests first.
2. Record RED evidence for missing export/behavior.
3. Implement only listed production files.
4. Record GREEN test and production build evidence.
5. Create draft PR with source diffs and audit log; request independent review before merge.
