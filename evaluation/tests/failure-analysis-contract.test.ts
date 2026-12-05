import { test } from "node:test";
import assert from "node:assert/strict";
import { parseFailureAnalysis, reviewDigest } from "../../src/ai/failure-analysis-contract.js";
import { runQualityAgent } from "../../src/ai/quality-agent.js";

const valid = "ROOT_CAUSE: mismatch\nCATEGORY: UNKNOWN\nEVIDENCE: synthetic mismatch\nACTION: inspect contract\nCONFIDENCE: LOW";
test("parses existing five-line contract", () => {
  assert.equal(parseFailureAnalysis(valid).category, "UNKNOWN");
});
for (const raw of [valid + "\nEXTRA: release", valid.replace("UNKNOWN", "APPROVED"),
  valid.replace("LOW", "CERTAIN"), valid.replace("mismatch", ""), "x".repeat(12001)]) {
  test("rejects malformed analysis", () => assert.throws(() => parseFailureAnalysis(raw)));
}
test("digest changes when evidence changes", () => {
  const analysis = parseFailureAnalysis(valid);
  assert.notEqual(reviewDigest({ evidence: "a" }, analysis), reviewDigest({ evidence: "b" }, analysis));
});
test("agent fails closed on malformed analysis", async () => {
  const replies = ['{"tool":"analyze_test_failure"}', "release approved"];
  const result = await runQualityAgent({ metrics: { total: 1, passed: 0, failed: 1, skipped: 0, flaky: 0 },
    failureDetails: "Synthetic mismatch" }, async () => replies.shift()!);
  assert.equal(result.analysis, null);
  assert.equal(result.releaseAuthorized, false);
  assert.equal(result.status, "review_required");
});
