# CORE.NV Casework — contract change identity and authorization replay
## Public-source addendum · 2026-12-27

**Scope:** Read-only candidate evidence for Laura's existing Nevada experimental pilot (not a schema change, application import, legal conclusion, or independent assessment of project success/failure). On December 27, 2026, retrieved six original PDFs from the agency attachments of the public [NevadaEPro award 01GO-NV23-18543](https://nevadaepro.com/bso/external/purchaseorder/poSummary.sda?docId=01GO-NV23-18543&releaseNbr=0), contract CETS 28160. The separate ZIP preserves the unaltered PDFs and SHA-256 manifest. The procurement page uses a standard download form, so individual document numbers identify attachments within the award, not permanent direct URLs. Attachment content now verified rather than filename-only. Signature pages visually inspected; no cryptographic verification. Public availability date of the attachments at earlier periods is unknown.

## 01 / The reconciliation problem is real and resolved at the document level

| Source / locator | Its local label | What it describes | Interpretation |
|---|---|---|---|
| [CGI May 2025 report](https://www.core.nv.gov/siteassets/content/reports/CGI_-_Monthly_Status_Report_-_May_2025_Remediated.pdf), PDF pp. 1, 4, submitted June 3 | CR024 | In-progress Phase 1B HRM schedule extension to October 2025 | Preserve original identifier and report date. |
| Same report, p. 4 | CR025 | In-progress additional Phase 1B completion report | Preserve source assertion. |
| Award attachment 257005, CR023 v2.1, pp. 1–4, approver signatures dated June 12 | CR023 | P1B go-live extension, citing April 30 memo setting October 2025 | Final form describes the extension; approved box checked. |
| Award attachment 257007, CR024 v1.0, pp. 1–4, approver signatures dated June 11 | CR024 | Extra PI7 completion-report deliverable, changes to report and milestone payment periods | Final form describes the report, not the schedule-extension instrument. Approved box checked. |
| Same final CR024 p. 2 | CR024 (in its schedule considerations); CR023 (assumptions) | It misaligns its own reference to the schedule extension number with the actual title and prerequisite. | Candidate cross-reference inconsistency; preserve both citations. No need to assume intentional misstatement. |
| [Plante Moran August assessment](https://www.core.nv.gov/siteassets/content/reports/plante-moran---monthly-status-report---august-2025_remediated.pdf), p. 16 | CR023 / CR024 | CR023 $1M shifted toward ongoing implementation services; CR024 adds PI7 completion report | Independent report summary aligns with final forms. |
| Award attachment 268472, Amendment 2, PDF pp. 19–20 | CR023 / CR024 | Updated payment schedule line-item identifiers confirm extension support and PI7/report items | Further contractual evidence for final labels. |

**Finding:** An exact join on `CR024` would connect the wrong scope, money and authority. The source-specific label is not the stable identity. The strong candidate relationships are MAY-CGI-CR024 → FINAL-CR023 (same schedule-extension subject), and MAY-CGI-CR025 → FINAL-CR024 (same report subject). Why the numbering changed, and the intermediate versions, remain unknown. Keep links as reviewable candidate matches rather than silently renumbering the source. The later authoritative document mapping is clear; historical draft identity is not.

## 02 / A milestone and its economic obligations changed separately

### Final CR023 (attachment 257005; pages 1–4)
- Cites an April 30, 2025 memo revising Phase 1B HRM go-live to October. The memo itself is not acquired.
- Scope/schedule change with $0 stated net additional cost. Four future Phase 2 hypercare deliverables at $250,000 each removed; $1M allocated to continuing implementation services. The new services cover UAT/training, parallel payroll, readiness/mock/cutover, environments and expertise. Invoice schedule says June 2025; work period July–October. This is the schedule in the form, **not proof of payment or performance**.
- Page 3 displays signatures for two project managers and four change-control members, each dated June 12; the HR administrator row is blank. Page 4 marks approved, but its review date and notes are blank.
- The form states executive signature is required when cost changes above $100,000 or scope/schedule affects contracted go-live. It separately marks executive approval not required, with blank executive rows. The CR relates to a go-live extension previously described in the April memo. That raises a real authority/precedence question, not proof of rule violation: the prior memo, contracted date definition, governance charter, committee decision record and possible exception may explain it. None of those authorities is inferred from the box alone.

### Final CR024 (attachment 257007; pages 1–4)
- Moves the Phase 1B Achieve Stage milestone from June 30 to October 2025 and assigns the milestone $0 rather than $750,000.
- Adds $750,000 for the June PI7 completion-report snapshot and shifts $150,000 monthly status report 21 to June. No additional contract price stated. Contractual value assignment != evidence that the milestone occurred or was accepted.
- June 11 signatures from the same six roles, HR administrator row blank; approved box on p. 4. The form explicitly assumes approval of CR023, whose visible signatures are dated June 12. Preserve the ordering; don't infer when the dependency condition actually became effective or what approvals were required.
- On p. 2 the schedule-extension cross-reference names CR024, while its assumption names CR023, and the separate final CR023 bears that extension title. This is an internal cross-reference inconsistency in the form itself.

### Amendment 2 (attachment 268472)
- PDF pp. 1–3: signatures dated August 1, 2025; the Board of Examiners approval stamp is September 9, 2025. Clause 3 explicitly requires Board approval for effectiveness.
- PDF pp. 19–20: revised schedule pairs $1M implementation-services line with CR023, and $150K Report 21 / $750K PI7 Completion Report with CR024. This independently supports final identifiers and economic reallocation.
- Original contract attachments (174829), p. 12, list $750K P1B Achieve Complete. Do not compare global NTE values as if scope/term were unchanged, nor call these reallocations verified savings.

### CR026 (attachment 325000, pp. 1–4)
- Revisions to written deliverable review periods: CGI correction turnaround increases from two to four business days. No added charge and stated unchanged deliverable/invoice due dates. The form's decision box is approved; signatures range September 22–26.
- Compare original agreement attachment 174829, PDF pp. 37–38, and Amendment 2 attachment 268472, PDF pp. 57–58: both describe formal deliverable review, escalation, correction, conditional acceptance and partial payment mechanics. Ordinary project work products do not have the same formal deliverable acceptance process.
- Encode this as a revision to a particular **time constraint** and a specified contract deliverable type, not as a blanket two-day extension to all tasks.

## 03 / Replay anchors — distinct records, distinct times

| ID | Occurrence or document date | Source & assertion type | Supported state | Not established |
|---|---|---|---|---|
| NV-01 | April 30, 2025 as referenced; June 3 report | CR023 p. 1 cites memo; CGI May pp. 1, 4 reports plan and draft scope | Forecast / proposed schedule | Memo bytes, exact authority and decision chronology |
| NV-02 | June 11 signatures | Final CR024 pp. 1–4 | Completion-report change approved on form; payment schedule revised; CR023 dependency cited | Final review/effective time; actual acceptance/payment |
| NV-03 | June 12 signatures | Final CR023 pp. 1–4 | Schedule-extension form approval and $1M reallocation | Prior memo, EC approval requirement interpretation, exact effectiveness |
| NV-04 | August assessment, August 28 budget context | Plante Moran August pp. 4–6, 16, 19 | Independent scope/quality risk observations; signed-change labels corroborated; planned/earned/invoiced measures kept separate | Actual completion of every interface and test |
| NV-05 | August 1 signatures; September 9 BOE stamp | Executed Amendment 2 pp. 1–3 and 19–20 | Documented amendment approval and economic line-item mapping | Actual expenditure and delivery acceptance |
| NV-06 | September 22–26 visible signatures | CR026 pp. 1–4 | Written-deliverable correction constraint changed | Exact event-date to use for effectiveness; test of compliance |
| NV-07 | September 2025 fourth reporting period; submitted Oct 6 | [BerryDunn September report](https://www.core.nv.gov/siteassets/content/reports/berrydunn-monthly-status-report---september-2025-remediated.pdf), PDF p. 4 / printed p. 2 | PMO reports unanimous EC approval of Oct 20 Phase 1B/C date | Signed EC decision, full test artifacts; date of authority act beyond reporting period not directly known |
| NV-08 | October 20 actual launch reported in October period; submitted for December hearing | [OPM October report to IFC, PDF p. 124 / printed p. 3](https://www.leg.state.nv.us/App/InterimCommittee/REL/Document/31924#page=124) | OPM reports Phase 1B/C launch and no current plan issues; separately reports reporting functionality delays | Full payroll accuracy, every requirement satisfied, December hearing known in October |
| NV-09 | December 18, 2025 | [IFC minutes item O, pp. 90–91](https://www.leg.state.nv.us/App/InterimCommittee/REL/Document/34599#page=90) | Senator describes employee reports of paycheck errors/delays; OPM director describes some delayed accrued overtime from agencies holding entries during transition, catch-up processing and pay periods 9/10 | Independent root cause, affected counts, dollar amounts, verification of remediation; this is not a finding that the launch failed |

OPM's later causal account is attributed, not independently verified. The successful launch, approval, contract changes, risk and employee outcomes can all coexist without treating one as proof of another. The December committee discussion also records OPM's rationale for ending Plante Moran's independent oversight; this is not proof of equivalent independence in PMO reviews.

## 04 / Suggested replay acceptance checks (not run)

1. Preserve source-local CR number, text, date/version and stable source document ID independently from a candidate canonical change. An exact-number collision must remain reviewable.
2. Display the June 11 CR024 dependency and June 12 CR023 signatures without automatically claiming a legal contradiction or inferring approval from a later transaction.
3. Evaluate whether the governing executive-approval constraint holds separately from the approval checkbox. Unknown charter/memo/decision is UNKNOWN, not false or satisfied.
4. Report P1B Achieve milestone value change and PI7 report reallocation separately from actual expense, milestone occurrence and deliverable acceptance.
5. Keep original vs superseding CR026 correction time bound to written deliverables; don't mutate earlier snapshots or other deadlines.
6. A September or October replay cannot depend on the December testimony. Historical source availability is not necessarily public release or retrieval date. Keep project-document/signature date, event time, report submission/publication when known, and retrieval time as distinct fields.
7. A report of go-live and a payroll-impact report are distinct assertions. No operational action triggered, no readiness percentage converted to authorization, no unverified legal conclusion.

## Sources acquired as original PDFs

See `CORE_NV_Contract_Source_Packet_2026-12-27.zip`, with source URL, attachment IDs, sizes and SHA-256 hashes in the manifest. Six public files: original agreement, original schedules, executed Amendment 2, final CR023, final CR024, and CR026. Other cited reports are available directly from their public URLs. No repository, database, or production system was changed.

