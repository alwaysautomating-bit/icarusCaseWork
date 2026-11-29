# 04 — Agent Enablement Opportunities

This document keeps **existing capability** separate from **extension opportunity**. The repository does not contain an agent runtime, an agent API, an MCP server, or the broader Icarus operational control plane. What it does contain:

1. **A database that already treats agents as attributable, low-authority writers.**
   - `knowledge_extraction_runs.extraction_method` ∈ deterministic, model, hybrid, reviewed_import
   - `model_name` and `model_version`
   - `case_ledger.system_agent`
   - `provenance_activities.system_agent`
   - `knowledge_flags.origin = 'agent'`, which is constrained so it can never reach `resolved`
   - forbidden-key payload guards on every `commit_*` function
2. **Written agent instructions (skills)** that encode the epistemic rules: `skills/collapse-chronology`, `clinical-history-extractor`, `thread-collapse-handoff`, `context-card-compiler`, `intake-transcripts`, `evidence-integrity`.
3. **A validated agent-output artifact.** The Day Intelligence `agent-pack.json` (`contracts/day-intelligence-1.0.md`, validated in `src/lib/day-intelligence.ts`), with governance declarations.

## A. Structured agent memory

**Existing.** The L2 candidate layer is a source-linked memory format already. Every object has these properties:

- a stable deterministic identity (`stableUuid`) and a human code
- exact segment citations, enforced by containment checks
- an attributed asserter and `information_basis`
- a review status and a full version history
- a ledger position (Clock 1), so "what did we know as of logical order N" is answerable

**Mapping the required distinctions to existing fields:**

| Memory distinction | Existing representation | Gap |
|---|---|---|
| Observed fact (source says X) | `source_segments.exact_text` plus a claim with `information_basis = PERSONALLY_OBSERVED`, cited | Truth is not asserted, which is correct |
| External assertion | `claims` with `asserted_by_*`, `claim_attributions` chain | None |
| Agent interpretation | `knowledge_items.summary`, `event_candidates.neutral_description`, flags with `origin = agent`, Day Intelligence `epistemic_class = analytical_inference` | No `asserted_by = agent` on *claims*, because claims are always source-attributed. Interpretations live in separate object types, which is a good property. |
| Verified record | `verification_assessments` (unwritten). Today the nearest is `review_status = accepted`. | **Verification is not implemented.** Agents must not read "accepted" as "verified". |
| Superseded information | `*_versions`, `proceeding_package_versions.publication_status = superseded` | Ledger `superseded` and `corrected` operations have no writer |
| Unresolved question | `research_questions`, `research_question_entries(kind = unknown/target)`, `knowledge_items.unknowns`, `knowledge_flags`, reconstruction `tensions` | Spread across five places, with no unified "open items" query |

**Opportunity (PROPOSED).** An `agent-context` read model: one security-invoker view or RPC returning, for a scope (case, proceeding, entity mention, event candidate), the cited objects grouped by the six classes above with their review states and ledger positions. Agents retrieve *typed memory with citations* instead of chunks.

## B. Shared context between agents

**Existing mechanisms that already prevent overwrite:**

- **Append-only writes.** Candidates are inserted, and changes go through versioned review. Direct `UPDATE` on governed tables is revoked (tested: `permission denied`).
- **Run identity and idempotency.** `unique(proceeding_id, compiler_name, compiler_version, configuration_sha256)`. A second agent running the same configuration gets `duplicate: true`. A different configuration produces a *parallel* run rather than an overwrite.
- **Per-account isolation.** The temporal-context compiler commits each witness account as its own run (test: "keeps the first witness's account byte-identical when a second witness is processed"). The same pattern works for per-agent contributions.
- **Optimistic concurrency.** `p_expected_version` on review and reconciliation (`STALE_VERSION`).
- **Cross-boundary proposals only.** `possible_*` links and the forbidden SAME keys mean one agent cannot merge another agent's entities.

**Contracts still required (PROPOSED):**

| Contract | Minimal design |
|---|---|
| Attribution | Make `system_agent` structured: `{agent_id, agent_version, operator_user_id, run_id}`. Require it whenever `extraction_method ∈ {model, hybrid}`. |
| Provenance | Require `provenance_activities` for every agent run, including the prompt or contract version hash in `configuration_sha256` (already the convention) |
| Conflict detection | Generalize `temporal_conflict:*` flags to cross-run conflicts: same target, incompatible assertions from different runs → flag with `origin = deterministic_rule` |
| Identity resolution | A SAME service that only *proposes* (`entity_mentions.resolution_status = candidate`), with human acceptance writing `resolved_entity_id`. Currently forbidden and unbuilt. |
| Versioning | Already present for review, reconciliation, packages, and views |
| Review | Already present (Structure Review). Extend target types to agent-proposed actions (see E). |
| Reconciliation | Already present (reconciliation groups) |

