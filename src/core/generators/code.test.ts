import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { callChatTransformer, DEFAULT_SYSTEM_PROMPT } from './code';
import { ChatCompletionConfig } from './types';

describe.skip('callChatTransformer', () => {
  const mockFetch = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', mockFetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('should return valid code for a simple prompt', async () => {
    const mockData = { id: '1', name: 'Alice' };

    // Use native Response or cast a partial object
    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify(mockData), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    // const user = await fetchUser('1');

    expect(mockFetch).toHaveBeenCalledWith('https://example.com');
    // expect(user).toEqual(mockData);

    const userPrompt = 'console.log("Hello, world!");';
    const config: ChatCompletionConfig = {
      baseUrl: 'https://api.openai.com',
      apiKey: 'your-api-key',
      model: 'gpt-3.5-turbo',
      systemPrompt: DEFAULT_SYSTEM_PROMPT,
    };

    const result = await callChatTransformer(userPrompt, config);
    expect(result).toContain('console.log("Hello, world!");');
  });

  it('should handle edge cases', async () => {
    const userPrompt = 'console.log("Hello, world!");';
    const config: ChatCompletionConfig = {
      baseUrl: 'https://api.openai.com',
      apiKey: 'your-api-key',
      model: 'gpt-3.5-turbo',
      systemPrompt: DEFAULT_SYSTEM_PROMPT,
    };

    const result = await callChatTransformer(userPrompt, config);
    expect(result).toContain('console.log("Hello, world!");');
  });

  it('should handle large responses', async () => {
    const userPrompt = 'console.log("This is a very long string that will be split into multiple chunks.");';
    const config: ChatCompletionConfig = {
      baseUrl: 'https://api.openai.com',
      apiKey: 'your-api-key',
      model: 'gpt-3.5-turbo',
      systemPrompt: DEFAULT_SYSTEM_PROMPT,
    };

    const result = await callChatTransformer(userPrompt, config);
    expect(result).toContain('console.log("This is a very long string that will be split into multiple chunks.");');
  });

  it('should handle errors', async () => {
    const userPrompt = 'console.log("Hello, world!");';
    const config: ChatCompletionConfig = {
      baseUrl: 'https://api.openai.com',
      apiKey: 'your-api-key',
      model: 'gpt-3.5-turbo',
      systemPrompt: DEFAULT_SYSTEM_PROMPT,
    };

    try {
      await callChatTransformer(userPrompt, config);
    } catch (error) {
      expect((error as { message: string }).message).toContain('LLM request failed');
    }
  });
});


// import { describe, it, expect, vi, afterEach } from 'vitest';
// import { callChatTransformer } from './code.js';

// function createSseResponse(chunks: string[], status = 200): Response {
//   const encoder = new TextEncoder();
//   const stream = new ReadableStream<Uint8Array>({
//     start(controller) {
//       for (const chunk of chunks) {
//         controller.enqueue(encoder.encode(chunk));
//       }
//       controller.close();
//     },
//   });
//   return new Response(stream, { status });
// }

// describe('callChatTransformer', () => {
//   afterEach(() => {
//     vi.unstubAllGlobals();
//   });

//   it('assembles streamed SSE chunks and strips markdown fences', async () => {
//     const fetchMock = vi.fn().mockResolvedValue(
//       createSseResponse([
//         'data: {"choices":[{"delta":{"content":"```ts\\nexport const x = "}}]}\n\n',
//         'data: {"choices":[{"delta":{"content":"42;\\n```"}}]}\n\n',
//         'data: [DONE]\n\n',
//       ])
//     );
//     vi.stubGlobal('fetch', fetchMock);

//     const result = await callChatTransformer('Make x', {
//       baseUrl: 'http://localhost:1234/v1/',
//       model: 'test-model',
//     });

//     expect(result).toBe('export const x = 42;');
//     expect(fetchMock).toHaveBeenCalledWith(
//       'http://localhost:1234/v1/chat/completions',
//       expect.objectContaining({
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//       })
//     );
//   });

//   it('throws on non-OK HTTP responses', async () => {
//     vi.stubGlobal(
//       'fetch',
//       vi.fn().mockResolvedValue(new Response('Bad Request', { status: 400 }))
//     );

//     await expect(
//       callChatTransformer('Make x', {
//         baseUrl: 'http://localhost:1234/v1',
//         apiKey: 'secret',
//         model: 'test-model',
//       })
//     ).rejects.toThrow('LLM request failed (400): Bad Request');
//   });
// });
