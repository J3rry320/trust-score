import { describe, it, expect } from 'vitest';
import {
  getLandingPageTemplate,
  generateSettingsPageHtml,
  generateReportHtml,
} from '../../src/reportTemplate.js';
import { TrustScoreResult } from '../../src/core/types.js';

describe('reportTemplate', () => {
  it('getLandingPageTemplate returns non-empty HTML string', () => {
    const html = getLandingPageTemplate();
    expect(typeof html).toBe('string');
    expect(html).toContain('<!DOCTYPE html>');
  });

  it('generateSettingsPageHtml substitutes config values into settings template', () => {
    const html = generateSettingsPageHtml({
      aiProvider: 'openai',
      apiKey: 'test-openai-key',
      model: 'gpt-4o',
      baseUrl: 'https://custom.openai.api',
    });

    expect(html).toContain('test-openai-key');
    expect(html).toContain('gpt-4o');
    expect(html).toContain('https://custom.openai.api');
  });

  it('generateReportHtml populates score, confidence, warnings, and buckets into report template', () => {
    const mockResult: TrustScoreResult = {
      score: 85,
      confidence: 'high',
      buckets: {
        domainTrust: { score: 90, weight: 20, details: ['Valid SSL'], dataAvailable: true },
        contentQuality: { score: 80, weight: 20, details: ['Good text'], dataAvailable: true },
        structuralTrust: { score: 90, weight: 20, details: ['Legal pages'], dataAvailable: true },
        imageIntelligence: { score: 100, weight: 15, details: ['Found original EXIF metadata (+15 points)'], dataAvailable: true },
        reviewAuthenticity: { score: 80, weight: 15, details: ['Reviews OK'], dataAvailable: true },
        schemaAuthenticity: { score: 80, weight: 10, details: ['Schema OK'], dataAvailable: true },
      },
      warnings: ['Test warning message'],
      aiRefinement: {
        adjustedScore: 88,
        summary: 'AI analysis verified content.',
        keyStrengths: ['Good quality'],
        keyRisks: ['Minor risk'],
        rationale: 'Positive tone boost.',
      },
    };

    const reportHtml = generateReportHtml(mockResult, 'https://example.com');

    expect(reportHtml).toContain('https://example.com');
    expect(reportHtml).toContain('85');
    expect(reportHtml).toContain('Test warning message');
    expect(reportHtml).toContain('Executive AI Qualitative Audit');
    expect(reportHtml).toContain('Domain & Infrastructure Trust');
    expect(reportHtml).toContain('Image Intelligence & Media Trust');
  });
});
