# Executive Summary: Icarus Casework Architecture Assessment

Date: 2026-11-29. Scope: read-only inspection of the repository at commit `d317a44`. No application code, migrations, tests, configuration, or existing documentation was changed. Case content was not read or exported.

## What Icarus Casework is, in plain English

Icarus Casework turns messy source material into a structured record that never forgets where each piece came from. Today the material is trial transcripts. Every derived item points back to the exact words it came from:

- who said something
- what they said
- how they knew it
- when they say it happened
- what else it seems to agree or disagree with

The system is strict about one thing above all. **It records what sources assert, not what is true.** A person can accept a representation, group accounts that may describe the same moment, or flag a contradiction. The system will not quietly merge two people, invent a time, count a repeated story as independent support, or turn a candidate into a fact.

## What has been built (verified)

- **A governed Postgres model.** 28 versioned migrations produce 88 tables with row-level security on all of them. The test suite replays the entire migration chain from zero and passes. Overall, 193 of 195 tests pass; both failures are environmental, one of which reveals a real line-ending issue in a preserved transcript (below).
- **Evidence custody.** It separates a source's origin, each capture of it, its copies, and the exact bytes held. Every byte is identified by its checksum. Every excerpt is addressable by a typed locator: page, timestamp, character range, spreadsheet range, or image region.
- **A completeness proof.** A transcript counts as complete only when every detected segment was parsed and committed. The database enforces this as a constraint.
- **A nested citation chain.** Each claim must cite text inside its knowledge item, which must sit inside its testimony unit, which must sit inside its witness block. Database functions reject any violation.
- **Three separate clocks:**
  - event time: rich, attributed temporal assertions
  - record time: a gap-free per-case ledger
  - provenance time: capture, processing, and review activities, using W3C PROV relation names
- **Partial-order reconstruction.** Implemented in TypeScript with 18 passing tests:
  - Before/after constraints are accepted only when the witness's own wording supports them.
  - Each account gets its own ordering graph, with cycle detection.
  - Shared anchors place events as before, at, after, or unplaced.
  - Conflicts between accounts are preserved, never averaged: disjoint durations, state disagreements, and order reversals.
- **Governed human review.** Every accept, amend, reject, or defer records the before and after state, a required rationale, the source excerpts, and a ledger position. Stale edits are rejected, and direct writes are blocked.
- **Immutable analytical snapshots.** Reconstructions, timeline views, and reconciliation groups are hash-addressed. The database rejects any snapshot that claims to have created canonical events or collapsed an unresolved tension.
- **Agent-aware guardrails.** Extraction runs record whether a model was used. Agent-originated flags can never be marked resolved. Commit functions reject payloads that try to sneak in verification, contradiction scoring, or entity merges.
- **An evidence-backed agent-output format.** The Day Intelligence agent pack. A missing citation must be declared as incomplete and never invented.

## What is not built

These are either documented but unbuilt, or partial:

- Reviewed event candidates never become canonical events. The only promotion path is a separate legacy flow.
- The support and verification tables exist but nothing writes them.
- Entity resolution ("SAME") is intentionally forbidden and unbuilt.
- Ordering is computed within each account, not across accounts transitively. Gaps are recorded by hand, not derived.
- Only one transcript provider and only the testimony intake lane are implemented.
- There is no agent runtime, agent API, or action-approval layer.
- Some case-specific data is embedded in a schema migration.
- A committed `.txt` transcript no longer matches its recorded checksum because of line-ending normalization.

## Why it matters for AI and software

Most AI failures in investigative work come from losing track of where a claim came from, inventing precision, confusing repetition with confirmation, or silently overwriting earlier work. This architecture blocks each of those at the database or library level, not just in prompts. That makes it a credible **substrate for agent memory and multi-agent collaboration**. Agents write proposals with citations, humans approve, and history is never lost. Developers can attach it beside an existing application as an evidence sidecar.

## Answers to the five final questions

**1. What is architecturally distinctive?**

