# 01 — Implementation Inventory

Assessment date: 2026-11-29. Branch inspected: `claude/hopeful-maxwell-zre389` at `d317a44`.

This is a read-only assessment. No application code, migrations, tests, configuration, or existing documentation was changed. Case content (transcripts, evidence, medical and corroborating documents) was not read or exported. Only its shape was inspected: file names, checksums, and schema fields.

## Method

1. Treated `supabase/migrations/*.sql` (28 files, applied in timestamp order) as the authoritative physical model, as `SCHEMA_09-12-2026.md` declares.
2. Read the TypeScript compilers in `src/lib/` that produce payloads for the governed `commit_*` functions.
3. Ran the test suite after a clean `pnpm install --frozen-lockfile --ignore-scripts`:
   - **195 tests, 193 passed, 2 failed. 46 files, 4 failed.** Every failure is environmental (see "Test run evidence" below).
4. Compared implementation against `ONTOLOGY.md`, `SCHEMA_09-12-2026.md`, `contracts/`, and `skills/`.

### Status vocabulary

| Status | Meaning in this document |
|---|---|
| IMPLEMENTED | Code or SQL exists and is wired to a runtime path. No direct test found. |
| TESTED | IMPLEMENTED, plus at least one test that exercises the behavior (not just string-matches the SQL). |
| PARTIAL | Some of the described behavior exists. The rest is missing or reachable only through scripts. |
| DOCUMENTED_ONLY | Present in docs, contracts, skills, or enum or constraint values, with no writer or reader in code. |
| PROPOSED | Recommended by this assessment. Not present anywhere. |
| UNKNOWN | Could not be verified from the repository. |

### Reusability vocabulary

- **General**: domain-neutral as written.
- **Adaptable**: neutral pattern with legal or testimony vocabulary that would need to be parameterized.
- **Domain-specific**: legal, trial, or case-specific.

## Test run evidence

```
Test Files  4 failed | 42 passed (46)
     Tests  2 failed | 193 passed (195)
```

| Failure | Cause | Classification |
|---|---|---|
| `src/lib/day6-acceptance.test.ts`, `src/lib/testimony-knowledge-mapper.test.ts`, `src/lib/testimony-timeline-compiler.test.ts` | The tests read `.data/objects/48cca058….html`, a gitignored local artifact. The two suites guarded with `describe.runIf(existsSync(...))` still fail because `readFileSync` runs in the `describe` body at collection time. `testimony-timeline-compiler.test.ts` has no guard at all. | Environmental, plus a test-harness defect: the guard does not prevent collection-time I/O. |
| `src/lib/preserved-manifest-compiler.test.ts` | The committed `transcripts/preserved/…Day-07…Rev-Transcript.txt` hashes to `17193ba1…`. Its manifest records `2c8e1ddb…`, which is exactly the SHA-256 of the same bytes with LF→CRLF. `.gitattributes` pins `eol=lf` only for `transcripts/preserved/*.md`, so `.txt` preserved sources are not byte-stable across checkouts. | **Real provenance-integrity finding.** "Byte-for-byte preservation" (README) does not hold for `.txt` sources on a Linux checkout. The compiler correctly refuses the mismatch. |

The database tests (`src/db/*.test.ts`) replay **the entire `supabase/migrations` chain** into PGlite with stub `auth` and role objects. They then exercise the governed functions, RLS denials, optimistic concurrency, and idempotent replay. Those tests passed. They are the strongest implementation evidence in the repository.

---

## A. Architecture inventory

Each entry follows the requested fields. Paths are repository-relative. "Fn" means a Postgres function.

### A1. Case workspace, membership, and authority

| Field | Description |
|---|---|
| Component | Case tenancy and role-based authority |
| Implementation | `supabase/migrations/20260813090819_bootstrap_icarus_casework.sql`: `cases`, `case_members`, `private.can_access_case`, `private.is_case_owner`, and the owner-membership trigger. `20260822161023_structure_review_queue_v1.sql`: `private.can_review_case` (owner/reviewer). `20260909061700_tester_membership_management.sql`: `private.can_contribute_case` (owner/reviewer/researcher), `list_case_members`, `upsert_case_member_by_email`, `remove_case_member`. `20260909063227_split_member_mutation_policies.sql`. App side: `src/lib/case-access.ts`, `src/lib/case-members.ts`, `src/lib/authority.ts`. |
| Purpose | Make case membership in the database the only authorization boundary. User-editable metadata is never authority (`ONTOLOGY.md` "Authenticated Researcher"). |
| Inputs | `auth.uid()`, `case_members.role` ∈ {owner, researcher, reviewer, viewer} |
| Outputs | RLS predicates on every `public` table, and role gates inside the `private.*_core` mutation functions |
| Relationships | Every case-scoped table |
| Invariants | RLS is enabled on all public tables. `anon` gets no table grants. Membership exists only through owner action. Review requires owner or reviewer. Mutation of governed tables goes through RPC (direct writes are revoked). |
| Tests | `src/db/case-workspace-rls.test.ts`, `src/db/case-member-management.test.ts`, `src/db/structure-review-persistence.test.ts` (role denials such as `STRUCTURE_REVIEW_NOT_AUTHORIZED`, and `permission denied` on direct writes) |
| Status | **TESTED** |
| Reusability | **General.** Tenancy plus a four-role ladder plus a private-schema authorization helper is a portable Supabase/Postgres pattern. |

