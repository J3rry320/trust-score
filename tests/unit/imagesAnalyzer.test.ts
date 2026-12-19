import { describe, it, expect, vi } from 'vitest';
import * as cheerio from 'cheerio';
import { analyzeImages } from '../../src/analyzers/images.js';
import { FetchResult } from '../../src/core/types.js';

vi.mock('exifr', () => ({
  default: {
    parse: vi.fn().mockResolvedValue({ Make: 'Canon', Model: 'EOS 5D' }),
  },
}));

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

describe('analyzeImages', () => {
  it('returns dataAvailable: false when no images are present on page', async () => {
    const html = `<html><body><p>No images here.</p></body></html>`;
    const result = await analyzeImages(createMockFetchResult(html));
    expect(result.dataAvailable).toBe(false);
    expect(result.score).toBe(0);
    expect(result.details[0]).toContain('No images found on page.');
  });

  it('scores 100 for clean images with valid alt text on same domain or trusted CDNs', async () => {
    const html = `
      <html>
        <body>
          <img src="https://example.com/logo.png" alt="Company Logo">
          <img src="https://cdn.example.com/banner.png" alt="Main Banner">
        </body>
      </html>
    `;

    const result = await analyzeImages(createMockFetchResult(html));
    expect(result.dataAvailable).toBe(true);
    expect(result.score).toBe(100);
  });

  it('penalizes high percentage of missing alt text', async () => {
    const html = `
      <html>
        <body>
          <img src="https://example.com/img1.png">
          <img src="https://example.com/img2.png">
          <img src="https://example.com/img3.png" alt="Valid alt">
        </body>
      </html>
    `;

    const result = await analyzeImages(createMockFetchResult(html));
    expect(result.score).toBeLessThan(100);
    expect(result.details.some((d) => d.includes('missing alt text'))).toBe(true);
  });

  it('penalizes keyword stuffed alt text (> 30 words)', async () => {
    const stuffedAlt = 'keyword '.repeat(35).trim();
    const html = `
      <html>
        <body>
          <img src="https://example.com/img1.png" alt="${stuffedAlt}">
        </body>
      </html>
    `;

    const result = await analyzeImages(createMockFetchResult(html));
    expect(result.score).toBeLessThan(100);
    expect(result.details.some((d) => d.includes('keyword stuffing'))).toBe(true);
  });

  it('penalizes dummy placeholder image domains', async () => {
    const html = `
      <html>
        <body>
          <img src="https://dummyimage.com/600x400/000/fff" alt="Placeholder">
        </body>
      </html>
    `;

    const result = await analyzeImages(createMockFetchResult(html));
    expect(result.score).toBeLessThan(100);
    expect(result.details.some((d) => d.includes('placeholder images'))).toBe(true);
  });

  it('penalizes suspicious lazy filenames', async () => {
    const html = `
      <html>
        <body>
          <img src="https://example.com/screenshot-2026.png" alt="Screenshot">
          <img src="https://example.com/untitled.png" alt="Untitled">
        </body>
      </html>
    `;

    const result = await analyzeImages(createMockFetchResult(html));
    expect(result.score).toBeLessThan(100);
    expect(result.details.some((d) => d.includes('lazy filenames'))).toBe(true);
  });

  it('penalizes hotlinking from unknown external hosts', async () => {
    const html = `
      <html>
        <body>
          <img src="https://unknown-random-site.org/stolen-img.jpg" alt="Hotlinked">
        </body>
      </html>
    `;

    const result = await analyzeImages(createMockFetchResult(html));
    expect(result.score).toBeLessThan(100);
    expect(result.details.some((d) => d.includes('hotlinking'))).toBe(true);
  });

  it('handles invalid image URL parsing gracefully', async () => {
    const html = `
      <html>
        <body>
          <img src="http://invalid url with spaces" alt="Bad URL">
        </body>
      </html>
    `;

    const result = await analyzeImages(createMockFetchResult(html));
    expect(result.dataAvailable).toBe(true);
  });

  it('extracts EXIF metadata in deep images mode', async () => {
    const html = `
      <html>
        <body>
          <img src="https://example.com/photo.jpg" alt="Original Photo">
        </body>
      </html>
    `;

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: new Headers({ 'content-length': '8' }),
      arrayBuffer: async () => new ArrayBuffer(8),
    });

    const result = await analyzeImages(createMockFetchResult(html), { deepImages: true });
    expect(result.details.some((d) => d.includes('Found original EXIF metadata'))).toBe(true);
  });
});
