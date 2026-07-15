import { BucketResult, FetchResult } from '../core/types';

export function analyzeImages(fetchResult: FetchResult): BucketResult {
  let score = 100;
  const weight = 0; // Not assigning a weight yet, will merge with contentQuality or structure if needed
  const details: string[] = [];
  const { $ } = fetchResult;

  const images = $('img');

  if (images.length === 0) {
    return {
      score: 100,
      weight: 0,
      details: ['No images found on page to analyze.'],
      dataAvailable: false,
    };
  }

  let missingAltCount = 0;
  images.each((_, el) => {
    const alt = $(el).attr('alt');
    if (!alt || alt.trim() === '') {
      missingAltCount++;
    }
  });

  const missingAltPercentage = (missingAltCount / images.length) * 100;
  if (missingAltPercentage > 50) {
    score -= 10;
    details.push(
      `High percentage (${missingAltPercentage.toFixed(0)}%) of images missing alt text (-10 points).`
    );
  } else {
    details.push(`Images generally have alt text (${missingAltPercentage.toFixed(0)}% missing).`);
  }

  // Placeholder for EXIF check - note that doing EXIF check via HTTP requests to each img src
  // is out of scope for a fast heuristic unless requested. We will flag as a V2 TODO in README.

  score = Math.max(0, Math.min(100, score));

  return {
    score,
    weight,
    details,
    dataAvailable: true,
  };
}
