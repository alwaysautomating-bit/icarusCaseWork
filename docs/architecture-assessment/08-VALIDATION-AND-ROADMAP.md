# 08 — Validation and Roadmap

This document covers Part 6 (productization options), Part 9 (cross-domain tests), and prioritization.

## 1. Productization options

Each rating is a judgment from the evidence above. H = high, M = medium, L = low.

| Option | Dev effort | Technical dependencies | Maintenance | Ease of adoption | Value to developers | Value to AI agents | Independent testability | Commercial | Open-source fit |
|---|---|---|---|---|---|---|---|---|---|
| **A. Published specifications** (schemas, invariants, vocabularies, forbidden collapses) | **L.** Most text exists in `ONTOLOGY.md`, the contracts, and `icarus-chronology-contract.md`. | None | L | H | M–H | H (agents follow specs well) | M (conformance tests needed) | L directly; positions everything else | **H** |
| **B. Reusable libraries** (`@icarus/temporal`, core validators) | **M.** Pure TS already exists. Extract it and replace case fixtures. | Zod | M | H (npm install) | H | H (callable guardrails) | **H** | M (open core) | **H** |
| **C. Developer SDK** (schema + governance RPCs + client) | **H.** Needs Account generalization, a non-testimony intake RPC, and an auth adapter. | Postgres/Supabase | H (migrations across adopters) | M | H | M | M | **H** | M (license choice) |
| **D. Agent skills** | **L–M.** Six relevant skills exist and need de-legalizing. | None | L–M | **H** | M | **H** | L–M (eval prompts) | L | **H** |
| **E. Reference applications** | M per domain | B (+ C for persistence) | M | M | H (learn by example) | M | **H** (each is its own test) | L | H |
| **F. Integration layer** (sidecar adapters: email, CMMS, case-management sync) | **H** | C | **H** (third-party APIs) | L–M | H | M | L–M | **H** | L–M |

### Skills (Option D) mapped to existing assets

| Proposed skill | Existing basis | Gap |
|---|---|---|
| data-model-discovery | This assessment's method | New |
| entity-event-evidence-modeling | `ONTOLOGY.md`, `icarus-chronology-contract.md` §"Forbidden collapses" | De-legalize the examples |
| provenance-architecture | `skills/prov-skills.md`, `skills/legal-evidence-provenance-skills.md`, `skills/evidence-integrity/` | Merge them and add the PROV export |
| three-clocks-temporal-modeling | `skills/collapse-chronology/` §"Apply the three clocks", the medical contract clocks | Reconcile the two clock vocabularies (`03` §1) |
| partial-order-reconstruction | `collapse-chronology` + `temporal-context.ts` | Reference the library instead of the prose |
| identity-resolution-design | `DECISIONS_09-12-2026.md` "Upstream Ambiguity Management" | Doctrine only, no implementation |
| evidence-backed-agent-output | `contracts/day-intelligence-1.0.md`, `thread-collapse-handoff`, `context-card-compiler` | Generic profile |
| knowledge-to-action-controls | Governance patterns (`04` §E) | New |
| domain-model-adaptation | `07` §3.5 | New |
| architecture-invariant-testing | `src/db/*.test.ts` pattern (PGlite full-chain replay + denial assertions) | Packaging |

## 2. Cross-domain validation tests

All fixtures are **synthetic**. No case data is used.

### Test A — Legal testimony reconstruction (baseline)

| Item | Specification |
|---|---|
| Fixture | A synthetic three-witness transcript (about 300 segments) with: two shared anchors (a CLOCK anchor and a SHARED_OBSERVATION); one counsel-supplied time adopted by a witness; one disjoint duration pair; one order reversal; one prior-state observation; and one "later learned" knowledge-state change |
| Required primitives | Source, Artifact, Segment (timestamp locator), Account (witness block), Excerpt, Claim + Attribution + information_basis, EventCandidate, TemporalAssertion, Constraint, Anchor, Flag, Review, Reconstruction projection |
| Domain extensions | Witness block detection, Q&A exchanges, `adopted_from_question`, exam phase |
| Expected records | Exactly 1 `duration_ranges_disjoint` flag, 1 `order_disagreement` flag, 0 events, 0 entities, `adopted_from_question = true` on one assertion, `precision = approximate` with the qualifier preserved, and one `knowledge_state` candidate not linked as `possible_same_event` |
| Temporal and provenance | Media timestamps never appear in `asserted_*`. Each derived object has `was_generated_by` and `was_derived_from` relations. |
| Uncertainty | Hedge wording yields `qualification = witness_qualified` |
| Review | Accepting two `possible_same_event` links through reconciliation produces one group version with frozen members |
| Evaluation criteria | 100% of quotes verify against the segments. Rerun is idempotent (same IDs). Adding the third witness leaves the first two accounts byte-identical. The boundary counters are all 0. |

