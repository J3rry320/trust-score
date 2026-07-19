import { AIProviderAdapter, buildSystemPrompt, parseAIRefinementResponse } from './providerAdapter.js';
import { AIRefinement, AIProviderOptions, TrustScoreResult } from '../core/types.js';

export const ollamaAdapter: AIProviderAdapter = {
  async refineScore(options: AIProviderOptions, currentResult: TrustScoreResult, pageTextSnippet: string): Promise<AIRefinement> {
    const baseUrl = options.baseUrl || 'http://localhost:11434';
    const model = options.model || 'llama3.3';
    
    const systemPrompt = buildSystemPrompt(currentResult);
    
    const response = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Page Text Snippet:\n\n${pageTextSnippet}` }
        ],
        stream: false,
        format: 'json'
      })
    });

    if (!response.ok) {
       return {
        adjustedScore: currentResult.score,
        summary: 'Ollama HTTP request failed.',
        keyStrengths: [],
        keyRisks: ['Ollama endpoint unavailable.'],
        rationale: 'Ollama HTTP request failed.'
      };
    }

    try {
      const data = await response.json();
      const content = data.message?.content || '{}';
      return parseAIRefinementResponse(content, currentResult.score);
    } catch {
      return {
        adjustedScore: currentResult.score,
        summary: 'Failed to parse AI response from Ollama.',
        keyStrengths: [],
        keyRisks: ['Unparseable Ollama response.'],
        rationale: 'Failed to parse AI response from Ollama.'
      };
    }
  }
};
