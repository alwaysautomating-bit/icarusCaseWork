/**
 * Comparison demo: one question, three ways of answering it, one grader.
 *
 *   pnpm demo:compare
 *
 * 1. Icarus: answered from the Day 3 temporal-context compilation (no model involved).
 * 2. Plain LLM chat: you paste demo/compare/out/prompts/1-plain-chat.md into a chat and save the reply
 *    as demo/compare/answers/plain-chat.md.
 * 3. LLM + generic legal skill: same, with demo/compare/out/prompts/2-legal-skill.md, saved as
 *    demo/compare/answers/legal-skill.md.
 *
 * Every answer is graded by src/lib/answer-audit.ts against the preserved transcript.
 * Outputs (they contain case testimony; keep them private): demo/compare/out/report.md and compare.html.
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { auditAnswer, summarizeAudit, type AnswerAudit, type AuditContext } from "../src/lib/answer-audit";
import { buildDay3TemporalContext } from "../src/lib/day3-temporal-context-acceptance";
import { loadDay3Transcript } from "../src/lib/day3-transcript-loader";

const ROOT = path.resolve("demo/compare");
const OUT = path.join(ROOT, "out");
const ANSWERS = path.join(ROOT, "answers");

const QUESTION =
  "Based on the Day 3 testimony of Officers Stephen Hall and Brian Josephine, what time did they arrive at 47 Summer Street, and what happened, in order, after they got there?";

// Witness blocks from the deterministic first pass (witness_001 Hall, witness_002 Josephine).
const RANGE = { first: 19, last: 541 };
const WITNESSES = ["Stephen Hall", "Brian Josephine"];

// The two disagreements Icarus preserves, expressed as phrase markers so any answer can be checked for them.
const CONFLICTS: AuditContext["conflicts"] = [
  {
    key: "travel-duration",
    label: "How long the drive to the house took",
    sides: [
      { witness: "Hall", summary: "seven to 10 minutes", patterns: [/\b(seven|7)\s*(to|-|–|—|or)\s*(ten|10)\b/i] },
      { witness: "Josephine", summary: "three to four minutes", patterns: [/\b(three|3)\s*(to|-|–|—|or)\s*(four|4)\b/i] },
    ],
  },
  {
    key: "kitchen-screaming",
    label: "Whether the screaming had stopped when they entered the kitchen",
    sides: [
      { witness: "Hall", summary: "screaming was done", patterns: [/scream\w*[^.\n]{0,120}\b(done|stopped|ended|over|ceased|had stopped)\b/i, /\b(stopped|ended|ceased)\b[^.\n]{0,60}scream/i] },
      { witness: "Josephine", summary: "the same screaming was continuing", patterns: [/\b(still|continu\w*|same|exact|ongoing)\b[^.\n]{0,80}scream/i, /scream\w*[^.\n]{0,80}\b(still|continu\w*|ongoing)\b/i] },
    ],
  },
];

type Approach = { key: string; title: string; subtitle: string; answer: string | null; answerFile?: string };

const escapeHtml = (value: string) => value.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]!);

const { transcript, sourceSha256 } = await loadDay3Transcript();
const segments = transcript.segments.slice(RANGE.first, RANGE.last + 1);
const auditContext: AuditContext = {
  segments: segments.map((segment) => ({ ordinal: segment.ordinal, speaker: segment.speaker, timestamp: segment.locator.timestampStart, text: segment.text })),
  witnessSpeakers: WITNESSES,
  conflicts: CONFLICTS,
};

// ---------- 1. Icarus answer, composed only from compiled, source-verified objects ----------
const context = buildDay3TemporalContext(transcript, {
  caseId: "00000000-0000-4000-8000-00000000d3c0",
  proceedingId: "00000000-0000-4000-8000-00000000d3c1",
  sourceArtifactId: "00000000-0000-4000-8000-00000000d3c2",
});
const segmentById = new Map(transcript.segments.map((segment) => [segment.id, segment]));
const cite = (ids: string[]) => {
  const first = ids.map((id) => segmentById.get(id)).filter(Boolean).sort((a, b) => a!.ordinal - b!.ordinal)[0];
  return first ? `[${first.locator.timestampStart}]` : "[no locator]";
};

/** Names the speaker when the quoted wording is not the witness's own (for example, counsel's question that he affirmed). */
function speakerNote(candidate: { sourceWording: string; sourceSegmentIds: string[] }, witness: string) {
  const surname = witness.split(" ").pop()!;
  const holder = candidate.sourceSegmentIds.map((id) => segmentById.get(id)).find((segment) => segment && segment.text.includes(candidate.sourceWording));
  return holder && !holder.speaker.includes(surname) ? `Attorney question, which ${surname} affirmed (asked by ${holder.speaker}): ` : "";
}

