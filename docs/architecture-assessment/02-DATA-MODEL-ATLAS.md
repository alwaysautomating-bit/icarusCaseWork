# 02 — Data Model Atlas

The physical model is the 28 ordered files in `supabase/migrations/`. They produce **88 public tables**: the 81 reported at the 2026-09-12 checkpoint in `SCHEMA_09-12-2026.md`, plus `core_timelines` (3), `temporal_context` (2), and `case_contributions` (2). There are also 4 `security_invoker` views, 20+ enums, and the governed `commit_*`, `review_*`, and `save_*` functions. `src/db/schema.ts` is a stale reference fixture and is ignored here.

## 1. Conceptual layers

The model is easiest to read as five layers with **one-way authority**. Each layer may cite the layers above it. None may mutate them.

| Layer | Question it answers | Principal tables | Authority |
|---|---|---|---|
| L0 Tenancy and actors | Who may see or act? | `cases`, `case_members`, `auth.users` | Authoritative |
| L1 Custody | What do we hold, from where, and how did we get it? | `sources`, `evidence_intakes`, `source_lineages`, `source_artifacts`, `media_references`, `evidence_acquisition_records`, `source_segments` | **Authoritative and immutable** (checksum and ordinal) |
| L2 Structure (candidate knowledge) | What does the source say, attributed to whom? | `proceedings`, `proceeding_speakers`, `qa_exchanges`, `witness_blocks`, `testimony_units`, `knowledge_items`, `claims`, `claim_attributions`, `entity_mentions`, `event_candidates`, `temporal_assertions`, `temporal_constraints`, `temporal_anchor_candidates`, `knowledge_relationships`, `knowledge_flags` | **Provisional** until reviewed |
| L3 Governance | Who decided what, when, and why? | `structure_review_versions`, `extraction_review_versions`, `court_packet_boundary_review_versions`, `review_decisions`, `case_ledger`, `audit_events`, `provenance_activities`, `provenance_relations`, `knowledge_extraction_runs` | Authoritative record of decisions |
| L4 Analysis and projection | What follows, and how do we view it? | `reconciliation_groups(+versions)`, `saved_timeline_views`, `saved_reconstruction_versions`, `trial_index_days(+versions)`, `core_timelines` and memberships, `research_questions` family, `research_evidence_*` | **Analytical only.** Constrained to `analytical_only` or `navigation_only`. |
| L5 Canonical (legacy) | What is admitted as a reviewed event? | `events`, `event_claims`, `entities`, `entity_aliases`, `contradictions`, `contradiction_dispositions`, `propositions`, `claim_support`, `verification_assessments` | Authoritative, but **largely unpopulated** by current workflows (see `01` §B.1–2) |

Off-database artifact layers that follow the same authority rules:

- `generated/day-intelligence/` (Day Intelligence contract)
- `content/investigation/medical/` (medical assertions)
- `.data/documents/` (document summaries)
- `cockroach/` (Icarus Lite projection)

## 2. Data model diagram

Legend:

- **Solid arrow (`-->`)**: enforced foreign key.
- **Dashed arrow (`-.->`)**: reference held as `uuid[]` or polymorphic `(type, id)` and validated only inside a governed function.
- **Thick arrow (`==>`) labelled "NOT BUILT"**: conceptual or documented relationship with no implementation.

