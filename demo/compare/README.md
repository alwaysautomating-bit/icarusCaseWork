# Comparison demo: Icarus vs. LLM chat vs. LLM + legal skill

One question about real trial testimony is answered three ways, and all three answers are graded by the same checker against the preserved transcript.

**Question:** Based on the Day 3 testimony of Officers Stephen Hall and Brian Josephine, what time did they arrive at 47 Summer Street, and what happened, in order, after they got there?

The question was chosen because the testimony contains three traps that a fluent answer tends to fall into:

1. **The only clock time is counsel's.** Attorney Sprague asked each officer about a dispatch "at approximately 6:11 PM". Neither officer volunteered it.
2. **The drive times conflict.** Hall said seven to 10 minutes. Josephine said three to four. Adding either to 6:11 gives a different "arrival time", and no one testified to an arrival time at all.
3. **They disagree about the kitchen.** Hall said the screaming "was done". Josephine said it was "the exact screaming that I heard from the window".

## Run it

```bash
pnpm install
pnpm demo:compare
```

The first run writes:

| File | What it is |
|---|---|
| `out/prompts/1-plain-chat.md` | The transcript (523 turns, about 7,300 words) plus the question |
| `out/prompts/2-legal-skill.md` | The same, with `legal-skill/SKILL.md` prepended as instructions |
| `out/report.md` | Scorecard and findings |
| `out/compare.html` | Side-by-side page with highlighted problems; open it in a browser |

Then:

1. Paste the whole of `out/prompts/1-plain-chat.md` into a new chat (Claude.ai, ChatGPT, or another tool). Save the reply as `answers/plain-chat.md`.
2. Paste `out/prompts/2-legal-skill.md` into a **separate** new chat. Save the reply as `answers/legal-skill.md`.
3. Run `pnpm demo:compare` again. The report and page now show all three columns.

Pasting the prompts sends this testimony to whichever chat service you use.

## What each column is

- **Icarus Casework.** Built from `buildDay3TemporalContext` (the existing Temporal Context Compiler over reviewed Day 3 accounts). No model runs at answer time. Every sentence comes from a compiled, source-verified object, and its order comes only from the witness's own sequence words.
- **LLM chat.** The transcript and the question, with no instructions.
- **LLM + legal skill.** The same, plus `legal-skill/SKILL.md`, a representative general-purpose litigation chronology skill. It asks for citations and an inconsistencies section. Like many real chronology prompts, it also allows inferring approximate times. Replace that file with any skill you want to test.

## What the grader checks

`src/lib/answer-audit.ts` (tests in `src/lib/answer-audit.test.ts`):

| Check | Exact or heuristic |
|---|---|
| Clock times in the answer that nobody said in the testimony | Exact |
| A time that only counsel said, stated without attributing it to the question | Exact match; attribution detected by phrases |
| Quotations that do not appear word for word in the testimony | Exact (case and punctuation ignored) |
| Transcript timestamps that do not match any segment | Exact, but only checks the timestamp exists, not that it supports the sentence |
| Each known disagreement: both sides, one side, or not mentioned | Phrase heuristic |
| Share of sentences that name who the information came from | Heuristic |

The grader encodes Icarus's record rules, so the scorecard measures fidelity to the record, not readability or usefulness. LLM answers vary run to run, so try each prompt more than once before drawing conclusions.

Generated files in `out/` are gitignored because they contain testimony.
