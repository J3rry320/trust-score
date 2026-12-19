import { BucketResult, FetchResult } from '../core/types.js';

export function analyzeStructure(fetchResult: FetchResult): BucketResult {
  let score = 100;
  const weight = 25; // 25% Technical/Security & Structural Trust combined
  const details: string[] = [];
  const { $, url, html } = fetchResult;

  // 1. Contact Information
  const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(html);
  const hasPhone = /(?:tel:|phone|call)[:\s]*[+]?[\d\s().-]{7,}|(?:\+\d{1,3})[\s.-]?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/.test(html);
  const hasContactLink = $('a[href*="contact" i], a[href*="Contact"]').length > 0 || 
    $('a').filter((_, el) => /contact/i.test($(el).text())).length > 0;

  if (hasEmail || hasPhone || hasContactLink) {
    details.push('Found contact information (email, phone, or contact link).');
  } else {
    score -= 20;
    details.push('No obvious contact information found (-20 points).');
  }

  // 2. Legal Pages
  const hasPrivacy = $('a[href*="privacy"]').length > 0 || 
    $('a').filter((_, el) => /privacy/i.test($(el).text())).length > 0;
  const hasTerms = $('a[href*="terms"]').length > 0 || 
    $('a').filter((_, el) => /terms/i.test($(el).text())).length > 0;

  if (hasPrivacy && hasTerms) {
    details.push('Found Privacy Policy and Terms of Service links.');
  } else if (hasPrivacy || hasTerms) {
    score -= 10;
    details.push('Found either Privacy Policy or Terms, but not both (-10 points).');
  } else {
    score -= 25;
    details.push('Missing Privacy Policy and Terms of Service (-25 points).');
  }

  // 3. Mixed Content (HTTP images on HTTPS page)
  if (url.startsWith('https://')) {
    const httpImages = $('img[src^="http://"]').length;
    if (httpImages > 0) {
      score -= 15;
      details.push(
        `Found ${httpImages} instances of insecure mixed content (HTTP images) (-15 points).`
      );
    } else {
      details.push('No mixed content detected.');
    }
  }

  // 4. Favicon
  const hasFavicon = $('link[rel*="icon"]').length > 0;
  if (!hasFavicon) {
    score -= 5;
    details.push('Missing favicon (-5 points).');
  } else {
    details.push('Valid favicon found.');
  }

  score = Math.max(0, Math.min(100, score));

  return {
    score,
    weight,
    details,
    dataAvailable: true,
  };
}