Note: `src/lib/authority.ts` `requireCaseActor()` hard-codes `role: "owner"` in the returned actor object. Real authorization is enforced in SQL. This TS value is display-only and could mislead future callers.

### A2. Source identity: Source, Evidence Intake, Source Lineage, Source Artifact

| Field | Description |
|---|---|
| Component | Separation of evidentiary origin (Source) from captured representation (Source Artifact) and from the capture event (Evidence Intake) |
| Implementation | Bootstrap: `source_artifacts`. `20260817035154_testimony_url_intake.sql`: `sources` (with `source_family` and `evidence_lane`), `evidence_intakes`, `source_lineages`, `media_references`, and the extended `source_artifacts` columns (`is_original`, `is_derivative`, `derived_from_document_id`, `capture_method`, `retrieved_at`). `20260817084503_preserved_source_optional_url.sql` makes URLs nullable so unknown provenance stays null. Storage: `src/lib/object-storage.ts` (local or Vercel Blob, checksum-addressed keys). Capture: `src/lib/url-capture.ts` (SSRF-safe host checks, canonicalization). |
| Purpose | Keep the "what is the origin" question apart from "what bytes do we hold" and "how did we get them". |
| Inputs | Submitted URL or file, bytes, parser identity |
| Outputs | Immutable artifact row keyed by `(case_id, sha256)`, plus an intake ledger row per submission, including duplicates |
| Relationships | Parent of `source_segments`, `proceedings`, `court_packet_parse_runs`. `claims.source_id` must match the lane via a composite FK. |
| Invariants | `unique(case_id, sha256)`. An exact-checksum retry creates a new `evidence_intakes` row with `exact_duplicate_of` and reuses the artifact graph. Each `source_lineages.lineage_key` is unique per case. An evidence lane cannot be silently assigned: the migration aborts if legacy rows exist. Unknown URL stays null. |
| Tests | `src/db/supabase-migration.test.ts`, `src/lib/url-capture.test.ts`, `src/lib/object-storage.test.ts`, `src/lib/transcript-intake-compiler.test.ts` |
| Status | **TESTED** for testimony. **PARTIAL** for other lanes: `documentary` and `direct_evidence` exist as enum values, but every intake function accepts `testimony` only. |
| Reusability | **General.** Source / Artifact / Intake / Lineage is a domain-neutral evidence-custody model. `source_family` values are legal-flavored but open-ended (`other`, `unknown`). |

### A3. Source Segment and Source Locator (the "lamppost")

| Field | Description |
|---|---|
| Component | Stable, typed, addressable regions of an artifact |
| Implementation | `source_segments` (bootstrap, extended in URL intake and compiler v1): `ordinal`, `locator jsonb`, `exact_text`, `timestamp_start_ms/end_ms`, `deep_link`, `proceeding_id`, `proceeding_speaker_id`. `src/lib/source-locator.ts` defines a discriminated union: `character_offset`, `page`, `timestamp`, `spreadsheet_range`, `image_region`. Every variant carries character offsets as a verification fallback. `src/lib/citation.ts` handles exact-quote verification. Search: `20260822071351_case_record_full_text_search.sql` (tsvector GIN), `20260822072209_source_segment_trigram_search.sql` (pg_trgm), `20260822074024_normalize_natural_language_testimony_queries.sql`. |
| Purpose | Let every derived object cite exact source text that can be re-verified |
| Inputs | Parsed artifact |
| Outputs | Ordered segments with typed locators |
| Relationships | Cited by claims, knowledge items, temporal assertions, constraints, flags, review versions, reconciliation snapshots, court-packet pages, and trial-index references |
| Invariants | `unique(artifact_id, ordinal)`. Timestamp end ≥ start. A quote must be an exact substring (`citation.test.ts`: "rejects an assertion that is not an exact source quote"). |
| Tests | `src/lib/source-locator.test.ts`, `src/lib/citation.test.ts`, `src/lib/rev-testimony.test.ts` |
| Status | **TESTED** |
| Reusability | **General.** This is the most portable primitive in the repository. |

