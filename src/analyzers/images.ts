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
  const weight = 0; // Not assigning a weight yet, will merge with structure
  const details: string[] = [];
  const { $, url } = fetchResult;

  const images = $('img');
  if (images.length === 0) {
    return { score: 100, weight: 0, details: ['No images found.'], dataAvailable: false };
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
    const alt = $(el).attr('alt') || '';

    // Alt Check
    if (!alt || alt.trim() === '') {
      missingAlt++;
    } else {
      const words = alt.split(' ');
      if (words.length > 30) stuffedAlt++;
    }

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
    let exifFound = 0;
    
    for (const imgUrl of imageUrlsToFetch) {
      try {
        const res = await fetch(imgUrl, { signal: AbortSignal.timeout(3000) });
        if (!res.ok) continue;
        const buffer = await res.arrayBuffer();
        const exif = await exifr.parse(buffer);
        if (exif && Object.keys(exif).length > 0) {
          exifFound++;
        }
      } catch (e) {
        // ignore fetch or parse errors
      }
    }

    if (exifFound > 0) {
      score += 15; // Positive trust signal
      details.push(`Found original EXIF metadata in ${exifFound} images (+15 points).`);
    } else {
      details.push(`No EXIF metadata found in sampled images.`);
    }
  }

  score = Math.max(0, Math.min(100, score));

  return {
    score,
    weight,
    details,
    dataAvailable: true
  };
}
