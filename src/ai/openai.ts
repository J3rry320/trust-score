import { AIProviderAdapter, buildSystemPrompt, parseAIRefinementResponse } from './providerAdapter.js';
import { AIRefinement, AIProviderOptions, TrustScoreResult } from '../core/types.js';

export const openaiAdapter: AIProviderAdapter = {
  async refineScore(options: AIProviderOptions, currentResult: TrustScoreResult, pageTextSnippet: string): Promise<AIRefinement> {
    const { OpenAI } = await import('openai');
    const client = new OpenAI({ apiKey: options.apiKey, baseURL: options.baseUrl });

    const systemPrompt = buildSystemPrompt(currentResult);
    
    try {
      const response = await client.chat.completions.create({
        model: options.model || 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Page Text Snippet:\n\n${pageTextSnippet}` }
        ],
        response_format: { type: 'json_object' }
      });

      const content = response.choices[0]?.message?.content || '{}';
      return parseAIRefinementResponse(content, currentResult.score);
    } catch (error: any) {
      throw new Error(`OpenAI API call failed: ${error.message}`, { cause: error });
    }
  }
};