### A4. Completeness-gated compilation (Testimony Compiler v1 and ProceedingPackage)

| Field | Description |
|---|---|
| Component | Parse → commit with a detected = parsed = committed proof |
| Implementation | `20260817070009_testimony_compiler_v1.sql`: `proceedings`, `proceeding_speakers`, `qa_exchanges`, `extraction_candidates`, `extraction_review_versions`, `proceeding_positions` (`evidence_status` is constrained to `'not_evidence'`), `procedural_actions`, `proceeding_exhibits`, `proceeding_stipulations`, `resolution_items`, `proceeding_package_versions`, `casework_proceeding_imports`, and Fns `commit_testimony_compiler_run`, `review_extraction_candidate`, `publish_proceeding_package`, `import_proceeding_package_to_casework`. `20260817071917_…republish_idempotency.sql`. TS: `src/lib/proceeding-compiler.ts`, `src/lib/rev-testimony.ts`, `scripts/transcript-intake-lib.mjs`, `scripts/transcript-first-pass-lib.mjs`, `scripts/publish-transcript-corpus.ts`. |
| Purpose | Prevent silent loss: a run is complete only if every detected unit is committed |
| Inputs | Preserved transcript plus manifest |
| Outputs | Proceeding, segments, Q&A exchanges, review candidates, and a versioned package |
| Relationships | Feeds A5 (knowledge mapping), Icarus Lite (A13), and the Trial Index (A11) |
| Invariants | A row with `status in (complete, published)` requires detected = parsed = committed > 0 (CHECK constraint). Payloads containing `claim_support`, `verification`, `truth`, or `hypotheses` keys are rejected. `analytical_assessments_created` is constrained to equal 0. Publishing supersedes the prior published package. Split review requires two or more children. |
| Tests | `src/lib/proceeding-compiler.test.ts`, `src/lib/transcript-intake-compiler.test.ts`, `src/lib/preserved-manifest-compiler.test.ts` (one environmental failure, above), `src/lib/transcript-first-pass.test.ts`, `src/db/supabase-migration.test.ts` |
| Status | **TESTED** |
| Reusability | **Adaptable.** The completeness gate and "forbidden payload keys" pattern are general. Proceeding, party, and exhibit vocabulary is legal. |

### A5. Testimony Knowledge Mapping (nested containment chain)

| Field | Description |
|---|---|
| Component | Witness block → testimony unit → knowledge item → claim, plus mentions, event candidates, temporal assertions, relationships, flags, and provenance |
| Implementation | `20260818090150_testimony_knowledge_mapping_v1.sql`. 19 tables, including `knowledge_extraction_runs`, `case_ledger(_heads)`, `witness_blocks`, `testimony_units`, `knowledge_items`, `knowledge_item_versions`, `claim_source_segments`, `entity_mentions`, `event_candidates`, `temporal_bands`, `temporal_assertions`, `knowledge_relationships`, `knowledge_flags`, `provenance_activities`, `provenance_relations`. Fn `commit_testimony_knowledge_map`, plus `private.append_case_ledger`. TS: `src/lib/testimony-knowledge-mapper.ts` (`stableUuid`, `objectCode`, `compileTestimonyKnowledgeMap`). |
| Purpose | Turn testimony into reviewable, source-linked knowledge without adjudicating it |
| Inputs | A complete proceeding, plus a semantic candidate bundle (deterministic, model, hybrid, or reviewed import) |
| Outputs | Candidate objects, all `review_status = pending` unless supplied otherwise, each with a ledger position |
| Relationships | Built on A3 and A4. Feeds A6, A8, A9, and A10. |
| Invariants | **Containment**: claim segments ⊆ knowledge item segments ⊆ testimony unit segments ⊆ witness block segments ⊆ proceeding segments. Each level is checked in the function and raises on violation. Run idempotency is `unique(proceeding_id, compiler_name, compiler_version, configuration_sha256)`. Analytical or causal relations (`supports`, `contradicts`, `causes`, …) are rejected. Payload keys `entity_merges`, `canonical_entities`, `entity_aliases` are rejected (the "SAME" identity boundary). Agent-origin flags cannot reach `resolved`. Every object gets a unique `logical_order` per case. |
| Tests | `src/db/testimony-knowledge-persistence.test.ts` (atomic persist, ledger, no analysis or SAME writes), `src/lib/testimony-knowledge-mapper.test.ts` (environmental failure; logic untested in this run) |
| Status | **TESTED** at the DB layer. Mapper logic tests were not runnable here. |
| Reusability | **Adaptable.** The containment chain is general ("excerpt ⊆ passage ⊆ section ⊆ document"). Witness, phase, and jury fields are trial-specific. |

