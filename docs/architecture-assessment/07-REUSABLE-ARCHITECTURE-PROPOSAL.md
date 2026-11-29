# 07 — Reusable Architecture Proposal

This document covers Part 2 (core primitives) and Part 8 (module boundaries).

## 1. Core primitives: assessment

For each requested primitive, the table records its actual implementation, its semantics, its legal coupling, the assumptions that block reuse, a minimal neutral contract, and what stays legal-specific.

### 1.1 Entities

| Aspect | Finding |
|---|---|
| Implementation | `entities` (kind ∈ person, organization, location, device, proceeding, system_node), `entity_aliases`, `entity_mentions` (raw → candidate → resolved), `proceeding_speakers`, `witness_blocks.resolved_entity_id` |
| Semantics | **Mentions are first-class. Entities are rarely created.** Intake auto-creates speaker and publisher entities by name (`commit_testimony_url_intake`, legacy). Knowledge mapping forbids entity creation and merging. |
| Legal coupling | Low. `proceeding` is a kind, and "witness" lives in L2 tables, not `entities`. |
| Blocking assumptions | `unique(case_id, canonical_name)` assumes names are identities, which contradicts the Upstream Ambiguity doctrine. No entity versioning. |
| Neutral contract | `Mention {id, scope_id, raw, normalized_candidate?, type?, segment_ids[≥1], resolution: {status, entity_id?, basis?, confidence?}}`; `Entity {id, scope_id, kind, label, aliases[]}`; resolution changes only through review |
| Legal extensions | Witness, counsel, judge roles; speaker capacity |

### 1.2 Events

| Aspect | Finding |
|---|---|
| Implementation | `event_candidates` (candidate_kind ∈ event, state_observation, knowledge_state; `neutral_description`; `source_claim_ids` ≥1; anchors), canonical `events` (legacy), `temporal_assertions`, `temporal_constraints` |
| Semantics | **An event candidate is someone's account of an occurrence**, never the occurrence itself. Shared occurrence is a reviewed *relationship* (`same_occurrence_candidate`), not a merge. |
| Legal coupling | Low in tables. Event classes and the cue lexicon are testimony-tuned. |
| Blocking assumptions | Every candidate must hang off a `knowledge_item` → `testimony_unit` → `witness_block` → `proceeding`. **This chain is the main barrier to reuse.** A maintenance log or email has no witness block. |
| Neutral contract | `EventCandidate {id, scope_id, account_key, kind, description, source_wording, basis_claim_ids[≥1], anchor?}`, plus `TemporalAssertion[]`, plus `Constraint[]`. The container is a generic `Account`, not a witness block. |
| Legal extensions | Exam phase, jury state, procedural context |

### 1.3 Evidence

| Aspect | Finding |
|---|---|
| Implementation | `sources`, `evidence_intakes`, `source_lineages`, `source_artifacts`, `source_segments`, `media_references`, `evidence_acquisition_records`, `research_evidence_items`, `supporting_media_items` (non-canonical) |
| Semantics | The four-way separation (origin, capture, lineage, representation) and typed segments. **"Known to exist" ≠ "possessed".** |
| Legal coupling | Low. `source_family` values and `evidence_lane` names are legal-flavored but neutral in meaning (testimony ≈ account, documentary ≈ record, direct_evidence ≈ physical or sensor). |
| Blocking assumptions | Intake RPCs accept `testimony` only. `proceedings` is required for segments to enter L2. |
| Neutral contract | `Source {id, family, lane ∈ account/record/instrument, origin?, known, possessed}`; `Artifact {sha256, bytes, media_type, lineage_id, derived_from?, captured_at, capture_method}`; `Segment {artifact_id, ordinal, locator, exact_text}` |
| Legal extensions | Exhibit numbers, admission status, stipulations, warrant document types |

### 1.4 Relationships

