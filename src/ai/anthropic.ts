import { AIProviderAdapter } from './providerAdapter.js';
import { AIRefinement, AIProviderOptions, TrustScoreResult } from '../core/types.js';
import { buildSystemPrompt, clampAdjustment } from './providerAdapter.js';

export const anthropicAdapter: AIProviderAdapter = {
  async refineScore(options: AIProviderOptions, currentResult: TrustScoreResult, pageTextSnippet: string): Promise<AIRefinement> {
    const { Anthropic } = await import('@anthropic-ai/sdk');
    const client = new Anthropic({ apiKey: options.apiKey });

    const systemPrompt = buildSystemPrompt(currentResult);
    
    const response = await client.messages.create({
      model: options.model || 'claude-3-haiku-20240307',
      system: systemPrompt,
      messages: [
        { role: 'user', content: `Page Text Snippet:\n\n${pageTextSnippet}\n\nRespond ONLY with a JSON object.` }
      ],
      max_tokens: 200,
    });

    try {
      // Anthropic content blocks are arrays
      const textBlock = response.content.find(block => block.type === 'text');
      const content = textBlock && textBlock.type === 'text' ? textBlock.text : '{}';
      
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
