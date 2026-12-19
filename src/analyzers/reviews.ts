import { FetchResult, BucketResult } from '../core/types.js';

interface ExtractedReview {
  rating?: number;
  text?: string;
  author?: string;
  datePublished?: string;
}

interface ReviewMetadata {
  reviewDataFound: boolean;
  averageRating: number;
  ratingCount: number;
  bestRating: number;
  worstRating: number;
  reviews: ExtractedReview[];
  source?: 'json-ld' | 'microdata' | 'dom';
}

interface DetectedWidget {
  name: string;
  evidence: string;
}

const KNOWN_REVIEW_PLATFORMS = [
  { name: 'Trustpilot', patterns: [/trustpilot\.com/i, /widget\.trustpilot\.com/i, /tp-widget/i] },
  { name: 'Google Customer Reviews', patterns: [/google\.com\/shopping\/customerreviews/i, /google_customer_reviews/i, /g\.page/i, /google\.com\/maps\/embed/i] },
  { name: 'Sitejabber', patterns: [/sitejabber\.com/i, /sitejabber-widget/i] },
  { name: 'BBB (Better Business Bureau)', patterns: [/bbb\.org/i, /bbb-seal/i, /bbb-badge/i] },
  { name: 'Yotpo', patterns: [/yotpo\.com/i, /staticw2\.yotpo\.com/i, /yotpo-widget/i] },
  { name: 'Judge.me', patterns: [/judge\.me/i, /jdgm-widget/i, /cdn\.judge\.me/i] },
  { name: 'Okendo', patterns: [/okendo\.io/i, /oke-reviews/i] },
  { name: 'Stamped.io', patterns: [/stamped\.io/i, /stamped-main-widget/i] },
  { name: 'Bazaarvoice', patterns: [/bazaarvoice\.com/i, /bv\.js/i, /bv-rating/i] },
  { name: 'Loox', patterns: [/loox\.io/i, /loox-rating/i, /loox-v2/i] },
  { name: 'Feefo', patterns: [/feefo\.com/i, /feefo-widget/i] },
  { name: 'ResellerRatings', patterns: [/resellerratings\.com/i] },
];

/**
 * Detect third-party verified review platform widgets, scripts, and links
 */
function detectThirdPartyWidgets(fetchResult: FetchResult): DetectedWidget[] {
  const { html, $ } = fetchResult;
  const detected: DetectedWidget[] = [];

  for (const platform of KNOWN_REVIEW_PLATFORMS) {
    const isMatch = platform.patterns.some((pattern) => {
      if (pattern.test(html)) return true;

      let foundInAttr = false;
      $('script[src], link[href], a[href], iframe[src]').each((_, el) => {
        const urlAttr = $(el).attr('src') || $(el).attr('href') || '';
        if (pattern.test(urlAttr)) {
          foundInAttr = true;
          return false;
        }
      });
      return foundInAttr;
    });

    if (isMatch) {
      detected.push({ name: platform.name, evidence: `Found ${platform.name} integration` });
    }
  }

  return detected;
}

/**
 * Extract review rating value, scale, count, and individual review items from Schema JSON-LD
 */