- Cue-justified partial-order reconstruction that never fabricates timestamps.
- Three clocks kept structurally apart, enforced by constraints rather than convention.
- Containment-validated citations.
- Authority caps written into the schema: columns that can hold only "analytical only", "navigation only", or "not canonical".
- Boundary counters that the database checks on every snapshot.

These matter because they make honesty about uncertainty a property of the data, not of the user's discipline.

**2. What is genuinely reusable beyond legal research?**

The smallest evidence-backed core is:

- custody (Source, Artifact, Segment, Locator)
- attributed claims with information basis and lineage
- event candidates with temporal assertions and constraints
- governed review plus ledger
- versioned projections

Synthetic legal, family-law email, and industrial-incident tests use these unchanged (`08-VALIDATION-AND-ROADMAP.md` §2). One structural change is needed: generalize "witness block" to "account". The temporal engine is the most portable piece, because it is pure TypeScript.

**3. How could it make AI agents more reliable?**

- Typed, cited memory instead of summaries.
- Proposals that cannot overwrite other agents' work: append-only runs, expected-version checks, per-account isolation.
- Orderings an agent can propose only by quoting supporting wording.
- Explicit "unplaced" and "conflict" outputs that tell an agent what it does not know.
- A clear line between what an agent proposes and what a human accepted.

The action-approval layer (what an agent may *do*) still has to be built.

**4. How could developers use it?**

Through four patterns:

- An **evidence sidecar** next to an existing system of record.
- A **review inbox** gating automated changes.
- **Read-only projections** carrying checksums into the host database (already demonstrated by Icarus Lite).
- **Hash-addressed snapshots** attached to decisions as proof of the analysis relied on.

**5. What should be released first?**

Release **`@icarus/temporal` 0.1 plus a short open specification**:

- the temporal lexicon, constraint admission, per-account partial order, anchor slots, conflict detection, the reconstruction snapshot, and exact-span verification
- extracted as a dependency-free TypeScript package
- with JSON Schemas for its contracts
- with two synthetic fixture suites: courtroom testimony and an industrial incident
- with one agent skill that calls the library

Why this release first:

- it ranks highest on reusability and maturity (18 tests already pass)
- it needs no database
- it is easy to validate independently
- it demonstrates value in two unrelated domains
- it gives agents an immediate guardrail against invented chronology

## Recommended next steps

1. Fix the repository hygiene items (`.gitattributes` for preserved `.txt`, collection-time I/O in tests, README auth text). Separately, plan to move case seed data out of future migrations.
2. Build Phase 1 (`08` §4). Use synthetic fixtures only.
3. Write the cross-account closure and "undetermined orderings" report. This is the feature that turns partial orders into a list of consequential unknowns.
4. Generalize the core schema (witness block → account, documentary-lane intake) before attempting the email-to-case reference application.
5. Keep entity resolution, verification, and agent actions behind doctrine-first designs, as the project's own decision log requires.

## Document map

| Doc | Contents |
|---|---|
| `01-IMPLEMENTATION-INVENTORY.md` | 23 components with files, invariants, tests, status, and reusability; test-run evidence; verified debt |
| `02-DATA-MODEL-ATLAS.md` | Layers, Mermaid diagram (implemented vs. function-validated vs. conceptual), field catalogue, traced lifecycle |
| `03-PROVENANCE-AND-TEMPORAL-MODEL.md` | Three clocks, temporal representation, partial order (computed vs. not), generalization |
| `04-AGENT-ENABLEMENT-OPPORTUNITIES.md` | Memory, shared context, temporal reasoning, evidence-backed outputs, governed actions |
| `05-SOFTWARE-INTEGRATION-OPPORTUNITIES.md` | Legal, family law, 14-message email walkthrough, maintenance, pharmacovigilance |
| `06-STANDARDS-AND-INTEROPERABILITY.md` | Standards with Implemented / Aligned / Candidate / Not applicable classifications, plus Icarus-specific extensions |
| `07-REUSABLE-ARCHITECTURE-PROPOSAL.md` | Primitive-by-primitive analysis; three core modules + optional agent module + domain packs |
| `08-VALIDATION-AND-ROADMAP.md` | Productization options, three cross-domain tests, ranked opportunities, phased sequence |
