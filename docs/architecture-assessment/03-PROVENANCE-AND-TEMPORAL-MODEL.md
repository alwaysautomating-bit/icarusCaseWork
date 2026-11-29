# 03 — Provenance and Temporal Model

## 1. Three Clocks: what the repository actually does

The repository names the clocks in two places with **different labels**. They are not yet reconciled.

| Source | Clock A | Clock B | Clock C |
|---|---|---|---|
| `skills/collapse-chronology/references/icarus-chronology-contract.md` §"Three-clock field mapping" | Clock 1, case/knowledge time: `case_ledger.logical_order` | Clock 2, IRL/event time: `temporal_assertions` | Clock 3, provenance/information time: attributions, lineage, `provenance_activities`, `provenance_relations` |
| `contracts/medical-assertion-1.0.md` §"Three clocks" | Testimony time (trial day) | Effective time (`time`) | Documentation time (record written) |

These are compatible but not identical. The chronology contract's Clock 3 is a whole *information path*. The medical contract splits out two specific provenance instants: when a record was documented and when testimony was given. Mapped to this assessment's vocabulary:

| Assessment clock | Implemented representation | Kind | Status |
|---|---|---|---|
| **Event time** (when it happened or allegedly happened) | `temporal_assertions` (many per event candidate, each attributed and source-cited) | Multiple **assertions**, not a single field | TESTED |
| | `events.event_time_start/end` + `time_precision` + `uncertainty_note` | Single field pair on the canonical event | TESTED (legacy path) |
| | `propositions.time_start/end` | Field pair | DOCUMENTED_ONLY (no writer) |
| | `claims.claimed_event_time` | Field | Always written as `null` by intake functions |
| | `timeline_placement_notes.temporal_hint_json` | Untyped hint for placeholders | TESTED |
| | Medical `time {date, precision, anchor, raw}` | File contract | TESTED (files) |
| **Record time** (when Icarus recorded it) | `case_ledger.logical_order`: gap-free per case, allocated by `private.append_case_ledger` under `case_ledger_heads` | **Ledger**, logical not wall-clock | TESTED |
| | `created_at` columns, `audit_events.occurred_at`, `*_versions.version` | Timestamps and version counters | TESTED |
| **Provenance time** (when acquired, processed, transformed, reviewed) | `evidence_intakes.captured_at`, `source_artifacts.retrieved_at` | Acquisition instants | TESTED |
| | `provenance_activities.started_at/ended_at` + `activity_type` + compiler/model/config hash | Activity intervals (PROV-shaped) | IMPLEMENTED (written by mapper, rarely read) |
| | `structure_review_versions.reviewed_at` + `ledger_logical_order` | Review instants | TESTED |
| | `claim_attributions(sequence, role)` | **Relationship chain** (ordered, untimed) | IMPLEMENTED |
| | `source_segments.timestamp_start_ms` | **Source-specific clock** (recording media time) | TESTED |
| | `claims.statement_time` | Field | Always `null` (not populated) |

**Assessment.** All three clocks are implemented and structurally separated. The strongest evidence is a set of enforced rules:

- the CHECK constraints that forbid normalized times when precision is `unknown`, `relative_only`, or `sequence_only`
- the reconstruction-save rejection of any snapshot reporting `testimony_timestamps_used_as_event_time ≠ 0`
- the mapper's declared invariant "record time, event time, and information provenance remain independent" (`src/lib/testimony-knowledge-mapper.ts:420`)
- the test "links every temporal assertion to exact testimony and never fabricates a clock time" (`src/lib/temporal-context.test.ts:77`)

Event time is the richest clock. Record time is the cleanest (a true ledger). Provenance time is split across several tables with no single query surface.

## 2. Event-time representation detail

`temporal_assertions` (migrations `20260818090150`, `20260822092008`, `20260920120000`):

