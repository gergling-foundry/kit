export interface ChatCompletionConfig {
  baseUrl: string;
  apiKey?: string;
  model: string;
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
}
