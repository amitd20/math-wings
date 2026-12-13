# Test Designer contract — MVP-001

**Status:** Approved for this constrained experimental vertical slice by scope-level go-ahead; not independently reviewed. **Role:** Scenario design only, no executable test code.

| ID | Requirement | Test case | Expected outcome |
|---|---|---|---|
| MVP-T01 | AC-MVP-001 | One player with no records | Return 0; UI displays localized zero games |
| MVP-T02 | AC-MVP-002 | Two players with interleaved records | Return exactly that player’s completed games; exclude all others |
| MVP-T03 | AC-MVP-003 | Records array gains another game | Derived count increases without data migration |
| MVP-T04 | AC-MVP-002 | Unknown user ID | Return 0 |
| MVP-T05 | AC-MVP-004 | Hebrew/English text | Both translations have the games-played label and accept a numeric placeholder |
| MVP-T06 | AC-MVP-004 | Existing regression tests | Existing game, score and achievement tests remain green |

## Immutable expectations for this run
Do not change these scenarios to make an implementation pass. Test Implementer adds minimal executable assertions; production code must not be changed until a recorded RED run. Test Reviewer is still an unfilled independent role. The source code changes may not touch game physics, ranking, score formulas, player data schema or tests beyond those in MVP.
