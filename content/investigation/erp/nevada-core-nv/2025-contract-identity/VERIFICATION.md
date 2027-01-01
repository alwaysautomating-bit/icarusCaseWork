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

**Contract packet verified (2027-01-01):** all six PDFs in `CORE_NV_Contract_Source_Packet_2026-12-27.zip` match
`source-manifest.json` (SHA-256 and byte length) and are preserved in `.data/objects/`. Text layers of the three change
requests are committed in `text/`. Confirmed verbatim in those text layers:
- Final CR023: "Change Request #: 023", title "P1B Go-Live Project Schedule Extension", cites the April 30, 2025 memo,
  removes four $250,000 Phase 2 deliverables, "On-going Implementation Services June 2025 $1,000,000", cost $0.
  The rule text "EC Signature required if cost change is >$100,000.00 or there is a change to scope or schedule that
  impacts the go-live contracted date" sits beside "Is Executive Approval Required? ☐Yes ☒No". The authority question in
  REPLAY.md is grounded in the form itself.
- Final CR024: "Change Request #: 024", title "Additional Completion Report Deliverable_Phase 1B"; Achieve milestone
  "adjusts from $750,000 to $0"; PI7 Completion Report $750,000; Monthly Status 21 $150,000. Its text says
  "The Go-Live date adjustment is defined in CR024-P1B Go-Live Project Schedule Extension" while its assumptions say
  "Approval of CR023-CORENV_Phase 1B Go-Live_Project Schedule Extension". The internal inconsistency is confirmed.

**New findings from the bytes:**
1. **Same day, two numberings.** Both final forms carry "Version Date 06/03/2025", the same date CGI submitted its
   May report using the old numbers. On one day the vendor's report and the change forms disagreed about what CR023 and
   CR024 were. Which came first that day is unknown.
2. **CR022 is ambiguous too.** Final CR023 says it "will also impact CR022-Phase 2 Transformation scope". The May report
   has "CR022 - CORE.NV Phase 2 HRM Transformation" and "CR023 - CORE.NV Phase 2 FIN Transformation". Whether the
   final forms' CR022 is the HRM or FIN item, or a merged one, is not established. Keep it as a candidate link.

**Still not verified here:** signature names and dates (they are images; read visually in REPLAY.md, not re-checked),
Amendment 2 pp. 19–20 pairing and CR026 details (hashes verified, text not read line by line), Plante Moran August 2025,
OPM's IFC report and the IFC minutes (leg.state.nv.us not reachable from here).

**Identity rule this supports (candidate for doc 02):** a source-local identifier (CR number, defect ID) is an
*attribute of the statement*, never the join key. Cross-source identity is a reviewed candidate link with its basis
(same subject, same amount, later document pairing), kept alongside both original labels.

## Source links (added 2027-01-01)

- Award page (contract 01GO-NV23-18543 / CETS 28160), where the six PDFs were downloaded:
  https://nevadaepro.com/bso/external/purchaseorder/poSummary.sda?docId=01GO-NV23-18543&releaseNbr=0
  Attachments come through a download form, so attachment IDs (174827, 174829, 268472, 257005, 257007, 325000) locate
  files within the award. They are not stable direct URLs.
- Interim Finance Committee minutes, December 18, 2025, item O, pp. 90–91 (NV-09 in REPLAY.md):
  https://www.leg.state.nv.us/App/InterimCommittee/REL/Document/34599#page=90
  Not yet retrieved or hashed here; the site is outside this environment's network.
