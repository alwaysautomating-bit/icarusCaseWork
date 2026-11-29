# 05 — Software Integration Opportunities

The integration principle that falls out of the repository is **sidecar, not replacement**. Icarus's layers (custody → candidate structure → governed review → analytical projection) sit beside an existing system of record. The host application keeps its own entities and workflows. Icarus supplies cited, reviewable proposals and a provenance trail for whatever the host eventually accepts.

## Example 1 — Legal case management

| Capability | Existing building block | Integration shape | Status |
|---|---|---|---|
| Source-linked case knowledge | L1 custody + L2 claims with `claim_attributions` and `information_basis` | Host matter ID → `cases`. Host documents → `sources` and `source_artifacts` with checksums. | IMPLEMENTED (testimony lane only) |
| Witness and evidence relationships | `witness_blocks`, `entity_mentions`, `knowledge_relationships`, `research_evidence_*`, `evidence_acquisition_records` (known-but-unpossessed exhibits) | Sync accepted witness links back to the host contact or party record | IMPLEMENTED. Witness → entity resolution is not built. |
| Investigative timelines | `event_candidates` + `temporal_assertions` + `core_timelines` + `saved_timeline_views` | Embed or read the timeline projection. Host stores only "pinned" items. | TESTED |
| Contradiction tracking | `knowledge_flags`, reconciliation `conflicts_with` and `leaves_unresolved`, reconstruction `tensions`, legacy `contradictions` with dispositions | Export as a host "issues" list with citations | TESTED |
| Living issue matrices | `research_questions` (known/finding require a source) + `research_question_evidence_links` | Issue = question. Rows = entries. Columns = evidence items. | TESTED as data. Matrix UI is PROPOSED. |
| Hearing preparation | Day Intelligence packs, Trial Index (navigation-only), `/witness/download` route | Generate per-witness packets from reviewed objects only | IMPLEMENTED (file artifacts) |
| Versioned legal decisions | `proceeding_package_versions` (published/superseded), `review_decisions`, `structure_review_versions` | Court orders need a `source_version` effective-interval model | PARTIAL |

## Example 2 — Family law case management

