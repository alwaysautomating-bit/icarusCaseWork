# October–November 2025 slice — findings (research; not normative)

## Did the September tensions resolve after go-live?

None resolved. Each changed shape:

| Tension | September | Oct–Nov | State |
|---|---|---|---|
| T1 SFTP / cyber | "resolved" vs still restoring vs most critical risk | SFTP not mentioned; cyber incident reappears as delayed payments (Nov) | open — silence is not resolution |
| T2 Open issues | 0 / 5 / 2 critical / none | CGI Jira: 0 active issues; BerryDunn: 1 Critical + 3 High defects | open — the gap moved from *issues* to *defects* |
| T3 Risk count | CGI 8 in prose vs 7 on heat map | 4 (Oct) → 2 (Nov) | open — Sept gap never explained |
| T4 Rating vs completeness | IV&V green because of the decision, work not complete | Vendor "successful", "all UAT activities" done, "on track"; IV&V final: support load "negatively affected product quality at go- live" | open — both can hold |
| T5 (new) Independent coverage | — | IV&V engagement ends; final report has recommendations only, no rating or counts | from Dec no independent rating exists |

## What lineage added

Five links, each with an `independence` value a human can overturn:

- **Plante Moran confirming Plante Moran.** The November quality statement fulfils its own September forecast.
  That is `confirms_own_forecast`, `same_party`. A count-the-sources view would score it as support for T4; it isn't
  independent.
- **One decision, two reports.** CGI's "Go decision from the EAC" and BerryDunn's "EC unanimously approved" share one
  origin, a committee whose own record is not in the corpus. `common_origin`, `not_independent`.
- **Vendor and PMO both report go-live occurred.** `concurs`, independence `unassessed`. Whether BerryDunn observed it or
  relayed CGI is the kind of question only a person can answer.

This is the "five sources, one source" case in miniature. In this corpus the graph mostly *removes* apparent
corroboration rather than adding it.

## What strained

- **Issue vs defect.** Two registers with different object types. The contract needs proposition identity across types,
  or explicit "not comparable" handling.
- **Absence over time.** T1 and T5 are both about what stops being said. `is_silent_on` (doc 02 §3) earns its place.
  The partial order needs an "after this anchor, no source covers X" marker.
- **Figures carry money.** BerryDunn's deliverable/payment tables are images. Tesseract yields amounts not reliably tied
  to names (H5). They are held, not extracted.
- **LlamaParse:** not run. No LlamaCloud key in this environment (`icarus/.env` absent; only `.env.example`). H1–H6 are
  queued for it.

## Next

Ask for the Executive Committee minutes (A1 origin) and a defect export, the two records that could move T2 and T4.
Then run LlamaParse on H1–H6 once a key is available.
