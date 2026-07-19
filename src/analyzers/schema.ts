import { FetchResult, BucketResult } from '../core/types.js';

export function analyzeSchema(fetchResult: FetchResult): BucketResult {
  let score = 100;
  const weight = 25;
  const details: string[] = [];
  const { $ } = fetchResult;

  let hasOrgSchema = false;
  let hasAddress = false;
  let hasContact = false;
  let hasSocials = false;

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
      content = content.replace(/[\u0000-\u001F\u007F-\u009F]/g, "");

      const json = JSON.parse(content);
      
      const checkNode = (node: any) => {
        if (!node || typeof node !== 'object') return;
        
        const typeMatch = (t: string) => {
          if (!node['@type']) return false;
          return Array.isArray(node['@type']) ? node['@type'].includes(t) : node['@type'] === t;
        };
        
        if (
          typeMatch('Organization') || 
          typeMatch('LocalBusiness') || 
          typeMatch('ProfessionalService') ||
          typeMatch('Corporation')
        ) {
          hasOrgSchema = true;
          
          if (node.address) hasAddress = true;
          if (node.telephone || node.email || node.contactPoint) hasContact = true;
          if (node.sameAs && (Array.isArray(node.sameAs) ? node.sameAs.length > 0 : true)) hasSocials = true;
        }
        
        if (Array.isArray(node)) {
          node.forEach(checkNode);
        } else {
          Object.values(node).forEach(checkNode);
        }
      };

      checkNode(json);
    } catch {
      // Ignore
    }
  });

  if (!hasOrgSchema) {
    return {
      score: 0,
      weight,
      details: ['No organizational structured data (schema.org) found on page.'],
      dataAvailable: false
    };
  }

  details.push('Found Organizational/LocalBusiness structured data.');

  if (!hasAddress) {
    score -= 10;
    details.push('No physical address specified in schema (-10 points).');
  } else {
    details.push('Valid address data found in schema.');
  }

  if (!hasContact) {
    score -= 10;
    details.push('No contact info (email/phone) specified in schema (-10 points).');
  } else {
    details.push('Contact info found in schema.');
  }

  if (!hasSocials) {
    score -= 10;
    details.push('No social profiles (sameAs) linked in schema (-10 points).');
  } else {
    details.push('Social profiles correctly linked via schema.');
  }

  score = Math.max(0, Math.min(100, score));

  return {
    score,
    weight,
    details,
    dataAvailable: true
  };
}
