import { describe, it, expect } from 'vitest';
import { parseAIRefinementResponse } from '../../src/ai/providerAdapter.js';

describe('parseAIRefinementResponse', () => {
  it('should parse a complete structured LLM JSON response', () => {
    const rawJson = `
      \`\`\`json
      {
        "adjustment": -5,
        "summary": "The website presents legitimate documentation but includes aggressive upsells.",
        "keyStrengths": [
          "Transparent business disclosure",
          "Valid legal terms link"
        ],
        "keyRisks": [
          "Aggressive countdown timers in purchase flow"
        ],
        "sentimentAnalysis": {
          "tone": "commercial",
          "promotionalPush": "aggressive"
        },
        "rationale": "5 point deduction for aggressive upsell pressure."
      }
      \`\`\`
    `;

    const result = parseAIRefinementResponse(rawJson, 80);

    expect(result.adjustedScore).toBe(75);
    expect(result.summary).toContain('legitimate documentation');
    expect(result.keyStrengths).toHaveLength(2);
    expect(result.keyRisks).toHaveLength(1);
    expect(result.sentimentAnalysis?.tone).toBe('commercial');
    expect(result.sentimentAnalysis?.promotionalPush).toBe('aggressive');
    expect(result.rationale).toBe('5 point deduction for aggressive upsell pressure.');
  });

  it('should handle malformed JSON gracefully with fallbacks', () => {
    const rawJson = 'Invalid JSON content';
    const result = parseAIRefinementResponse(rawJson, 80);

    expect(result.adjustedScore).toBe(80);
    expect(result.summary).toBe('AI analysis completed.');
    expect(result.keyStrengths.length).toBeGreaterThan(0);
    expect(result.keyRisks.length).toBeGreaterThan(0);
  });
});
