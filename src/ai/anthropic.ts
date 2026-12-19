import { AIProviderAdapter, buildSystemPrompt, parseAIRefinementResponse } from './providerAdapter.js';
import { AIRefinement, AIProviderOptions, TrustScoreResult } from '../core/types.js';

export const anthropicAdapter: AIProviderAdapter = {
  async refineScore(options: AIProviderOptions, currentResult: TrustScoreResult, pageTextSnippet: string): Promise<AIRefinement> {
    const { Anthropic } = await import('@anthropic-ai/sdk');
    const client = new Anthropic({ apiKey: options.apiKey });

    const systemPrompt = buildSystemPrompt(currentResult);
    
    try {
      const response = await client.messages.create({
        model: options.model || 'claude-3-7-sonnet-latest',
        system: systemPrompt,
        messages: [
          { role: 'user', content: `Page Text Snippet:\n\n${pageTextSnippet}\n\nRespond ONLY with a JSON object.` }
        ],
        max_tokens: 1024,
      });

      const textBlock = response.content.find(block => block.type === 'text');
      const content = textBlock && textBlock.type === 'text' ? textBlock.text : '{}';
      
      return parseAIRefinementResponse(content, currentResult.score);
    } catch (error: any) {
      throw new Error(`Anthropic API call failed: ${error.message}`, { cause: error });
    }
  }
};