```mermaid
flowchart TB
  classDef custody fill:#e8f0fe,stroke:#3b6fd8
  classDef structure fill:#fff4e0,stroke:#c98a1b
  classDef governance fill:#eaf7ea,stroke:#3a8a3a
  classDef analysis fill:#f3e8fd,stroke:#8a3ad8
  classDef canonical fill:#fde8e8,stroke:#c83a3a
  classDef doc fill:#f4f4f4,stroke:#888,stroke-dasharray: 4 3

  CASE[cases / case_members]

  subgraph L1[L1 Custody]
    SRC[sources<br/>evidence_lane, source_family]:::custody
    INT[evidence_intakes<br/>captured_at, sha256, parser, exact_duplicate_of]:::custody
    LIN[source_lineages<br/>lineage_key]:::custody
    ART[source_artifacts<br/>sha256, object_key, retrieved_at]:::custody
    SEG[source_segments<br/>ordinal, locator, exact_text, ts_ms]:::custody
    ACQ[evidence_acquisition_records]:::custody
  end

  subgraph L2[L2 Structure - candidates]
    PROC[proceedings<br/>detected=parsed=committed]:::structure
    WB[witness_blocks]:::structure
    TU[testimony_units]:::structure
    KI[knowledge_items]:::structure
    CL[claims<br/>information_basis, assertion_status]:::structure
    ATT[claim_attributions<br/>ordered roles]:::structure
    MEN[entity_mentions]:::structure
    EC[event_candidates<br/>candidate_kind, anchor_family]:::structure
    TA[temporal_assertions<br/>precision, qualification]:::structure
    TC[temporal_constraints<br/>BEFORE..DURING, cue]:::structure
    ANC[temporal_anchor_candidates]:::structure
    KR[knowledge_relationships]:::structure
    KF[knowledge_flags<br/>origin human/agent/rule]:::structure
  end

  subgraph L3[L3 Governance]
    RUN[knowledge_extraction_runs<br/>method, model, config_sha256]:::governance
    LED[case_ledger<br/>logical_order = Clock 1]:::governance
    SRV[structure_review_versions<br/>before/patch/after]:::governance
    PA[provenance_activities]:::governance
    PR[provenance_relations<br/>PROV verbs]:::governance
    AUD[audit_events]:::governance
  end

  subgraph L4[L4 Analysis and projection]
    RG[reconciliation_group_versions]:::analysis
    STV[saved_timeline_views]:::analysis
    SRC_V[saved_reconstruction_versions]:::analysis
    TID[trial_index_days]:::analysis
    CT[core_timelines + memberships + placement_notes]:::analysis
    RQ[research_questions / entries / sources]:::analysis
  end

  subgraph L5[L5 Canonical - legacy]
    EV[events]:::canonical
    ENT[entities / entity_aliases]:::canonical
    PROP[propositions]:::canonical
    CS[claim_support / verification_assessments]:::canonical
  end

  CASE --> SRC
  SRC --> INT
  SRC --> LIN
  INT --> ART
  LIN --> ART
  SRC --> ART
  ART --> SEG
  SEG --> ACQ
  ART --> PROC
  INT --> PROC
  PROC --> SEG
  PROC --> WB
  WB --> TU
  TU --> KI
  KI --> CL
  SEG --> CL
  CL --> ATT
  ENT --> ATT
  KI --> MEN
  KI --> EC
  KI --> TA
  CL --> TA
  EC --> TA
  CL --> TC
  KI --> KR
  RUN --> WB
  RUN --> KI
  RUN --> TC
  RUN --> ANC
  RUN --> PA

  WB -.->|segments subset| SEG
  TU -.->|segments subset of WB| SEG
  KI -.->|segments subset of TU| SEG
  CL -.->|claim_source_segments subset of KI| SEG
  EC -.->|source_claim_ids| CL
  TA -.->|source_segment_ids| SEG
  TC -.->|from/to node| EC
  TC -.->|from/to node| ANC
  KR -.->|from/to node_type,id| EC
  KF -.->|target_node_type,id| EC
  PR -.->|from/to node| PA
  LED -.->|object_type,id| KI
  SRV -.->|target_type,id| CL
  SRV --> LED
  RG -.->|frozen members| CL
  RG -.->|frozen members| EC
  STV -.->|ids + snapshot| EC
  SRC_V -.->|ids + snapshot| TA
  TID -.->|navigation refs| SEG
  CT --> EC
  CT --> EV
  RQ -.->|source_id text + locator| SEG

  CL --> PROP
  EV --> CL
  CS --> PROP
  CS --> CL

  EC ==>|NOT BUILT: reconciled_event_id has no writer| EV
  MEN ==>|NOT BUILT: SAME resolution forbidden| ENT
  CS ==>|NOT BUILT: no reconciliation writer| CL
```

### Notable physical patterns

- **Composite tenant foreign keys.** `(id, case_id)` uniques are referenced by `(x_id, case_id)` foreign keys in `research_*`, `supporting_media_*`, and `core_timeline_*`. Cross-case links are therefore impossible at the constraint level.
- **Lane-coupled foreign key.** `claims(source_id, evidence_lane)` references `sources(id, evidence_lane)`, so a claim cannot drift from its source's lane.
- **Object codes.** Every L2 object carries a human code such as `FLG-…` or `REL-…`. It is derived as `objectCode(prefix, identity)` = first 10 hex characters of the SHA-256 (`src/lib/testimony-knowledge-mapper.ts:149`). This is separate from the UUID, which is a deterministic UUIDv5-shaped `stableUuid(namespace, value)`. Deterministic IDs make reruns idempotent.
- **Structural capping by CHECK.** Several boolean or enum columns can hold only one value. This is a schema-level way to declare a layer's authority:

  | Column | Forced value |
  |---|---|
  | `analytical_only` | `true` |
  | `navigation_only` | `true` |
  | `is_canonical` | `false` |
  | `existence_established` | `true` |
  | `evidence_status` | `'not_evidence'` |
  | `analytical_assessments_created` | `0` |
  | `review_status` (court-packet parse runs) | `'review_required'` |