### A6. Timeline Candidate Compiler and temporal assertions (event-time clock)

| Field | Description |
|---|---|
| Component | Event candidates with neutral descriptions, plus rich temporal assertions |
| Implementation | `20260822092008_testimony_timeline_candidate_v1.sql`: extends `event_candidates` (`event_class`, `source_wording`, `recurrence_pattern`) and `temporal_assertions` (`asserted_date`, time-of-day start/end, `time_of_day_band`, `qualification`, `qualifier_text`, `confidence_basis`, `sequence_language`, `duration_iso8601`, relative offsets, candidate bounds). Fn `commit_testimony_timeline_candidates`. View `timeline_candidate_projection` (`security_invoker`) adds `source_timestamp_irregularity`. TS: `src/lib/testimony-timeline-compiler.ts` (`parseTestimonyTemporalLanguage`). |
| Purpose | Represent when something allegedly happened without fabricating precision |
| Inputs | Reviewed timeline units |
| Outputs | Candidate events and assertions. Zero canonical events. |
| Relationships | Extends A5. Feeds A7, A9, and A10. |
| Invariants | `precision = unknown` ⇒ all normalized time columns are null. `relative_only` and `sequence_only` ⇒ the same. Every candidate cites ≥1 claim. Every assertion cites its source claim. `canonical_events_created = 0`. |
| Tests | `src/lib/testimony-timeline-compiler.test.ts` (environmental failure), `src/lib/timeline.test.ts`, `src/db/supabase-migration.test.ts` |
| Status | **TESTED** at the schema level. Compiler acceptance was not runnable here. |
| Reusability | **General** temporal-assertion model. The time-language parser is English-testimony-specific. |

### A7. Temporal Context Compiler (partial-order reconstruction)

| Field | Description |
|---|---|
| Component | Per-account before/after constraints, shared anchors, cross-account link proposals, and conflict detection |
| Implementation | `20260920120000_temporal_context_v1.sql`: `temporal_anchor_candidates`, `temporal_constraints` (relation ∈ BEFORE, BEFORE_OR_AT, AT, AFTER_OR_AT, AFTER, OVERLAPS, DURING; derivation ∈ sequence_wording, simultaneity_wording, state_observation, knowledge_flow; required `source_wording` and `cue`). Also extends `event_candidates.candidate_kind` ∈ event, state_observation, knowledge_state. Fn `commit_temporal_context`. TS: `src/lib/temporal-context.ts`, `src/lib/temporal-lexicon.ts`, `src/lib/temporal-context-view.ts`, `scripts/map-day3-temporal-context.ts`, `scripts/persist-day3-temporal-context.ts`. |
| Purpose | Order events from witness wording without inventing timestamps. Surface disagreement without choosing a side. |
| Inputs | Witness accounts (statements plus relation specs whose wording must be an exact substring of the cited testimony and must contain a supporting lexical cue) |
| Outputs | Constraints, anchors, `possible_*` links (stored in `knowledge_relationships`), and conflicts (stored in `knowledge_flags` as `temporal_conflict:<kind>`). Also computes **anchor slots** (before/at/after/unplaced), which are not persisted. |
| Relationships | Reuses A5 and A6 per account (`commit_testimony_timeline_candidates` is called for each account) |
| Invariants | The function asserts that the event and entity counts are unchanged after commit. Only `possible_shared_anchor`, `possible_same_event`, and `possible_additional_detail` may cross accounts. A constraint must reference an event candidate. A wording without a cue is rejected. Each account's run is independently idempotent ("keeps the first witness's account byte-identical when a second witness is processed"). |
| Tests | `src/lib/temporal-context.test.ts`: **18 tests, all passing.** They cover range preservation, qualification, idempotency, no canonical events or SAME, never fabricating a clock time, disjoint durations preserved as conflict, state disagreement, anchor-based placement, and rejection of unsupported relations. |
| Status | **TESTED** (TS). The DB function is replay-tested by the migration test. No dedicated persistence test for `commit_temporal_context` was found. |
| Reusability | **General** algorithmic core. The lexicon is English and testimony-tuned. |

### A8. Structure Review (governed human decision)

