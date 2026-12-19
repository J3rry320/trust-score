import { analyzeDomain } from './analyzers/domain.js';
import { analyzeImages } from './analyzers/images.js';
import { analyzeReviews } from './analyzers/reviews.js';
import { analyzeStructure } from './analyzers/structure.js';
import { analyzeText } from './analyzers/text.js';
import { fetchPage } from './core/fetchPage.js';
import { calculateFinalScore, getGrade } from './core/scoringEngine.js';
import { TrustScoreOptions, TrustScoreResult } from './core/types.js';
import { isValidUrl } from './utils/urlValidator.js';
import { loadConfig } from './utils/config.js';

export * from './core/types.js';

function withTimeout<T>(promise: Promise<T>, ms: number, label: string, fallback: T, warnings?: string[]): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms))
  ]).catch((error: Error): T => {
    if (warnings) {
      warnings.push(`${label}: ${error.message}`);
    }
    return fallback;
  });
}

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
        imageIntelligence: { score: 0, weight: 0, details: ['Invalid or unresolvable URL format.'], dataAvailable: false },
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
        imageIntelligence: {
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
      withTimeout(analyzeDomain(fetchResult.url), 15000, 'Domain analysis', { score: 0, weight: 0, details: ['Domain analysis timed out.'], dataAvailable: false }, warnings),
      withTimeout(Promise.resolve(analyzeStructure(fetchResult)), 15000, 'Structure analysis', { score: 0, weight: 0, details: ['Structure analysis timed out.'], dataAvailable: false }, warnings),
      withTimeout(Promise.resolve(analyzeText(fetchResult)), 15000, 'Text analysis', { score: 0, weight: 0, details: ['Text analysis timed out.'], dataAvailable: false }, warnings),
      withTimeout(Promise.resolve(analyzeReviews(fetchResult)), 15000, 'Review analysis', { score: 0, weight: 0, details: ['Review analysis timed out.'], dataAvailable: false }, warnings),
      withTimeout((async () => (await import('./analyzers/schema.js')).analyzeSchema(fetchResult))(), 15000, 'Schema analysis', { score: 0, weight: 0, details: ['Schema analysis timed out.'], dataAvailable: false }, warnings),
      withTimeout(analyzeImages(fetchResult, options), options?.deepImages ? 30000 : 15000, 'Image analysis', { score: 0, weight: 0, details: ['Image analysis timed out.'], dataAvailable: false }, warnings),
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
    grade: getGrade(baseResult.score),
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
      const bucketSummary = Object.entries(finalResult.buckets)
        .map(([key, bucket]) => `${key}: ${bucket.score}/100 (weight: ${bucket.weight}%) - ${bucket.details.slice(0, 3).join('; ')}`)
        .join('\n');
      const enrichedContext = `Page Text Snippet:\n\n${snippet}\n\n---\nHeuristic Bucket Summary:\n${bucketSummary}`;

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
          enrichedContext
        );
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
      finalResult.warnings.push(`AI Refinement failed: ${error.message}`);
    }
  }

  return finalResult;
}
