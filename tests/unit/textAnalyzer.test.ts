import { describe, it, expect } from 'vitest';
import * as cheerio from 'cheerio';
import { analyzeText } from '../../src/analyzers/text.js';
import { FetchResult } from '../../src/core/types.js';

function createMockFetchResult(text: string, url = 'https://example.com'): FetchResult {
  const html = `<html><body><div>${text}</div></body></html>`;
  return {
    url,
    html,
    $: cheerio.load(html),
    text,
    headers: new Headers(),
    status: 200,
  };
}

describe('analyzeText', () => {
  it('returns dataAvailable: false when text is too short (< 100 chars)', () => {
    const text = 'Short page text.';
    const result = analyzeText(createMockFetchResult(text));
    expect(result.dataAvailable).toBe(false);
    expect(result.score).toBe(0);
    expect(result.details[0]).toContain('too little text');
  });

  it('scores 100 for high-quality standard body text', () => {
    const text = `
      Our company provides software solutions for small and medium enterprises. We focus on modern architecture,
      cloud infrastructure, and high reliability. Our team has built enterprise software for over ten years, helping
      organizations streamline their day-to-day operations seamlessly. Contact our sales department to request a demo
      or learn more about our customization options and developer APIs.
    `;
    const result = analyzeText(createMockFetchResult(text));
    expect(result.dataAvailable).toBe(true);
    expect(result.score).toBe(100);
    expect(result.details).toContain('No manipulative urgency language detected.');
  });

  it('detects scam and phishing trigger phrases', () => {
    const text = `
      Welcome to our financial network! We guarantee high returns for all investors. If you want to double your money
      in just 24 hours, send bitcoin to our secure wallet now. This risk-free investment offers guaranteed profit with
      zero downside. Claim your reward immediately before time runs out!
    `;
    const result = analyzeText(createMockFetchResult(text));
    expect(result.dataAvailable).toBe(true);
    expect(result.score).toBeLessThan(80);
    expect(result.details.some((d) => d.includes('High-risk scam/phishing trigger language detected'))).toBe(true);
  });

  it('detects keyword stuffing through n-gram phrase repetition', () => {
    const text = `
      Looking for cheap loans online? We offer cheap loans online for everyone. Get cheap loans online fast. Our cheap loans online
      have low rates. Apply for cheap loans online today. Cheap loans online are the best solution for quick cash.
      Cheap loans online fast easy simple process.
    `;
    const result = analyzeText(createMockFetchResult(text));
    expect(result.dataAvailable).toBe(true);
    expect(result.score).toBeLessThan(100);
    expect(result.details.some((d) => d.includes('High phrase repetition detected'))).toBe(true);
  });

  it('detects ALL CAPS shouting density and excessive dramatic punctuation', () => {
    const text = `
      ACT NOW AND GET 100% FREE REWARDS!!! THIS IS THE BEST EXCLUSIVE SECRET OPPORTUNITY OF THE YEAR$$$
      HURRY BEFORE ALL SLOTS ARE FILLED UP FOREVER??? DO NOT MISS OUT ON THIS MAGICAL CHANCE TO CLAIM YOUR MONEY NOW!!!
      THIS AMAZING OFFER IS VALID FOR TODAY ONLY SO ACT NOW NOW NOW!!!
    `;
    const result = analyzeText(createMockFetchResult(text));
    expect(result.dataAvailable).toBe(true);
    expect(result.score).toBeLessThan(70);
    expect(result.details.some((d) => d.includes('Excessive uppercase/shouting text density'))).toBe(true);
    expect(result.details.some((d) => d.includes('Excessive dramatic punctuation detected'))).toBe(true);
  });

  it('detects low vocabulary diversity (repetitive bot text)', () => {
    const repeated = 'buy product quality item order store ';
    const text = repeated.repeat(40);
    const result = analyzeText(createMockFetchResult(text));
    expect(result.dataAvailable).toBe(true);
    expect(result.details.some((d) => d.includes('Low vocabulary diversity'))).toBe(true);
  });

  it('handles moderate urgency and superlatives within acceptable limits', () => {
    const text = `
      Our company provides superior service with fastest deployment options.
      You can contact our support team today for immediate assistance.
      We strive to deliver the best results for our corporate clients across the globe.
      ${'Standard corporate descriptive text with balanced sentences. '.repeat(10)}
    `;
    const result = analyzeText(createMockFetchResult(text));
    expect(result.dataAvailable).toBe(true);
    expect(result.details.some((d) => d.includes('acceptable limits'))).toBe(true);
  });

  it('detects unusually high adjective-to-noun ratio', () => {
    const text = `
      The magnificent, spectacular, luxurious, incredible, marvelous, extraordinary, phenomenal, exclusive,
      unbelievable, sensational, staggering, impressive, remarkable, outstanding, astonishing item is rare.
      ${'the ultimate wonderful fantastic brilliant glorious product is awesome '.repeat(5)}
    `;
    const result = analyzeText(createMockFetchResult(text));
    expect(result.dataAvailable).toBe(true);
    expect(result.details.some((d) => d.includes('high ratio of adjectives to nouns'))).toBe(true);
  });

  it('detects high superlative density', () => {
    const text = `
      This is the greatest, best, finest, most amazing, incredible, superlative, supreme, grandest, most magnificent service.
      We offer the greatest features, finest quality, best performance, supreme value, and most incredible support!
    `;
    const result = analyzeText(createMockFetchResult(text));
    expect(result.details.some((d) => d.includes('High density of superlatives'))).toBe(true);
  });

  it('detects minor and major sentence duplication / boilerplate', () => {
    const dup1 = 'This is an exact duplicate boilerplate sentence that appears multiple times.';
    const dup2 = 'Another repeated paragraph phrase that represents low quality duplicated content.';

    // Minor duplication
    const textMinor = `${dup1} ${dup1} ${dup2} ${dup2} Unique sentence one. Unique sentence two.`;
    const resultMinor = analyzeText(createMockFetchResult(textMinor));
    expect(resultMinor.details.some((d) => d.includes('Minor sentence duplication'))).toBe(true);

    // Major duplication (> 5 distinct duplicate sentence pairs)
    const s1 = 'First unique sentence repeated twice for testing duplicate text.';
    const s2 = 'Second unique sentence repeated twice for testing duplicate text.';
    const s3 = 'Third unique sentence repeated twice for testing duplicate text.';
    const s4 = 'Fourth unique sentence repeated twice for testing duplicate text.';
    const s5 = 'Fifth unique sentence repeated twice for testing duplicate text.';
    const s6 = 'Sixth unique sentence repeated twice for testing duplicate text.';
    const textMajor = `${s1} ${s1} ${s2} ${s2} ${s3} ${s3} ${s4} ${s4} ${s5} ${s5} ${s6} ${s6}`;

    const resultMajor = analyzeText(createMockFetchResult(textMajor));
    expect(resultMajor.details.some((d) => d.includes('High amount of duplicate sentences'))).toBe(true);
  });

  it('handles low readability grade on long texts', () => {
    const simpleSentence = 'See Spot run. Spot runs fast. Go Spot go. I see a dog. The dog is big. Spot is good. ';
    const longSimpleText = simpleSentence.repeat(40);
    const result = analyzeText(createMockFetchResult(longSimpleText));
    expect(result.details.some((d) => d.includes('Readability level is extremely low'))).toBe(true);
  });
});