| Concern | Field(s) | Values or rules |
|---|---|---|
| Exact | `asserted_start/end` (timestamptz), `asserted_date`, `asserted_time_of_day_start/end` | `precision` ∈ exact_timestamp, exact_date, exact_time |
| Approximate | `precision = approximate`, `qualification` ∈ asserted, witness_qualified, estimated, not_recalled, unknown; `qualifier_text`; `confidence_basis` (e.g. `wording:unqualified`) | Hedge words are kept verbatim |
| Interval | `interval`, `bounded_interval`; start ≤ end CHECK | Time-of-day order CHECK |
| Partial date or time | `date_precision`, `time_of_day_precision`, `time_of_day_band` | Free text |
| Relative | `relative_offset_value/unit`, `sequence_language`, `lower/upper_bound_event_candidate_id` (≠ each other), `lower/upper_bound_event_id` | No normalized time permitted |
| Duration | `duration_iso8601`, `duration_min_seconds`, `duration_max_seconds` (min ≤ max), `duration_vague` | Ranges stay ranges ("keeps ranges as ranges and vague durations vague") |
| Unknown | `precision = unknown` | All normalized columns null (CHECK) |
| Recurrence | `recurrence_pattern jsonb` | Unvalidated JSON |
| Form | `assertion_form` ∈ EXACT_DATETIME … LOWER_BOUND, UPPER_BOUND, UNKNOWN | Classifier output from `temporal-lexicon.ts` |
| Attribution | `asserted_by_entity_id`, `asserted_by_raw`, `source_id`, `source_claim_id`, `source_segment_ids` (≥1) | Every assertion is someone's assertion |
| Question adoption | `adopted_from_question` | Marks times supplied by counsel and affirmed by the witness (test: "keeps the 6:11 PM premise approximate, qualified by wording, and marked as adopted from the question") |

### How specific situations are handled

| Situation | Handling | Status |
|---|---|---|
| Conflicting time assertions | Multiple assertions per candidate are allowed. Disjoint durations, state disagreements, and order reversals become `knowledge_flags` with `flag_type = temporal_conflict:<kind>`. Nothing is averaged. | TESTED |
| Source-specific clocks | Media timestamps stay on `source_segments`. `timeline_candidate_projection.source_timestamp_irregularity` flags non-monotonic media time. Digital timelines carry `timestampBasis` per item (`src/lib/digital-evidence-timeline.ts`). | TESTED. No clock-offset or skew model exists (PROPOSED). |
| Event ordering | See §3 | TESTED (TS) |
| Information discovered after an event | `event_candidates.candidate_kind = knowledge_state` with `knowledge_state {holder, proposition}`. `temporal_constraints.derivation = knowledge_flow`. Lexicon cues `learned`, `told`, `heard`. Test: "keeps knowledge-state changes separate and never proposes them as the same real-world event". | TESTED |
| Prior state observed later | `candidate_kind = state_observation`, `anchor_role = prior_state_origin`, derivation `state_observation`. Cues `already`, `still`, `had been`. | TESTED |
| Changes to recorded information | Structure Review versions (before/patch/after), `knowledge_item_versions`, `*_versions` snapshots, and ledger operations `versioned` and `reviewed`. **Ledger operations `corrected` and `superseded` have no writer**, so explicit supersession is DOCUMENTED_ONLY. | PARTIAL |

## 3. Partial-order reconstruction

### 3.1 What is computed (code, tested)

`src/lib/temporal-context.ts` `compileTemporalContext` does the following:

1. **Constraint admission.** A relation (BEFORE, BEFORE_OR_AT, AT, AFTER_OR_AT, AFTER, OVERLAPS, DURING) is accepted only if both of these hold:
   - its `wording` is an exact substring of the cited segments
   - `temporal-lexicon.ts` finds a cue in that wording that supports the relation

   Tests: "rejects a relation the witness's own wording does not support" and "…whose wording is not in the cited testimony".