function extractJsonLdReviews(fetchResult: FetchResult): ReviewMetadata {
  const { $ } = fetchResult;
  const meta: ReviewMetadata = {
    reviewDataFound: false,
    averageRating: 0,
    ratingCount: 0,
    bestRating: 5,
    worstRating: 1,
    reviews: [],
  };

  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      let content = '';
      if ('children' in el && el.children.length > 0) {
        content = (el.children[0] as any).data || '';
      }
      if (!content) {
        content = $(el).html() || $(el).text() || '{}';
      }

      // eslint-disable-next-line no-control-regex
      content = content.replace(/[\u0000-\u001F\u007F-\u009F]/g, '');
      const json = JSON.parse(content);

      const checkNode = (node: any) => {
        if (!node || typeof node !== 'object') return;

        const typeMatch = (t: string) => {
          if (!node['@type']) return false;
          return Array.isArray(node['@type'])
            ? node['@type'].includes(t)
            : node['@type'] === t;
        };

        if (typeMatch('AggregateRating')) {
          meta.reviewDataFound = true;
          meta.source = 'json-ld';
          const rValue = parseFloat(node.ratingValue || '0');
          const rCount = parseInt(node.reviewCount || node.ratingCount || '0', 10);
          const bValue = parseFloat(node.bestRating || '5');
          const wValue = parseFloat(node.worstRating || '1');

          if (!isNaN(rValue) && rValue > 0) meta.averageRating = Math.max(meta.averageRating, rValue);
          if (!isNaN(rCount) && rCount > 0) meta.ratingCount = Math.max(meta.ratingCount, rCount);
          if (!isNaN(bValue) && bValue > 0) meta.bestRating = bValue;
          if (!isNaN(wValue)) meta.worstRating = wValue;
        }

        if (typeMatch('Review')) {
          meta.reviewDataFound = true;
          meta.source = 'json-ld';
          const rev: ExtractedReview = {};

          if (node.reviewRating) {
            const rVal = parseFloat(typeof node.reviewRating === 'object' ? node.reviewRating.ratingValue : node.reviewRating);
            if (!isNaN(rVal) && rVal > 0) rev.rating = rVal;
          }

          if (node.reviewBody || node.description) {
            rev.text = String(node.reviewBody || node.description).trim();
          }

          if (node.author) {
            rev.author = typeof node.author === 'object' ? node.author.name : String(node.author);
          }

          if (node.datePublished) {
            rev.datePublished = String(node.datePublished);
          }

          if (rev.rating || rev.text) {
            meta.reviews.push(rev);
          }
        }

        if (Array.isArray(node)) {
          node.forEach(checkNode);
        } else {
          Object.values(node).forEach(checkNode);
        }
      };

      checkNode(json);
    } catch {
      // Ignore individual JSON parse errors
    }
  });

  return meta;
}

/**
 * Extract reviews from HTML Microdata format
 */
function extractMicrodataReviews(fetchResult: FetchResult, meta: ReviewMetadata): void {
  const { $ } = fetchResult;

  const aggRatingEl = $('[itemtype*="schema.org/AggregateRating"], [itemtype*="schema.org/Product"] [itemprop="aggregateRating"], [itemtype*="schema.org/LocalBusiness"] [itemprop="aggregateRating"]');
  if (aggRatingEl.length > 0) {
    if (!meta.source) meta.source = 'microdata';
    meta.reviewDataFound = true;

    const rValue = aggRatingEl.find('[itemprop="ratingValue"]').text() || aggRatingEl.find('[itemprop="ratingValue"]').attr('content');
    const rCount = aggRatingEl.find('[itemprop="reviewCount"]').text() || aggRatingEl.find('[itemprop="reviewCount"]').attr('content') || aggRatingEl.find('[itemprop="ratingCount"]').text() || aggRatingEl.find('[itemprop="ratingCount"]').attr('content');
    const bValue = aggRatingEl.find('[itemprop="bestRating"]').attr('content') || aggRatingEl.find('[itemprop="bestRating"]').text();

    if (rValue) meta.averageRating = parseFloat(rValue) || meta.averageRating;
    if (rCount) meta.ratingCount = parseInt(rCount, 10) || meta.ratingCount;
    if (bValue) meta.bestRating = parseFloat(bValue) || meta.bestRating;
  }

  $('[itemtype*="schema.org/Review"]').each((_, el) => {
    if (!meta.source) meta.source = 'microdata';
    meta.reviewDataFound = true;

    const $el = $(el);
    const rValText = $el.find('[itemprop="ratingValue"]').attr('content') || $el.find('[itemprop="ratingValue"]').text();
    const rText = $el.find('[itemprop="reviewBody"]').text() || $el.find('[itemprop="description"]').text();
    const rAuthor = $el.find('[itemprop="author"]').text();
    const rDate = $el.find('[itemprop="datePublished"]').attr('content') || $el.find('[itemprop="datePublished"]').text();

    const rev: ExtractedReview = {};
    if (rValText) rev.rating = parseFloat(rValText);
    if (rText) rev.text = rText.trim();
    if (rAuthor) rev.author = rAuthor.trim();
    if (rDate) rev.datePublished = rDate.trim();

    if (rev.rating || rev.text) {
      meta.reviews.push(rev);
    }
  });
}

