/**
 * Reads an OpenAI-compatible Server-Sent Events (SSE) stream into a single string.
 */
export async function readChatStream(body: ReadableStream<Uint8Array>): Promise<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  // Could use a specialised class instance for the state here.
  // All it will need to do is wrap a specialised reducer.
  let buffer = '';
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;

      const payload = trimmed.slice(5).trim();
      if (payload === '[DONE]') return fullText;

      const chunk = JSON.parse(payload) as {
        choices?: Array<{ delta?: { content?: string } }>;
      };
      const delta = chunk.choices?.[0]?.delta?.content;
      if (delta) fullText += delta;
    }
  }

  return fullText;
}