2. **Per-account DAG.** It builds `earlier` and `later` maps plus a `same` map for AT, OVERLAPS, and DURING. It runs DFS cycle detection, and a cycle becomes a `constraint_cycle` conflict.
3. **Anchor slots.** For each shared anchor (`anchor_family`, with class ∈ CLOCK, ARRIVAL_DEPARTURE, SHARED_OBSERVATION, STATE, INFORMATION, TRANSITION), it computes the transitive `before`, `at`, `after`, and **`unplaced`** (incomparable) nodes within the account. Test: "lets a strong anchor position weaker events without inventing clock times". Slots appear in the compiler output and report but are **not persisted**.
4. **Cross-account proposals.** These are emitted as `possible_shared_anchor`, `possible_same_event`, or `possible_additional_detail`, always `pending`. The DB function rejects anything else crossing accounts.
5. **Conflict detection** across accounts:
   - `duration_ranges_disjoint`: same anchor family, non-overlapping [min, max]
   - `state_disagreement`: same `stateClaim.key`, different value
   - `order_disagreement`: direct reversal of a strict BEFORE or AFTER at the anchor-family level
   - `constraint_cycle`: within an account

`src/lib/testimony-reconstruction.ts` adds a second, hand-authored layer:

- reconstruction **nodes** in **lanes** (one lane per witness)
- **edges** ∈ before, overlaps, during, same_episode_candidate, each with `basisAssertionRefs` and `confidenceBasis`
- Kahn acyclicity over `before` edges
- **tensions** that reference two or more assertions and are always saved as `unresolved`

`save_reconciliation_group` adds reviewed-object edges: `same_occurrence_candidate`, `distinct_occurrence`, `sequence_consistent`, `leaves_unresolved`.

### 3.2 What is represented but not computed

| Capability | State |
|---|---|
| Transitive ordering **across** accounts through accepted shared anchors | Not computed. Ordering is per account. Cross-account comparison detects only direct pairwise reversals. **PROPOSED.** |
| Metric or interval constraint propagation (simple temporal networks: "X happened 3–5 minutes after Y" combined with "Y at ~6:11") | Not computed. Durations are stored and compared only for overlap. **PROPOSED.** |
| Consistency between absolute times and order (an exact clock time contradicting a BEFORE) | Not computed. **PROPOSED.** |
| Overlap reasoning (Allen relations beyond OVERLAPS and DURING) | Only two of the 13 Allen relations are stored. No algebra. |
| Investigative gaps | Recorded manually (`knowledge_items.unknowns`, `research_question_entries.entry_kind ∈ unknown, target`, `timeline_placement_notes.status = needs_source`). Not derived from the order graph. **PROPOSED:** derive "consequential unknowns" (below). |
| Shared-event resolution | Deliberately not automated. `possible_same_event` → human reconciliation group (`same_occurrence_candidate`). There is no path to a canonical merged event. |
| Reconstruction versions | Implemented and comparable (up to four side by side). Hash-addressed. |

### 3.3 Consequential unknowns without invented timestamps (proposed algorithm)

The existing data supports a small, deterministic extension. Nothing here exists today.

1. Build the union graph of **accepted** constraints, adding equivalence edges only for **accepted** reconciliation `same_occurrence_candidate` edges.
2. Compute the transitive closure and incomparable pairs.
3. For each **question of interest**, expressed as an ordering query ("did A precede B?"), classify the answer as determined-before, determined-after, contradictory (a cycle), or **undetermined**.
4. For an undetermined query, list the **minimal missing constraints** that would decide it, together with the existing `temporal_assertions` whose precision is `approximate`, `relative_only`, or `unknown` on the relevant nodes. These become generated `research_question_entries(kind = target)` candidates for human approval.

This turns a partial order into a ranked list of gaps that would matter if filled. It never requires assigning a clock time to anything.

## 4. Provenance model