| Aspect | Finding |
|---|---|
| Implementation | `knowledge_relationships` (free `relation_type`, with causal types forbidden), `claim_lineage` (5 kinds), `provenance_relations` (PROV), reconciliation edges (9 types), reconstruction edges (4 types), Day Intelligence relationship types (11) |
| Semantics | **Relationship families are segregated by authority.** Extraction relationships may not be analytical (supports, contradicts) or causal. Analytical relationships exist only in reconciliation over reviewed members. |
| Legal coupling | Low |
| Blocking assumptions | Polymorphic `(type, id)` references are unenforced by FK. The vocabularies are duplicated across five places. |
| Neutral contract | `Relationship {from: NodeRef, type, to: NodeRef, family ∈ provenance/lineage/extracted/analytical, basis_ids[], rationale?, status}` with a per-family allowlist |
| Legal extensions | `relied_on`, `omitted_from_review` |

### 1.5 Projections

| Aspect | Finding |
|---|---|
| Implementation | `saved_timeline_views`, `saved_reconstruction_versions`, `reconciliation_group_versions`, `trial_index_day_versions`, `timeline_candidate_projection` / `trial_index_projection` / `reconciliation_group_projection` views, Day Intelligence files, Icarus Lite, reports |
| Semantics | **Versioned, hash-addressed, input-referencing, can't-overwrite-inputs, boundary-declaring snapshots** |
| Legal coupling | None in the pattern |
| Blocking assumptions | Each projection type re-implements versioning (advisory lock, max+1). Snapshot schemas are ad hoc per type. |
| Neutral contract | `Projection {schema_version, scope_id, name, version, input_ids{…}, snapshot, snapshot_sha256, boundaries{counter: 0}, created_by}` saved by one generic RPC with type-specific validators |
| Legal extensions | Trial-day index, hearing packets |

### 1.6 Supporting capabilities

| Capability | Implementation | Neutral? | Note |
|---|---|---|---|
| Assertions and claims | `claims` + attributions + `information_basis` + `assertion_status` | Yes, if `information_basis` is made extensible | `PARTY_ARGUMENT` and `stipulated`/`court_found` are legal |
| Provenance and derivation | `provenance_*`, `knowledge_extraction_runs`, `claim_lineage` | Yes | The strongest neutral asset |
| Temporal modeling | `temporal_assertions`, `temporal_constraints`, lexicon | Yes (model). English and testimony (lexicon). | |
| Identity resolution | Mentions only. SAME is forbidden and unbuilt. | — | **Do not market as a reusable capability yet** |
| Confidence and uncertainty | Four separated dimensions (`03` §5) | Yes | |
| Authority and permissions | Role ladder + `private.can_*` + RLS + revoked direct writes | Yes | Supabase-specific mechanics |
| Review decisions | `structure_review_versions` + core function | Yes | Per-type patch allowlists are configuration |
| Immutable history | `*_versions`, ledger | Yes | |
| Versioning | Per-table version integers, expected-version | Yes | Fragmented |
| Exceptions and unresolved questions | `knowledge_flags`, tensions, `research_questions` | Yes | Fragmented across five stores |

## 2. Distinctions that must be preserved (do not genericize away)

These are the valuable distinctions in the existing architecture:

1. **Source ≠ Artifact ≠ Segment ≠ Claim ≠ Proposition ≠ Event Candidate ≠ Event.** This is the "forbidden collapses" list in `icarus-chronology-contract.md`.
2. **Review ≠ verification.** Accepting a representation is not verifying the world.
3. **Extraction confidence ≠ truth or weight.**
4. **Repetition ≠ independent corroboration** (lineage).
5. **Act ≠ report ≠ finding** (medical contract).
6. **Event ≠ knowledge-of-event** (`knowledge_state`).
7. **Source clock ≠ event clock ≠ record clock.**
8. **Per-account isolation before cross-account comparison.**
9. **Proposals may cross boundaries. Resolutions may not** (`possible_*` only).

## 3. Proposed modules (smallest coherent set)

