# User flows: Book club scheduler
Built from: pmo/brief.md (last changed 2026-12-01), pmo/functions.md (last changed 2026-12-01)

## Personas
| Persona | Goal | Situation | Assumed? |
|---|---|---|---|
| Organiser | Fix the next meeting date | Runs the club | No |
| Member | Say which dates suit | Reads email, not every chat | Assumed |

## Journeys
| ID | Persona | Goal | Modules | Status |
|---|---|---|---|---|
| J1 | Organiser | Propose dates and see answers | M1, M2 | done |

## Module coverage
| Module | Journeys that use it |
|---|---|
| M1 | J1 |
| M2 | J1 |

## J1 Propose dates and see answers
Persona: Organiser. Goal: fix the next meeting date.
Starts when: a meeting has ended. Ends well when: the organiser sees which dates suit most members.

| Step | Who | What they do | What the product does | Module and rule |
|---|---|---|---|---|
| J1-S1 | Organiser | Proposes two dates | Sends a request to members | M1-R1 |
| J1-S2 | Member | Marks one date as suits | Records the answer | M2-R1 |
| J1-S3 | Organiser | Looks at the answers | Shows each member's answers | M2-R1 |

### Other paths
- J1-S1a The organiser proposes no dates -> nothing is sent and they are told why   (M1-E1)
### Assumptions
- Members read their email within a week.
### Open questions
None