| Element | Representation | Notes |
|---|---|---|
| Origin vs. representation vs. capture | `sources` / `source_artifacts` / `evidence_intakes` / `source_lineages` | Repeated representations share a lineage and cannot masquerade as independent |
| Ordered information chain | `claim_attributions(sequence, role)` | For example, speaker → reported_by → recorded_by → testified_by |
| Information basis | `claims.information_basis` | How the asserter knows. Reviewable. |
| Derivation between claims | `claim_lineage.kind` ∈ origin, quotes, paraphrases, repeats, derives_from; `isIndependentCorroboration` excludes repeats and paraphrases | TESTED (`evidence-graph.test.ts`) |
| Processing provenance | `knowledge_extraction_runs` (method, model, contract, `configuration_sha256`), `provenance_activities`, `provenance_relations` (PROV verbs) | Each derived object gets a `was_generated_by` link to its activity and `was_derived_from` links to each segment (`testimony-knowledge-mapper.ts:371–392`). This is IMPLEMENTED for knowledge mapping and temporal context. |
| Review provenance | `structure_review_versions` + `case_ledger` | Actor, time, rationale, before/after |
| Independence | `claim_support.independence_group`, `source_lineage_id` | DOCUMENTED_ONLY (no writer) |
| Parser provenance | `court_packet_parse_runs` (provider, SDK version, tier, config hash) | TESTED |

## 5. Uncertainty and conflict

There are four distinct uncertainty dimensions, and the schema deliberately does not merge them.

| Dimension | Field | Explicitly *not* |
|---|---|---|
| Extraction accuracy | `extraction_confidence` (0–1), `boundary_confidence`, `resolution_confidence` | Not truth, credibility, or weight (`contracts/day-intelligence-1.0.md`) |
| Assertion stance | `assertion_status`, `qualification`, medical `status` (asserted, uncertain, negated, hypothetical) | Not a verification |
| Epistemic support | `claims.epistemic_status`, `verification_assessments.support_status` | Defined, never computed |
| Review | `review_status` per object | Not verification ("human acceptance into verification" is a forbidden collapse) |

Conflicts are **preserved objects**, never resolutions:

- `knowledge_flags` (temporal conflicts)
- reconstruction `tensions` (always `unresolved`)
- reconciliation `conflicts_with` and `leaves_unresolved` edges
- legacy `contradictions` with evidence-required dispositions
- medical conflict candidates (always `reconciliation: unresolved`)

## 6. Generalization

| Domain | Event-time sources | Source-specific clocks | Typical partial-order question | What Icarus adds |
|---|---|---|---|---|
| Incident response (security or IT) | Logs, alerts, analyst notes, chat | Host clocks with skew, SIEM ingest time vs. event time | Did lateral movement precede the credential reset? | Separates log record time from event time. Attributed analyst assertions. `knowledge_state` for "when did the SOC learn". Undetermined-order list. |
| Healthcare event reconstruction | EHR entries, MAR, nurse notes, family accounts | Device clocks, documentation-delay time | Was the dose administered before the deterioration? | The medical act/report/finding split already exists. Documentation time ≠ effective time. |
| Financial investigations | Ledgers, wires, emails, interviews | Booking date vs. value date vs. message time | Did the approval precede the transfer? | Booking date as a source-specific clock. Lineage prevents a forwarded email counting as independent support. |
| Insurance claims | Claimant statement, adjuster notes, photos, repair invoices | EXIF time, invoice date | Did damage predate the policy start? | Prior-state observation (`state_observation`) and `prior_state_origin` anchors |
| Construction disputes | Daily logs, RFIs, change orders, schedules | Schedule baseline vs. actual, email time | Was the delay caused before or after the change order? | Causation is forbidden in mapping. The order is established first and causation is argued separately. Versioned schedules as projections. |
| Equipment failure analysis | Sensor data, work orders, technician reports | Controller clock, CMMS entry time | Did the alarm precede the operator action? | Technician report = attributed claim. Sensor = documentary lane. Conflicts preserved. |
| Compliance investigations | Policies (versioned), attestations, tickets | Policy effective date vs. publication date | Was the policy in force when the act occurred? | Versioned orders and policies with effective intervals (needs a `source_version` effective-time extension) |
| Operational exception management | Tickets, runbooks, chat, monitoring | Ticket created vs. issue began | What did on-call know at each step? | `knowledge_state` timeline per actor |

**Core insight.** In every domain the valuable output is not a single reconstructed timeline. It is:

1. the set of orderings that are **determined** by the evidence
2. the set that are **contested**, with both sides cited
3. the set that are **undetermined**, together with the specific evidence that would settle each one

The repository implements (1) and (2) per account, and stores the inputs needed for (3).