Several candidate packages from the brief are deliberately merged. Fragmenting a ~90-table, single-database design into eight packages would multiply version skew. **The recommendation is three core modules plus one optional module, plus domain packs.**

```
@icarus/core          (schema + contracts + invariant tests)   ← required
@icarus/temporal      (pure TS; depends only on core types)     ← independent
@icarus/governance    (review, ledger, projections, RPCs)       ← depends on core
@icarus/agent-context (read model + tool surface)               ← optional, depends on all
domain packs: legal-testimony, medical-assertion, email, maintenance
```

| Brief candidate | Disposition |
|---|---|
| icarus-core | **Keep** (custody + structure contracts) |
| icarus-provenance | **Merge into core.** Provenance is inseparable from custody and structure in this design. |
| icarus-temporal | **Keep.** It is pure logic and independently testable today. |
| icarus-identity | **Defer.** Nothing reusable is implemented beyond mention records, which live in core. |
| icarus-relationships | **Merge into core** (relationship families + allowlists) |
| icarus-controls | **Rename to governance and keep** |
| icarus-agent-context | **Keep, optional** |
| icarus-evaluations | **Fold into each module's invariant-test kit**, plus the cross-domain suite in `08` |

### 3.1 `@icarus/core`

| Field | Definition |
|---|---|
| Responsibility | Custody (Source, Intake, Lineage, Artifact, Segment, Locator), Structure (Account, Excerpt, Claim, Attribution, Mention, EventCandidate, TemporalAssertion, Relationship, Flag), Provenance (Run, Activity, PROV relations) |
| Public interfaces | JSON Schemas plus Zod types. `stableId(namespace, value)`, `objectCode(prefix, id)`. `verifySpan(segment, quote)`. `validateContainment(bundle)`. `buildLocator(…)`. Postgres migration set (tables + CHECKs + RLS templates). |
| Dependencies | Zod. Postgres ≥ 15 (pg_trgm optional). |
| Required invariants | checksum-unique artifacts; ordinal-unique segments; exact-span citation; containment of claim ⊆ excerpt ⊆ account ⊆ artifact; unknown/relative ⇒ null normalized time; lane-consistent claims; causal and analytical relation types forbidden in the extracted family; deterministic IDs ⇒ idempotent replay; completeness = (detected = parsed = committed) |
| Extension points | `source_family` vocabulary, `information_basis` vocabulary (SKOS-style extension), locator variants, `Account` subtype metadata (witness block, email thread, work order), event classes |
| Test requirements | Port `supabase-migration.test.ts`, `citation.test.ts`, `source-locator.test.ts`, `evidence-graph.test.ts`, and the containment portion of `testimony-knowledge-persistence.test.ts` to synthetic fixtures |
| Example use cases | Legal transcripts; email threads; maintenance logs |

The key generalization: replace the hard chain `proceeding → witness_block → testimony_unit → knowledge_item` with `artifact → account → excerpt → knowledge_item`. A witness block, email message, or work order is then an **Account** subtype. The trial-specific columns (`exam_phase_candidates`, `jury_state_candidates`) move to the legal pack.

### 3.2 `@icarus/temporal` (can operate independently)

| Field | Definition |
|---|---|
| Responsibility | Temporal-assertion normalization, cue lexicons, constraint admission, per-account partial order, anchor slots, conflict detection, reconstruction snapshot compile. Planned additions: cross-account closure and the undetermined-ordering report. |
| Public interfaces | `admitConstraint(wording, segments, relation, lexicon)`, `compilePartialOrder(accounts, anchors)`, `detectConflicts(…)`, `anchorSlots(…)`, `undeterminedOrderings(query)` (PROPOSED), `compileReconstruction(definition, candidates)`, `toEDTF(assertion)` (PROPOSED) |
| Dependencies | Core *types only*. No database. |
| Required invariants | never fabricate a clock time; ranges stay ranges; reject relations without a cue or exact wording; cycles reported, never broken; conflicts preserved, never averaged; per-account outputs byte-stable under addition of other accounts; idempotent |
| Extension points | Lexicon packs (testimony-en, operations-en, clinical-en), anchor classes, source-clock skew declarations (PROPOSED) |
| Test requirements | Port `temporal-context.test.ts` (18) and `testimony-reconstruction.test.ts` with synthetic, non-case fixtures. Add property tests (random DAGs: closure soundness, cycle detection). |
| Example use cases | Witness accounts; log versus technician order disputes; parenting-time incident accounts |