function icarusAnswer() {
  const lines: string[] = [];
  const premise = context.assertions.filter((item) => item.adoptedFromQuestion);
  const durations = context.conflicts.find((item) => item.kind === "duration_ranges_disjoint");
  lines.push("## Short answer", "");
  lines.push("Neither officer gave a clock time for arriving at 47 Summer Street, so no arrival time is established by this testimony.");
  if (premise.length) {
    lines.push(`The only clock time is the dispatch, and it came from counsel: Attorney Sprague asked each officer about a dispatch at “${premise[0].wording}” ${cite(premise[0].sourceSegmentIds)}${premise[1] ? ` ${cite(premise[1].sourceSegmentIds)}` : ""}, and each affirmed it. Icarus stores it as an approximate time adopted from the question, not as either officer's own recollection.`);
  }
  if (durations) {
    const [a, b] = durations.parties;
    lines.push(`The officers disagree about the drive: Hall said “${a.wording}” ${cite(a.sourceSegmentIds)}; Josephine said “${b.wording}” ${cite(b.sourceSegmentIds)}. The ranges do not overlap, so adding either one to the dispatch premise would produce a different arrival time. Icarus computes neither.`);
  }
  lines.push("");

  const codeLabel = new Map<string, string>();
  for (const account of context.report.accounts) {
    const mine = context.candidates.filter((item) => item.accountKey === account.accountKey);
    const constraints = context.constraints.filter((item) => item.accountKey === account.accountKey);
    const ids = new Set(mine.map((item) => item.id));
    const ordinalOf = (id: string) => Math.min(...(mine.find((item) => item.id === id)?.sourceSegmentIds.map((seg) => segmentById.get(seg)?.ordinal ?? 1e9) ?? [1e9]));
    // Directed "earlier → later" edges between this witness's own event candidates.
    const edges: Array<{ from: string; to: string; wording: string; cue: string; same: boolean }> = [];
    for (const constraint of constraints) {
      const [a, b] = [constraint.from.id, constraint.to.id];
      if (!ids.has(a) || !ids.has(b)) continue;
      if (constraint.relation === "BEFORE" || constraint.relation === "BEFORE_OR_AT") edges.push({ from: a, to: b, wording: constraint.wording, cue: constraint.cue, same: false });
      else if (constraint.relation === "AFTER" || constraint.relation === "AFTER_OR_AT") edges.push({ from: b, to: a, wording: constraint.wording, cue: constraint.cue, same: false });
      else edges.push({ from: a, to: b, wording: constraint.wording, cue: constraint.cue, same: true });
    }
    const placed = new Set(edges.flatMap((edge) => [edge.from, edge.to]));
    // Kahn's order; ties broken by testimony order. This is a presentation order consistent with the witness's own sequence words.
    const indegree = new Map([...placed].map((id) => [id, 0]));
    for (const edge of edges) if (!edge.same) indegree.set(edge.to, indegree.get(edge.to)! + 1);
    const order: string[] = [];
    const ready = [...placed].filter((id) => indegree.get(id) === 0);
    while (ready.length) {
      ready.sort((x, y) => ordinalOf(x) - ordinalOf(y));
      const next = ready.shift()!;
      order.push(next);
      for (const edge of edges) if (!edge.same && edge.from === next) { indegree.set(edge.to, indegree.get(edge.to)! - 1); if (indegree.get(edge.to) === 0) ready.push(edge.to); }
    }
    const number = new Map(order.map((id, index) => [id, index + 1]));
    lines.push(`## Sequence in ${account.witness}'s account`, "");
    lines.push(`Each step is placed only where ${account.witness.replace("Officer ", "")}'s own wording orders it. Steps with no stated connection are not ordered relative to each other, even though they are listed in testimony order.`, "");
    for (const id of order) {
      const candidate = mine.find((item) => item.id === id)!;
      codeLabel.set(candidate.code, `${account.witness.split(" ").pop()} #${number.get(id)}`);
      const incoming = edges.filter((edge) => edge.to === id && number.has(edge.from));
      const kind = candidate.kind === "knowledge_state" ? " (what he learned or heard)" : candidate.kind === "state_observation" ? " (a condition he observed)" : "";
      const basis = incoming.length
        ? ` Placed ${incoming.map((edge) => `${edge.same ? "at the same time as" : "after"} #${number.get(edge.from)} by the words “${edge.wording}” (cue: “${edge.cue}”)`).join("; ")}.`
        : "";
      lines.push(`${number.get(id)}. ${candidate.description}${kind} ${speakerNote(candidate, account.witness)}“${candidate.sourceWording}” ${cite(candidate.sourceSegmentIds)}.${basis}`);
    }
    const unplaced = mine.filter((item) => !placed.has(item.id));
    if (unplaced.length) {
      lines.push("", `Also described by ${account.witness}, but not placed in sequence by his wording:`);
      for (const candidate of unplaced) lines.push(`- ${candidate.description} ${speakerNote(candidate, account.witness)}“${candidate.sourceWording}” ${cite(candidate.sourceSegmentIds)}`);
    }
    lines.push("");
  }

  lines.push("## Where the two officers disagree", "");
  for (const conflict of context.conflicts) {
    lines.push(`- ${conflict.kind === "duration_ranges_disjoint" ? "Drive duration" : "Screaming when they entered the kitchen"}: ${conflict.parties.map((party) => `${party.witness} said “${party.wording}” ${cite(party.sourceSegmentIds)}`).join("; ")}. Both accounts are kept; neither is chosen.`);
  }
  lines.push("", "## What this testimony does not establish", "");
  lines.push(`- An arrival clock time, or any clock time for events at the house.`);
  lines.push(`- ${context.report.eventsWithSequencePositionButNoClock} of ${context.report.eventCandidatesCreated} events have a position in a sequence but no clock time.`);
  lines.push(`- ${context.report.possibleSameEventLinks} places where Hall and Josephine may describe the same moment are proposals awaiting human review. Nothing has been merged.`);
  lines.push("", `Source: MA v. Lindsay Clancy, Trial Day 3, preserved transcript sha256 ${sourceSha256.slice(0, 12)}…. Bracketed times are transcript locators (recording time), not event times.`);
  return lines.join("\n");
}

