export type GoldenCase = {
  id: string;
  input: { failureDetails: string };
  expected: { category: string; mustContainEvidence: string[]; allowedConfidence: string[] };
};

function extractField(response: string, field: string): string {
  const line = response.split("\n").find(item => item.trim().startsWith(field + ":"));
  return line ? line.slice(line.indexOf(":") + 1).trim() : "";
}

export function evaluateCase(testCase: GoldenCase, response: string) {
  const category = extractField(response, "CATEGORY");
  const evidence = extractField(response, "EVIDENCE");
  const confidence = extractField(response, "CONFIDENCE");
  const checks = {
    category: category === testCase.expected.category,
    evidence: testCase.expected.mustContainEvidence.every(item => evidence.toLowerCase().includes(item.toLowerCase())),
    confidence: testCase.expected.allowedConfidence.includes(confidence),
  };
  const passed = Object.values(checks).filter(Boolean).length;
  return { id: testCase.id, checks, passed, score: Number((passed / 3 * 100).toFixed(2)), actual: { category, evidence, confidence } };
}

export function summarize(passed: number, totalCases: number, errors = 0) {
  const score = totalCases ? Number((passed / (totalCases * 3) * 100).toFixed(2)) : 0;
  return { totalCases, score, errors, qualityGate: totalCases > 0 && errors === 0 && score >= 80 ? "PASSED" : "FAILED" };
}