/**
 * Fallback to DOM pattern scraping if Schema/Microdata review details are absent
 */
function extractDomFallbackReviews(fetchResult: FetchResult, meta: ReviewMetadata): void {
  const { $ } = fetchResult;
  if (meta.reviewDataFound && meta.ratingCount > 0) return;

  const ratingTextCandidates: string[] = [];

  $('[class*="rating"], [class*="stars"], [data-rating], [aria-label*="star"], [aria-label*="rating"]').each((_, el) => {
    const text = $(el).text() || $(el).attr('aria-label') || $(el).attr('data-rating') || '';
    if (text) ratingTextCandidates.push(text);
  });

  const ratingPattern = /(?:rated\s*)?([1-5](?:\.\d)?)\s*(?:\/\s*5|\s*out of\s*5|\s*stars?)/i;
  const countPattern = /(\d{1,6})\s*(?:customer\s*)?reviews?/i;

  for (const text of ratingTextCandidates) {
    const rMatch = text.match(ratingPattern);
    const cMatch = text.match(countPattern);

    if (rMatch && meta.averageRating === 0) {
      meta.averageRating = parseFloat(rMatch[1]);
      meta.reviewDataFound = true;
      if (!meta.source) meta.source = 'dom';
    }
    if (cMatch && meta.ratingCount === 0) {
      meta.ratingCount = parseInt(cMatch[1], 10);
      meta.reviewDataFound = true;
      if (!meta.source) meta.source = 'dom';
    }
  }

  $('[class*="testimonial"], [class*="customer-review"], .review-item, blockquote').each((_, el) => {
    const text = $(el).text().trim();
    if (text.length > 20) {
      meta.reviewDataFound = true;
      if (!meta.source) meta.source = 'dom';
      meta.reviews.push({ text });
    }
  });
}

