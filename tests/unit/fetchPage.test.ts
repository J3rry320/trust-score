import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fetchPage } from '../../src/core/fetchPage.js';

describe('fetchPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('successfully fetches page, strips scripts/styles, and parses HTML into cheerio $', async () => {
    const mockHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Test Page</title>
          <style>body { background: red; }</style>
          <script>console.log("ignore me");</script>
        </head>
        <body>
          <h1>Welcome to Test Site</h1>
          <p>Main content paragraph goes here.</p>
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

    const result = await fetchPage('https://example.com');

    expect(result.url).toBe('https://example.com');
    expect(result.status).toBe(200);
    expect(result.html).toBe(mockHtml);
    expect(result.text).toBe('Welcome to Test Site Main content paragraph goes here.');
    expect(result.text).not.toContain('background: red');
    expect(result.text).not.toContain('console.log');
    expect(result.$('h1').text()).toBe('Welcome to Test Site');
  });

  it('throws an error on non-ok HTTP status (e.g. 404)', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
    });

    await expect(fetchPage('https://example.com/not-found')).rejects.toThrow('HTTP error! status: 404');
  });

  it('handles fetch timeout by aborting request', async () => {
    const abortError = new Error('The operation was aborted');
    abortError.name = 'AbortError';

    global.fetch = vi.fn().mockRejectedValue(abortError);

    await expect(fetchPage('https://example.com', { timeoutMs: 100 })).rejects.toThrow('Fetch timed out after 100ms');
  });

  it('passes custom userAgent header in fetch request options', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      url: 'https://example.com',
      text: async () => '<html><body>Content</body></html>',
      headers: new Headers({ 'content-type': 'text/html' }),
      status: 200,
    });
    global.fetch = mockFetch;

    await fetchPage('https://example.com', { userAgent: 'custom-bot/1.0' });

    expect(mockFetch).toHaveBeenCalledWith(
      'https://example.com',
      expect.objectContaining({
        headers: expect.objectContaining({
          'User-Agent': 'custom-bot/1.0',
        }),
      })
    );
  });
});
