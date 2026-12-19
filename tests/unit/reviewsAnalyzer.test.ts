import { describe, it, expect } from 'vitest';
import * as cheerio from 'cheerio';
import { analyzeReviews } from '../../src/analyzers/reviews.js';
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

describe('analyzeReviews', () => {
  it('returns dataAvailable: false when no review data or third-party badges exist', () => {
    const html = `
      <html>
        <body>
          <h1>Welcome to standard site</h1>
          <p>This is a normal website without any review sections or rating data.</p>
        </body>
      </html>
    `;

    const result = analyzeReviews(createMockFetchResult(html));
    expect(result.dataAvailable).toBe(false);
    expect(result.score).toBe(0);
    expect(result.details[0]).toContain('No schema.org review data');
  });

  it('correctly extracts and scores standard Schema.org JSON-LD review data', () => {
    const html = `
      <html>
        <head>
          <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@type": "Product",
              "name": "Super Laptop",
              "aggregateRating": {
                "@type": "AggregateRating",
                "ratingValue": "4.6",
                "reviewCount": "120"
              }
            }
          </script>
        </head>
        <body></body>
      </html>
    `;

    const result = analyzeReviews(createMockFetchResult(html));
    expect(result.dataAvailable).toBe(true);
    expect(result.score).toBe(100);
    expect(result.details).toContain('Found review data via JSON-LD.');
    expect(result.details).toContain('Healthy volume of reviews found (120).');
  });

  it('normalizes ratings on a non-standard scale (e.g., 9 out of 10)', () => {
    const html = `
      <html>
        <head>
          <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@type": "AggregateRating",
              "ratingValue": "9",
              "bestRating": "10",
              "reviewCount": "50"
            }
          </script>
        </head>
        <body></body>
      </html>
    `;

    const result = analyzeReviews(createMockFetchResult(html));
    expect(result.dataAvailable).toBe(true);
    expect(result.details.some((d) => d.includes('Normalized average rating to 5.0 scale: 4.5/5'))).toBe(true);
  });

  it('detects verified third-party review widgets and returns capped score when no review data is extracted', () => {
    const html = `
      <html>
        <head>
          <script src="https://widget.trustpilot.com/bootstrap/v5/tp.widget.bootstrap.min.js"></script>
        </head>
        <body>
          <div class="trustpilot-widget" data-template-id="xxx">Trustpilot Widget</div>
        </body>
      </html>
    `;

    const result = analyzeReviews(createMockFetchResult(html));
    expect(result.dataAvailable).toBe(true);
    expect(result.score).toBe(70);
    expect(result.details.some((d) => d.includes('Verified third-party review platform detected (Trustpilot)'))).toBe(true);
    expect(result.details.some((d) => d.includes('no extractable review data found'))).toBe(true);
  });

  it('extracts Microdata review format and individual review items when JSON-LD is absent', () => {
    const html = `
      <html>
        <body>
          <div itemtype="http://schema.org/Product">
            <div itemprop="aggregateRating" itemtype="http://schema.org/AggregateRating">
              <span itemprop="ratingValue">4.4</span>
              <span itemprop="reviewCount">35</span>
            </div>
            <div itemtype="http://schema.org/Review">
              <span itemprop="ratingValue">5</span>
              <span itemprop="reviewBody">This product is absolute perfection and exceeded all expectations!</span>
              <span itemprop="author">Jane Doe</span>
              <span itemprop="datePublished">2026-03-15</span>
            </div>
          </div>
        </body>
      </html>
    `;

    const result = analyzeReviews(createMockFetchResult(html));
    expect(result.dataAvailable).toBe(true);
    expect(result.details).toContain('Found review data via Microdata.');
    expect(result.details.some((d) => d.includes('Average review rating is 4.4/5.'))).toBe(true);
  });

  it('falls back to HTML DOM star rating extraction and testimonial containers when schema is absent', () => {
    const html = `
      <html>
        <body>
          <div class="rating-stars" aria-label="4.8 out of 5 stars">
            <span>4.8 out of 5 stars</span>
            <span>(150 reviews)</span>
          </div>
          <div class="testimonial">
            This customer testimonial highlights how great the platform is for small businesses.
          </div>
        </body>
      </html>
    `;

    const result = analyzeReviews(createMockFetchResult(html));
    expect(result.dataAvailable).toBe(true);
    expect(result.details).toContain('Found review data via HTML DOM.');
  });

  it('penalizes suspicious 5.0 rating on high volume without third-party verification', () => {
    const html = `
      <html>
        <head>
          <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@type": "AggregateRating",
              "ratingValue": "5.0",
              "reviewCount": "250"
            }
          </script>
        </head>
        <body></body>
      </html>
    `;

    const result = analyzeReviews(createMockFetchResult(html));
    expect(result.dataAvailable).toBe(true);
    expect(result.score).toBeLessThan(100);
    expect(result.details.some((d) => d.includes('Suspiciously high average rating (5/5)'))).toBe(true);
  });

  it('does not penalize 5.0 rating when verified third-party integration is present', () => {
    const html = `
      <html>
        <head>
          <script src="https://staticw2.yotpo.com/abc/widget.js"></script>
          <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@type": "AggregateRating",
              "ratingValue": "5.0",
              "reviewCount": "250"
            }
          </script>
        </head>
        <body></body>
      </html>
    `;

    const result = analyzeReviews(createMockFetchResult(html));
    expect(result.dataAvailable).toBe(true);
    expect(result.score).toBe(100);
    expect(result.details.some((d) => d.includes('supported by third-party review verification'))).toBe(true);
  });

  it('penalizes duplicate review text and date clustering', () => {
    const html = `
      <html>
        <head>
          <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@type": "Product",
              "review": [
                { "@type": "Review", "reviewBody": "This item changed my life completely, fantastic quality!", "datePublished": "2026-01-01" },
                { "@type": "Review", "reviewBody": "This item changed my life completely, fantastic quality!", "datePublished": "2026-01-01" },
                { "@type": "Review", "reviewBody": "This item changed my life completely, fantastic quality!", "datePublished": "2026-01-01" },
                { "@type": "Review", "reviewBody": "This item changed my life completely, fantastic quality!", "datePublished": "2026-01-01" }
              ]
            }
          </script>
        </head>
        <body></body>
      </html>
    `;

    const result = analyzeReviews(createMockFetchResult(html));
    expect(result.dataAvailable).toBe(true);
    expect(result.score).toBeLessThan(100);
    expect(result.details.some((d) => d.includes('Detected duplicate review content'))).toBe(true);
    expect(result.details.some((d) => d.includes('Suspicious date clustering'))).toBe(true);
  });

  it('penalizes low review volume and mediocre ratings (< 4.0)', () => {
    const html = `
      <html>
        <head>
          <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@type": "AggregateRating",
              "ratingValue": "3.4",
              "reviewCount": "3"
            }
          </script>
        </head>
        <body></body>
      </html>
    `;

    const result = analyzeReviews(createMockFetchResult(html));
    expect(result.score).toBe(80);
    expect(result.details.some((d) => d.includes('Low volume of reviews'))).toBe(true);
    expect(result.details.some((d) => d.includes('Mediocre average review rating'))).toBe(true);
  });

  it('penalizes poor average rating (< 3.0)', () => {
    const html = `
      <html>
        <head>
          <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@type": "AggregateRating",
              "ratingValue": "2.1",
              "reviewCount": "25"
            }
          </script>
        </head>
        <body></body>
      </html>
    `;

    const result = analyzeReviews(createMockFetchResult(html));
    expect(result.score).toBe(70);
    expect(result.details.some((d) => d.includes('Poor average review rating'))).toBe(true);
  });

  it('penalizes ultra-short generic reviews and handles malformed script tags gracefully', () => {
    const html = `
      <html>
        <head>
          <script type="application/ld+json">{ invalid json here }</script>
          <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@type": "Product",
              "review": [
                { "@type": "Review", "reviewRating": { "ratingValue": 5 }, "reviewBody": "Great!", "author": { "name": "Alice" } },
                { "@type": "Review", "reviewRating": 5, "reviewBody": "Good!", "author": "Bob" },
                { "@type": "Review", "reviewRating": 5, "reviewBody": "Nice!", "author": "Charlie" },
                { "@type": "Review", "reviewRating": 5, "reviewBody": "Fast!", "author": "Dave" }
              ]
            }
          </script>
        </head>
        <body></body>
      </html>
    `;

    const result = analyzeReviews(createMockFetchResult(html));
    expect(result.dataAvailable).toBe(true);
    expect(result.details.some((d) => d.includes('ultra-short/generic reviews'))).toBe(true);
  });
});