| Need | How the primitives apply | New extension required |
|---|---|---|
| Parenting-time event histories | Each exchange or visit is an `event_candidate`. Each party's account is a separate *account* (the temporal-context per-account model). The order schedule is a documentary source. | Recurrence: `recurrence_pattern` exists as unvalidated JSON. It needs a typed RRULE-style contract to compare "scheduled" vs. "asserted occurred". |
| Versioned court orders | `sources` (court_record) → multiple `source_artifacts` in one `source_lineage` (each amendment). Effective time is distinct from filing time. | `effective_start/end` and a `supersedes_artifact_id` on an order version. Supersession via the ledger `superseded` operation (currently unwritten). |
| Disputed incident reconstruction | Directly reuses temporal context: state disagreement, order disagreement, disjoint durations, all preserved | None for the core |
| Communication and allegation mapping | `claims` with `assertion_status` (asserted, disputed, withdrawn), `claim_lineage` (quotes, repeats) so a forwarded allegation is not new support | Message-thread provenance (see Example 3) |
| Support and reimbursement reconciliation | Not present. It is a ledger-matching problem. | A `financial_obligations` and `payment_records` domain extension. Evidence linkage reuses `research_evidence_facts`. |
| Hearing preparation | Same as legal | — |
| Sensitive-information boundaries | Case RLS plus role ladder. Supporting media is non-canonical by construction. Contributions are pending until approved. | **Field- or object-level sensitivity** (children's identities, health, addresses). RLS is case-level only. Add `sensitivity_class` on sources and claims, with redacted projections. |

## Example 3 — Email-to-case intelligence (14-message thread)

| Step | Existing capability | Must be developed |
|---|---|---|
| 1. Preserve original messages and attachments | `evidence_intakes` (capture ledger, duplicate detection by checksum), `source_artifacts` (one per `.eml` and one per attachment, `derived_from_document_id` for attachment → message), `source_lineages` (thread = lineage, so quoted replies are not independent). The court-packet **boundary-candidate** pattern maps to splitting an mbox or PDF export. | An email adapter: parse MIME, split messages, preserve headers. Intake functions currently accept `testimony` only and must accept the `documentary` lane. |
| 2. Identify the correct matter | `cases.workspace_key`. Composite `(id, case_id)` keys. | A matter-routing proposal (`proposed_case_id` + basis + confidence) with human confirmation. Not present. |
| 3. Extract attributed assertions | `claims` + `claim_attributions` (`speaker` = sender, `quoted_by` for quoted text, `reported_by` for "my client says…") + `information_basis` | Segment types for email (header, body paragraph, quoted block), plus locator `character_offset` per message. The locator union already supports this. |
| 4. Identify proposed events | `event_candidates` + `temporal_assertions` ("last Friday" → `relative_only`, anchored to the message's sent time as a **source-specific clock**) | Anchor resolution of relative dates to `Date:` headers as a *proposal* (keep raw wording) |
| 5. Resolve references to existing entities | `entity_mentions` (`resolution_status = candidate`) | The SAME proposal service. Forbidden in mapping today, by design. |
| 6. Link relevant orders and evidence | `knowledge_relationships` (non-analytical types), `research_evidence_sources` | A reference resolver ("the March order") → candidate link to a `source_artifact` |
| 7. Identify tasks and commitments | Day Intelligence `actions` and `research_action` classes (file only). Medical `instruction` vs. `report` distinction. | A `commitment` candidate kind: obligor, obligation, due (temporal assertion), source. Not present. |
| 8. Detect duplicates or conflicts | Checksum duplicates (`exact_duplicate_of`), court-packet `content_fingerprint` and `possible_duplicate_of`, lineage, temporal conflicts | Near-duplicate detection across quoted replies (fingerprint quoted blocks) |
| 9. Generate proposed case updates | Candidates are proposals. Reconciliation groups bundle them. | A `proposed_host_update` object (see `04` §E): target system, entity, field, new value, and basis object IDs |
| 10. Route consequential updates for review | Structure Review (typed targets, allowlisted patch fields, notes required for amend, reject, and defer, expected-version) | Add target types for commitments and host updates. Add risk-class routing. |
| 11. Synchronize approved changes | Icarus Lite shows the *projection* pattern: a downstream read model carrying checksums and lineage keys. | An outbound adapter with idempotency keys, an execution receipt in the ledger, and conflict handling when the host changed in the meantime |

Five of the eleven steps (1, 3, 4, 8, 10) are largely covered by existing infrastructure, though each needs a documentary-lane adapter. Steps 2, 5, 7, 9, and 11 are new. Step 6 is partial.

## Example 4 — Non-legal operational software

Two deliberately different domains test generality.

### 4a. Industrial maintenance and equipment failure (CMMS integration)

| Concept | Icarus primitive | Notes |
|---|---|---|
| Sensor historian export, controller alarm log | `source` (lane `direct_evidence`), `source_artifact` (CSV), `source_segment` (locator `spreadsheet_range`, already in the union) | Controller clock = source-specific clock. Needs a declared skew. |
| Work order (CMMS) | `source` (documentary). Each status change is a segment. | CMMS entry time ≠ work time: record clock vs. event clock |
| Technician report | `claims` with `information_basis = PERSONALLY_OBSERVED` or `RECALLED` | Directly reusable |
| "Pump tripped before the valve closed" vs. alarm log order | `temporal_constraints` per account (technician, log), with `order_disagreement` detection | Directly reusable algorithm. The lexicon needs operational cues. |
| Maintenance instruction vs. execution | Medical act/report split (`instructed` vs. `reported_taking`) → `instructed` vs. `reported_completed` vs. `sensor_confirmed` | Strong reuse of an unexpected component |
| Root-cause analysis | Causation is forbidden in mapping. It belongs in a separate hypothesis layer (`ONTOLOGY.md` "Hypothesis", DOCUMENTED_ONLY). | The separation is correct for RCA disputes |

### 4b. Clinical-trial or pharmacovigilance case processing (adverse-event reports)

| Concept | Icarus primitive |
|---|---|
| Reporter narrative (patient, HCP, literature) | `claims` with `claim_attributions` (patient → reported_by HCP → recorded_by sponsor). This is exactly the ordered chain. |
| Onset vs. report date vs. receipt date | Event time vs. documentation time vs. acquisition time (`captured_at`). The regulatory "day 0" is a provenance clock. |
| Follow-up reports | Same `source_lineage`, new artifact versions. Follow-ups must not count as independent corroboration (`claim_lineage.repeats`). |
| Dechallenge and rechallenge sequences | `temporal_constraints` + `state_observation` candidates |
| Medication history | Medical assertion contract as-is |
| Case-level causality assessment | Must stay a separate `verification_assessment`-like object. That table exists but is unwritten. |

The same five primitives carry both domains without renaming legal concepts:

- sources and segments
- attributed claims
- candidates with temporal assertions
- governed review
- versioned projections

The domain-specific parts are vocabularies (`source_family`, the cue lexicon, event classes) and output templates.

## Practical integration patterns

1. **Evidence sidecar.** The host keeps records. Icarus holds custody plus cited candidates, and the host stores only `icarus_object_id` references on accepted items.
2. **Review inbox.** Icarus's Structure Review queue becomes the human gate for any automated (agent or parser) change the host will accept.
3. **Read-model projection.** As in Icarus Lite, publish reviewed, checksum-carrying projections into the host's own database, read-only.
4. **Snapshot attachment.** Attach a `saved_reconstruction_version` (hash-addressed) to a host decision record. This proves what analysis the decision relied on.
