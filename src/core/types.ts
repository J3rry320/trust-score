export interface AIProviderOptions {
  type: 'openai' | 'anthropic' | 'groq' | 'ollama';
  apiKey?: string;
  baseUrl?: string;
  model?: string;
}

export interface TrustScoreOptions {
  aiProvider?: AIProviderOptions;
  timeoutMs?: number;
  userAgent?: string;
  deepImages?: boolean;
}

export interface BucketResult {
  score: number;
  weight: number;
  details: string[];
  dataAvailable: boolean;
}

export interface AISentimentAnalysis {
  tone: 'authoritative' | 'commercial' | 'sensational' | 'suspicious' | 'neutral';
  promotionalPush: 'low' | 'moderate' | 'aggressive';
}

export interface AIRefinement {
  adjustedScore: number;
  summary: string;
  keyStrengths: string[];
  keyRisks: string[];
  sentimentAnalysis?: AISentimentAnalysis;
  rationale: string;
}

export interface TrustScoreResult {
  score: number;
  confidence: 'low' | 'medium' | 'high';
  grade?: string;
  buckets: {
    domainTrust: BucketResult;
    contentQuality: BucketResult;
    reviewAuthenticity: BucketResult;
    schemaAuthenticity: BucketResult;
    structuralTrust: BucketResult;
    imageIntelligence: BucketResult;
  };
  aiRefinement?: AIRefinement;
  warnings: string[];
}

export interface FetchResult {
  url: string;
  html: string;
  $: import('cheerio').CheerioAPI;
  text: string;
  headers: Headers;
  status: number;
}
