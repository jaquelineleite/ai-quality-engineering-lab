import { evaluateCase, summarize, type GoldenCase } from "./evaluation-engine.js";
import { buildFailureAnalysisPrompt } from "../../src/ai/prompts/failure-analysis.prompt.js";

export async function benchmark(models: string[], dataset: GoldenCase[], generate: (model: string, prompt: string) => Promise<string>) {
  if (!dataset.length || new Set(models).size < 2 || models.some(model => !model.trim())) {
    throw new Error("Provide a non-empty dataset and at least two distinct models.");
  }
  const results = [];
  for (const model of [...new Set(models)]) {
    let passed = 0;
    let errors = 0;
    const cases = [];
    for (const testCase of dataset) {
      try {
        const result = evaluateCase(testCase, await generate(model, buildFailureAnalysisPrompt(testCase.input.failureDetails)));
        passed += result.passed;
        cases.push({ id: result.id, checks: result.checks, score: result.score });
      } catch {
        errors++;
        cases.push({ id: testCase.id, status: "ERROR", score: 0 });
      }
    }
    results.push({ model, ...summarize(passed, dataset.length, errors), cases });
  }
  return results;
}
