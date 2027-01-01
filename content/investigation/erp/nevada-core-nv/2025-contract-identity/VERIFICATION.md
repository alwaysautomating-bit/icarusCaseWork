# Contract identity replay — what was checked here (2027-01-01)

`REPLAY.md` is the owner-supplied addendum (prepared 2026-12-27), kept unchanged.

**Verified in this session:**
- CGI May 2025 Monthly Status Report (submitted 06/03/2025), re-downloaded from prod.core.nv.gov, SHA-256 `8788488b667b7f18794a6d65b7de5ab3da611af74a43e523e4d13130d5ddda09`
  (579,856 bytes, preserved in `.data/objects/`). Its text layer says, verbatim:
  - "CR024 - CORE.NV Phase 1B Go-Live Project Schedule Extension: In Progress. Change go-live date of P1B HRM to October 2025."
  - "CR025 - CORE.NV Additional Completion Report Deliverable - Phase 1B: In Progress. Adjust FY25 Deliverables."
  - "CR023 - CORE.NV Phase 2 FIN Transformation: In Progress."

  So in May, CR023 was a *third* subject (Phase 2 FIN Transformation). Final CR023 is the go-live extension. The number
  was reused across three different subjects, which strengthens the replay's finding.

**Not verified here:**
- The six award PDFs (original agreement, schedules, Amendment 2, final CR023, CR024, CR026). The source packet ZIP was
  not uploaded to this session (only a link to another service), and nevadaepro.com is outside this environment's network.
  Every statement about signatures, amounts and clauses rests on the addendum until those bytes are preserved here.
- Plante Moran August 2025, OPM's IFC report and the IFC minutes (leg.state.nv.us is not reachable from here).

**Identity rule this supports (candidate for doc 02):** a source-local identifier (CR number, defect ID) is an
*attribute of the statement*, never the join key. Cross-source identity is a reviewed candidate link with its basis
(same subject, same amount, later document pairing), kept alongside both original labels.
