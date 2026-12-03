import { test } from "node:test";
import assert from "node:assert/strict";
import { generateWithLLM, generateWithLLMMetrics } from "../../src/ai/llm-client.js";

test("fallback policy with isolated mocked transport", async (t) => {
  const keys = ["LLM_API_URL", "LLM_API_KEY", "LLM_MODEL", "LLM_FALLBACK_MODEL"];
  const saved = keys.map(key => process.env[key]);
  const originalFetch = globalThis.fetch;
  process.env.LLM_API_URL = "https://example.invalid/v1/chat/completions";
  delete process.env.LLM_API_KEY;
  process.env.LLM_MODEL = "primary";
  process.env.LLM_FALLBACK_MODEL = "secondary";
  const calls: string[] = [];
  const ok = () => Response.json({ choices: [{ message: { content: "answer" } }] });
  function mock(responses: Array<Response | Error>) {
    calls.length = 0;
    globalThis.fetch = async (_url, init) => {
      calls.push(JSON.parse(String(init?.body)).model);
      const next = responses.shift();
      if (next instanceof Error) throw next;
      assert.ok(next, "Unexpected request");
      return next;
    };
  }
  try {
    await t.test("primary success", async () => {
      mock([ok()]);
      assert.equal(await generateWithLLM("synthetic"), "answer");
      assert.deepEqual(calls, ["primary"]);
    });
    for (const status of [408, 429, 503]) {
      await t.test("fallback on HTTP " + status, async () => {
        mock([new Response("synthetic", { status }), ok()]);
        assert.equal(await generateWithLLM("synthetic"), "answer");
        assert.deepEqual(calls, ["primary", "secondary"]);
      });
    }
    await t.test("transport failure", async () => {
      mock([new TypeError("network"), ok()]);
      assert.equal(await generateWithLLM("synthetic"), "answer");
      assert.deepEqual(calls, ["primary", "secondary"]);
    });
    await t.test("empty response", async () => {
      mock([Response.json({ choices: [] }), ok()]);
      assert.equal(await generateWithLLM("synthetic"), "answer");
      assert.deepEqual(calls, ["primary", "secondary"]);
    });
    await t.test("authentication failure is not retried", async () => {
      mock([new Response("secret-marker", { status: 401 })]);
      await assert.rejects(generateWithLLM("synthetic"), /^Error: LLM request failed: 401$/);
      assert.deepEqual(calls, ["primary"]);
    });
    await t.test("both models fail without a third attempt", async () => {
      mock([new Response(null, { status: 503 }), new Response(null, { status: 503 })]);
      await assert.rejects(generateWithLLM("synthetic"));
      assert.deepEqual(calls, ["primary", "secondary"]);
    });
    await t.test("explicit model and metrics remain isolated", async () => {
      mock([new Response(null, { status: 503 })]);
      await assert.rejects(generateWithLLM("synthetic", { model: "explicit" }));
      assert.deepEqual(calls, ["explicit"]);
      mock([new Response(null, { status: 503 })]);
      await assert.rejects(generateWithLLMMetrics("synthetic"));
      assert.deepEqual(calls, ["primary"]);
    });
    await t.test("disabled or identical fallback", async () => {
      for (const value of ["", "primary"]) {
        process.env.LLM_FALLBACK_MODEL = value;
        mock([new Response(null, { status: 503 })]);
        await assert.rejects(generateWithLLM("synthetic"));
        assert.deepEqual(calls, ["primary"]);
      }
    });
  } finally {
    globalThis.fetch = originalFetch;
    keys.forEach((key, index) => {
      const value = saved[index];
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    });
  }
});