| Field | Description |
|---|---|
| Component | Append-only review versions over seven candidate types |
| Implementation | `20260822161023_structure_review_queue_v1.sql`: `structure_review_versions`, Fn `review_structure_object` → `private.review_structure_object_core`. TS: `src/lib/structure-review.ts`. UI: `src/app/cases/[caseId]/structure/review/*`. |
| Purpose | Every consequential state change records actor, time, rationale, and before/after state, plus source capture |
| Inputs | target_type ∈ knowledge, claim, mention, event, temporal, relationship, flag; action ∈ accept, amend, reject, defer; patch; note; `p_expected_version` |
| Outputs | New version row, updated target status, and a case-ledger entry |
| Relationships | Targets the A5–A7 objects. Its accepted output is the only eligible input to A9. |
| Invariants | Optimistic concurrency (`STALE_VERSION`). A per-type **patch field allowlist**. Amend requires a patch. Non-amend forbids a patch. Note is required for amend, reject, and defer. Already-resolved mentions, reconciled events, and bound temporal assertions are ineligible. `stipulated` and `court_found` claims are locked. Direct writes are revoked. |
| Tests | `src/db/structure-review-persistence.test.ts`, `src/lib/structure-review.test.ts` |
| Status | **TESTED** |
| Reusability | **General.** It is a reusable "governed review over typed candidates" engine. |

### A9. Reconciliation Groups (cross-account analysis)

| Field | Description |
|---|---|
| Component | Immutable analytical groupings of reviewed objects with typed edges |
| Implementation | `20260822225846_governed_reconciliation_groups_v1.sql`: `reconciliation_groups` (`analytical_only` is constrained to true), `reconciliation_group_versions`, view `reconciliation_group_projection`, Fn `save_reconciliation_group`. TS: `src/lib/reconciliation-model.ts`, `src/lib/reconciliation.ts`. UI: `src/app/cases/[caseId]/reconcile/*`. |
| Purpose | Let a reviewer say "these accounts may describe the same occurrence" or "these conflict", without merging or resolving anything |
| Inputs | 2–50 members (role ∈ anchor, supporting, conflicting, context, unresolved). ≤200 edges (relation ∈ supports, conflicts_with, qualifies, duplicates, derives_from, same_occurrence_candidate, distinct_occurrence, sequence_consistent, leaves_unresolved), each with a rationale. |
| Outputs | A versioned snapshot that freezes each member's title, status, and source segments |
| Relationships | Requires A8 accepted or amended members |
| Invariants | Members must be reviewed and have source lineage. `reviewed` status requires ≥1 edge. Updates require a change note and the expected version. Zero canonical events, entity resolutions, or source mutations. |
| Tests | `src/lib/reconciliation-model.test.ts`, `src/db/structure-review-persistence.test.ts` (stale version, unauthorized, and direct-insert denial) |
| Status | **TESTED** |
| Reusability | **General** |

### A10. Saved timeline views and reconstruction versions (projections)

| Field | Description |
|---|---|
| Component | Immutable, hash-addressed analytical snapshots |
| Implementation | `20260822102136_saved_timeline_view_versions.sql` (`saved_timeline_views`, Fn `save_timeline_view_version`, which builds the snapshot in SQL). `20260822143000_testimony_reconstruction_versions_v1.sql` (`saved_reconstruction_versions`, Fn `save_reconstruction_version`). TS: `src/lib/testimony-reconstruction.ts` (lanes, nodes, edges ∈ before, overlaps, during, same_episode_candidate, and tensions with ≥2 refs; Kahn acyclicity check; SHA-256 of the canonical core). `src/lib/case-reconstruction.ts`, `src/lib/account-timeline.ts`, `src/lib/timeline-views.ts`. UI: `/cases/[caseId]/reconstruction` compares up to four versions. |
| Purpose | Reproducible, comparable analytical output that cannot overwrite inputs |
| Inputs | Candidate run, event candidates, temporal assertions, and a hand-authored definition |
| Outputs | Versioned snapshot with `boundaries` counters |
| Relationships | Reads A6 and A7 |
| Invariants | The snapshot must declare `canonical_events_created = same_resolutions_created = testimony_timestamps_used_as_event_time = unresolved_tensions_collapsed = 0`, or the save is rejected. Referenced candidates must still be unreconciled. Version numbers are allocated under an advisory lock. |
| Tests | `src/lib/testimony-reconstruction.test.ts` ("rejects cyclic before constraints", "preserves response-duration ranges as bounded intervals"), `src/lib/account-timeline.test.ts` |
| Status | **TESTED** |
| Reusability | **General.** It is a projection-snapshot contract. |

### A11. Trial Index (navigation-only layer)

