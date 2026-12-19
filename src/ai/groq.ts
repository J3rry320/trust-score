import { AIProviderOptions, AIRefinement, TrustScoreResult } from '../core/types.js';
import { AIProviderAdapter, buildSystemPrompt, parseAIRefinementResponse } from './providerAdapter.js';

export const groqAdapter: AIProviderAdapter = {
  async refineScore(
    options: AIProviderOptions,
    currentResult: TrustScoreResult,
    pageTextSnippet: string
  ): Promise<AIRefinement> {
    const { Groq } = await import('groq-sdk');
    const client = new Groq({ apiKey: options.apiKey });

    const systemPrompt = buildSystemPrompt(currentResult);

    try {
      const response = await client.chat.completions.create({
        model: options.model || 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Page Text Snippet:\n\n${pageTextSnippet}` },
        ],
        response_format: { type: 'json_object' },
      });

      const content = response.choices[0]?.message?.content || '{}';
      return parseAIRefinementResponse(content, currentResult.score);
    } catch (error: any) {
      throw new Error(`Groq API call failed: ${error.message}`, { cause: error });
    }
  },
};