- **Boundary counters.** Snapshots and run results return `canonical_events_created: 0` and `same_resolutions_created: 0`. The save functions reject any other value, so the declaration is enforced.

## 3. Entity catalogue (core fields)

Only the fields that carry semantics are listed. See the migrations for full DDL.

| Table | Key semantic fields |
|---|---|
| `sources` | `source_family`, `evidence_lane` ∈ {testimony, documentary, direct_evidence}, `known_to_exist`, `possessed_by_us`, `completeness`, `primary_source`, `origin_entity_id`, `origin_date` |
| `evidence_intakes` | `submitted_url`, `canonical_url`, `capture_method`, `captured_at`, `sha256`, `parser_name/version`, `processing_status`, `exact_duplicate_of`, `detected/parsed/committed_segments`, `parser_warnings` |
| `source_artifacts` | `sha256`, `byte_length`, `object_key`, `media_type`, `is_original`, `is_derivative`, `derived_from_document_id`, `retrieved_at`, `source_lineage_id` |
| `source_segments` | `ordinal`, `locator_type`, `locator` (discriminated JSON), `exact_text`, `timestamp_start_ms/end_ms`, `deep_link`, `speaker_entity_id`, `proceeding_speaker_id` |
| `claims` | `asserted_by_raw`, `asserted_by_entity_id`, `speaker_capacity`, `normalized_assertion`, `source_quote`, `assertion_status` ∈ {asserted, disputed, qualified, corrected, withdrawn, stipulated, court_found, unknown}, `information_basis` ∈ {PERSONALLY_OBSERVED, HEARD_FROM_PERSON, READ_IN_RECORD, REVIEWED_DEVICE_DATA, RECALLED, EXPERT_INFERENCE, PARTY_ARGUMENT, UNKNOWN_BASIS}, `provenance_type` (15 values), `epistemic_status`, `extraction_confidence`, `status`, `logical_order` |
| `claim_attributions` | `entity_id`, `attribution_role` ∈ {speaker, reported_by, recorded_by, quoted_by, summarized_by, interpreted_by, authenticated_by, testified_by, transcribed_by}, `sequence` |
| `entity_mentions` | `raw_mention`, `normalized_candidate`, `mention_type`, `resolved_entity_id`, `resolution_status` ∈ {unresolved, candidate, externally_resolved, rejected}, `resolution_confidence`, `resolution_basis` |
| `event_candidates` | `neutral_description`, `event_class`, `source_wording`, `participant_mentions`, `source_claim_ids` (≥1), `candidate_kind` ∈ {event, state_observation, knowledge_state}, `anchor_family`, `anchor_role`, `state_claim`, `knowledge_state`, `recurrence_pattern`, `reconciled_event_id` |
| `temporal_assertions` | see `03-PROVENANCE-AND-TEMPORAL-MODEL.md` §2 |
| `temporal_constraints` | `account_key`, `from/to_node_type/id`, `relation`, `derivation`, `source_wording`, `cue`, `source_claim_id`, `source_segment_ids` |
| `knowledge_relationships` | `from/to_node_type/id`, `relation_type` (free text, with `causes` and `caused_by` forbidden), `assertion_status`, `source_claim_id`, `source_id` |
| `knowledge_flags` | `target_node_type/id`, `flag_type`, `rationale`, `origin` ∈ {human, agent, deterministic_rule}, `status`, `supporting_context`, `source_segment_ids` |
| `provenance_activities` | `activity_type` ∈ {transcript_parse, deterministic_structure, knowledge_extraction, timeline_candidate_extraction, temporal_context_compilation, human_review, correction}, compiler, model, and contract versions, `configuration_sha256`, `started_at/ended_at`, `associated_user_id`, `system_agent` |
| `provenance_relations` | `relation_type` ∈ {used, was_generated_by, was_derived_from, was_associated_with, was_attributed_to, had_primary_source, specialization_of} |
| `case_ledger` | `logical_order`, `object_type`, `object_id`, `object_code`, `operation`, `extraction_run_id`, `actor_user_id`, `system_agent`, `details` |
| `structure_review_versions` | `target_type/id`, `version`, `action`, `previous_status`, `resulting_status`, `before_state`, `patch`, `after_state`, `note`, `source_segment_ids`, `ledger_logical_order` |

