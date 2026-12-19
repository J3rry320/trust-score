import { BucketResult, TrustScoreResult } from './types.js';

const sanitizeScore = (score: number): number => {
  if (score === undefined || score === null || isNaN(score)) {
    return 0;
  }
  return Math.max(0, Math.min(100, score));
};

export function calculateFinalScore(
  domainBucket: BucketResult,
  textBucket: BucketResult,
  structureBucket: BucketResult,
  reviewBucket: BucketResult,
  schemaBucket: BucketResult,
  imagesBucket: BucketResult
): Pick<TrustScoreResult, 'score' | 'confidence' | 'buckets'> {
  let score = 0;

  let wDomain: number;
  let wText: number;
  let wStructure: number;
  let wImages: number;
  let wReview: number;
  let wSchema: number;

  // Intelligent adaptive weighting with 6 buckets
  // Base weights when all optional buckets (review, schema, images) are available
  const hasReview = reviewBucket.dataAvailable;
  const hasSchema = schemaBucket.dataAvailable;
  const hasImages = imagesBucket.dataAvailable;

  if (hasReview && hasSchema) {
    wDomain = 0.18;
    wText = 0.18;
    wStructure = 0.14;
    wImages = 0.20;
    wReview = 0.15;
    wSchema = 0.15;
  } else if (hasReview) {
    wDomain = 0.20;
    wText = 0.20;
    wStructure = 0.16;
    wImages = 0.22;
    wReview = 0.22;
    wSchema = 0;
  } else if (hasSchema) {
    wDomain = 0.20;
    wText = 0.20;
    wStructure = 0.16;
    wImages = 0.22;
    wReview = 0;
    wSchema = 0.22;
  } else {
    wDomain = 0.22;
    wText = 0.22;
    wStructure = 0.18;
    wImages = 0.38;
    wReview = 0;
    wSchema = 0;
  }

  // Redistribute image weight when images bucket is unavailable
  if (!hasImages && wImages > 0) {
    const activeWeight = wDomain + wText + wStructure + wReview + wSchema;
    if (activeWeight > 0) {
      const scale = (activeWeight + wImages) / activeWeight;
      wDomain *= scale;
      wText *= scale;
      wStructure *= scale;
      wReview *= scale;
      wSchema *= scale;
    }
    wImages = 0;
  }

  // Update weights in the buckets for reporting
  domainBucket.weight = Math.round(wDomain * 100);
  textBucket.weight = Math.round(wText * 100);
  structureBucket.weight = Math.round(wStructure * 100);
  imagesBucket.weight = Math.round(wImages * 100);
  reviewBucket.weight = Math.round(wReview * 100);
  schemaBucket.weight = Math.round(wSchema * 100);

  score += sanitizeScore(domainBucket.score) * wDomain;
  score += sanitizeScore(textBucket.score) * wText;
  score += sanitizeScore(structureBucket.score) * wStructure;
  if (hasImages) {
    score += sanitizeScore(imagesBucket.score) * wImages;
  }
  if (hasReview) {
    score += sanitizeScore(reviewBucket.score) * wReview;
  }
  if (hasSchema) {
    score += sanitizeScore(schemaBucket.score) * wSchema;
  }

  // Determine confidence
  let confidence: 'low' | 'medium' | 'high';
  const missingDataPoints = [
    domainBucket,
    textBucket,
    structureBucket,
    imagesBucket,
    reviewBucket,
    schemaBucket,
  ].filter((b) => !b.dataAvailable).length;

  if (missingDataPoints >= 3) {
    confidence = 'low';
  } else if (missingDataPoints >= 2) {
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
      imageIntelligence: imagesBucket,
    },
  };
}

export function getGrade(score: number): string {
  if (score >= 97) return 'A+';
  if (score >= 93) return 'A';
  if (score >= 90) return 'A-';
  if (score >= 87) return 'B+';
  if (score >= 83) return 'B';
  if (score >= 80) return 'B-';
  if (score >= 77) return 'C+';
  if (score >= 73) return 'C';
  if (score >= 70) return 'C-';
  if (score >= 67) return 'D+';
  if (score >= 63) return 'D';
  if (score >= 60) return 'D-';
  return 'F';
}
