# Function design: Book club scheduler
Built from: pmo/brief.md (last changed 2026-12-01), pmo/red-team.md (2026-12-01), pmo/charter.md (2026-12-01)

## Modules
| ID | Module | Status | Rules | Open questions |
|---|---|---|---|---|
| M1 | Date proposals | done | 2 | 1 |
| M2 | Answers | done | 1 | 0 |

## Review items handled
| Item | Where it went |
|---|---|
| Limit on how many dates can be proposed | open question in M1 |

## M1 Date proposals
Status: done

Purpose: Let the organiser propose dates for the next meeting.
Serves: Propose meeting dates.
Used by: Organiser.
Needs: candidate dates. Gives: a request sent to members.

### Rules
- M1-R1 The organiser can propose one or more dates.  (source: brief)
- M1-R2 A date in the past cannot be proposed.  (source: user)
### Edge cases and failures
- M1-E1 The organiser proposes no dates -> nothing is sent and the organiser is told why.
### Acceptance criteria
- M1-A1 (for M1-R1) Given an organiser, when they propose two dates, then members receive both.
- M1-A2 (for M1-R2) Given yesterday's date, when the organiser proposes it, then it is refused.
### Depends on
None
### Open questions
- How many dates can be proposed at most? Organiser, Not decided.

## M2 Answers
Status: done

Purpose: Collect which dates suit each member.
Serves: Collect members' answers. Meetings missed in six months.
Used by: Members.
Needs: a request from M1. Gives: each member's answers.

### Rules
- M2-R1 A member can mark each proposed date as suits or does not suit.  (source: brief)
### Edge cases and failures
- M2-E1 A member answers after the date is fixed -> the answer is kept but not counted.
### Acceptance criteria
- M2-A1 (for M2-R1) Given a request with two dates, when a member marks one as suits, then the organiser sees that answer.
### Depends on
M1
### Open questions
None
