import { describe, it, expect, vi, beforeEach } from 'vitest';
import { analyze } from '../../src/index.js';

vi.mock('whois-json', () => ({
  default: vi.fn().mockResolvedValue({ creationDate: '1995-08-14T04:00:00Z' })
}));

describe('trustscore analyze() integration', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('should analyze a trustworthy site successfully without AI', async () => {
    const mockHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Good Site</title>
          <link rel="icon" href="/favicon.ico">
          <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@type": "AggregateRating",
              "ratingValue": "4.2",
              "reviewCount": "150"
            }
          </script>
        </head>
        <body>
          <p>This is a standard page with plenty of text describing a completely normal business. It has a reasonable grade level and no weird pressure tactics.</p>
          <a href="/contact">Contact Us</a>
          <a href="/privacy">Privacy Policy</a>
          <a href="/terms">Terms of Service</a>
        </body>
      </html>
    `;

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      url: 'https://example.com',
      text: async () => mockHtml,
      headers: new Headers({ 'content-type': 'text/html' }),
      status: 200,
    });

    const result = await analyze('https://example.com');
    
    expect(result.score).toBeGreaterThan(50);
    // 2 buckets unavailable (no images, no org schema) → medium confidence
    expect(result.confidence).toBe('medium');
    expect(result.buckets.structuralTrust.score).toBe(100);
    expect(result.buckets.reviewAuthenticity.score).toBe(100);
  });

  it('should flag a spammy site with no review data', async () => {
    const mockHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Bad Site</title>
        </head>
        <body>
          <h1>Act now! Hurry before it's too late!</h1>
          <p>This is the greatest miracle best secret guaranteed 100%.</p>
        </body>
      </html>
    `;

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      url: 'http://spammy.example',
      text: async () => mockHtml,
      headers: new Headers({ 'content-type': 'text/html' }),
      status: 200,
    });

    const result = await analyze('http://spammy.example');
    
    expect(result.score).toBeLessThan(100);
    expect(result.buckets.reviewAuthenticity.dataAvailable).toBe(false);
    expect(result.buckets.contentQuality.score).toBeLessThan(100);
    expect(result.buckets.structuralTrust.score).toBeLessThan(100); // HTTP, no legal pages, no contact
  });

  it('should detect single page applications (SPA) and add warning', async () => {
    const mockHtml = `
      <!DOCTYPE html>
      <html>
        <head><title>SPA Application</title></head>
        <body>
          <div id="root"></div>
          <script src="/app.js"></script>
        </body>
      </html>
    `;

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      url: 'https://example.com',
      text: async () => mockHtml,
      headers: new Headers({ 'content-type': 'text/html' }),
      status: 200,
    });

    const result = await analyze('https://example.com');

    expect(result.warnings.some((w) => w.includes('Page appears to be an SPA'))).toBe(true);
  });

  it('should analyze e-commerce store with verified third-party review widgets and organization schema', async () => {
    const mockHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Verified Store</title>
          <link rel="icon" href="/favicon.ico">
          <script src="https://widget.trustpilot.com/bootstrap/v5/tp.widget.bootstrap.min.js"></script>
          <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@type": "Organization",
              "name": "Verified Store Inc",
              "address": { "@type": "PostalAddress", "streetAddress": "100 Market St" },
              "telephone": "+1-800-555-1234",
              "sameAs": ["https://twitter.com/verifiedstore"]
            }
          </script>
          <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@type": "AggregateRating",
              "ratingValue": "4.9",
              "reviewCount": "500"
            }
          </script>
        </head>
        <body>
          <h1>Welcome to Verified Store</h1>
          <p>We provide authentic products with nationwide shipping and 24/7 support.</p>
          <a href="/contact">Contact Us</a>
          <a href="/privacy">Privacy Policy</a>
          <a href="/terms">Terms of Service</a>
        </body>
      </html>
    `;

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      url: 'https://example.com',
      text: async () => mockHtml,
      headers: new Headers({ 'content-type': 'text/html' }),
      status: 200,
    });

    const result = await analyze('https://example.com');

    expect(result.score).toBe(100);
    expect(result.confidence).toBe('high');
    // Image bucket is unavailable (no images), so its weight is redistributed
    expect(result.buckets.imageIntelligence.weight).toBe(0);
    expect(result.buckets.reviewAuthenticity.weight).toBeGreaterThan(0);
    expect(result.buckets.schemaAuthenticity.weight).toBeGreaterThan(0);
    expect(result.buckets.reviewAuthenticity.details.some((d) => d.includes('Trustpilot'))).toBe(true);
  });

  it('should heavily penalize high-risk financial scam websites', async () => {
    const mockHtml = `
      <!DOCTYPE html>
      <html>
        <head><title>Crypto Double</title></head>
        <body>
          <h1>DOUBLE YOUR BITCOIN IN 24 HOURS!!!</h1>
          <p>SEND BITCOIN TO OUR WALLET ADDRESS NOW. 100% GUARANTEED PROFIT RISK-FREE INVESTMENT NO LOSS POSSIBLE!!!</p>
          <p>ACT NOW TODAY AND CLAIM YOUR FREE MONEY BONUS! DOUBLE YOUR MONEY INSTANTLY! GUARANTEED RETURNS!</p>
          <p>THIS AMAZING OPPORTUNITY IS RISK-FREE AND 100% GUARANTEED PROFIT FOR ALL INVESTORS. SEND BITCOIN TO OUR ADDRESS NOW!!!</p>
          <p>HURRY UP BEFORE ALL SLOTS ARE FILLED UP FOREVER$$$ CLAIM YOUR PRIZE IMMEDIATELY!!!</p>
          <img src="https://dummyimage.com/600x400/000/fff">
        </body>
      </html>
    `;

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      url: 'http://scam-crypto-double.click',
      text: async () => mockHtml,
      headers: new Headers({ 'content-type': 'text/html' }),
      status: 200,
    });

    const result = await analyze('http://scam-crypto-double.click');

    expect(result.score).toBeLessThan(50);
    expect(result.buckets.contentQuality.score).toBeLessThan(50);
    expect(result.buckets.structuralTrust.score).toBeLessThan(60);
  });

  it('should return score 0 and warnings when given an invalid URL input', async () => {
    const result = await analyze('not-a-valid-url-format');

    expect(result.score).toBe(0);
    expect(result.confidence).toBe('low');
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.warnings[0]).toContain('Invalid URL format');
  });

  it('should gracefully handle fetch errors', async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error('Network offline'));

    const result = await analyze('https://example.com');
    
    expect(result.score).toBe(0);
    expect(result.confidence).toBe('low');
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.warnings[0]).toContain('Failed to fetch');
  });
});
