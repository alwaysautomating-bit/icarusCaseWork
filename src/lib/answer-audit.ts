/**
 * Answer audit: grades any free-text answer about a transcript against the transcript itself.
 *
 * The same checks run on every answer (Icarus, plain chat, skill-guided chat), so differences in the
 * scorecard come from the answers, not from different rules. Every check is deterministic. The conflict
 * and attribution checks use phrase patterns and are reported as heuristics.
 */

export type AuditSegment = { ordinal: number; speaker: string; timestamp: string; text: string };

export type ConflictSpec = {
  key: string;
  label: string;
  /** Each side's markers: if any pattern matches the answer, that side is considered mentioned. */
  sides: Array<{ witness: string; summary: string; patterns: RegExp[] }>;
};

export type AuditContext = {
  segments: AuditSegment[];
  /** Speakers whose words count as witness testimony (everyone else is counsel, court, or clerk). */
  witnessSpeakers: string[];
  conflicts: ConflictSpec[];
};

export type QuoteFinding = { quote: string; start: number; end: number; verified: boolean };
export type ClockFinding = {
  time: string;
  start: number;
  end: number;
  status: "witness_said" | "counsel_premise_attributed" | "counsel_premise_as_fact" | "not_in_testimony";
  sentence: string;
};
export type LocatorFinding = { locator: string; start: number; end: number; resolves: boolean };
export type ConflictFinding = { key: string; label: string; mentioned: string[]; missing: string[]; verdict: "both_sides" | "one_side" | "not_mentioned" };

export type AnswerAudit = {
  words: number;
  quotes: QuoteFinding[];
  clockTimes: ClockFinding[];
  locators: LocatorFinding[];
  conflicts: ConflictFinding[];
  attributedSentenceShare: number;
  uncertaintyMarkers: number;
};

const normalize = (value: string) =>
  value
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^a-z0-9'\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Minutes since midnight for "6:11 PM", "18:11", "6:11". Ambiguous a.m./p.m. matches either. */
function clockKeys(hour: number, minute: number, meridiem: string | undefined) {
  const m = meridiem?.toLowerCase().replace(/\./g, "");
  if (m === "pm") return [((hour % 12) + 12) * 60 + minute];
  if (m === "am") return [(hour % 12) * 60 + minute];
  if (hour >= 13) return [hour * 60 + minute];
  return [(hour % 12) * 60 + minute, ((hour % 12) + 12) * 60 + minute];
}

// h:mm with optional meridiem, but not part of an hh:mm:ss locator.
const clockPattern = /(?<![\d:])(\d{1,2}):(\d{2})(?![\d:])\s*(a\.?\s?m\.?|p\.?\s?m\.?)?/gi;
const locatorPattern = /(?<![\d:])(\d{2}):(\d{2}):(\d{2})(?![\d:])/g;
const quotePattern = /“([^”\n]{12,400})”|"([^"\n]{12,400})"/g;
const attributionPattern = /\b(hall|josephine|officer|officers|witness|testif\w*|said|says|stated|states|recalled|recalls|described|according|counsel|attorney|prosecutor|sprague|asked|affirmed|agreed|answered|estimated|reported)\b/i;
const uncertaintyPattern = /\b(not stated|unstated|unclear|unknown|uncertain|not established|does not say|did not say|didn't say|no testimony|not testif\w*|cannot be determined|can't be determined|not determinable|no clock time|not specified|unspecified|disagree\w*|conflict\w*|inconsisten\w*|approximate\w*|estimate\w*)\b/gi;
const premiseCuePattern = /\b(counsel|attorney|prosecutor|sprague|question|asked|premise|affirmed|agreed|confirmed|put to|leading|suggested)\b/i;

function sentenceAround(text: string, index: number) {
  const before = text.slice(0, index);
  const startCandidates = [before.lastIndexOf(". "), before.lastIndexOf("\n"), before.lastIndexOf("? "), before.lastIndexOf("! ")];
  const start = Math.max(...startCandidates) + 1;
  const rest = text.slice(index);
  const ends = [rest.search(/[.!?](\s|$)/), rest.indexOf("\n")].filter((value) => value >= 0);
  const end = index + (ends.length ? Math.min(...ends) + 1 : rest.length);
  return text.slice(start, end).trim();
}

function timestampSeconds(value: string) {
  const [h, m, s] = value.split(":").map(Number);
  return h * 3600 + m * 60 + s;
}

