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

export async function generateWithLLMMetrics(
  prompt: string,
  options: LLMOptions = {}
): Promise<{ content: string; usage: unknown }> {
  const apiUrl = process.env.LLM_API_URL;
  const apiKey = process.env.LLM_API_KEY;
  const model = options.model ?? process.env.LLM_MODEL;

  const temperature =
    options.temperature ?? 0.2;

  const maxTokens =
    options.maxTokens ?? 300;

  const timeoutMs =
    options.timeoutMs ?? Number(process.env.LLM_TIMEOUT_MS ?? 120000);

  if (!apiUrl) {
    throw new Error(
      "LLM_API_URL is not configured."
    );
  }

  if (!model) {
    throw new Error(
      "LLM_MODEL is not configured."
    );
  }

  const signal = AbortSignal.timeout(timeoutMs);
  let response: Response;
  try {
    response = await fetch(apiUrl, {
    method: "POST",

    signal,

    headers: {
      "Content-Type": "application/json",

      ...(apiKey
        ? {
            Authorization: `Bearer ${apiKey}`,
          }
        : {}),
    },

    body: JSON.stringify({
      model,

      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],

      temperature,
      max_tokens: maxTokens,
    }),
    });
  } catch (error) {
    if (signal.aborted || error instanceof TypeError) {
      throw new LLMRequestError("LLM transport failed.", true);
    }
    throw error;
  }

  if (!response.ok) {
    throw new LLMRequestError(`LLM request failed: ${response.status}`, response.status === 408 || response.status === 429 || response.status >= 500);
  }

  const data =
    (await response.json()) as LLMResponse;

  const content =
    data.choices?.[0]?.message?.content;

  if (typeof content !== "string" || !content.trim()) {
    throw new LLMRequestError("LLM returned an empty response.", true);
  }

  return { content, usage: data.usage };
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
