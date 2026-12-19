import { BucketResult, FetchResult, TrustScoreOptions } from '../core/types.js';
import exifr from 'exifr';

// CDNs and Free Hosts are NOT penalized
const KNOWN_CDNS_AND_FREE_HOSTS = [
  'cloudinary', 'akamai', 'cloudfront', 'shopify', 'fastly', 'cdn',
  'imgur', 'imgbb', 'postimg', 'twimg', 'fbcdn', 'googleusercontent', 'wp.com'
];

const PLACEHOLDERS = [
  'placeholder.com', 'dummyimage.com', 'loremflickr.com', 'unsplash.it', 'placekitten.com'
];

export async function analyzeImages(fetchResult: FetchResult, options?: TrustScoreOptions): Promise<BucketResult> {
  let score = 100;
  const weight = 20;
  const details: string[] = [];
  const { $, url } = fetchResult;

  const images = $('img');
  if (images.length === 0) {
    return { score: 0, weight: 0, details: ['No images found on page.'], dataAvailable: false };
  }

  const mainHostname = new URL(url).hostname;

  let missingAlt = 0;
  let stuffedAlt = 0;
  let placeholders = 0;
  let suspiciousNames = 0;
  let hotlinks = 0;

  const imageUrlsToFetch: string[] = [];

  images.each((_, el) => {
    const src = $(el).attr('src') || '';
    const altAttr = $(el).attr('alt');

    // Alt Check
    if (altAttr === undefined) {
      // Missing alt attribute entirely — this is the real problem
      missingAlt++;
    } else if (altAttr.trim() !== '') {
      // Has meaningful alt text — check for stuffing
      const words = altAttr.trim().split(/\s+/);
      if (words.length > 30) stuffedAlt++;
    }
    // alt="" is intentional for decorative images and is NOT penalized

    if (!src) return;

    // Resolve URL
    let fullUrl;
    try {
      fullUrl = new URL(src, url);
    } catch { return; }

    const srcHostname = fullUrl.hostname;
    
    // Check Placeholders
    if (PLACEHOLDERS.some(p => srcHostname.includes(p))) {
      placeholders++;
    }

    // Check Suspicious Filename
    const filename = fullUrl.pathname.split('/').pop()?.toLowerCase() || '';
    if (/untitled|screenshot|whatsapp|image-\d{4}/.test(filename)) {
      suspiciousNames++;
    }

    // Check Hotlinks (excluding CDN/Free Hosts)
    if (srcHostname !== mainHostname) {
      const isKnown = KNOWN_CDNS_AND_FREE_HOSTS.some(k => srcHostname.includes(k));
      if (!isKnown) {
        hotlinks++;
      }
    }

    if (imageUrlsToFetch.length < 5 && src.startsWith('http')) {
      imageUrlsToFetch.push(fullUrl.href);
    }
  });

  // Apply penalties
  const imgCount = images.length;

  if (missingAlt / imgCount > 0.5) {
    score -= 10;
    details.push(`High percentage (${Math.round((missingAlt/imgCount)*100)}%) of images missing alt text (-10 points).`);
  }

  if (stuffedAlt > 0) {
    score -= 10;
    details.push(`Found excessively long alt text (keyword stuffing) (-10 points).`);
  }

  if (placeholders > 0) {
    score -= 20;
    details.push(`Found placeholder images (e.g. dummyimage.com), indicating unfinished/cloned site (-20 points).`);
  }

  if (suspiciousNames / imgCount > 0.3) {
    score -= 10;
    details.push(`High percentage of lazy filenames (e.g. screenshots, untitled) (-10 points).`);
  }

  if (hotlinks / imgCount > 0.3) {
    score -= 15;
    details.push(`Heavy reliance on unknown external hosts (hotlinking), indicative of scraped content (-15 points).`);
  }

  // EXIF Fetching
  if (options?.deepImages && imageUrlsToFetch.length > 0) {
    details.push('Deep Image Analysis enabled: checking EXIF data...');
    const fetchPromises = imageUrlsToFetch.map(async (imgUrl) => {
      try {
        const res = await fetch(imgUrl, { signal: AbortSignal.timeout(2500) });
        if (!res.ok) return false;
        const contentLength = parseInt(res.headers.get('content-length') || '0', 10);
        if (contentLength > 10 * 1024 * 1024) return false; // Skip images > 10MB
        const buffer = await res.arrayBuffer();
        if (buffer.byteLength > 10 * 1024 * 1024) return false; // Double check
        const exif = await exifr.parse(buffer);
        return Boolean(exif && Object.keys(exif).length > 0);
      } catch {
        return false;
      }
    });

    const results = await Promise.allSettled(fetchPromises);
    let exifFound = 0;
    for (const r of results) {
      if (r.status === 'fulfilled' && r.value) exifFound++;
    }

    if (exifFound > 0) {
      const exifBonus = Math.min(15, Math.round((exifFound / imageUrlsToFetch.length) * 15));
      score += exifBonus;
      details.push(`Found original EXIF metadata in ${exifFound}/${imageUrlsToFetch.length} sampled images (+${exifBonus} points).`);
    } else {
      details.push(`No EXIF metadata found in sampled images.`);
    }
  }

  score = Math.max(0, Math.min(100, score));

  if (details.length === 0) {
    details.push('All images have valid alt text and are hosted on trusted domains/CDNs.');
  }

  return {
    score,
    weight,
    details,
    dataAvailable: true
  };
}