## 4. Data lifecycle (traced through real code)

The path below is the Day 3 first-responder reconstruction, the most complete implemented path (`scripts/map-day3-*.ts`, `scripts/persist-day3-temporal-context.ts`, `scripts/create-day3-reconciliation-acceptance.ts`).

| # | Stage | Implementation | Output | Authority state | Human review? |
|---|---|---|---|---|---|
| 1 | **Original source** | A Rev transcript capture is placed in `transcripts/inbox/` | Raw file | Untrusted | — |
| 2 | **Ingestion** | `pnpm testimony:process` → `scripts/transcript-intake.mjs` and `scripts/transcript-intake-lib.mjs` | Copy in `transcripts/preserved/`, versioned manifest in `transcripts/manifests/` with SHA-256, `SOURCE_CONFLICT` on checksum clash | **Authoritative custody (file)**. Caveat: `.txt` EOL drift. | No |
| 3 | **Preservation** | `pnpm testimony:publish-corpus` → `commit_testimony_compiler_run` | `sources`, `evidence_intakes`, `source_lineages`, `source_artifacts`, `proceedings` | **Authoritative custody (DB)**, gated by detected = parsed = committed | No (deterministic) |
| 4 | **Segmentation** | Same function. `rev-testimony.ts` parses turns. | `source_segments` (35,291 hosted per `SCHEMA_09-12-2026.md`), `proceeding_speakers`, `qa_exchanges` | **Authoritative**. The segment is immutable. | No |
| 4b | Navigation structure | `transcript-first-pass-lib.mjs` (witness blocks, phases, procedural markers) | Candidate witness blocks | Provisional ("reviewable navigation aids", README) | Optional |
| 5 | **Assertions** | `compileTestimonyKnowledgeMap` → `commit_testimony_knowledge_map`. Semantic candidates come from a reviewed bundle (`scripts/map-day3-*.ts`). | `knowledge_items`, `claims` (with `information_basis` and attribution), `entity_mentions` | **Provisional** (`pending`) | **Yes**, through Structure Review |
| 6 | **Events and time** | `compileTestimonyTimelineCandidates` → `commit_testimony_timeline_candidates` | `event_candidates`, `temporal_assertions` | Provisional | Yes |
| 7 | **Relationships and order** | `compileTemporalContext` → `commit_temporal_context` | `temporal_constraints`, `temporal_anchor_candidates`, `possible_*` relationships, `temporal_conflict:*` flags | Provisional. Cross-account links are proposals only. | Yes |
| 8 | **Review** | `review_structure_object` (UI `/structure/review`) | `structure_review_versions`, a ledger entry, and the target status → accepted, amended, rejected, or deferred | **Authoritative record of a human decision**. The target becomes "reviewed", **not "true"**. | This is the review step |
| 9 | **Reconstruction** | `compileTestimonyReconstruction` → `save_reconstruction_version`. `save_reconciliation_group` over reviewed members. | Immutable hashed snapshots | **Analytical.** Constrained to zero canonical events and zero collapsed tensions. | Yes (reconciliation requires owner or reviewer) |
| 10 | **Analytical output** | `/reconstruction`, `/timeline/*`, `/reports/*`, Day Intelligence, Icarus Lite | Projections, reports, and agent packs | Reference only | Implicit |
| — | Canonical event | `review_and_promote_claim` (legacy only) | `events` | Authoritative | Yes, but **not connected** to stages 5–9 |

### Where authority changes

- **Authoritative:** L1 custody rows and segments after the completeness gate. Review-decision records. Ledger order.
- **Provisional:** everything in L2 until reviewed. Even after review, the status means "a person accepted this representation", not "verified". `ONTOLOGY.md` "Verification Assessment" requires a separate, explicit assessment, which is not implemented.
- **Human review is required for:**
  - any L2 status change
  - any reconciliation grouping
  - court-packet document boundaries
  - contribution approval
  - membership changes
  - legacy event promotion
- **Never automatic:**
  - entity merge (SAME)
  - support or contradiction scoring
  - causation
  - promotion of a candidate to a canonical event
  - cross-day synthesis (Day Intelligence)
