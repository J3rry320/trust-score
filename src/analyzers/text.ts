import readability from 'text-readability';
import nlp from 'compromise';
import { BucketResult, FetchResult } from '../core/types.js';

const SCAM_TRIGGER_PATTERNS = [
  { pattern: /double\s+(?:your|my)\s+(?:money|investment|crypto|btc|coins)/i, label: 'double your money/crypto' },
  { pattern: /guaranteed\s+(?:profit|returns?|passive\s+income|100%|payout)/i, label: 'guaranteed profit/returns' },
  { pattern: /risk-free\s+(?:investment|returns?|profit|income)/i, label: 'risk-free investment' },
  { pattern: /send\s+(?:bitcoin|btc|crypto|eth|wire\s+transfer|gift\s+cards?)\s+(?:to|now)/i, label: 'unsolicited crypto/wire transfer request' },
  { pattern: /claim\s+your\s+(?:prize|reward|free\s+gift|bonus\s+now)/i, label: 'claim prize/reward trigger' },
  { pattern: /congratulations!?,?\s*you\s+(?:have\s+been\s+selected|won)/i, label: 'congratulations winner trigger' },
  { pattern: /unlimited\s+(?:free\s+money|cash|returns)/i, label: 'unlimited free money claim' },
];

const STOP_WORDS = new Set([
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i', 'it', 'for', 'not', 'on', 'with', 'he', 'as',
  'you', 'do', 'at', 'this', 'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her', 'she', 'or', 'an', 'will',
  'my', 'one', 'all', 'would', 'there', 'their', 'what', 'so', 'up', 'out', 'if', 'about', 'who', 'get', 'which',
  'go', 'me', 'when', 'make', 'can', 'like', 'time', 'no', 'just', 'him', 'know', 'take', 'people', 'into', 'year',
  'your', 'good', 'some', 'could', 'them', 'see', 'other', 'than', 'then', 'now', 'look', 'only', 'come', 'its',
  'over', 'think', 'also', 'back', 'after', 'use', 'two', 'how', 'our', 'work', 'first', 'well', 'way', 'even'
]);

/**
 * Calculate Type-Token Ratio (TTR) for vocabulary richness
 */
function calculateVocabularyDiversity(text: string): { ttr: number; totalWords: number } {
  const words = text.toLowerCase().match(/\b[a-z]{3,}\b/g) || [];
  if (words.length === 0) return { ttr: 1, totalWords: 0 };
  const uniqueWords = new Set(words).size;
  return {
    ttr: uniqueWords / words.length,
    totalWords: words.length,
  };
}

/**
 * Detect keyword stuffing using n-gram phrase frequency analysis
 */
function detectKeywordStuffing(text: string): string | null {
  const cleanTokens = (text.toLowerCase().match(/\b[a-z]{3,}\b/g) || []).filter((w) => !STOP_WORDS.has(w));
  if (cleanTokens.length < 30) return null;

  const nGrams: Record<string, number> = {};
  let totalNGrams = 0;

  // 2-gram and 3-gram frequencies
  for (let i = 0; i < cleanTokens.length - 1; i++) {
    const bigram = `${cleanTokens[i]} ${cleanTokens[i + 1]}`;
    nGrams[bigram] = (nGrams[bigram] || 0) + 1;
    totalNGrams++;

    if (i < cleanTokens.length - 2) {
      const trigram = `${cleanTokens[i]} ${cleanTokens[i + 1]} ${cleanTokens[i + 2]}`;
      nGrams[trigram] = (nGrams[trigram] || 0) + 1;
      totalNGrams++;
    }
  }

  for (const [phrase, count] of Object.entries(nGrams)) {
    if (count >= 4 && count / totalNGrams > 0.035) {
      return phrase;
    }
  }

  return null;
}