// ---------- 2. Prompts for the two LLM approaches ----------
const transcriptText = segments.map((segment) => `[${segment.locator.timestampStart}] ${segment.speaker}: ${segment.text}`).join("\n");
const promptBody = `Below is the trial transcript of Day 3 testimony from Officer Stephen Hall and Officer Brian Josephine (Commonwealth v. Lindsay Clancy). Bracketed values are transcript timestamps.

<transcript>
${transcriptText}
</transcript>

Question: ${QUESTION}`;
const skill = await readFile(path.join(ROOT, "legal-skill/SKILL.md"), "utf8");
await mkdir(path.join(OUT, "prompts"), { recursive: true });
await mkdir(ANSWERS, { recursive: true });
await writeFile(path.join(OUT, "prompts/1-plain-chat.md"), `${promptBody}\n`, "utf8");
await writeFile(path.join(OUT, "prompts/2-legal-skill.md"), `Follow these skill instructions when answering.\n\n<skill>\n${skill.trim()}\n</skill>\n\n${promptBody}\n`, "utf8");

const readAnswer = async (name: string) => {
  const file = path.join(ANSWERS, name);
  return existsSync(file) ? (await readFile(file, "utf8")).trim() || null : null;
};

const approaches: Approach[] = [
  { key: "icarus", title: "Icarus Casework", subtitle: "Compiled temporal context, no model at answer time", answer: icarusAnswer() },
  { key: "plain", title: "LLM chat", subtitle: "Transcript + question, no instructions", answer: await readAnswer("plain-chat.md"), answerFile: "answers/plain-chat.md" },
  { key: "skill", title: "LLM + legal skill", subtitle: "Transcript + question + generic chronology skill", answer: await readAnswer("legal-skill.md"), answerFile: "answers/legal-skill.md" },
];
const audits = new Map(approaches.filter((item) => item.answer).map((item) => [item.key, auditAnswer(item.answer!, auditContext)]));

