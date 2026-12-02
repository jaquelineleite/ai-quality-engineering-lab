export type TokenUsage = { input: number; output: number };
export type Price = { inputPerMillion: number; outputPerMillion: number };
export type Observation = { latencyMs: number; usage: TokenUsage | null; costUsd: number | null };

export function readUsage(value: unknown): TokenUsage | null {
  if (!value || typeof value !== "object") return null;
  const usage = value as Record<string, unknown>;
  const valid = (n: unknown): n is number => typeof n === "number" && Number.isSafeInteger(n) && n >= 0;
  return valid(usage.prompt_tokens) && valid(usage.completion_tokens)
    ? { input: usage.prompt_tokens, output: usage.completion_tokens } : null;
}

export function estimateCost(usage: TokenUsage | null, price?: Price): number | null {
  if (!usage || !price) return null;
  if (![price.inputPerMillion, price.outputPerMillion].every(n => Number.isFinite(n) && n >= 0)) throw new Error("Invalid token pricing.");
  return (usage.input * price.inputPerMillion + usage.output * price.outputPerMillion) / 1_000_000;
}

export function aggregateMetrics(cases: Observation[]) {
  const sorted = cases.map(c => c.latencyMs).sort((a,b) => a-b);
  const measured = cases.filter(c => c.usage !== null);
  const priced = cases.filter(c => c.costUsd !== null);
  return {
    requests: cases.length,
    averageLatencyMs: sorted.length ? sorted.reduce((a,b) => a+b,0)/sorted.length : null,
    p95LatencyMs: sorted.length ? sorted[Math.ceil(sorted.length * .95)-1] : null,
    usageCoverage: measured.length,
    inputTokens: measured.length ? measured.reduce((a,c) => a+c.usage!.input,0) : null,
    outputTokens: measured.length ? measured.reduce((a,c) => a+c.usage!.output,0) : null,
    costCoverage: priced.length,
    estimatedCostUsd: priced.length ? priced.reduce((a,c) => a+c.costUsd!,0) : null,
  };
}
