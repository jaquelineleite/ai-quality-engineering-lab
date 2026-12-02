import { expect, test } from "@playwright/test";
import { evaluateQualityGate } from "../../src/quality/quality-gate.js";

test.describe("Quality Gate", () => {
  test("deve retornar PASSED quando todos os critérios forem atendidos", () => {
    const result = evaluateQualityGate({
      total: 2,
      passed: 2,
      failed: 0,
      skipped: 0,
      flaky: 0,
    });

    expect(result.status).toBe("PASSED");
    expect(result.passRate).toBe(100);
  });

  test("deve retornar FAILED quando houver falhas e a taxa estiver abaixo do mínimo", () => {
    const result = evaluateQualityGate({
      total: 2,
      passed: 1,
      failed: 1,
      skipped: 0,
      flaky: 0,
    });

    expect(result.status).toBe("FAILED");
    expect(result.passRate).toBe(50);
  });

  test("deve retornar FAILED quando testes flaky excederem o limite da política", () => {
    const result = evaluateQualityGate({
      total: 21,
      passed: 20,
      failed: 0,
      skipped: 0,
      flaky: 1,
    });

    expect(result.status).toBe("FAILED");
    expect(result.passRate).toBe(95.24);
    expect(result.reasons).toContain("Flaky tests (1) exceeded the allowed maximum (0).");
  });

  test("deve retornar ERROR quando nenhum teste for encontrado", () => {
    const result = evaluateQualityGate({
      total: 0,
      passed: 0,
      failed: 0,
      skipped: 0,
      flaky: 0,
    });

    expect(result.status).toBe("ERROR");
    expect(result.executedTests).toBe(0);
  });
  test("deve aprovar quando flaky estiver exatamente no limite configurado", () => {
    const result = evaluateQualityGate(
      { total: 20, passed: 19, failed: 0, skipped: 0, flaky: 1 },
      { minPassRate: 95, maxFailedTests: 0, maxFlakyTests: 1 }
    );
    expect(result.status).toBe("PASSED");
    expect(result.passRate).toBe(95);
    expect(result.executedTests).toBe(20);
  });

  test("deve reprovar quando flaky exceder o limite configurado mesmo com taxa suficiente", () => {
    const result = evaluateQualityGate(
      { total: 40, passed: 38, failed: 0, skipped: 0, flaky: 2 },
      { minPassRate: 95, maxFailedTests: 0, maxFlakyTests: 1 }
    );
    expect(result.status).toBe("FAILED");
    expect(result.passRate).toBe(95);
    expect(result.reasons).toContain("Flaky tests (2) exceeded the allowed maximum (1).");
  });

  test("deve excluir testes ignorados do denominador da taxa de aprovação", () => {
    const result = evaluateQualityGate({ total: 22, passed: 20, failed: 0, skipped: 1, flaky: 1 });
    expect(result.executedTests).toBe(21);
    expect(result.passRate).toBe(95.24);
    expect(result.status).toBe("FAILED");
  });
});
