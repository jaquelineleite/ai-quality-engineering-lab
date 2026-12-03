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


import { aggregateMetrics, estimateCost, readUsage } from "../core/metrics.js";

test("calcula tokens e custo estimado sem inventar dados ausentes", () => {
  const usage = readUsage({ prompt_tokens: 1000, completion_tokens: 500 });
  assert.deepEqual(usage, { input: 1000, output: 500 });
  assert.equal(estimateCost(usage, { inputPerMillion: 2, outputPerMillion: 4 }), .004);
  assert.equal(estimateCost(usage), null);
  assert.equal(readUsage({ prompt_tokens: -1, completion_tokens: 0 }), null);
  assert.equal(readUsage(undefined), null);
  assert.throws(() => estimateCost(usage, { inputPerMillion: -1, outputPerMillion: 0 }));
});

test("agrega latência e informa cobertura parcial de métricas", () => {
  const result = aggregateMetrics([{ latencyMs: 10, usage: { input: 5, output: 2 }, costUsd: 0 }, { latencyMs: 30, usage: null, costUsd: null }]);
  assert.equal(result.averageLatencyMs, 20);
  assert.equal(result.p95LatencyMs, 30);
  assert.equal(result.usageCoverage, 1);
  assert.equal(result.costCoverage, 1);
  assert.equal(result.estimatedCostUsd, 0);
  assert.equal(aggregateMetrics([]).estimatedCostUsd, null);
});

test("registra métricas do benchmark sem alterar a pontuação", async () => {
  const results = await benchmark(["a", "b"], [sample], async () => ({ content: response, usage: { prompt_tokens: 10, completion_tokens: 5 } }), { a: { inputPerMillion: 2, outputPerMillion: 4 } });
  assert.equal(results[0].score, 100);
  assert.equal(results[0].metrics.inputTokens, 10);
  assert.equal(results[0].metrics.estimatedCostUsd, .00004);
  assert.equal(results[1].metrics.estimatedCostUsd, null);
  assert.ok(results[0].metrics.averageLatencyMs! >= 0);
});