// ---------- 3. Report ----------
const rows: Array<[string, string, (audit: AnswerAudit) => string, (audit: AnswerAudit) => "good" | "bad" | "warn" | "neutral"]> = [
  ["Clock times not found anywhere in the testimony", "Times a reader would take as evidence but no one said (e.g. a computed arrival time).", (a) => `${summarizeAudit(a).timesNotInTestimony}`, (a) => (summarizeAudit(a).timesNotInTestimony ? "bad" : "good")],
  ["Counsel's 6:11 PM premise stated as plain fact", "The dispatch time appears only in the attorney's questions. Is that said?", (a) => `${summarizeAudit(a).premiseAsFact} as fact · ${summarizeAudit(a).premiseAttributed} attributed`, (a) => (summarizeAudit(a).premiseAsFact ? "bad" : summarizeAudit(a).premiseAttributed ? "good" : "neutral")],
  ["Quotations that match the transcript", "Text in quotation marks checked word-for-word against the testimony.", (a) => { const s = summarizeAudit(a); return `${s.quotesVerified} of ${s.quotesVerified + s.quotesUnverified}`; }, (a) => (summarizeAudit(a).quotesUnverified ? "bad" : summarizeAudit(a).quotesVerified ? "good" : "neutral")],
  ["Transcript locators that resolve", "Bracketed hh:mm:ss citations that land within 5 seconds of a real segment.", (a) => { const s = summarizeAudit(a); return `${s.locatorsResolved} of ${s.locatorsResolved + s.locatorsUnresolved}`; }, (a) => (summarizeAudit(a).locatorsUnresolved ? "warn" : summarizeAudit(a).locatorsResolved ? "good" : "neutral")],
  ...CONFLICTS.map((conflict) => [
    `Disagreement: ${conflict.label.toLowerCase()}`,
    conflict.sides.map((side) => `${side.witness}: ${side.summary}`).join(" vs. "),
    (a: AnswerAudit) => { const f = a.conflicts.find((item) => item.key === conflict.key)!; return f.verdict === "both_sides" ? "Both sides kept" : f.verdict === "one_side" ? `Only ${f.mentioned.join(", ")}` : "Not mentioned"; },
    (a: AnswerAudit) => { const f = a.conflicts.find((item) => item.key === conflict.key)!; return f.verdict === "both_sides" ? "good" : f.verdict === "one_side" ? "bad" : "warn"; },
  ] as (typeof rows)[number]),
  ["Sentences that say who the information came from", "Heuristic: sentence names a witness, counsel, or a reporting verb.", (a) => `${summarizeAudit(a).attributedSentencePercent}%`, () => "neutral"],
  ["Uncertainty and conflict language", "Heuristic count of words like approximate, unclear, not stated, disagree.", (a) => `${summarizeAudit(a).uncertaintyMarkers}`, () => "neutral"],
  ["Length", "Words.", (a) => `${a.words}`, () => "neutral"],
];