### Test B — Family-law email-to-case intelligence

| Item | Specification |
|---|---|
| Fixture | A synthetic 14-message thread between two parents and counsel, with 3 attachments (two order versions and a photo). It contains: allegations and denials of a missed exchange; "last Friday" references; a quoted earlier message; an instruction from counsel; and a commitment ("I will return him by 6"). |
| Required primitives | The same core as Test A, plus a documentary lane, lineage (thread), `derived_from` (attachment → message), Commitment candidate (new), and source-specific clock (the `Date:` header) |
| Domain extensions | MIME adapter, quoted-block segmentation, order-version effective intervals, sensitivity class |
| Expected records | 17 artifacts (14 messages + 3 attachments) in one lineage. The quoted earlier message produces a `claim_lineage.quotes` edge rather than a new independent claim. "Last Friday" yields `relative_only` with a proposed anchor and no normalized date until review. The allegation and denial pair yields two claims plus a flag. The two order versions share a lineage, and only the later one is in effect on the incident date (needs the extension). |
| Temporal and provenance | Three clocks are visible per claim: incident date (event), message sent time (provenance or source clock), and ingestion (`captured_at`, ledger) |
| Uncertainty | Disputed exchange time preserved from both parents |
| Review | The commitment and the proposed host update are both `pending`. Approval by a reviewer creates a ledger row. The agent identity cannot approve. |
| Evaluation criteria | Zero quoted text counted as independent support. Zero automatic entity merges ("him" stays an unresolved mention). Matter routing is a proposal. The sync payload references only approved objects. |

### Test C — Operational incident reconstruction

| Item | Specification |
|---|---|
| Fixture | Synthetic: a controller alarm CSV (controller clock +93 s skew), CMMS work-order history (entry times), two technician reports with conflicting sequences, and a maintenance instruction |
| Required primitives | Same core, plus `direct_evidence`/instrument lane, `spreadsheet_range` locator, act/report/finding split (borrowed from the medical contract), and operations lexicon |
| Domain extensions | CMMS adapter, sensor locator, declared source-clock skew (new) |
| Expected records | The alarm order from the log conflicts with technician 2's wording, giving an `order_disagreement` flag. Work-order entry times are never used as event time. The instruction is `instructed`, technician 1's account is `reported_completed`, and the sensor is `observed`, giving three distinct records. |
| Temporal and provenance | Skew is declared on the source, not silently applied to values. Normalized times from the log are adjusted only in a projection. |
| Uncertainty | "A few minutes later" yields a vague duration |
| Review | RCA hypothesis is not creatable in mapping (causal relation types rejected) |
| Evaluation criteria | Undetermined-ordering report lists "did the operator reset precede the second alarm?" as undetermined, with the missing constraint identified (requires the PROPOSED closure) |

### Contracts that remain unchanged across A, B, and C (the reusable core)

| Contract | A | B | C |
|---|---|---|---|
| Source / Intake / Lineage / Artifact / Segment + typed locator | ✓ | ✓ | ✓ |
| Exact-span citation verification | ✓ | ✓ | ✓ |
| Containment (claim ⊆ excerpt ⊆ account ⊆ artifact) | ✓ | ✓ | ✓ |
| Claim + ordered attribution + information basis | ✓ | ✓ | ✓ |
| Claim lineage (quotes and repeats are not independent) | ✓ | ✓ | ✓ |
| EventCandidate with kind (event, state, knowledge) | ✓ | ✓ | ✓ |
| TemporalAssertion precision + null-forcing | ✓ | ✓ | ✓ |
| Constraint admission (wording + cue) | ✓ | ✓ | ✓ (lexicon differs) |
| Per-account partial order + conflict kinds | ✓ | ✓ | ✓ |
| Governed review + ledger + expected-version | ✓ | ✓ | ✓ |
| Versioned projection with boundary counters | ✓ | ✓ | ✓ |
| Provenance activity + PROV relations | ✓ | ✓ | ✓ |
| Witness block, Q&A, exam phase | ✓ | — | — |
| Commitment candidate, sensitivity class, order effective interval | — | ✓ | — |
| Source-clock skew, instrument lane adapter | — | — | ✓ |