| Field | Description |
|---|---|
| Implementation | `20260822214141_trial_navigation_index_v1.sql` (`trial_index_days`, `trial_index_day_versions`, view `trial_index_projection`, Fn `upsert_trial_index_day`). TS: `src/lib/trial-index-model.ts`, `src/lib/trial-index.ts`, `src/lib/foundation-day-index.ts`, `scripts/build-trial-index.ts`. |
| Invariants | `navigation_only` is constrained to true. Links are validated to the same case and proceeding. The record cannot become evidence or reconstruction input. |
| Tests | `src/db/trial-index-persistence.test.ts`, `src/lib/trial-index-model.test.ts` |
| Status | **TESTED** |
| Reusability | **Domain-specific** content. The **general** pattern is a "navigation-only editorial layer whose authority is structurally capped". |

### A12. Court-packet document intelligence

| Field | Description |
|---|---|
| Implementation | `20260824081931_court_packet_document_intelligence_v1.sql`: parse runs (provider is constrained to `llamaparse`, SDK version pinned, `configuration_sha256`), pages (each page is a `source_segment`), boundary candidates (`content_fingerprint`, `possible_duplicate_of`), reviewed documents, and review versions. Fns `commit_court_packet_parse` and `review_court_packet_boundary`. TS: `src/lib/court-packet.ts`, `src/lib/court-packet-persistence.ts`, `src/lib/llamaparse.ts`. Python reference: `llamaparse-agent/icarus-court-packet-parser-v0.1.0/`. |
| Invariants | Page coverage is complete. Reparse requires a versioned workflow. Reviewed source IDs must equal the page range length. Accepted documents cannot be rejected without versioning. |
| Tests | `src/lib/court-packet.test.ts`, `src/db/court-packet-persistence.test.ts` |
| Status | **TESTED** |
| Reusability | **Adaptable.** It is the boundary-detection pattern for multi-document bundles (PDF packets, email exports, claim files). Document types are warrant-specific. |

### A13. Icarus Lite (read-only projection)

| Field | Description |
|---|---|
| Implementation | `cockroach/icarus-lite-schema.sql` (`lite.proceedings`, `witnesses`, `speakers`, `segments` with `text_sha256`). `src/lib/icarus-lite.ts`, `scripts/icarus-lite.ts` (`publish`, `validate`), `src/app/lite/page.tsx`. |
| Invariants | SELECT-only app role (`ONTOLOGY.md`). Carries the source checksum and lineage key into the projection. |
| Tests | None found specifically |
| Status | **IMPLEMENTED** |
| Reusability | **General** pattern: a downstream read model that preserves provenance. |

### A14. Research Questions and Evidence items

| Field | Description |
|---|---|
| Implementation | `20260909204037_research_questions_evidence_mvp.sql`: `research_questions` (open/resolved, with a CHECK requiring resolution text and time), `research_question_sources`, `research_question_entries` (kind ∈ known, finding, unknown, target; known and finding **require** a source link via a composite FK), `research_evidence_items` (`existence_established` is constrained to true), `research_evidence_sources`, `research_evidence_facts` (source link required), `research_question_evidence_links`. App: `src/app/cases/[caseId]/questions/actions.ts`, `…/evidence/actions.ts`. |
| Invariants | Composite `(id, case_id)` foreign keys make cross-tenant links impossible. Unknowns and targets may be unsourced. |
| Tests | `src/db/research-questions-evidence-persistence.test.ts` |
| Status | **TESTED** |
| Reusability | **General.** It is an investigative-gap and question ledger. |
| Limitation | `source_id` is free `text` and `source_locator` is free `jsonb`, so exact-segment linkage is not FK-enforced here, unlike the knowledge layer. These rows are also not written to `case_ledger`. |

### A15. Core timelines and placement notes

| Field | Description |
|---|---|
| Implementation | `20260914093127_core_timelines.sql`: `core_timelines`, `core_timeline_event_memberships` (exactly one of `event_id` or `event_candidate_id`), `timeline_placement_notes` (status ∈ needs_source, converted, dismissed; `converted` requires `linked_event_id`; `temporal_hint_json`). `src/lib/core-timeline.ts`, `src/app/cases/[caseId]/timeline/actions.ts` (direct table writes under RLS). |
| Invariants | "Needs source" placeholders are distinct from evidence-backed items. |
| Tests | `src/db/core-timeline-persistence.test.ts` |
| Status | **TESTED** |
| Reusability | **General** pattern. **Coupling defect:** the same migration seeds case-specific placement notes and memberships for cases whose `title ilike '%clancy%'`. Case content is embedded in schema history. |

