type LLMResponse = {
  usage?: unknown;
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
};

class LLMRequestError extends Error {
  constructor(message: string, readonly retryable: boolean) { super(message); }
}

type LLMOptions = {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
};

type AnthropicResponse = {
  content?: Array<{ type?: string; text?: unknown }>;
  usage?: { input_tokens?: unknown; output_tokens?: unknown };
};

export async function generateWithLLMMetrics(
  prompt: string,
  options: LLMOptions = {}
): Promise<{ content: string; usage: unknown }> {
  const provider = process.env.LLM_PROVIDER ?? "openai-compatible";
  if (provider !== "openai-compatible" && provider !== "anthropic") {
    throw new Error("LLM_PROVIDER must be openai-compatible or anthropic.");
  }

  const anthropic = provider === "anthropic";
  const apiUrl = anthropic ? "https://api.anthropic.com/v1/messages" : process.env.LLM_API_URL;
  const apiKey = anthropic ? process.env.ANTHROPIC_API_KEY?.trim() : process.env.LLM_API_KEY;
  const model = options.model ?? process.env.LLM_MODEL;
  if (!apiUrl) throw new Error("LLM_API_URL is not configured.");
  if (anthropic && !apiKey) throw new Error("ANTHROPIC_API_KEY is not configured.");
  if (!model) throw new Error("LLM_MODEL is not configured.");

  const signal = AbortSignal.timeout(options.timeoutMs ?? Number(process.env.LLM_TIMEOUT_MS ?? 120000));
  let response: Response;
  try {
    response = await fetch(apiUrl, {
      method: "POST",
      signal,
      ...(anthropic ? { redirect: "error" as const } : {}),
      headers: {
        "Content-Type": "application/json",
        ...(anthropic
          ? { "x-api-key": apiKey!, "anthropic-version": "2023-06-01" }
          : apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "user", content: prompt }],
        temperature: options.temperature ?? 0.2,
        max_tokens: options.maxTokens ?? 300,
      }),
    });
  } catch (error) {
    if (signal.aborted || error instanceof TypeError) {
      throw new LLMRequestError("LLM transport failed.", true);
    }
    throw error;
  }

  if (!response.ok) {
    throw new LLMRequestError(
      `LLM request failed: ${response.status}`,
      response.status === 408 || response.status === 429 || response.status >= 500
    );
  }

  let content: unknown;
  let usage: unknown;
  if (anthropic) {
    let data: AnthropicResponse | null;
    try {
      data = await response.json() as AnthropicResponse | null;
    } catch {
      throw new LLMRequestError("LLM returned an invalid response.", true);
    }
    content = Array.isArray(data?.content)
      ? data.content
          .filter(block => block?.type === "text" && typeof block.text === "string")
          .map(block => block.text)
          .join("\n")
      : undefined;
    usage = {
      prompt_tokens: data?.usage?.input_tokens,
      completion_tokens: data?.usage?.output_tokens,
    };
  } else {
    const data = await response.json() as LLMResponse;
    content = data.choices?.[0]?.message?.content;
    usage = data.usage;
  }

  if (typeof content !== "string" || !content.trim()) {
    throw new LLMRequestError("LLM returned an empty response.", true);
  }

  return { content, usage };
}

export async function generateWithLLM(prompt: string, options: LLMOptions = {}): Promise<string> {
  // Explicit model selection must remain isolated for evaluation.
  const primary = options.model ?? process.env.LLM_MODEL;
  const fallback = options.model === undefined ? process.env.LLM_FALLBACK_MODEL?.trim() : undefined;
  try {
    return (await generateWithLLMMetrics(prompt, options)).content;
  } catch (error) {
    if (!(error instanceof LLMRequestError) || !error.retryable || !fallback || fallback === primary) throw error;
    return (await generateWithLLMMetrics(prompt, { ...options, model: fallback })).content;
  }
}
