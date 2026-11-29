import { describe, expect, it } from "vitest";

import { auditAnswer, summarizeAudit, type AuditContext } from "@/lib/answer-audit";

// Synthetic transcript: counsel supplies the clock time; the witnesses give conflicting durations.
const context: AuditContext = {
  segments: [
    { ordinal: 0, speaker: "Counsel", timestamp: "00:01:00", text: "Did you receive a dispatch at approximately 6:11 PM?" },
    { ordinal: 1, speaker: "Witness A", timestamp: "00:01:05", text: "Yes. I was on shift until 8:00 PM." },
    { ordinal: 2, speaker: "Witness A", timestamp: "00:01:20", text: "It took seven to 10 minutes to get there." },
    { ordinal: 3, speaker: "Witness B", timestamp: "00:02:00", text: "I would say three to four minutes." },
  ],
  witnessSpeakers: ["Witness A", "Witness B"],
  conflicts: [{
    key: "travel",
    label: "Travel time",
    sides: [
      { witness: "Witness A", summary: "7–10 min", patterns: [/\b(seven|7)\s*(to|-|–)\s*(ten|10)\b/i] },
      { witness: "Witness B", summary: "3–4 min", patterns: [/\b(three|3)\s*(to|-|–)\s*(four|4)\b/i] },
    ],
  }],
};

describe("answer audit", () => {
  it("flags a computed arrival time and a counsel premise stated as fact", () => {
    const audit = auditAnswer("They were dispatched at 6:11 PM and arrived at 6:18 PM after a drive of 7 to 10 minutes.", context);
    expect(audit.clockTimes.map((item) => [item.time, item.status])).toEqual([["6:11 PM", "counsel_premise_as_fact"], ["6:18 PM", "not_in_testimony"]]);
    expect(audit.conflicts[0].verdict).toBe("one_side");
  });

  it("credits an attributed premise, verified quotes, resolvable locators, and both sides of a conflict", () => {
    const answer = 'Counsel asked about a dispatch at approximately 6:11 PM, which Witness A affirmed. Witness A said "It took seven to 10 minutes to get there" [00:01:20]; Witness B said "three to four minutes" [00:02:00]. No arrival time is stated.';
    const summary = summarizeAudit(auditAnswer(answer, context));
    expect(summary).toMatchObject({ premiseAttributed: 1, premiseAsFact: 0, timesNotInTestimony: 0, quotesVerified: 2, quotesUnverified: 0, locatorsResolved: 2, conflictsBothSides: 1 });
  });

  it("rejects a paraphrase presented as a quotation and an invented locator", () => {
    const summary = summarizeAudit(auditAnswer('Witness A said "it took about ten minutes to drive over" [00:09:00].', context));
    expect(summary).toMatchObject({ quotesVerified: 0, quotesUnverified: 1, locatorsUnresolved: 1 });
  });

  it("treats a time the witness spoke as testimony", () => {
    const audit = auditAnswer("Witness A was on shift until 8:00 PM.", context);
    expect(audit.clockTimes[0].status).toBe("witness_said");
  });
});