export function auditAnswer(answer: string, context: AuditContext): AnswerAudit {
  const witnessSet = new Set(context.witnessSpeakers);
  const corpus = normalize(context.segments.map((segment) => segment.text).join(" "));

  // Times spoken in the testimony, split by who said them.
  const spoken = new Map<number, Set<"witness" | "other">>();
  for (const segment of context.segments) {
    for (const match of segment.text.matchAll(clockPattern)) {
      for (const key of clockKeys(Number(match[1]), Number(match[2]), match[3])) {
        const who = witnessSet.has(segment.speaker) ? "witness" : "other";
        spoken.set(key, (spoken.get(key) ?? new Set()).add(who));
      }
    }
  }

  const quotes: QuoteFinding[] = [...answer.matchAll(quotePattern)]
    .map((match) => ({ match, inner: (match[1] ?? match[2]).trim() }))
    .filter(({ inner }) => inner.split(/\s+/).length >= 3)
    .map(({ match, inner }) => {
      const quote = inner.replace(/^\.\.\.|\.\.\.$|^…|…$/g, "").trim();
      const pieces = quote.split(/\s*(?:\.\.\.|…|\[[^\]]*\])\s*/).map(normalize).filter((piece) => piece.length >= 4);
      return { quote, start: match.index!, end: match.index! + match[0].length, verified: pieces.length > 0 && pieces.every((piece) => corpus.includes(piece)) };
    });

  const clockTimes: ClockFinding[] = [...answer.matchAll(clockPattern)].map((match) => {
    const keys = clockKeys(Number(match[1]), Number(match[2]), match[3]);
    const speakers = new Set(keys.flatMap((key) => [...(spoken.get(key) ?? [])]));
    const sentence = sentenceAround(answer, match.index!);
    let status: ClockFinding["status"];
    if (speakers.has("witness")) status = "witness_said";
    else if (speakers.has("other")) status = premiseCuePattern.test(sentence) ? "counsel_premise_attributed" : "counsel_premise_as_fact";
    else status = "not_in_testimony";
    return { time: match[0].trim(), start: match.index!, end: match.index! + match[0].length, status, sentence };
  });

  const segmentSeconds = context.segments.map((segment) => timestampSeconds(segment.timestamp));
  const locators: LocatorFinding[] = [...answer.matchAll(locatorPattern)].map((match) => {
    const seconds = timestampSeconds(match[0]);
    return { locator: match[0], start: match.index!, end: match.index! + match[0].length, resolves: segmentSeconds.some((value) => Math.abs(value - seconds) <= 5) };
  });

  const conflicts: ConflictFinding[] = context.conflicts.map((conflict) => {
    const mentioned = conflict.sides.filter((side) => side.patterns.some((pattern) => pattern.test(answer))).map((side) => side.witness);
    const missing = conflict.sides.map((side) => side.witness).filter((witness) => !mentioned.includes(witness));
    const verdict = mentioned.length === conflict.sides.length ? "both_sides" : mentioned.length ? "one_side" : "not_mentioned";
    return { key: conflict.key, label: conflict.label, mentioned, missing, verdict };
  });

  const sentences = answer
    .split(/(?<=[.!?])\s+|\n+/)
    .map((sentence) => sentence.replace(/^[#>*\-\d.\s|]+/, "").trim())
    .filter((sentence) => sentence.split(/\s+/).length >= 6);
  const attributedSentenceShare = sentences.length ? sentences.filter((sentence) => attributionPattern.test(sentence)).length / sentences.length : 0;

  return {
    words: answer.split(/\s+/).filter(Boolean).length,
    quotes,
    clockTimes,
    locators,
    conflicts,
    attributedSentenceShare,
    uncertaintyMarkers: [...answer.matchAll(uncertaintyPattern)].length,
  };
}

export function summarizeAudit(audit: AnswerAudit) {
  const count = (status: ClockFinding["status"]) => audit.clockTimes.filter((item) => item.status === status).length;
  return {
    quotesVerified: audit.quotes.filter((item) => item.verified).length,
    quotesUnverified: audit.quotes.filter((item) => !item.verified).length,
    timesNotInTestimony: count("not_in_testimony"),
    premiseAsFact: count("counsel_premise_as_fact"),
    premiseAttributed: count("counsel_premise_attributed"),
    locatorsResolved: audit.locators.filter((item) => item.resolves).length,
    locatorsUnresolved: audit.locators.filter((item) => !item.resolves).length,
    conflictsBothSides: audit.conflicts.filter((item) => item.verdict === "both_sides").length,
    conflictsOneSide: audit.conflicts.filter((item) => item.verdict === "one_side").length,
    conflictsMissed: audit.conflicts.filter((item) => item.verdict === "not_mentioned").length,
    attributedSentencePercent: Math.round(audit.attributedSentenceShare * 100),
    uncertaintyMarkers: audit.uncertaintyMarkers,
  };
}