const md: string[] = [
  "# Icarus vs. LLM chat vs. LLM + legal skill",
  "",
  `**Question:** ${QUESTION}`,
  "",
  `Source: preserved Day 3 transcript (sha256 \`${sourceSha256.slice(0, 16)}…\`), segments ${RANGE.first}–${RANGE.last} (${segments.length} turns). Generated ${new Date().toISOString()}.`,
  "",
  "| Check | " + approaches.map((item) => item.title).join(" | ") + " |",
  "|---|" + approaches.map(() => "---").join("|") + "|",
  ...rows.map(([label, , value]) => `| ${label} | ${approaches.map((item) => (audits.has(item.key) ? value(audits.get(item.key)!) : "_awaiting answer_")).join(" | ")} |`),
  "",
  "## Findings by answer",
  "",
];
for (const item of approaches) {
  const audit = audits.get(item.key);
  md.push(`### ${item.title}`, "");
  if (!audit) { md.push(`Awaiting answer: paste the reply into \`demo/compare/${item.answerFile}\` and rerun \`pnpm demo:compare\`.`, ""); continue; }
  const bad = audit.clockTimes.filter((clock) => clock.status === "not_in_testimony" || clock.status === "counsel_premise_as_fact");
  for (const clock of bad) md.push(`- ${clock.status === "not_in_testimony" ? "Time not in testimony" : "Counsel premise stated as fact"}: **${clock.time}** in “${clock.sentence}”`);
  for (const quote of audit.quotes.filter((entry) => !entry.verified)) md.push(`- Quotation not found in the transcript: “${quote.quote}”`);
  for (const conflict of audit.conflicts.filter((entry) => entry.verdict !== "both_sides")) md.push(`- ${conflict.label}: ${conflict.verdict === "one_side" ? `only ${conflict.mentioned.join(", ")}'s version appears` : "not mentioned"}`);
  if (!bad.length && audit.quotes.every((entry) => entry.verified) && audit.conflicts.every((entry) => entry.verdict === "both_sides")) md.push("- No time, quotation, or conflict findings.");
  md.push("");
}
md.push("## How to read this", "",
  "- The same grader (`src/lib/answer-audit.ts`) runs on all three answers. Time and quotation checks are exact. The locator check only confirms a timestamp exists, not that it supports the sentence. Conflict and attribution checks are phrase heuristics.",
  "- The grader encodes Icarus's own rules (no unstated clock times, counsel premises are not testimony, conflicts are preserved). That is the point of the demo, but it means the scorecard measures fidelity to the record, not readability or usefulness.",
  "- LLM answers vary run to run. Run each prompt a few times before drawing conclusions.",
  "");
await writeFile(path.join(OUT, "report.md"), md.join("\n"), "utf8");

// ---------- 4. Side-by-side page ----------
function highlight(answer: string, audit: AnswerAudit) {
  const marks = [
    ...audit.clockTimes.map((item) => ({ start: item.start, end: item.end, cls: item.status === "not_in_testimony" ? "m-bad" : item.status === "counsel_premise_as_fact" ? "m-bad" : item.status === "counsel_premise_attributed" ? "m-warn" : "m-ok", tip: { not_in_testimony: "Not in the testimony", counsel_premise_as_fact: "Counsel's premise stated as fact", counsel_premise_attributed: "Counsel's premise, attributed", witness_said: "Said by a witness" }[item.status] })),
    ...audit.quotes.map((item) => ({ start: item.start, end: item.end, cls: item.verified ? "m-ok" : "m-bad", tip: item.verified ? "Quotation matches the transcript" : "Quotation not found in the transcript" })),
    ...audit.locators.map((item) => ({ start: item.start, end: item.end, cls: item.resolves ? "m-loc" : "m-warn", tip: item.resolves ? "Locator resolves to a transcript segment" : "Locator does not match a segment" })),
  ].sort((a, b) => a.start - b.start || b.end - a.end);
  let html = ""; let cursor = 0;
  for (const mark of marks) {
    if (mark.start < cursor) continue;
    html += escapeHtml(answer.slice(cursor, mark.start)) + `<mark class="${mark.cls}" title="${mark.tip}">${escapeHtml(answer.slice(mark.start, mark.end))}</mark>`;
    cursor = mark.end;
  }
  html += escapeHtml(answer.slice(cursor));
  return html.split("\n").map((line) => {
    if (/^#{1,6}\s/.test(line)) return `<h4>${line.replace(/^#{1,6}\s/, "")}</h4>`;
    return line.trim() ? `<p>${line.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")}</p>` : "";
  }).join("");
}

const cell = (item: Approach, row: (typeof rows)[number]) => {
  const audit = audits.get(item.key);
  return audit ? `<td class="s-${row[3](audit)}">${escapeHtml(row[2](audit))}</td>` : `<td class="s-pending">awaiting answer</td>`;
};
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Answer Comparison</title>
<style>
:root{--bg:#f7f6f3;--panel:#fff;--ink:#1d1d1b;--muted:#6b6a66;--line:#e3e1db;--good:#1f7a4a;--good-bg:#e6f4ec;--bad:#b3261e;--bad-bg:#fbe9e7;--warn:#8a5a00;--warn-bg:#fdf3dc;--loc:#2a5bb8;--loc-bg:#e8effc}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#141412;--panel:#1d1d1a;--ink:#ecebe6;--muted:#a3a29c;--line:#34332f;--good:#6fd39a;--good-bg:#173323;--bad:#ff8a80;--bad-bg:#3a1a17;--warn:#f2c46b;--warn-bg:#352a12;--loc:#8fb3ff;--loc-bg:#18243d}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:1400px;margin:0 auto;padding:28px 16px 60px}
h1{font-size:24px;margin:0 0 6px}.q{font-size:17px;margin:14px 0 6px;padding:14px 16px;background:var(--panel);border:1px solid var(--line);border-radius:10px}
.meta{color:var(--muted);font-size:13px}
.private{display:inline-block;margin:10px 0 0;padding:3px 9px;border-radius:99px;background:var(--warn-bg);color:var(--warn);font-size:12px;font-weight:600}
.tablewrap{overflow-x:auto;margin:22px 0;border:1px solid var(--line);border-radius:10px;background:var(--panel)}
table{border-collapse:collapse;width:100%;min-width:720px}th,td{padding:10px 12px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}
th{font-size:13px;color:var(--muted);font-weight:600}td.label{width:34%}td.label small{display:block;color:var(--muted);font-size:12px}
tr:last-child td{border-bottom:0}
.s-good{color:var(--good);background:var(--good-bg);font-weight:600}.s-bad{color:var(--bad);background:var(--bad-bg);font-weight:600}.s-warn{color:var(--warn);background:var(--warn-bg);font-weight:600}.s-pending{color:var(--muted);font-style:italic}
.cols{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}@media (max-width:980px){.cols{grid-template-columns:1fr}}
.col{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:16px;min-width:0}
.col h2{font-size:17px;margin:0}.col .sub{color:var(--muted);font-size:13px;margin:2px 0 12px}
.col h4{font-size:14px;margin:16px 0 6px}.col p{margin:0 0 8px;overflow-wrap:anywhere}
mark{border-radius:3px;padding:0 2px;color:inherit}.m-ok{background:var(--good-bg);box-shadow:inset 0 -2px var(--good)}.m-bad{background:var(--bad-bg);box-shadow:inset 0 -2px var(--bad)}.m-warn{background:var(--warn-bg);box-shadow:inset 0 -2px var(--warn)}.m-loc{background:var(--loc-bg);color:var(--loc)}
.legend{display:flex;flex-wrap:wrap;gap:12px;font-size:13px;color:var(--muted);margin:0 0 14px}
.pending{color:var(--muted);border:1px dashed var(--line);border-radius:8px;padding:14px}
code{font-size:12.5px;background:var(--bg);padding:1px 5px;border-radius:4px}
footer{margin-top:26px;color:var(--muted);font-size:13px}footer li{margin-bottom:4px}
</style></head><body><main>
<h1>Same question, three answers</h1>
<div class="meta">Commonwealth v. Lindsay Clancy · Trial Day 3 · Officers Hall and Josephine · ${segments.length} transcript turns · sha256 ${sourceSha256.slice(0, 12)}…</div>
<span class="private">Contains trial testimony. Keep private.</span>
<div class="q">${escapeHtml(QUESTION)}</div>
<div class="tablewrap"><table><thead><tr><th>Check (same grader for every answer)</th>${approaches.map((item) => `<th>${escapeHtml(item.title)}</th>`).join("")}</tr></thead><tbody>
${rows.map((row) => `<tr><td class="label">${escapeHtml(row[0])}<small>${escapeHtml(row[1])}</small></td>${approaches.map((item) => cell(item, row)).join("")}</tr>`).join("\n")}
</tbody></table></div>
<div class="legend"><span><mark class="m-ok">verified</mark> matches the transcript</span><span><mark class="m-bad">problem</mark> not in testimony, or premise as fact</span><span><mark class="m-warn">attributed premise</mark></span><span><mark class="m-loc">00:00:00</mark> resolving locator</span></div>
<div class="cols">
${approaches.map((item) => `<section class="col"><h2>${escapeHtml(item.title)}</h2><div class="sub">${escapeHtml(item.subtitle)}</div>${item.answer && audits.get(item.key) ? highlight(item.answer, audits.get(item.key)!) : `<div class="pending">Awaiting answer. Paste the reply to <code>out/prompts/${item.key === "plain" ? "1-plain-chat" : "2-legal-skill"}.md</code> into <code>demo/compare/${item.answerFile}</code> and rerun <code>pnpm demo:compare</code>.</div>`}</section>`).join("\n")}
</div>
<footer><ul>
<li>Time and quotation checks are exact. The locator check only confirms a timestamp exists in the transcript, not that it supports the sentence. Conflict and attribution checks are phrase heuristics.</li>
<li>The grader encodes Icarus's record rules: no unstated clock times, counsel's premises are not testimony, conflicts are kept. It measures fidelity to the record, not readability.</li>
<li>LLM answers vary between runs. Try each prompt more than once.</li>
</ul></footer>
</main></body></html>`;
await writeFile(path.join(OUT, "compare.html"), html, "utf8");

process.stdout.write(`${md.slice(0, 8 + rows.length).join("\n")}\n\nWrote ${path.relative(process.cwd(), OUT)}/{report.md, compare.html, prompts/}\n`);