### A16. Legacy canonical path: claims → review_decisions → events

| Field | Description |
|---|---|
| Implementation | Bootstrap `claims`, `review_decisions`, `events` (`promoted_from_claim_id unique`), `event_claims`, `contradictions` and dispositions, `claim_lineage`, `evidence_snapshots`, `saved_research_views`. `20260822204848_protect_legacy_claim_promotion.sql` adds Fn `review_and_promote_claim` and removes direct claim mutation. TS: `src/lib/evidence-graph.ts` (`isIndependentCorroboration` excludes repeats and paraphrases). |
| Invariants | One event per promoted claim. A contradiction disposition other than `cancelled` requires an evidence claim. Self-lineage is rejected. |
| Tests | `src/lib/evidence-graph.test.ts`, `src/db/structure-review-persistence.test.ts` (duplicate promotion rejected) |
| Status | **TESTED**, but **this is the only path that creates canonical `events`, and Structure Review deliberately does not call it.** No path promotes a reviewed `event_candidate` to an `event`. `event_candidates.reconciled_event_id` has no writer. |
| Reusability | **General** |

### A17. Reconciliation-layer tables (support, verification)

| Field | Description |
|---|---|
| Implementation | `propositions`, `claim_support` (with `independence_group` and `source_lineage_id`), `verification_assessments`, `verification_assessment_claims` (`20260817035154_…`) |
| Status | **DOCUMENTED_ONLY** for behavior. The tables exist and are SELECT-only to `authenticated`, but no function or app code writes them (no grant and no RPC). Intake functions actively forbid these keys. |
| Reusability | **General** design, unexercised |

### A18. Medical assertion layer (file-based)

| Field | Description |
|---|---|
| Implementation | `contracts/medical-assertion-1.0.md`, `contracts/medical-assertion.schema.json`, `contracts/medical-relationship.schema.json`, `scripts/medical-assertions-lib.mjs`, `scripts/build-medical-projections.mjs`, `src/lib/medical-trajectory-model.ts`, `src/lib/medical-trajectory.ts`, `src/lib/longitudinal-care.ts`, and the skill `skills/clinical-history-extractor/` |
| Purpose | Keep act (prescribed, administered) separate from report (patient reported taking) and finding. Enforce verbatim spans. Deterministic lineages and conflict candidates. |
| Invariants | Exactly one of act or report. A relative date needs an anchor. A span must be verbatim in a segment inside the witness block. Conflicts are always `unresolved`. "Never writes to Supabase." |
| Tests | `src/lib/medical-assertions.test.ts` (11), `src/lib/medical-trajectory-model.test.ts` (14), `src/lib/longitudinal-care.test.ts` |
| Status | **TESTED** as files and projections. **Not persisted.** |
| Reusability | **Adaptable.** The act/report/finding distinction generalizes to any "instruction vs. execution vs. observation" domain (maintenance, compliance). |

### A19. Day Intelligence (agent-pack artifacts)

| Field | Description |
|---|---|
| Implementation | `contracts/day-intelligence-1.0.md`, `src/lib/day-intelligence.ts` (Zod validation), `generated/day-intelligence/day-NN/vN/{context.md, card.json, agent-pack.json, relationships.json}`, `scripts/generate-day-intelligence-summaries.ts`, skills `thread-collapse-handoff` and `context-card-compiler` |
| Invariants | Governance declarations: `human_review_required: true`, `auto_action_allowed: false`, `analytical_acceptance_is_canonical_fact: false`. The four files share identity and version. Missing segment means `source_linkage_incomplete`, and identifiers are never invented. Corrections write v2 and never overwrite. |
| Tests | `src/lib/day-intelligence.test.ts` |
| Status | **TESTED** as a validated file contract. The governance fields are **declarations only** (the contract says so explicitly). |
| Reusability | **General.** This is the closest existing artifact to "evidence-backed agent output". |

### A20. Hand-authored, source-verified timelines

| Field | Description |
|---|---|
| Implementation | `src/lib/digital-evidence-timeline.ts` (per item: `timestampBasis`, `timestampPrecision`, `attributionBoundary`, `interpretationBoundary`, and `expectedPrimaryText` verified against segments), `device-report-timeline.ts`, `search-warrant-timeline.ts`, `responder-timeline.ts`, `january-24-chronology.ts`, `day3-responder-reconstruction.ts`, `children-found-report.ts`, `lindsay-found-report.ts` |
| Status | **TESTED** in part (`digital-evidence-timeline.test.ts`, `children-found-report.test.ts`, `lindsay-found-report.test.ts`) |
| Reusability | **Domain-specific** content. The **per-item boundary fields** are a reusable pattern. |

