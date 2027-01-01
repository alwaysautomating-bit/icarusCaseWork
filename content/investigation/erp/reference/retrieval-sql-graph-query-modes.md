# Retrieval, SQL and graph: the three query modes (owner's design notes)

Source: written by the owner for legal casework and court-record retrieval (court testimony), supplied 2027-01-01.
Reproduced as given, lightly formatted. Applied to ERP in `../nevada-core-nv/eval/retrieval-routing-cases.json`.

## Which questions need which path

| Question | Best path |
|---|---|
| "How many witnesses mentioned the basement?" | SQL |
| "Which proceedings still have unresolved speakers?" | SQL |
| "Show medication changes between September and January." | SQL |
| "Which assertions ultimately originated with Patrick?" | Graph |
| "Are these five reports independent corroboration?" | Graph |
| "What affidavit reused this witness statement?" | Graph |
| "What happened between 5:24 and 6:09?" | SQL + retrieval |
| "Where did this claim come from, and what conflicts with it?" | Graph + retrieval |

## Text-to-SQL for Icarus

The agent translates a natural-language question into a controlled query over governed Casework data:

User question → identify allowed Casework view → generate read-only SQL → validate permissions and limits → execute →
return answer + rows + query explanation.

Example: "Which trial days mention both sleep disruption and medication changes?" The agent queries approved views
containing proceedings, source segments, topics, assertions and medications. It returns the matching days and links
each result to the Court Record.

For Icarus this should use:
- read-only database access;
- approved views or RPCs;
- active-case enforcement;
- RLS;
- row and execution limits;
- query logging;
- links back to canonical records.

No unrestricted agent wandering around the production database.

## Graph querying for Icarus

Handles provenance, identity, derivation, conflict, attribution and relationships.

```mermaid
flowchart TD
    P["Patrick statement"] --> M["Medical record"]
    M --> A["Police affidavit"]
    A --> W["Warrant packet"]
    M --> T["Trial testimony"]
    P --> I["Single information origin"]
```

A keyword search could return four documents. A graph query can determine that those four appearances descend from
one originating account. That operationalizes: **a story can have five sources and still only have one source.**

Useful relationships:
- ASSERTION → ASSERTED_BY → PERSON
- ASSERTION → SUPPORTED_BY → SOURCE_SEGMENT
- ASSERTION → DERIVED_FROM → ASSERTION
- ASSERTION → CONFLICTS_WITH → ASSERTION
- DOCUMENT → VERSION_OF → DOCUMENT
- DOCUMENT → CONTAINS → SOURCE_SEGMENT
- EVENT → SUPPORTED_BY → ASSERTION
- ENTITY → ALIAS_OF → ENTITY

## All three modes

The Case Question Agent routes among:
1. **Retrieval**: find and quote the actual source language.
2. **SQL**: calculate, filter, count, order and compare governed records.
3. **Graph traversal**: follow provenance and relationships.

A strong response: "Three witnesses repeated this account, but their testimony and two affidavits trace to the same
original interview. I found one independent digital record that partially corroborates the timing. Here are the five
cited passages and the lineage map."

SQL alone cannot establish lineage. Semantic search alone may mistake repetition for corroboration. The graph supplies
the ancestry.

## Reading order (LlamaIndex)

1. Documents and Nodes
2. Retrieval and Query Engines
3. Text-to-SQL
4. Property Graph Index
5. Agents and tools
6. LlamaAgents Workflows

The first graph can live in Postgres using stable objects and relationship tables. LlamaIndex can provide the querying
and agent interface while Supabase remains the governed system of record. Context augmentation is the umbrella;
Retrieval + SQL + Graph are the three information-access modes.
