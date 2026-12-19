import { describe, it, expect, vi, beforeEach } from 'vitest';
import { parseAIRefinementResponse, clampAdjustment, buildSystemPrompt } from '../../src/ai/providerAdapter.js';
import { openaiAdapter } from '../../src/ai/openai.js';
import { anthropicAdapter } from '../../src/ai/anthropic.js';
import { groqAdapter } from '../../src/ai/groq.js';
import { ollamaAdapter } from '../../src/ai/ollama.js';
import { TrustScoreResult } from '../../src/core/types.js';

vi.mock('openai', () => {
  return {
    OpenAI: class {
      chat = {
        completions: {
          create: vi.fn().mockResolvedValue({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    adjustment: 10,
                    summary: 'OpenAI refine OK',
                  }),
                },
              },
            ],
          }),
        },
      };
    },
  };
});

vi.mock('@anthropic-ai/sdk', () => {
  return {
    Anthropic: class {
      messages = {
        create: vi.fn().mockResolvedValue({
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                adjustment: -5,
                summary: 'Claude refine OK',
              }),
            },
          ],
        }),
      };
    },
  };
});

vi.mock('groq-sdk', () => {
  return {
    Groq: class {
      chat = {
        completions: {
          create: vi.fn().mockResolvedValue({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    adjustment: 7,
                    summary: 'Groq refine OK',
                  }),
                },
              },
            ],
          }),
        },
      };
    },
  };
});

const mockTrustResult: TrustScoreResult = {
  score: 80,
  confidence: 'high',
  buckets: {
    domainTrust: { score: 80, weight: 25, details: ['Valid SSL'], dataAvailable: true },
    contentQuality: { score: 80, weight: 25, details: ['Good text'], dataAvailable: true },
    structuralTrust: { score: 80, weight: 25, details: ['Legal pages'], dataAvailable: true },
    reviewAuthenticity: { score: 80, weight: 25, details: ['Reviews OK'], dataAvailable: true },
    schemaAuthenticity: { score: 0, weight: 0, details: [], dataAvailable: false },
    imageIntelligence: { score: 100, weight: 20, details: ['Images OK'], dataAvailable: true },
  },
  warnings: [],
};

describe('AI provider adapter helpers', () => {
  it('buildSystemPrompt returns prompt containing score and buckets', () => {
    const prompt = buildSystemPrompt(mockTrustResult);
    expect(prompt).toContain('Current Heuristic Score: 80/100');
    expect(prompt).toContain('domainTrust');
  });

  it('clampAdjustment bounds adjustment values between -15 and +15', () => {
    expect(clampAdjustment(10)).toBe(10);
    expect(clampAdjustment(25)).toBe(15);
    expect(clampAdjustment(-30)).toBe(-15);
    expect(clampAdjustment(NaN)).toBe(0);
  });

  it('parseAIRefinementResponse parses raw JSON with markdown block formatting', () => {
    const raw = `\`\`\`json
      {
        "adjustment": 5,
        "summary": "High quality content verified.",
        "keyStrengths": ["Clear info"],
        "keyRisks": ["Minor issue"],
        "sentimentAnalysis": { "tone": "authoritative", "promotionalPush": "low" },
        "rationale": "Slight score boost."
      }
    \`\`\``;

    const result = parseAIRefinementResponse(raw, 80);
    expect(result.adjustedScore).toBe(85);
    expect(result.summary).toBe('High quality content verified.');
    expect(result.sentimentAnalysis?.tone).toBe('authoritative');
  });

  it('parseAIRefinementResponse handles fallback on invalid JSON', () => {
    const result = parseAIRefinementResponse('invalid json string', 80);
    expect(result.adjustedScore).toBe(80);
    expect(result.summary).toBe('AI analysis completed.');
  });
});

describe('AI Provider Adapters', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('openaiAdapter calls OpenAI completions and returns refined score', async () => {
    const result = await openaiAdapter.refineScore({ type: 'openai', apiKey: 'test-key' }, mockTrustResult, 'snippet');
    expect(result.adjustedScore).toBe(90);
    expect(result.summary).toBe('OpenAI refine OK');
  });

  it('anthropicAdapter calls Anthropic messages and returns refined score', async () => {
    const result = await anthropicAdapter.refineScore({ type: 'anthropic', apiKey: 'test-key' }, mockTrustResult, 'snippet');
    expect(result.adjustedScore).toBe(75);
    expect(result.summary).toBe('Claude refine OK');
  });

  it('groqAdapter calls Groq completions and returns refined score', async () => {
    const result = await groqAdapter.refineScore({ type: 'groq', apiKey: 'groq-key' }, mockTrustResult, 'snippet');
    expect(result.adjustedScore).toBe(87);
    expect(result.summary).toBe('Groq refine OK');
  });

  it('ollamaAdapter handles successful and failed HTTP responses', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ message: { content: JSON.stringify({ adjustment: 2, summary: 'Ollama OK' }) } }),
    });

    const resultSuccess = await ollamaAdapter.refineScore({ type: 'ollama' }, mockTrustResult, 'snippet');
    expect(resultSuccess.adjustedScore).toBe(82);

    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
    });

    const resultFailed = await ollamaAdapter.refineScore({ type: 'ollama' }, mockTrustResult, 'snippet');
    expect(resultFailed.summary).toContain('Ollama HTTP request failed');
  });
});
