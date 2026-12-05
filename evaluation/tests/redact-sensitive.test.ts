import { test } from "node:test";
import assert from "node:assert/strict";
import { redactSensitive } from "../../src/ai/redact-sensitive.js";
import { runQualityAgent } from "../../src/ai/quality-agent.js";
for (const [input, secret] of [
  ["Bearer fake-token", "fake-token"], ['password="fake value"', "fake value"],
  ["api_key=fake-key", "fake-key"], ["qa@example.test", "qa@example.test"],
  ["123.456.789-00", "123.456.789-00"],
  ["-----BEGIN PRIVATE KEY-----\nfake-material\n-----END PRIVATE KEY-----", "fake-material"],
]) test("redacts synthetic sensitive value", () => assert.ok(!redactSensitive(input).includes(secret)));
test("preserves technical evidence", () => assert.equal(redactSensitive("HTTP 401 ECONNREFUSED"), "HTTP 401 ECONNREFUSED"));
test("agent masks input and output", async () => {
  let calls = 0;
  const result = await runQualityAgent({ metrics: { total: 1, passed: 0, failed: 1, skipped: 0, flaky: 0 },
    failureDetails: "password=fake-input" }, async (prompt) => {
    assert.ok(!prompt.includes("fake-input"));
    return ++calls === 1 ? '{"tool":"analyze_test_failure"}' :
      "ROOT_CAUSE: mismatch\nCATEGORY: UNKNOWN\nEVIDENCE: password=fake-output\nACTION: inspect\nCONFIDENCE: LOW";
  });
  assert.equal(result.analysis?.evidence, "password=[REDACTED]");
});
