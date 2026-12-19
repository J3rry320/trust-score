import { describe, it, expect } from 'vitest';
import * as cheerio from 'cheerio';
import { analyzeStructure } from '../../src/analyzers/structure.js';
import { FetchResult } from '../../src/core/types.js';

function createMockFetchResult(html: string, url = 'https://example.com'): FetchResult {
  return {
    url,
    html,
    $: cheerio.load(html),
    text: cheerio.load(html)('body').text() || '',
    headers: new Headers(),
    status: 200,
  };
}

describe('analyzeStructure', () => {
  it('scores 100 for site with contact info, legal links, no mixed content, and favicon', () => {
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <link rel="icon" href="/favicon.ico">
        </head>
        <body>
          <p>Contact us at support@example.com or call +1 800 555 0199.</p>
          <a href="/privacy">Privacy Policy</a>
          <a href="/terms">Terms of Service</a>
          <img src="https://example.com/logo.png" alt="Logo">
        </body>
      </html>
    `;

    const result = analyzeStructure(createMockFetchResult(html));
    expect(result.dataAvailable).toBe(true);
    expect(result.score).toBe(100);
    expect(result.details).toContain('Found contact information (email, phone, or contact link).');
    expect(result.details).toContain('Found Privacy Policy and Terms of Service links.');
    expect(result.details).toContain('No mixed content detected.');
    expect(result.details).toContain('Valid favicon found.');
  });

  it('penalizes missing contact information', () => {
    const html = `
      <html>
        <head><link rel="icon" href="/favicon.ico"></head>
        <body>
          <a href="/privacy">Privacy Policy</a>
          <a href="/terms">Terms of Service</a>
        </body>
      </html>
    `;

    const result = analyzeStructure(createMockFetchResult(html));
    expect(result.score).toBeLessThan(100);
    expect(result.details.some((d) => d.includes('No obvious contact information found'))).toBe(true);
  });

  it('penalizes missing legal policy pages', () => {
    const html = `
      <html>
        <head><link rel="icon" href="/favicon.ico"></head>
        <body>
          <p>Email: contact@example.com</p>
        </body>
      </html>
    `;

    const result = analyzeStructure(createMockFetchResult(html));
    expect(result.score).toBeLessThan(100);
    expect(result.details.some((d) => d.includes('Missing Privacy Policy and Terms of Service'))).toBe(true);
  });

  it('penalizes partial legal pages (only Privacy Policy)', () => {
    const html = `
      <html>
        <head><link rel="icon" href="/favicon.ico"></head>
        <body>
          <p>Email: contact@example.com</p>
          <a href="/privacy">Privacy Policy</a>
        </body>
      </html>
    `;

    const result = analyzeStructure(createMockFetchResult(html));
    expect(result.details.some((d) => d.includes('Found either Privacy Policy or Terms, but not both'))).toBe(true);
  });

  it('penalizes mixed HTTP image content on HTTPS pages', () => {
    const html = `
      <html>
        <head><link rel="icon" href="/favicon.ico"></head>
        <body>
          <p>Email: contact@example.com</p>
          <a href="/privacy">Privacy Policy</a>
          <a href="/terms">Terms of Service</a>
          <img src="http://insecure-server.com/image.jpg" alt="Insecure image">
        </body>
      </html>
    `;

    const result = analyzeStructure(createMockFetchResult(html, 'https://example.com'));
    expect(result.score).toBeLessThan(100);
    expect(result.details.some((d) => d.includes('insecure mixed content'))).toBe(true);
  });

  it('penalizes missing favicon', () => {
    const html = `
      <html>
        <body>
          <p>Email: contact@example.com</p>
          <a href="/privacy">Privacy Policy</a>
          <a href="/terms">Terms of Service</a>
        </body>
      </html>
    `;

    const result = analyzeStructure(createMockFetchResult(html));
    expect(result.details.some((d) => d.includes('Missing favicon'))).toBe(true);
  });
});
