# Hand-off: Book club scheduler

## How to use this pack
Read this file in full. Build one module at a time in the order given.

## What and why
Members miss meetings because dates are agreed in chat threads.

## Scope
In scope: Propose meeting dates; Collect members' answers.

## Do not build
- Choosing the next book
- Payments

## Constraints and decisions
None

## Build order
1. M1, because M2 depends on it.
2. M2.

## Modules
M1 and M2, as written in pmo/functions.md.

## Journeys
J1, as written in pmo/flows.md.

## Screens
| ID | Screen | File |
|---|---|---|
| S1 | Propose dates | mockups/S1-propose-dates.html |
| S2 | Answers | mockups/S2-answers.html |

## Traceability
| In-scope item | Modules | Journey steps | Screens |
|---|---|---|---|
| Propose meeting dates | M1 | J1-S1 | S1 |
| Collect members' answers | M2 | J1-S2, J1-S3 | S2 |

## Open questions
- Most dates allowed (blocks building).

## Warnings
None

## Built from
- pmo/brief.md (last changed 2026-12-01)
- pmo/functions.md (last changed 2026-12-01)
- pmo/flows.md (last changed 2026-12-01)
- pmo/mockups.md (last changed 2026-12-01)
Exported: 2026-12-01
