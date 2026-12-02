import "dotenv/config";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { generateWithLLM } from "../src/ai/llm-client.js";
import { buildFailureAnalysisPrompt } from "../src/ai/prompts/failure-analysis.prompt.js";
import { evaluateCase, summarize, type GoldenCase } from "./core/evaluation-engine.js";

async function main() {
  const dataset = JSON.parse(await readFile("evaluation/golden-dataset/failure-analysis.json", "utf-8")) as GoldenCase[];
  let passed = 0;
  for (const testCase of dataset) {
    const result = evaluateCase(testCase, await generateWithLLM(buildFailureAnalysisPrompt(testCase.input.failureDetails), { temperature: 0, maxTokens: 300 }));
    passed += result.passed;
    console.log(JSON.stringify(result, null, 2));
  }
  const summary = summarize(passed, dataset.length);
  const finalResult = { evaluation: "failure-analysis", totalCases: summary.totalCases, score: summary.score + "%", qualityGate: summary.qualityGate, generatedAt: new Date().toISOString() };
  console.log(JSON.stringify(finalResult, null, 2));
  await mkdir("evaluation/results", { recursive: true });
  await writeFile("evaluation/results/failure-analysis.json", JSON.stringify(finalResult, null, 2));
  if (summary.qualityGate === "FAILED") process.exitCode = 1;
}
main().catch(() => { console.error("Evaluation failed."); process.exitCode = 1; });
