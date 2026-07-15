import { AIProviderAdapter } from './providerAdapter.js';
import { AIRefinement, AIProviderOptions, TrustScoreResult } from '../core/types.js';
import { buildSystemPrompt, clampAdjustment } from './providerAdapter.js';

export const openaiAdapter: AIProviderAdapter = {
  async refineScore(options: AIProviderOptions, currentResult: TrustScoreResult, pageTextSnippet: string): Promise<AIRefinement> {
    const { OpenAI } = await import('openai');
    const client = new OpenAI({ apiKey: options.apiKey, baseURL: options.baseUrl });

    const systemPrompt = buildSystemPrompt(currentResult);
    
    const response = await client.chat.completions.create({
      model: options.model || 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Page Text Snippet:\n\n${pageTextSnippet}` }
      ],
      response_format: { type: 'json_object' }
    });

    try {
      const content = response.choices[0].message.content || '{}';
      const parsed = JSON.parse(content);
      return {
        adjustedScore: currentResult.score + clampAdjustment(parsed.adjustment),
        rationale: parsed.rationale || 'No rationale provided by AI.'
      };
    } catch (e) {
      return {
        adjustedScore: currentResult.score,
        rationale: 'Failed to parse AI response.'
      };
    }
  }
};
