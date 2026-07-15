import { BucketResult, TrustScoreResult } from './types';

export function calculateFinalScore(
  domainBucket: BucketResult,
  textBucket: BucketResult,
  structureBucket: BucketResult,
  reviewBucket: BucketResult,
  imagesBucket: BucketResult
): Pick<TrustScoreResult, 'score' | 'confidence' | 'buckets'> {
  let score = 0;

  // Weights (default)
  let wDomain = 0.25;
  let wText = 0.25;
  let wReview = 0.25;
  let wStructure = 0.25; // Technical/Security + Structural

  // If review data isn't available, redistribute its weight
  if (!reviewBucket.dataAvailable) {
    wDomain += 0.25 / 3;
    wText += 0.25 / 3;
    wStructure += 0.25 / 3;
    wReview = 0;
  }

  // Update weights in the buckets for reporting
  domainBucket.weight = Math.round(wDomain * 100);
  textBucket.weight = Math.round(wText * 100);
  structureBucket.weight = Math.round(wStructure * 100);
  reviewBucket.weight = Math.round(wReview * 100);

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

  // Determine confidence
  let confidence: 'low' | 'medium' | 'high' = 'high';
  const missingDataPoints = [domainBucket, textBucket, structureBucket, reviewBucket].filter(
    (b) => !b.dataAvailable
  ).length;

  if (missingDataPoints >= 2) {
    confidence = 'low';
  } else if (missingDataPoints === 1) {
    confidence = 'medium';
  }

  return {
    score: Math.round(score),
    confidence,
    buckets: {
      domainTrust: domainBucket,
      contentQuality: textBucket,
      structuralTrust: structureBucket,
      reviewAuthenticity: reviewBucket,
    },
  };
}