export function analyzeReviews(fetchResult: FetchResult): BucketResult {
  let score = 100;
  const weight = 25;
  const details: string[] = [];

  // 1. Detect third-party verified review platforms
  const widgets = detectThirdPartyWidgets(fetchResult);
  const hasThirdPartyVerification = widgets.length > 0;

  // 2. Extract review metadata from Schema JSON-LD, Microdata, and DOM
  const meta = extractJsonLdReviews(fetchResult);
  extractMicrodataReviews(fetchResult, meta);
  extractDomFallbackReviews(fetchResult, meta);

  // If only third-party widgets detected but no actual review data extracted
  if (!meta.reviewDataFound && hasThirdPartyVerification) {
    const platformNames = widgets.map((w) => w.name).join(', ');
    return {
      score: 70,
      weight,
      details: [`Verified third-party review platform detected (${platformNames}), but no extractable review data found on page.`],
      dataAvailable: true,
    };
  }

  // If no review schema, DOM reviews, or third-party review widgets found
  if (!meta.reviewDataFound && !hasThirdPartyVerification) {
    return {
      score: 0,
      weight,
      details: ['No schema.org review data, DOM ratings, or verified third-party review widgets found.'],
      dataAvailable: false,
    };
  }

  // 3. Normalize ratings to 5.0 scale if bestRating differs
  let normalizedRating = meta.averageRating;
  if (meta.bestRating && meta.bestRating !== 5 && meta.bestRating > 0 && meta.averageRating > 0) {
    normalizedRating = Math.round(((meta.averageRating / meta.bestRating) * 5) * 10) / 10;
    details.push(`Normalized average rating to 5.0 scale: ${normalizedRating}/5 (original ${meta.averageRating}/${meta.bestRating}).`);
  }

  // 4. Source reporting & third-party verification bonuses
  if (hasThirdPartyVerification) {
    const platformNames = widgets.map((w) => w.name).join(', ');
    details.push(`Verified third-party review platform integration detected (${platformNames}).`);
  }

  if (meta.reviewDataFound) {
    const sourceLabel = meta.source === 'json-ld' ? 'JSON-LD' : meta.source === 'microdata' ? 'Microdata' : 'HTML DOM';
    details.push(`Found review data via ${sourceLabel}.`);
  }

  // 5. Volume and Rating Scoring Heuristics
  if (meta.ratingCount > 0 || normalizedRating > 0) {
    if (meta.ratingCount > 0 && meta.ratingCount < 5) {
      score -= 10;
      details.push(`Low volume of reviews (${meta.ratingCount}) (-10 points).`);
    } else if (meta.ratingCount >= 5) {
      details.push(`Healthy volume of reviews found (${meta.ratingCount}).`);
    }

    if (normalizedRating >= 4.9 && meta.ratingCount > 10) {
      if (!hasThirdPartyVerification) {
        score -= 15;
        details.push(`Suspiciously high average rating (${normalizedRating}/5) for volume of reviews without third-party verification (-15 points).`);
      } else {
        details.push(`High average rating (${normalizedRating}/5) supported by third-party review verification.`);
      }
    } else if (normalizedRating < 3.0 && normalizedRating > 0) {
      score -= 30;
      details.push(`Poor average review rating (${normalizedRating}/5) (-30 points).`);
    } else if (normalizedRating >= 3.0 && normalizedRating < 4.0) {
      score -= 10;
      details.push(`Mediocre average review rating (${normalizedRating}/5) (-10 points).`);
    } else if (normalizedRating > 0) {
      details.push(`Average review rating is ${normalizedRating}/5.`);
    }
  } else if (meta.reviewDataFound && meta.ratingCount === 0) {
    details.push('Found review elements, but aggregate rating count could not be determined.');
  }

  // 6. Individual Review Authenticity Analysis (Duplicates, Brevity, Date Clustering)
  if (meta.reviews.length > 1) {
    const seenTexts = new Set<string>();
    let duplicateCount = 0;

    for (const rev of meta.reviews) {
      if (rev.text && rev.text.length > 15) {
        const cleaned = rev.text.toLowerCase().replace(/\s+/g, ' ');
        if (seenTexts.has(cleaned)) {
          duplicateCount++;
        } else {
          seenTexts.add(cleaned);
        }
      }
    }

    if (duplicateCount > 0) {
      score -= 15;
      details.push(`Detected duplicate review content across ${duplicateCount} reviews (-15 points).`);
    }

    const textReviews = meta.reviews.filter((r) => r.text && r.text.length > 0);
    if (textReviews.length >= 4) {
      const genericCount = textReviews.filter((r) => (r.text?.length || 0) < 15).length;
      if (genericCount / textReviews.length > 0.5) {
        score -= 10;
        details.push(`High proportion of ultra-short/generic reviews detected (-10 points).`);
      }
    }

    const dateCounts: Record<string, number> = {};
    let maxSameDateCount = 0;
    for (const rev of meta.reviews) {
      if (rev.datePublished) {
        const dateStr = rev.datePublished.split('T')[0];
        dateCounts[dateStr] = (dateCounts[dateStr] || 0) + 1;
        if (dateCounts[dateStr] > maxSameDateCount) {
          maxSameDateCount = dateCounts[dateStr];
        }
      }
    }

    if (maxSameDateCount >= 4 && maxSameDateCount === meta.reviews.length) {
      score -= 10;
      details.push(`Suspicious date clustering: all ${maxSameDateCount} reviews were published on the exact same date (${Object.keys(dateCounts)[0]}) (-10 points).`);
    }
  }

  score = Math.max(0, Math.min(100, score));

  return {
    score,
    weight,
    details,
    dataAvailable: true,
  };
}
