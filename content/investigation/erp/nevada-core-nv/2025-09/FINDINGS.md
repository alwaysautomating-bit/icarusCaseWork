# September 2025 pilot — findings (research; not normative)

**Why September, not October:** Plante Moran published no October 2025 report on the site. The file earlier labelled
"October 2025 – Plante Moran" is the October **2024** report (its own title and creation date say so). September 2025
is the latest month with all three parties plus the rubric.

## Reconstruction (partial order around anchors)

Anchors (A1–A5 in `statements.json`): EC go-live approval → code freeze 09/29 → CGI report 10/02 → final transactions
10/03 → BerryDunn report 10/06 = quiet period start → go-live Mon 10/20. Every party's statements slot around these;
none of the three gives the date of the EC vote, so A1 is ordered only as "before 09/29" (BerryDunn's narrative order).

## What the side-by-side shows

1. **The green rating is about the decision, not the work.** Plante Moran rates green "because the project has decided
   to go-live on the scheduled date", while saying "not all work will be complete or sufficiently validated by go-live"
   (T4). The rubric's Green test is about scope changes not impacting schedule/budget, so both statements can be true.
   A naive status roll-up would read "green = on track"; the contract must keep `status_term` and its rationale together.
2. **Issue counts come from different registers** (T2): OPM/CGI log 0 active, IV&V 5 open, CGI narrative 2 critical
   go-live issues, BerryDunn "None identified". This is register difference, not contradiction, until a human maps them.
   It confirms proposition identity is the hard problem (doc 02 §1.3): "open issues" is four propositions.
3. **One party, two counts** (T3): CGI says eight open risks in prose and 7 open (+1 candidate) on the heat map.
   Intra-source tension is real and needs the same handling as cross-party tension.
4. **Status over time inside one report** (T1): BerryDunn's SFTP is "resolved" in one sub-period and still being
   restored in the next. Without the documentation-vs-effective clock split this reads as a contradiction.

## What strained the structures (evidence for the contract)

- **Text layers lie in small ways.** "OPM had O open issues" (letter O). Kept verbatim per AS-05; a human reads it.
- **Columns break quotes.** The rubric's two-column layout splits sentences across lines; the validator needs a
  layout-aware or visual-span mode, not only substring match.
- **Figures carry the schedule.** Milestones live in Gantt images (H2); tesseract yields fragments. This is where
  LlamaParse earns its place.
- **Kinds needed beyond doc 02:** `rating_rationale`, `method_disclaimer`, `survey_result`, `count`. Kept as open,
  descriptive values.
- **`basis` needed `reported`** (one party relaying another's decision — EC approval in both CGI and BerryDunn). That is
  restatement, not independent corroboration: A1 has two sources and one origin.

## Next

Run October/November 2025 for CGI and BerryDunn and November for Plante Moran to see whether T1–T4 resolve after go-live;
try LlamaParse on H1–H3 only.