## C. Agent reasoning over time

**Existing capability an agent could call today**, as TS functions rather than a service:

- `parseTestimonyTemporalLanguage`, `extractTemporalCues`, `classifyAssertionForm`, `wordingSupportsRelation` (`temporal-lexicon.ts`). These are guardrails that stop an agent from asserting an order the wording does not support.
- `compileTemporalContext`: per-account partial order, anchor slots, and conflict detection
- `compileTestimonyReconstruction`: a lane/node/edge snapshot with acyclicity and tension preservation

**How this improves agents:**

1. An agent can propose "A BEFORE B" only by quoting the exact wording and a supporting cue. This kills a whole class of hallucinated chronology.
2. Unknown and relative times are structurally unable to carry fabricated timestamps (CHECK constraints).
3. The `knowledge_state` candidate kind lets an agent reason about **who knew what when**. This matters for incident response and investigations, and it is rare in agent frameworks.
4. The `unplaced` set in anchor slots tells an agent what it *cannot* order, which is the right prompt for further investigation.

**Opportunity (PROPOSED):** expose these as tools, for example an MCP server with `propose_temporal_constraint`, `get_partial_order(scope)`, and `list_undetermined_orderings(query)`.

## D. Evidence-backed agent outputs

**Existing.** The Day Intelligence contract is an evidence-backed output standard:

- every material item has `sources[]` with exact `source_segment_id`
- a missing segment becomes `source_linkage_incomplete`, and identifiers are never invented
- `extraction_confidence` is explicitly not truth
- an `epistemic_class` vocabulary (17 values) separates testimony, expert opinion, party position, inference, working conclusion, and so on
- versioned, never overwritten
- validation rejects artifacts whose governance permits automatic action

`src/lib/citation.ts` (exact-quote verification) and the medical contract's verbatim-span rule supply the enforcement primitive.

**Opportunity (PROPOSED).** A generic `evidence-backed-output/1.0` schema derived from `agent-pack.json` with the legal sections removed. Pair it with a validator that, for each item, does all of the following:

- resolves every cited segment
- re-verifies the quoted span
- checks that `epistemic_class` is consistent with the source's `information_basis`
- rejects confident wording over `approximate` or `unknown` temporal assertions

## E. Governed agent actions

The repository governs **knowledge changes**, not **actions in the world**. Distinguishing the five states requires the following.

| State | Existing | Required (PROPOSED) |
|---|---|---|
| What an agent knows | L2 objects it can read under RLS | `agent-context` read model (A) |
| What an agent proposes | Candidates (`pending`), flags with `origin = agent`, `possible_*` links | A `proposed_actions` table: `action_type`, `target_system`, `payload`, `basis_object_ids[]` (must reference reviewed objects), `risk_class`, `status` ∈ proposed, approved, rejected, executed, failed |
| What has been verified | Not implemented (`verification_assessments` unwritten) | Implement a verification writer, owned by humans or by explicit rules, separate from review |
| What an agent is authorized to do | Role ladder (viewer < researcher < reviewer < owner) via `private.can_*_case` | An agent principal: a service identity bound to a case with a role capped at `researcher` (can propose, never review) plus a per-action-type allowlist |
| What requires human approval | All state transitions today | `risk_class` → required approver role. Execution only via an RPC that checks `status = approved` and records an execution receipt in `case_ledger` (new operation `executed`). |

The key existing invariant to preserve: **an agent may never be the reviewer of its own proposal.** Today this holds because review requires a human `auth.uid()` with an owner or reviewer role, and agents run under a user session or the service role. It should become explicit: proposer ≠ approver.

## Summary: where reliability improves

| Agent failure mode | Mechanism in this architecture | Status |
|---|---|---|
| Hallucinated citation | Exact-substring span verification and segment containment | TESTED |
| Fabricated precision | Precision enum plus null-forcing CHECKs | TESTED |
| Unsupported chronology | Cue-required constraint admission | TESTED |
| Repetition treated as corroboration | Lineage kinds, `isIndependentCorroboration` | TESTED (logic). Not applied to agent output yet. |
| Silent entity merges | SAME keys forbidden, mentions stay candidates | TESTED |
| Overwriting another agent's work | Append-only runs, revoked updates, expected-version | TESTED |
| Summary drift across sessions | Versioned artifacts, ledger "as of" | PARTIAL |
| Acting without authority | Not addressed (no action layer) | PROPOSED |
