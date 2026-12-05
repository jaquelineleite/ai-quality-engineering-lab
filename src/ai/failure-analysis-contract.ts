import * as z from "zod/v4";
import { createHash } from "node:crypto";

const field = z.string().trim().min(1).max(2000);
const schema = z.strictObject({
  rootCause: field,
  category: z.enum(["TEST_AUTOMATION", "APPLICATION_BUG", "ENVIRONMENT", "TEST_DATA", "API_DEPENDENCY", "UNKNOWN"]),
  evidence: field,
  action: field,
  confidence: z.enum(["LOW", "MEDIUM", "HIGH"]),
});

export function parseFailureAnalysis(raw: string) {
  if (raw.length > 12000) throw new Error("Invalid analysis");
  const lines = raw.trim().split(/\r?\n/);
  const labels = ["ROOT_CAUSE", "CATEGORY", "EVIDENCE", "ACTION", "CONFIDENCE"];
  if (lines.length !== labels.length) throw new Error("Invalid analysis");
  const values = lines.map((line, i) => {
    const prefix = labels[i] + ": ";
    if (!line.startsWith(prefix)) throw new Error("Invalid analysis");
    return line.slice(prefix.length);
  });
  return schema.parse({ rootCause: values[0], category: values[1], evidence: values[2],
    action: values[3], confidence: values[4] });
}

export function reviewDigest(input: unknown, analysis: unknown): string {
  return createHash("sha256").update(JSON.stringify([input, analysis])).digest("hex");
}
