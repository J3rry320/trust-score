import { describe, it, expect } from 'vitest';
import * as cheerio from 'cheerio';
import { analyzeSchema } from '../../src/analyzers/schema.js';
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

describe('analyzeSchema', () => {
  it('returns dataAvailable: false when no organization schema is found', () => {
    const html = `
      <html>
        <body>
          <h1>Standard Page</h1>
        </body>
      </html>
    `;

    const result = analyzeSchema(createMockFetchResult(html));
    expect(result.dataAvailable).toBe(false);
    expect(result.score).toBe(0);
    expect(result.details[0]).toContain('No organizational structured data');
  });

  it('scores 100 for full Organization schema with address, contact, and social profiles', () => {
    const html = `
      <html>
        <head>
          <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@type": "Organization",
              "name": "Acme Corp",
              "address": {
                "@type": "PostalAddress",
                "streetAddress": "123 Main St"
              },
              "telephone": "+1-800-555-0199",
              "sameAs": [
                "https://twitter.com/acmecorp",
                "https://facebook.com/acmecorp"
              ]
            }
          </script>
        </head>
        <body></body>
      </html>
    `;

    const result = analyzeSchema(createMockFetchResult(html));
    expect(result.dataAvailable).toBe(true);
    expect(result.score).toBe(100);
    expect(result.details).toContain('Found Organizational/LocalBusiness structured data.');
    expect(result.details).toContain('Valid address data found in schema.');
    expect(result.details).toContain('Contact info found in schema.');
    expect(result.details).toContain('Social profiles correctly linked via schema.');
  });

  it('penalizes schema missing address, contact info, or social links', () => {
    const html = `
      <html>
        <head>
          <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@type": "LocalBusiness",
              "name": "Local Store"
            }
          </script>
        </head>
        <body></body>
      </html>
    `;

    const result = analyzeSchema(createMockFetchResult(html));
    expect(result.dataAvailable).toBe(true);
    expect(result.score).toBeLessThan(100);
    expect(result.details.some((d) => d.includes('No physical address specified'))).toBe(true);
    expect(result.details.some((d) => d.includes('No contact info'))).toBe(true);
    expect(result.details.some((d) => d.includes('No social profiles'))).toBe(true);
  });
});
