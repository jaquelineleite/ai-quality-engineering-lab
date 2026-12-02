import "dotenv/config";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { generateWithLLMMetrics } from "../src/ai/llm-client.js";
import { benchmark } from "./core/benchmark.js";
import type { Price } from "./core/metrics.js";
import type { GoldenCase } from "./core/evaluation-engine.js";

async function main() {
  const models = (process.env.LLM_BENCHMARK_MODELS ?? "").split(",").map(item => item.trim()).filter(Boolean);
  const dataset = JSON.parse(await readFile("evaluation/golden-dataset/failure-analysis.json", "utf-8")) as GoldenCase[];
  const prices = JSON.parse(process.env.LLM_BENCHMARK_PRICES_JSON ?? "{}") as Record<string, Price>;
  if (!prices || typeof prices !== "object" || Array.isArray(prices) || Object.values(prices).some(p => !p || ![p.inputPerMillion, p.outputPerMillion].every(n => Number.isFinite(n) && n >= 0))) throw new Error("Invalid pricing configuration.");
  const results = await benchmark(models, dataset, (model, prompt) => generateWithLLMMetrics(prompt, { model, temperature: 0, maxTokens: 300 }), prices);
  const report = { evaluation: "failure-analysis-comparison", generatedAt: new Date().toISOString(), parameters: { temperature: 0, maxTokens: 300 }, pricingUsdPerMillion: prices, results };
  await mkdir("evaluation/results", { recursive: true });
  await writeFile("evaluation/results/llm-benchmark.json", JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  if (results.some(result => result.qualityGate !== "PASSED")) process.exitCode = 1;
}

main().catch(() => {
  console.error("Benchmark failed. Check model configuration and dataset.");
  process.exitCode = 1;
});
