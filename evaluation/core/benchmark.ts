import { performance } from "node:perf_hooks";
import { aggregateMetrics, estimateCost, readUsage, type Price, type Observation } from "./metrics.js";
import { evaluateCase, summarize, type GoldenCase } from "./evaluation-engine.js";
import { buildFailureAnalysisPrompt } from "../../src/ai/prompts/failure-analysis.prompt.js";

export async function benchmark(models: string[], dataset: GoldenCase[], generate: (model: string, prompt: string) => Promise<string | { content: string; usage: unknown }>, prices: Record<string, Price> = {}) {
  if (!dataset.length || new Set(models).size < 2 || models.some(model => !model.trim())) {
    throw new Error("Provide a non-empty dataset and at least two distinct models.");
  }
  const results = [];
  for (const model of [...new Set(models)]) {
    let passed = 0;
    let errors = 0;
    const cases = [];
    const observations: Observation[] = [];
    for (const testCase of dataset) {
      const start = performance.now();
      try {
        const response = await generate(model, buildFailureAnalysisPrompt(testCase.input.failureDetails));
        const latencyMs = performance.now() - start;
        const usage = typeof response === "string" ? null : readUsage(response.usage);
        const costUsd = estimateCost(usage, Object.hasOwn(prices, model) ? prices[model] : undefined);
        const observation = { latencyMs, usage, costUsd };
        const result = evaluateCase(testCase, typeof response === "string" ? response : response.content);
        observations.push(observation);
        passed += result.passed;
        cases.push({ id: result.id, checks: result.checks, score: result.score, ...observation });
      } catch {
        errors++;
        const observation = { latencyMs: performance.now() - start, usage: null, costUsd: null };
        observations.push(observation);
        cases.push({ id: testCase.id, status: "ERROR", score: 0, ...observation });
      }
    }
    results.push({ model, ...summarize(passed, dataset.length, errors), metrics: aggregateMetrics(observations), cases });
  }
  return results;
}
