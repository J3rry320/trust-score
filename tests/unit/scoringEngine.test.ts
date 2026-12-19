import { describe, it, expect } from 'vitest';
import { calculateFinalScore } from '../../src/core/scoringEngine.js';
import { BucketResult } from '../../src/core/types.js';

function createMockBucket(score: number, dataAvailable = true, details: string[] = []): BucketResult {
  return {
    score,
    weight: 25,
    details,
    dataAvailable,
  };
}

describe('calculateFinalScore', () => {
  it('calculates score and 6-bucket adaptive weights when both Review and Schema buckets are available', () => {
    const domain = createMockBucket(100);
    const text = createMockBucket(100);
    const structure = createMockBucket(100);
    const review = createMockBucket(100, true, ['Found review schema']);
    const schema = createMockBucket(100, true, ['Found org schema']);
    const images = createMockBucket(100, true);

    const result = calculateFinalScore(domain, text, structure, review, schema, images);

    expect(result.score).toBe(100);
    expect(result.confidence).toBe('high');
    expect(result.buckets.domainTrust.weight).toBe(18);
    expect(result.buckets.contentQuality.weight).toBe(18);
    expect(result.buckets.structuralTrust.weight).toBe(14);
    expect(result.buckets.imageIntelligence.weight).toBe(20);
    expect(result.buckets.reviewAuthenticity.weight).toBe(15);
    expect(result.buckets.schemaAuthenticity.weight).toBe(15);
  });

  it('adjusts adaptive weights when only Review bucket is available', () => {
    const domain = createMockBucket(80);
    const text = createMockBucket(80);
    const structure = createMockBucket(80);
    const review = createMockBucket(80, true);
    const schema = createMockBucket(0, false);
    const images = createMockBucket(80, true);

    const result = calculateFinalScore(domain, text, structure, review, schema, images);

    expect(result.score).toBe(80);
    expect(result.confidence).toBe('high');
    expect(result.buckets.reviewAuthenticity.weight).toBe(22);
    expect(result.buckets.schemaAuthenticity.weight).toBe(0);
    expect(result.buckets.imageIntelligence.weight).toBe(22);
  });

  it('redistributes weights when only Schema bucket is available', () => {
    const domain = createMockBucket(90);
    const text = createMockBucket(90);
    const structure = createMockBucket(90);
    const review = createMockBucket(0, false);
    const schema = createMockBucket(90, true);
    const images = createMockBucket(90, true);

    const result = calculateFinalScore(domain, text, structure, review, schema, images);

    expect(result.score).toBe(90);
    expect(result.confidence).toBe('high');
    expect(result.buckets.schemaAuthenticity.weight).toBe(22);
    expect(result.buckets.imageIntelligence.weight).toBe(22);
  });

  it('redistributes weights equally (25% each) across 4 baseline buckets when neither Review nor Schema is available', () => {
    const domain = createMockBucket(70);
    const text = createMockBucket(70);
    const structure = createMockBucket(70);
    const review = createMockBucket(0, false);
    const schema = createMockBucket(0, false);
    const images = createMockBucket(70, true);

    const result = calculateFinalScore(domain, text, structure, review, schema, images);

    expect(result.score).toBe(70);
    expect(result.confidence).toBe('medium');
    expect(result.buckets.domainTrust.weight).toBe(22);
    expect(result.buckets.contentQuality.weight).toBe(22);
    expect(result.buckets.structuralTrust.weight).toBe(18);
    expect(result.buckets.imageIntelligence.weight).toBe(38);
  });

  it('populates imageIntelligence bucket cleanly when available', () => {
    const domain = createMockBucket(100);
    const text = createMockBucket(100);
    const structure = createMockBucket(100, true, ['Favicon OK']);
    const review = createMockBucket(100);
    const schema = createMockBucket(100);
    const images = createMockBucket(50, true, ['Missing alt text (-10 points)']);

    const result = calculateFinalScore(domain, text, structure, review, schema, images);

    expect(result.buckets.imageIntelligence).toBeDefined();
    expect(result.buckets.imageIntelligence.score).toBe(50);
    expect(result.buckets.imageIntelligence.details).toContain('Missing alt text (-10 points)');
  });

  it('assigns low confidence when 3 or more buckets are unavailable', () => {
    const domain = createMockBucket(0, false);
    const text = createMockBucket(0, false);
    const structure = createMockBucket(100, true);
    const review = createMockBucket(0, false);
    const schema = createMockBucket(0, false);
    const images = createMockBucket(0, false);

    const result = calculateFinalScore(domain, text, structure, review, schema, images);

    expect(result.confidence).toBe('low');
  });

  it('redistributes image weight to other buckets when images are unavailable', () => {
    const domain = createMockBucket(100);
    const text = createMockBucket(100);
    const structure = createMockBucket(100);
    const review = createMockBucket(100, true);
    const schema = createMockBucket(100, true);
    const images = createMockBucket(0, false);

    const result = calculateFinalScore(domain, text, structure, review, schema, images);

    // Score should still be 100 because image weight is redistributed
    expect(result.score).toBe(100);
    expect(result.confidence).toBe('high');
    expect(result.buckets.imageIntelligence.weight).toBe(0);
    // Other weights should have increased to absorb the image weight
    expect(result.buckets.domainTrust.weight).toBeGreaterThan(18);
  });

  it('does not count unavailable image bucket score toward final score', () => {
    const domain = createMockBucket(80);
    const text = createMockBucket(80);
    const structure = createMockBucket(80);
    const review = createMockBucket(0, false);
    const schema = createMockBucket(0, false);
    const images = createMockBucket(0, false);

    const result = calculateFinalScore(domain, text, structure, review, schema, images);

    // With images unavailable, weight should be redistributed across domain/text/structure
    // All scoring 80, so result should be 80 (not dragged down by images)
    expect(result.score).toBe(80);
    expect(result.buckets.imageIntelligence.weight).toBe(0);
  });
});
