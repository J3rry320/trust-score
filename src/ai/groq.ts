import { AIProviderOptions, AIRefinement, TrustScoreResult } from '../core/types.js';
import { AIProviderAdapter, buildSystemPrompt, clampAdjustment } from './providerAdapter.js';

export const groqAdapter: AIProviderAdapter = {
  async refineScore(
    options: AIProviderOptions,
    currentResult: TrustScoreResult,
    pageTextSnippet: string
  ): Promise<AIRefinement> {
    const { Groq } = await import('groq-sdk');
    const client = new Groq({ apiKey: options.apiKey });

    const systemPrompt = buildSystemPrompt(currentResult);

    const response = await client.chat.completions.create({
      model: options.model || 'llama3-8b-8192',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Page Text Snippet:\n\n${pageTextSnippet}` },
      ],
      response_format: { type: 'json_object' },
    });

    try {
      const content = response.choices[0]?.message?.content || '{}';
      const parsed = JSON.parse(content);
      return {
        adjustedScore: currentResult.score + clampAdjustment(parsed.adjustment),
        rationale: parsed.rationale || 'No rationale provided by AI.',
      };
    } catch {
      return {
        adjustedScore: currentResult.score,
        rationale: 'Failed to parse AI response.',
      };
    }
  },
};