### 3.3 `@icarus/governance`

| Field | Definition |
|---|---|
| Responsibility | Typed review (accept, amend, reject, defer) with per-type patch allowlists and expected-version; case ledger (Clock 1); generic versioned projection save; reconciliation groups; role ladder plus `can_*` helpers; boundary-counter enforcement |
| Public interfaces | SQL: `review_object(type, id, action, patch, note, expected_version)`, `save_projection(type, payload)`, `save_reconciliation_group(…)`, `append_ledger(…)`. TS clients and Zod snapshot schemas. |
| Dependencies | Core (schema), Postgres with RLS. Supabase `auth.uid()` behind an adapter for portability. |
| Required invariants | proposer ≠ approver (make explicit); review never equals verification; analytical layers capped (`analytical_only = true`); every consequential change yields a version row and a ledger row; direct writes revoked; zero canonical events and zero identity resolutions unless through a dedicated promotion RPC |
| Extension points | Target-type registry (patch allowlist, eligibility predicate, source-capture query), risk classes, approver roles |
| Test requirements | Port `structure-review-persistence.test.ts`, `case-workspace-rls.test.ts`, `reconciliation-model.test.ts` |
| Example use cases | A human gate for any automated proposal; audit evidence for decisions |

### 3.4 `@icarus/agent-context` (optional)

| Field | Definition |
|---|---|
| Responsibility | Typed memory read model (`04` §A), evidence-backed output validator (`04` §D), proposal tools (`04` §E), MCP tool surface |
| Public interfaces | `get_context(scope)`, `propose_claim`, `propose_temporal_constraint`, `propose_relationship`, `get_partial_order`, `list_open_items`, `validate_output(evidence-backed-output/1.0)` |
| Dependencies | Core, temporal, governance |
| Required invariants | agent writes only `pending` or `proposed`; every output item cites resolvable segments or declares `source_linkage_incomplete`; `auto_action_allowed = false` unless the governance policy says otherwise |
| Test requirements | Adversarial fixtures: invented segment IDs, paraphrased quotes, unsupported orderings, self-approval |

### 3.5 Domain packs

| Pack | Contents (moved from the current codebase) |
|---|---|
| `legal-testimony` | Rev provider parser, witness-block detection, phases, Q&A exchanges, ProceedingPackage, trial index, court-packet document types, Day Intelligence `legal_case_analysis` profile |
| `medical-assertion` | The existing contract and JSON Schemas, medication keys, projections |
| `email` (new) | MIME splitter, quoted-block segmentation, header clocks |
| `maintenance` (new) | CMMS and work-order adapter, sensor CSV locators, operations lexicon |

## 4. Independence matrix

| Module | Runs without a database | Runs without the other modules | Testable in isolation |
|---|---|---|---|
| core (types + validators) | Yes | Yes | Yes |
| core (schema) | No | Yes | Yes (PGlite, as today) |
| temporal | **Yes** | Needs core types only | **Yes**, and nearest to ready |
| governance | No | Needs core schema | Yes (PGlite) |
| agent-context | No | No | With fixtures |

## 5. What not to build

- An ontology server, RDF store, or OWL reasoner.
- A generic "entity resolution" package before Upstream Ambiguity Management is designed (`BACKLOG_09-12-2026.md` "Later").
- A plugin framework. Vocabulary extension through data (SKOS-style tables) is sufficient.
- Separate provenance and relationship packages. They share tables and invariants with core.
