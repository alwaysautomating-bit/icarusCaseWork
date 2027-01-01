# ICARUS Casework | CORE.NV continuity replay
**Evidence date: December 2026. Prepared December 28, 2026.**

A separate post-launch operating episode for the Nevada case. Not an extension of the October–November 2025 implementation timeline, and not evidence that any prior implementation decision caused the disruption. This package is detached from the repository; no files or records have been changed there.

## Operational distinction

**Service restored ≠ financial operations fully recovered ≠ individual payment settled.**

| As known on | State-reported operational status | Financial state | What remains unknown |
|---|---|---|---|
| Dec 14 | Restricted access while validation continued | Payroll schedule reportedly on track; some vendor payments may be slower | Which payments delayed, counts, actual payroll accuracy |
| Dec 17 | Restricted access; return to full service forecast for Dec 21 | No transaction-level update in notice | Actual restoration time, acceptance results, backlog |
| Dec 21 | State announced access restored to all agencies | Agencies may resume normal processing, including vendor payments | Settlement, backlog clearance, audited payroll accuracy |

The Dec 17 notice retrospectively dates vendor-detected suspicious activity to Dec 8. It must not appear in a public-knowledge snapshot for Dec 8 on the basis of this notice alone. The Dec 21 headline says restoration was ahead of schedule, but the forecast and announcement are both dated Dec 21; the precise restoration time is absent. Preserve both statements rather than inferring a time.

## Why this is a useful replay

This is the same system examined during the 2025 implementation pilot but a different episode. A system can publish a new **availability** event without updating a **payment** event. A subscriber should update only the affected projection. No cascade from access restored into transaction settlement; no promotion of a forecast into an observed outcome. A published statement about operations is evidence of the issuer's assertion, not independent audit evidence.

The candidate JSON contains nine source-linked statements, four date-indexed projections, four held questions and six passing sanity checks against a tiny deterministic reference replay. The checks are illustrative, **not tests of the ICARUS runtime**. The file is deliberately not labeled as conforming to the existing draft assertion schema; adapt it under review. The existing repository's October–November slice is at [commit f5ced3f](https://github.com/alwaysautomating-bit/icarusCaseWork/commit/f5ced3fc840182c8045e0b85295ebae8639da0d8).

## Source packet
Three official State of Nevada press releases, retrieved Dec 28 as original HTML bytes and accompanying derived line-indexed article text. SHA-256, file length, date and URL are in the JSON. All assertions refer to the same issuer/partner agencies, not independent corroboration.

- [December 14: Restricted recovery](https://www.gov.nv.gov/press-releases/state-continues-core.nv-recovery-efforts)
- [December 17: Forecast return](https://www.gov.nv.gov/press-releases/core.nv-expected-to-return-to-full-service-next-week)
- [December 21: Announced full availability](https://www.gov.nv.gov/press-releases/core.nv-returns-to-full-operational-status-ahead-of-schedule)

No individual vendor, amount, security cause beyond the state report, unresolved backlog, or number of days of payment delay identified. No inference that vendor payments were actually late or were all paid after recovery.