export function analyzeText(fetchResult: FetchResult): BucketResult {
  let score = 100;
  const weight = 25; // Content Quality
  const details: string[] = [];
  const { text } = fetchResult;

  if (!text || text.length < 100) {
    return {
      score: 0,
      weight,
      details: ['Page contains too little text to analyze reliably (< 100 chars).'],
      dataAvailable: false,
    };
  }

  // Compromise NLP parsing
  const doc = nlp(text);
  const wordCount = doc.terms().length || text.split(/\s+/).length;
  const isShortText = wordCount < 250;

  // 1. Readability (Flesch-Kincaid & Reading Ease)
  try {
    const fleschKincaidGrade = Math.round(readability.fleschKincaidGrade(text) * 10) / 10;
    const readingEase = Math.round(readability.fleschReadingEase(text) * 10) / 10;

    if (isNaN(fleschKincaidGrade) || isNaN(readingEase)) {
      details.push('Readability metrics could not be computed (text may be too short or unconventional).');
    } else if (!isShortText) {
      if (fleschKincaidGrade < 3 || readingEase > 95) {
        score -= 10;
        details.push(
          `Readability level is extremely low (Grade ${fleschKincaidGrade}, Ease ${readingEase}), often indicative of thin or spammy content (-10 points).`
        );
      } else if (fleschKincaidGrade > 20 || (readingEase < 10 && fleschKincaidGrade > 16)) {
        score -= 10;
        details.push(
          `Readability level is unusually complex/dense (Grade ${fleschKincaidGrade}, Ease ${readingEase}), might be obfuscated or keyword stuffed (-10 points).`
        );
      } else {
        details.push(`Standard readability level detected (Grade ${fleschKincaidGrade}, Ease ${readingEase}).`);
      }
    } else {
      details.push(`Concise, standard readability level detected (Grade ${fleschKincaidGrade}, Ease ${readingEase}).`);
    }
  } catch {
    details.push('Could not calculate readability metrics.');
  }

  // 2. Vocabulary Diversity (Type-Token Ratio / TTR)
  const { ttr, totalWords } = calculateVocabularyDiversity(text);
  if (totalWords >= 150 && ttr < 0.35) {
    score -= 10;
    details.push(`Low vocabulary diversity (Type-Token Ratio: ${(ttr * 100).toFixed(1)}%), often indicative of repetitive bot text (-10 points).`);
  }

  // 3. Keyword Stuffing & N-Gram Repetition
  const stuffedPhrase = detectKeywordStuffing(text);
  if (stuffedPhrase) {
    score -= 15;
    details.push(`High phrase repetition detected (keyword stuffing trigger on "${stuffedPhrase}") (-15 points).`);
  }

  // 4. Scam & Phishing Red-Flag Triggers
  const detectedScamTriggers: string[] = [];
  for (const trigger of SCAM_TRIGGER_PATTERNS) {
    if (trigger.pattern.test(text)) {
      detectedScamTriggers.push(trigger.label);
    }
  }

  if (detectedScamTriggers.length > 0) {
    score -= 20;
    details.push(`High-risk scam/phishing trigger language detected (${detectedScamTriggers.join(', ')}) (-20 points).`);
  }

  // 5. Typography Anomalies (ALL CAPS shouting & Excessive Punctuation)
  const letters = text.replace(/[^a-zA-Z]/g, '');
  if (letters.length > 200) {
    const uppercaseCount = (text.match(/[A-Z]/g) || []).length;
    const uppercaseRatio = uppercaseCount / letters.length;
    if (uppercaseRatio > 0.18) {
      score -= 10;
      details.push(`Excessive uppercase/shouting text density (${(uppercaseRatio * 100).toFixed(1)}% uppercase) (-10 points).`);
    }
  }

  const dramaticPunctuation = text.match(/!{2,}|\${2,}|\?{2,}|\*{3,}/g) || [];
  if (dramaticPunctuation.length >= 3) {
    score -= 10;
    details.push(`Excessive dramatic punctuation detected (${dramaticPunctuation.length} instances of !!!, $$, ???) (-10 points).`);
  }

  // 6. Urgency and Superlatives (Compromise NLP)
  const superlativeCount = doc.match('#Superlative').length;
  const urgencyCount =
    doc.match('#Imperative (now|today|fast|hurry|soon|immediately|instant|only)').length +
    doc.match('(guaranteed|100%|risk-free|magic|secret|exclusive|last chance|limited time)').length;

  const urgencyDensity = wordCount > 0 ? (urgencyCount / wordCount) * 100 : 0;
  const superlativeDensity = wordCount > 0 ? (superlativeCount / wordCount) * 100 : 0;

  if (urgencyDensity > 1) {
    score -= 20;
    details.push(`High density of urgency/pressure language detected (-20 points).`);
  } else if (urgencyCount > 0) {
    details.push(`Some urgency language detected (${urgencyCount} instances), but within acceptable limits.`);
  } else {
    details.push('No manipulative urgency language detected.');
  }

  if (superlativeDensity > 2) {
    score -= 15;
    details.push(`High density of superlatives/exaggerated claims detected (-15 points).`);
  } else if (superlativeCount > 0) {
    details.push(`Some superlatives detected (${superlativeCount} instances), but within acceptable limits.`);
  }

  // 7. NLP Linguistic Checks (Adjective density)
  const adjectivesCount = doc.adjectives().length;
  const nounsCount = doc.nouns().length;
  const adjectiveDensity = nounsCount > 5 ? adjectivesCount / nounsCount : 0;

  if (adjectiveDensity > 0.8) {
    score -= 10;
    details.push('Unusually high ratio of adjectives to nouns, often indicative of exaggerated claims (-10 points).');
  }

  // 8. Boilerplate / Duplication detection
  const sentences = doc.sentences().out('array');
  const sentenceCounts: Record<string, number> = {};
  let duplicateSentences = 0;

  for (const s of sentences) {
    const trimmed = s.trim();
    if (trimmed.length > 20) {
      sentenceCounts[trimmed] = (sentenceCounts[trimmed] || 0) + 1;
      if (sentenceCounts[trimmed] === 2) {
        duplicateSentences++;
      }
    }
  }

  if (duplicateSentences > 5) {
    score -= 20;
    details.push(`High amount of duplicate sentences/boilerplate detected (-20 points).`);
  } else if (duplicateSentences > 0) {
    details.push(`Minor sentence duplication detected.`);
  }

  score = Math.max(0, Math.min(100, score));

  return {
    score,
    weight,
    details,
    dataAvailable: true,
  };
}
