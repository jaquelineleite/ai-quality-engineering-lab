import * as z from "zod/v4";
import { evaluateQualityGate } from "../quality/quality-gate.js";
import { generateWithLLM } from "./llm-client.js";
import { buildFailureAnalysisPrompt } from "./prompts/failure-analysis.prompt.js";

import { parseFailureAnalysis, reviewDigest } from "./failure-analysis-contract.js";

import { redactSensitive } from "./redact-sensitive.js";

const count = z.number().int().min(0).max(1_000_000);
export const agentInput = z.strictObject({
  metrics: z.strictObject({ total: count, passed: count, failed: count, skipped: count, flaky: count }),
  failureDetails: z.string().min(10).max(4000).optional(),
}).refine(({ metrics: m }) => m.total === m.passed + m.failed + m.skipped + m.flaky);

const decision = z.strictObject({
  tool: z.enum(["analyze_test_failure", "finish"]),
});

export async function runQualityAgent(input: unknown, generate = generateWithLLM) {
  const { metrics, failureDetails } = agentInput.parse(input);
  const gate = evaluateQualityGate(metrics);
  const trace = ["evaluate_quality_gate"];
  const base = { gate, trace, releaseAuthorized: false };
  if (gate.status !== "FAILED" || !failureDetails) {
    return { ...base, status: gate.status === "PASSED" ? "completed" : "review_required", analysis: null };
  }
  try {
    const choice = decision.parse(JSON.parse(await generate(
      "Choose exactly one JSON object with tool: analyze_test_failure or finish. " +
      "The quality gate failed and synthetic failure evidence is available. " +
      "Do not output arguments or additional fields.",
      { temperature: 0, maxTokens: 60 }
    )));
    if (choice.tool === "finish") return { ...base, status: "review_required", analysis: null };
    trace.push(choice.tool);
    const analysis = parseFailureAnalysis(redactSensitive(await generate(buildFailureAnalysisPrompt(redactSensitive(failureDetails)))));
    return { ...base, status: "review_required", analysis, reviewDigest: reviewDigest({ metrics, failureDetails: redactSensitive(failureDetails) }, analysis) };
  } catch {
    return { ...base, status: "review_required", analysis: null, error: "agent_step_failed" };
  }
}
