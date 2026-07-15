import { BucketResult, TrustScoreResult } from './types';

export function calculateFinalScore(
  domainBucket: BucketResult,
  textBucket: BucketResult,
  structureBucket: BucketResult,
  reviewBucket: BucketResult,
  schemaBucket: BucketResult,
  imagesBucket: BucketResult
): Pick<TrustScoreResult, 'score' | 'confidence' | 'buckets'> {
  let score = 0;

  let wDomain = 0.25;
  let wText = 0.25;
  let wStructure = 0.25;
  let wReview = 0;
  let wSchema = 0;

  // Intelligent adaptive weighting
  if (reviewBucket.dataAvailable && schemaBucket.dataAvailable) {
    // Both present: reviews are usually more indicative of trust on e-commerce/product pages,
    // but general schema also helps.
    wReview = 0.15;
    wSchema = 0.1;
  } else if (reviewBucket.dataAvailable) {
    // Only reviews present
    wReview = 0.25;
  } else if (schemaBucket.dataAvailable) {
    // No reviews, but valid organizational/local business schema found (e.g., corporate sites)
    // We allocate 15% to schema, and distribute the remaining 10% equally.
    wSchema = 0.15;
    wDomain += 0.1 / 3;
    wText += 0.1 / 3;
    wStructure += 0.1 / 3;
  } else {
    // Neither present
    wDomain += 0.25 / 3;
    wText += 0.25 / 3;
    wStructure += 0.25 / 3;
  }

  // Update weights in the buckets for reporting
  domainBucket.weight = Math.round(wDomain * 100);
  textBucket.weight = Math.round(wText * 100);
  structureBucket.weight = Math.round(wStructure * 100);
  reviewBucket.weight = Math.round(wReview * 100);
  schemaBucket.weight = Math.round(wSchema * 100);

  // Merge images bucket into structure for simplicity if we had anything
  if (imagesBucket.dataAvailable) {
    structureBucket.score = structureBucket.score * 0.8 + imagesBucket.score * 0.2;
    structureBucket.details.push(...imagesBucket.details);
  }

  score += domainBucket.score * wDomain;
  score += textBucket.score * wText;
  score += structureBucket.score * wStructure;
  if (reviewBucket.dataAvailable) {
    score += reviewBucket.score * wReview;
  }
  if (schemaBucket.dataAvailable) {
    score += schemaBucket.score * wSchema;
  }

  // Determine confidence
  let confidence: 'low' | 'medium' | 'high';
  const missingDataPoints = [
    domainBucket,
    textBucket,
    structureBucket,
    reviewBucket,
    schemaBucket,
  ].filter((b) => !b.dataAvailable).length;

  // We have 5 buckets now, so thresholds might adjust slightly
  if (missingDataPoints >= 3) {
    confidence = 'low';
  } else if (missingDataPoints === 2 || missingDataPoints === 1) {
    confidence = 'medium';
  } else {
    confidence = 'high';
  }

  return {
    score: Math.round(score),
    confidence,
    buckets: {
      domainTrust: domainBucket,
      contentQuality: textBucket,
      structuralTrust: structureBucket,
      reviewAuthenticity: reviewBucket,
      schemaAuthenticity: schemaBucket,
    },
  };
}
