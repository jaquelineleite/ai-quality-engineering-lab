import { test } from "node:test";
import assert from "node:assert/strict";
import { runQualityAgent } from "../../src/ai/quality-agent.js";

const failed = { metrics: { total: 2, passed: 1, failed: 1, skipped: 0, flaky: 0 },
  failureDetails: "Synthetic expected status mismatch" };

test("passing gate does not invoke model", async () => {
  const result = await runQualityAgent({ metrics: { total: 1, passed: 1, failed: 0, skipped: 0, flaky: 0 } },
    async () => { throw new Error("unexpected"); });
  assert.equal(result.status, "completed");
  assert.equal(result.releaseAuthorized, false);
});

test("allowed decision calls analysis once", async () => {
  const replies = ['{"tool":"analyze_test_failure"}', "ROOT_CAUSE: mismatch\nCATEGORY: UNKNOWN\nEVIDENCE: synthetic mismatch\nACTION: inspect contract\nCONFIDENCE: LOW"];
  const result = await runQualityAgent(failed, async () => replies.shift()!);
  assert.deepEqual(result.trace, ["evaluate_quality_gate", "analyze_test_failure"]);
  assert.equal(result.analysis?.category, "UNKNOWN");
  assert.equal(result.status, "review_required");
  assert.equal(replies.length, 0);
});

for (const reply of ['{"tool":"run_api_tests"}', '{"tool":"finish","args":{}}', 'invalid']) {
  test("rejects invalid decision: " + reply, async () => {
    let calls = 0;
    const result = await runQualityAgent(failed, async () => { calls++; return reply; });
    assert.equal(calls, 1);
    assert.equal(result.status, "review_required");
    assert.equal(result.analysis, null);
  });
}

test("finish does not invoke analysis", async () => {
  const result = await runQualityAgent(failed, async () => '{"tool":"finish"}');
  assert.deepEqual(result.trace, ["evaluate_quality_gate"]);
  assert.equal(result.status, "review_required");
});

test("rejects inconsistent metrics", async () => {
  await assert.rejects(runQualityAgent({ metrics: { ...failed.metrics, total: 3 } }));
});
