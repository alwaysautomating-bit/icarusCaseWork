# Operational issue lineage plan — answers to open questions (2027-01-01)

Answers given in the icarus/icarusCaseWork session. The PORK repo, the lineage plan artifact and its evaluation harness
were not available there; anything depending on them is marked unknown.

1. **Casework drafts as PORK reference?** Recommend: keep them in icarusCaseWork and link from PORK at a pinned commit.
   Don't copy them. Ownership: icarusCaseWork owns investigative application; Icarus owns the shared contract
   (`icarus-assertion/2.0`, icarus doc 02). *Unknown:* PORK's reference-folder purpose.
2. **Where SYNCD and SAME live.** SAME: github.com/alwaysautomating-bit/same (latest seen `309e05d`). SYNCD: the
   immutableos-field README names `ProductionSYNCDfield` and `OPS_synccapture`, not attached or confirmed. icarus and
   ImmutableOS_ops list `SYNCCAPTURE` as a source system in `server/ops/src/domain/types.ts`. *Unknown:* exact SYNCD
   repos and branches.
3. **CORE.NV announcements as files.** Committed: `content/investigation/erp/nevada-core-nv/2026-12-continuity/sources/`
   (branch `claude/ecstatic-gates-wngyky`), with hashes in `continuity-replay.json`.
4. **Who promotes an origin candidate to established.** Stated rules: agents propose only, code never resolves
   conflicts, no score confers authority. Recommend: a person always, except mechanical identity (same file hash or
   exact quoted passage). *Owner decision.*
5. **Overlapping waits.** *Unknown;* nothing in the repos defines it. Recommend: don't split the time. Record each wait
   in full, marked concurrent, never summed, none assigned to the party waiting and unable to act (AP). *Owner decision.*
6. **Model for the final live comparison.** *Unknown;* harness not seen. Suggest: pin an exact model ID, record it per
   run, and rerun if it changes.
