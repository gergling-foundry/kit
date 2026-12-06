import { extractCodeBlock } from "../string";
import { readChatStream } from "./stream";
import { ChatCompletionConfig } from "./types";

export const DEFAULT_SYSTEM_PROMPT = [
  'You are a strict code transformer.',
  'Output ONLY valid code for the requested target file.',
  'Do not wrap output in markdown fences or add explanations.',
  'Coverage can be sacrificed for validity.'
].join(' ');

/**
 * Provider-agnostic, zero-dependency OpenAI-compatible chat completion caller.
 * Works with local Ollama, Gemini OpenAI-compat endpoint, Groq, and OpenRouter.
 */
export async function callChatTransformer(
  userPrompt: string,
  config: ChatCompletionConfig
): Promise<string> {
  const endpoint = `${config.baseUrl.replace(/\/$/, '')}/chat/completions`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {}),
    },
    body: JSON.stringify({
      model: config.model,
      temperature: config.temperature ?? 0.1,
      max_tokens: config.maxTokens ?? 1500,
      stream: true,
      messages: [
        { role: 'system', content: config.systemPrompt ?? DEFAULT_SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`LLM request failed (${response.status}): ${await response.text()}`);
  }

  if (!response.body) {
    throw new Error('LLM response body was empty.');
  }

  // TODO: This needs a transformer parameter, which could be zod-based, but in
  // our case, we need to take the unknown contents of the JSON response and
  // put it through a function with a predictable output.
  // const data = (await response.json()) as {
  //   choices?: Array<{ message?: { content?: string } }>;
  // };

  // const content = data.choices?.[0]?.message?.content;
  const content = await readChatStream(response.body);
  if (!content) {
    throw new Error('LLM returned an empty completion response.');
  }

  return extractCodeBlock(content);
}
