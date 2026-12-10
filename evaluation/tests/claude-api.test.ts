import { test } from "node:test";
import assert from "node:assert/strict";
import { setTimeout } from "node:timers/promises";
import { generateWithLLM, generateWithLLMMetrics } from "../../src/ai/llm-client.js";
import { estimateCost, readUsage } from "../core/metrics.js";

test("contrato do Claude com transporte simulado", async t => {
  const settings = {
    LLM_PROVIDER: "anthropic",
    ANTHROPIC_API_KEY: "chave-sintetica",
    LLM_API_URL: "https://example.invalid",
    LLM_API_KEY: "chave-de-outro-provedor",
    LLM_MODEL: "claude-primario",
    LLM_FALLBACK_MODEL: "claude-alternativo",
  };
  const originalEnv = new Map(Object.keys(settings).map(key => [key, process.env[key]]));
  Object.assign(process.env, settings);
  t.after(() => {
    for (const [key, value] of originalEnv) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  const calls: { url: string; init?: RequestInit }[] = [];
  const ok = () => Response.json({
    content: [{ type: "text", text: "primeiro" }, { type: "thinking" }, { type: "text", text: "segundo" }],
    usage: { input_tokens: 12, output_tokens: 8 },
  });
  let responses: Array<Response | (() => Promise<Response>)> = [];
  t.mock.method(globalThis, "fetch", async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    const next = responses.shift();
    assert.ok(next);
    return typeof next === "function" ? next() : next;
  });

  await t.test("usa o contrato Messages e alimenta as métricas existentes", async () => {
    responses = [ok()];
    const result = await generateWithLLMMetrics("dado sintético", { temperature: 0, maxTokens: 90 });
    assert.equal(result.content, "primeiro\nsegundo");
    assert.deepEqual(readUsage(result.usage), { input: 12, output: 8 });
    assert.equal(estimateCost(readUsage(result.usage), { inputPerMillion: 1, outputPerMillion: 2 }), 0.000028);
    const [{ url, init }] = calls.splice(0);
    assert.equal(url, "https://api.anthropic.com/v1/messages");
    assert.equal(init?.redirect, "error");
    assert.deepEqual(init?.headers, {
      "Content-Type": "application/json",
      "x-api-key": "chave-sintetica",
      "anthropic-version": "2023-06-01",
    });
    assert.deepEqual(JSON.parse(String(init?.body)), {
      model: "claude-primario",
      messages: [{ role: "user", content: "dado sintético" }],
      temperature: 0,
      max_tokens: 90,
    });
  });

  for (const status of [429, 529]) {
    await t.test(`tenta o modelo alternativo em HTTP ${status}`, async () => {
      responses = [new Response("corpo interno", { status }), ok()];
      assert.equal(await generateWithLLM("dado sintético"), "primeiro\nsegundo");
      assert.deepEqual(calls.splice(0).map(call => JSON.parse(String(call.init?.body)).model), [
        "claude-primario", "claude-alternativo",
      ]);
    });
  }

  await t.test("erro de autenticação descarta o corpo e encerra a chamada", async () => {
    responses = [new Response("marcador-confidencial", { status: 401 })];
    await assert.rejects(generateWithLLM("dado sintético"), /^Error: LLM request failed: 401$/);
    assert.equal(calls.splice(0).length, 1);
  });

  await t.test("aplica timeout mantendo o modelo explícito isolado", async () => {
    responses = [async () => {
      await setTimeout(15);
      calls[0].init?.signal?.throwIfAborted();
      return ok();
    }];
    await assert.rejects(generateWithLLM("dado sintético", { model: "claude-explicito", timeoutMs: 1 }),
      /^Error: LLM transport failed\.$/);
    assert.equal(calls.splice(0).length, 1);
  });

  await t.test("rejeita JSON malformado e resposta sem texto", async () => {
    responses = [new Response("marcador-confidencial"), Response.json({ content: [{ type: "tool_use" }] })];
    await assert.rejects(generateWithLLMMetrics("dado sintético"), /^Error: LLM returned an invalid response\.$/);
    await assert.rejects(generateWithLLMMetrics("dado sintético"), /^Error: LLM returned an empty response\.$/);
    assert.equal(calls.splice(0).length, 2);
  });

  await t.test("exige credencial Anthropic antes da chamada", async () => {
    delete process.env.ANTHROPIC_API_KEY;
    await assert.rejects(generateWithLLM("dado sintético"), /ANTHROPIC_API_KEY is not configured/);
    assert.equal(calls.length, 0);
  });
});