The first twelve rows are the reusable core. They correspond to `@icarus/core`, `@icarus/temporal`, and `@icarus/governance`.

## 3. Prioritized opportunities

Scores run from 1 (low) to 5 (high). For effort, 5 means least effort.

| # | Opportunity | Reusability | Implementation maturity | Developer usefulness | Ease of validation | Effort (5 = least) | Strategic value | Total |
|---|---|---|---|---|---|---|---|---|
| 1 | `@icarus/temporal` library + synthetic Tests A/C | 5 | 5 (18 passing tests) | 4 | 5 | 4 | 5 | **28** |
| 2 | Published spec: core contracts + forbidden collapses + three clocks (JSON Schema + prose) | 5 | 4 | 4 | 3 | 5 | 5 | **26** |
| 3 | Evidence-backed output schema + validator (from Day Intelligence) | 5 | 4 | 4 | 5 | 4 | 4 | **26** |
| 4 | Agent skills (de-legalized collapse-chronology, provenance, evidence-backed output) | 4 | 3 | 4 | 3 | 5 | 5 | **24** |
| 5 | Governance SQL module (review + ledger + projection) with PGlite test kit | 5 | 5 | 4 | 4 | 2 | 4 | **24** |
| 6 | Core schema with Account generalization + documentary-lane intake | 5 | 3 | 5 | 4 | 2 | 5 | **24** |
| 7 | Cross-account closure + undetermined-ordering report | 5 | 2 | 4 | 5 | 3 | 5 | **24** |
| 8 | Email reference app (Test B) | 4 | 2 | 5 | 4 | 2 | 5 | **22** |
| 9 | PROV-O / EDTF / CloudEvents exporters | 4 | 3 | 3 | 4 | 4 | 3 | **21** |
| 10 | Agent action layer (`proposed_actions`) | 4 | 1 | 4 | 3 | 2 | 5 | **19** |
| 11 | SAME identity-resolution service | 4 | 1 | 4 | 2 | 1 | 4 | **16** |

## 4. Implementation sequence

Each phase is independently shippable and testable.

### Phase 0: hygiene (prerequisite, in this repository, outside the scope of this read-only assessment)

- Extend `.gitattributes` to `transcripts/preserved/*` (or `-text`) so preserved bytes match their manifests.
- Move collection-time I/O inside `it()` for guarded suites.
- Move case seed data out of `20260914093127_core_timelines.sql` into a seed script for future cases. Do not rewrite applied history.
- Retire `src/db/schema.ts`.
- Fix the `README.md` auth statement.

### Phase 1: first release (recommended, see `EXECUTIVE-SUMMARY.md`)

Deliver `@icarus/temporal` 0.1 and `icarus-spec` 0.1:

- Extract `temporal-lexicon.ts`, `temporal-context.ts` (partial order, slots, conflicts), and `testimony-reconstruction.ts` (snapshot), plus `citation.ts` span verification, as a dependency-free TypeScript package.
- Publish JSON Schemas for `TemporalAssertion`, `Constraint`, `Account`, `Conflict`, `ReconstructionSnapshot`, and `EvidenceBackedOutput`, plus a short spec covering three clocks, forbidden collapses, and boundary counters.
- Ship two synthetic fixture suites (Test A testimony, Test C operations), plus property tests.
- Ship one de-legalized `partial-order-reconstruction` agent skill that calls the library.

### Phase 2: cross-account reasoning

- Add the closure over accepted anchors and the undetermined-ordering report (`03` §3.3).
- Add EDTF export.
- Add source-clock skew declarations.

### Phase 3: core schema and governance

- Generalize `witness_block` to `Account`.
- Add a documentary-lane intake RPC.
- Add a generic `save_projection`.
- Add the target-type registry for review.
- Make proposer ≠ approver explicit.
- Provide a PGlite invariant-test kit.

### Phase 4: email reference application (Test B)

- MIME adapter, commitment candidates, order-version effective intervals, sensitivity class.

### Phase 5: agent context and action layer

- Read model, MCP tools, and `proposed_actions` with risk-class routing and execution receipts.

### Deferred

- SAME identity resolution, verification-assessment writer, and hypothesis/scenario layer. Each needs its own doctrine-first design, per `DECISIONS_09-12-2026.md`.