### A21. Supporting media, documents uploader, and contributions

| Field | Description |
|---|---|
| Implementation | `20260909080138_supporting_media_library_v1.sql` (`is_canonical` constrained to false, `record_role = 'supporting_reference'`), `20260912012500_supporting_media_delete.sql`, `20260925180000_case_contributions_v1.sql` (password-gated anonymous submission, `pending` until owner approval, service-role write). `src/lib/document-summaries.ts` stores original, parsed, and summary JSON on the **local filesystem** (`.data/documents`) via LlamaParse extract, not in the database. |
| Status | Media and contributions: **TESTED** (`supporting-media-persistence.test.ts`, `supporting-media-storage-mode.test.ts`). Documents uploader: **IMPLEMENTED**, but outside the governed source model (no `source_artifacts` row and no ledger entry). |
| Reusability | **General** ("non-canonical by construction" is a strong pattern) |

### A22. Audit and case ledger

| Field | Description |
|---|---|
| Implementation | `audit_events` (bootstrap). `case_ledger` and `case_ledger_heads` with `private.append_case_ledger` (gap-free per-case `logical_order`, operation ∈ created, versioned, reviewed, corrected, superseded, flagged; `actor_user_id`; `system_agent`; `extraction_run_id`). |
| Coverage | The ledger is written by knowledge mapping, timeline candidates, temporal context, Structure Review, and Reconciliation. It is **not** written by bootstrap tables, research questions and evidence, core timelines, trial index, court packets, media, or contributions (those use `audit_events` or nothing). The ledger operations `corrected` and `superseded` have **no writer** (constraint only). |
| Status | **TESTED** (ledger order asserted in persistence tests). Supersession and correction are **DOCUMENTED_ONLY**. |
| Reusability | **General** |

### A23. Agent and skill layer

| Field | Description |
|---|---|
| Implementation | `skills/collapse-chronology/` (with `references/icarus-chronology-contract.md`: the three-clock mapping, lamppost, candidate bundle, forbidden collapses, persistence gate), `skills/clinical-history-extractor/`, `skills/intake-transcripts/` (with `agents/openai.yaml`), `skills/thread-collapse-handoff/`, `skills/context-card-compiler/`, `skills/evidence-integrity/`, `skills/prov-skills.md`, `skills/legal-evidence-provenance-skills.md`, `skills/evidence-weighting.md`, `llamaparse-agent/` |
| Database support for agents | `knowledge_extraction_runs.extraction_method` ∈ deterministic, model, hybrid, reviewed_import, with `model_name/version`. `case_ledger.system_agent`. `knowledge_flags.origin = 'agent'` cannot be `resolved`. Forbidden-key payload guards. |
| Status | Skills: **DOCUMENTED** (instructions, not runtime). DB agent attribution: **IMPLEMENTED**. No agent runtime, API, or MCP server exists in the repo. |
| Reusability | **General.** The skills are the most immediately reusable asset after the schema. |

---

## B. Known limitations and debt (verified)

1. **Dual canonical-event paths.** Reviewed event candidates never become `events`. `reconciled_event_id` and `temporal_assertions.event_id` exist, but nothing writes them. The canonical layer is reachable only through the legacy claim promotion path.
2. **Reconciliation and verification tables are unwritten** (A17).
3. **Ledger coverage is partial** (A22). Record time for research, timelines, and documents falls back to `created_at` or `audit_events`.
4. **Polymorphic references are not FK-enforced.** `knowledge_relationships.{from,to}_node_*`, `knowledge_flags.target_*`, `provenance_relations.*`, `case_ledger.object_*`, `structure_review_versions.target_*`, and every `source_segment_ids uuid[]` are validated only inside governed functions. Direct-write revocation protects them, but database constraints do not.
5. **Legacy reference schema** `src/db/schema.ts` and `src/db/migration*.sql` diverge from migrations (acknowledged in `BACKLOG_09-12-2026.md`).
6. **Case data inside schema migrations** (`20260914093127_core_timelines.sql`).
7. **`.txt` preserved sources are not line-ending stable** (test failure above).
8. **Documentation drift.** `README.md` lists Google and Apple sign-in. `AGENTS.md` says magic links only, and `src/app/login/actions.ts` uses `signInWithOtp` only.
9. **Only one transcript provider** (Rev) and only the testimony lane are implemented (`BACKLOG_09-12-2026.md`).
10. **Partial-order results (anchor slots) are computed but not persisted.** There is no cross-account transitive solver (see `03-PROVENANCE-AND-TEMPORAL-MODEL.md`).
