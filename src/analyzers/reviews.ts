import { FetchResult, BucketResult } from '../core/types.js';

export function analyzeReviews(fetchResult: FetchResult): BucketResult {
  let score = 100;
  let weight = 25;
  const details: string[] = [];
  const { $ } = fetchResult;

  let reviewDataFound = false;
  let averageRating = 0;
  let ratingCount = 0;

  // Attempt to find schema.org JSON-LD
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      let content = '';
      if ('children' in el && el.children.length > 0) {
        content = (el.children[0] as any).data || '';
      }
      if (!content) {
        content = $(el).html() || $(el).text() || '{}';
      }
      
      // Clean up common bad formatting (control chars) before parsing
      content = content.replace(/[\u0000-\u001F\u007F-\u009F]/g, "");

      const json = JSON.parse(content);
      
      const checkNode = (node: any) => {
        if (!node || typeof node !== 'object') return;
        
        const typeMatch = (t: string) => {
          if (!node['@type']) return false;
          return Array.isArray(node['@type']) ? node['@type'].includes(t) : node['@type'] === t;
        };
        
        if (typeMatch('AggregateRating')) {
          reviewDataFound = true;
          const rValue = parseFloat(node.ratingValue || '0');
          const rCount = parseInt(node.reviewCount || node.ratingCount || '0', 10);
          if (!isNaN(rValue) && rValue > 0) averageRating = Math.max(averageRating, rValue);
          if (!isNaN(rCount) && rCount > 0) ratingCount = Math.max(ratingCount, rCount);
        } 
        if (typeMatch('Review')) {
          reviewDataFound = true; 
        } 
        
        if (Array.isArray(node)) {
          node.forEach(checkNode);
        } else {
          Object.values(node).forEach(checkNode);
        }
      };

      checkNode(json);
    } catch (e) {
      // Ignore parse errors on individual scripts
    }
  });

  // Attempt to find Microdata if JSON-LD wasn't found or was incomplete
  if (!reviewDataFound || ratingCount === 0) {
    const aggRatingEl = $('[itemtype*="schema.org/AggregateRating"], [itemtype*="schema.org/Product"] [itemprop="aggregateRating"]');
    if (aggRatingEl.length > 0) {
      reviewDataFound = true;
      const rValue = aggRatingEl.find('[itemprop="ratingValue"]').text() || aggRatingEl.find('[itemprop="ratingValue"]').attr('content');
      const rCount = aggRatingEl.find('[itemprop="reviewCount"]').text() || aggRatingEl.find('[itemprop="reviewCount"]').attr('content') || aggRatingEl.find('[itemprop="ratingCount"]').text() || aggRatingEl.find('[itemprop="ratingCount"]').attr('content');
      if (rValue) averageRating = parseFloat(rValue) || averageRating;
      if (rCount) ratingCount = parseInt(rCount, 10) || ratingCount;
    } else if ($('[itemtype*="schema.org/Review"]').length > 0) {
      reviewDataFound = true;
    }
  }

  if (!reviewDataFound) {
    return {
      score: 0,
      weight, // Will be redistributed by scoringEngine
      details: ['No schema.org review or rating data found (this is normal if the site does not feature reviews).'],
      dataAvailable: false
    };
  }

  details.push('Found structured review data (JSON-LD).');

  if (ratingCount > 0) {
    if (ratingCount < 5) {
      score -= 10;
      details.push(`Low number of reviews (${ratingCount}) (-10 points).`);
    } else {
      details.push(`Healthy volume of reviews found (${ratingCount}).`);
    }

    if (averageRating >= 4.9 && ratingCount > 10) {
      score -= 15;
      details.push(`Suspiciously high average rating (${averageRating}) for volume of reviews (-15 points).`);
    } else if (averageRating < 3.0) {
      score -= 30;
      details.push(`Poor average rating (${averageRating}) (-30 points).`);
    } else {
      details.push(`Average rating is ${averageRating}.`);
    }
  } else {
     details.push('Found review schema but no aggregate rating count could be parsed.');
  }

  score = Math.max(0, Math.min(100, score));

  return {
    score,
    weight,
    details,
    dataAvailable: true
  };
}
