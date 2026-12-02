import { test } from "node:test";
import assert from "node:assert/strict";
import { benchmark } from "../core/benchmark.js";
import { evaluateCase, summarize, type GoldenCase } from "../core/evaluation-engine.js";

const sample: GoldenCase = { id: "sample", input: { failureDetails: "HTTP 401 missing token" }, expected: { category: "TEST_AUTOMATION", mustContainEvidence: ["401", "token"], allowedConfidence: ["HIGH"] } };
const response = "CATEGORY: TEST_AUTOMATION\nEVIDENCE: HTTP 401 missing TOKEN\nCONFIDENCE: HIGH";

test("scores the existing three criteria", () => {
  assert.equal(evaluateCase(sample, response).score, 100);
  assert.equal(evaluateCase(sample, "").score, 0);
  assert.equal(summarize(12, 5).qualityGate, "PASSED");
  assert.equal(summarize(11, 5).qualityGate, "FAILED");
});

test("uses identical prompts and isolates model errors without leaking error bodies", async () => {
  const prompts: string[] = [];
  const results = await benchmark(["first", "second"], [sample], async (model, prompt) => {
    prompts.push(prompt);
    if (model === "first") throw new Error("sensitive-token");
    return response;
  });
  assert.equal(prompts[0], prompts[1]);
  assert.equal(results[0].qualityGate, "FAILED");
  assert.equal(results[0].errors, 1);
  assert.equal(results[1].score, 100);
  assert.equal(results[1].qualityGate, "PASSED");
  assert.ok(!JSON.stringify(results).includes("sensitive-token"));
});

test("rejects empty dataset and duplicate-only models", async () => {
  await assert.rejects(benchmark(["a", "b"], [], async () => response));
  await assert.rejects(benchmark(["a", "a"], [sample], async () => response));
});
