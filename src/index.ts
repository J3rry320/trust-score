import { analyzeDomain } from './analyzers/domain.js';
import { analyzeImages } from './analyzers/images.js';
import { analyzeReviews } from './analyzers/reviews.js';
import { analyzeStructure } from './analyzers/structure.js';
import { analyzeText } from './analyzers/text.js';
import { fetchPage } from './core/fetchPage.js';
import { calculateFinalScore } from './core/scoringEngine.js';
import { TrustScoreOptions, TrustScoreResult } from './core/types.js';
import { isValidUrl } from './utils/urlValidator.js';
import { loadConfig } from './utils/config.js';

export * from './core/types.js';

export async function analyze(
  url: string,
  options: TrustScoreOptions = {}
): Promise<TrustScoreResult> {
  const warnings: string[] = [];

  if (!url || typeof url !== 'string' || !isValidUrl(url)) {
    return {
      score: 0,
      confidence: 'low',
      buckets: {
        domainTrust: { score: 0, weight: 0, details: ['Invalid or unresolvable URL format.'], dataAvailable: false },
        contentQuality: { score: 0, weight: 0, details: ['Invalid or unresolvable URL format.'], dataAvailable: false },
        structuralTrust: { score: 0, weight: 0, details: ['Invalid or unresolvable URL format.'], dataAvailable: false },
        reviewAuthenticity: { score: 0, weight: 0, details: ['Invalid or unresolvable URL format.'], dataAvailable: false },
        schemaAuthenticity: { score: 0, weight: 0, details: ['Invalid or unresolvable URL format.'], dataAvailable: false },
      },
      warnings: [`Invalid URL format provided: "${url}". Please enter a valid website domain.`],
    };
  }

  let targetUrl = url.trim();
  if (!/^https?:\/\//i.test(targetUrl)) {
    targetUrl = `https://${targetUrl}`;
  }

  // 1. Fetch
  let fetchResult;
  try {
    fetchResult = await fetchPage(targetUrl, options);
    // Check if JS rendered warning needed
    if (
      fetchResult.html.includes('<div id="root"></div>') ||
      fetchResult.html.includes('<div id="app"></div>')
    ) {
      warnings.push(
        'Page appears to be an SPA (Single Page Application). Without JS rendering, content analysis may be incomplete.'
      );
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    return {
      score: 0,
      confidence: 'low',
      buckets: {
        domainTrust: { score: 0, weight: 0, details: ['Fetch failed.'], dataAvailable: false },
        contentQuality: { score: 0, weight: 0, details: ['Fetch failed.'], dataAvailable: false },
        structuralTrust: { score: 0, weight: 0, details: ['Fetch failed.'], dataAvailable: false },
        reviewAuthenticity: {
          score: 0,
          weight: 0,
          details: ['Fetch failed.'],
          dataAvailable: false,
        },
        schemaAuthenticity: {
          score: 0,
          weight: 0,
          details: ['Fetch failed.'],
          dataAvailable: false,
        },
      },
      warnings: [`Failed to fetch URL: ${error.message}`],
    };
  }

  // 2. Analyze all buckets
  const [domainBucket, structureBucket, textBucket, reviewBucket, schemaBucket, imagesBucket] =
    await Promise.all([
      analyzeDomain(fetchResult.url),
      analyzeStructure(fetchResult),
      analyzeText(fetchResult),
      analyzeReviews(fetchResult),
      (await import('./analyzers/schema.js')).analyzeSchema(fetchResult),
      analyzeImages(fetchResult, options),
    ]);

  // 3. Score
  const baseResult = calculateFinalScore(
    domainBucket,
    textBucket,
    structureBucket,
    reviewBucket,
    schemaBucket,
    imagesBucket
  );

  const finalResult: TrustScoreResult = {
    ...baseResult,
    warnings,
  };

  // 4. AI Refinement
  let aiConfig = options.aiProvider;
  if (!aiConfig || !aiConfig.type) {
    const saved = loadConfig();
    if (saved.aiProvider) {
      aiConfig = {
        type: saved.aiProvider as any,
        apiKey: saved.apiKey || process.env[`${saved.aiProvider.toUpperCase()}_API_KEY`],
        model: saved.model,
        baseUrl: saved.baseUrl,
      };
    }
  }

  if (aiConfig && aiConfig.type) {
    try {
      const snippetLength = 2000;
      const snippet = fetchResult.text.substring(0, snippetLength);

      let adapter;
      if (aiConfig.type === 'openai') {
        adapter = (await import('./ai/openai.js')).openaiAdapter;
      } else if (aiConfig.type === 'anthropic') {
        adapter = (await import('./ai/anthropic.js')).anthropicAdapter;
      } else if (aiConfig.type === 'groq') {
        adapter = (await import('./ai/groq.js')).groqAdapter;
      } else if (aiConfig.type === 'ollama') {
        adapter = (await import('./ai/ollama.js')).ollamaAdapter;
      }

      if (adapter) {
        finalResult.aiRefinement = await adapter.refineScore(
          aiConfig,
          finalResult,
          snippet
        );
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
      finalResult.warnings.push(`AI Refinement failed: ${error.message}`);
    }
  }

  return finalResult;
}
