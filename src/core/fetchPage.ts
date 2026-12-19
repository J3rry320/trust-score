import * as cheerio from 'cheerio';
import { FetchResult, TrustScoreOptions } from './types.js';

export async function fetchPage(url: string, options: TrustScoreOptions = {}): Promise<FetchResult> {
  const timeoutMs = options.timeoutMs ?? 10000;
  const userAgent = options.userAgent ?? 'trustscore-bot/0.1';

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': userAgent,
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5'
      },
      redirect: 'follow',
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('text/html') && !contentType.includes('application/xhtml')) {
      throw new Error(`Expected HTML content but received ${contentType}. URL may point to a non-HTML resource.`);
    }

    const contentLengthHeader = response.headers.get('content-length');
    if (contentLengthHeader && parseInt(contentLengthHeader, 10) > 10 * 1024 * 1024) {
      throw new Error('Response body exceeds 10MB limit. Aborting to prevent memory exhaustion.');
    }

    const html = await response.text();
    const $ = cheerio.load(html);
    
    // Remove scripts and styles from a clone before extracting text
    const $bodyClone = $('body').clone();
    $bodyClone.find('script, style, noscript, iframe').remove();
    const text = $bodyClone.text().replace(/\s+/g, ' ').trim();

    return {
      url: response.url, // Handle final redirected URL
      html,
      $,
      text,
      headers: response.headers,
      status: response.status
    };
  } catch (error: any) {
    if (error.name === 'AbortError') {
      throw new Error(`Fetch timed out after ${timeoutMs}ms`, { cause: error });
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}
