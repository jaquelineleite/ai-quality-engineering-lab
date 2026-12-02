type LLMResponse = {
  usage?: unknown;
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
};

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

  const response = await fetch(apiUrl, {
    method: "POST",

    signal: AbortSignal.timeout(timeoutMs),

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

  if (!response.ok) {
    const errorBody =
      await response.text();

    throw new Error(
      `LLM request failed: ${response.status} ${errorBody}`
    );
  }

  const data =
    (await response.json()) as LLMResponse;

  const content =
    data.choices?.[0]?.message?.content;

  if (!content) {
    throw new Error(
      "LLM returned an empty response."
    );
  }

  return { content, usage: data.usage };
}

export async function generateWithLLM(prompt: string, options: LLMOptions = {}): Promise<string> {
  return (await generateWithLLMMetrics(prompt, options)).content;
}
