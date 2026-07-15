import readability from 'text-readability';
import nlp from 'compromise';
import { BucketResult, FetchResult } from '../core/types.js';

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

  // 1. Readability
  try {
    const fleschKincaidGrade = readability.fleschKincaidGrade(text);
    const readingEase = readability.fleschReadingEase(text);
    
    if (fleschKincaidGrade < 4 || readingEase > 90) {
      score -= 15;
      details.push(
        `Readability level is extremely low (Grade ${fleschKincaidGrade}, Ease ${readingEase}), often indicative of thin or spammy content (-15 points).`
      );
    } else if (fleschKincaidGrade > 16 || readingEase < 30) {
      score -= 10;
      details.push(
        `Readability level is unusually high/complex (Grade ${fleschKincaidGrade}, Ease ${readingEase}), might be obfuscated or keyword stuffed (-10 points).`
      );
    } else {
      details.push(`Standard readability level detected (Grade ${fleschKincaidGrade}, Ease ${readingEase}).`);
    }
  } catch {
    details.push('Could not calculate readability metrics.');
  }

  // Compromise NLP parsing
  const doc = nlp(text);
  const wordCount = doc.terms().length || text.split(/\s+/).length;

  // 2. Urgency and Superlatives (NLP based)
  // Instead of hardcoded lexicons, we use NLP matching rules
  const superlativeCount = doc.match('#Superlative').length;
  // Match aggressive sales tactics: imperative verbs followed by time/urgency words or absolute guarantees
  const urgencyCount = doc.match('#Imperative (now|today|fast|hurry|soon|immediately|instant|only)').length + 
                       doc.match('(guaranteed|100%|risk-free|magic|secret|exclusive|last chance|limited time)').length;

  const urgencyDensity = wordCount > 0 ? (urgencyCount / wordCount) * 100 : 0;
  const superlativeDensity = wordCount > 0 ? (superlativeCount / wordCount) * 100 : 0;

  if (urgencyDensity > 1) {
    score -= 20;
    details.push(`High density of urgency/pressure language detected (-20 points).`);
  } else if (urgencyCount > 0) {
    details.push(
      `Some urgency language detected (${urgencyCount} instances), but within acceptable limits.`
    );
  } else {
    details.push('No manipulative urgency language detected.');
  }

  if (superlativeDensity > 2) {
    score -= 15;
    details.push(`High density of superlatives/exaggerated claims detected (-15 points).`);
  } else if (superlativeCount > 0) {
    details.push(
      `Some superlatives detected (${superlativeCount} instances), but within acceptable limits.`
    );
  }

  // 3. NLP Linguistic Checks (Adjective density)
  const adjectivesCount = doc.adjectives().length;
  const nounsCount = doc.nouns().length;
  const adjectiveDensity = nounsCount > 0 ? adjectivesCount / nounsCount : 0;
  
  if (adjectiveDensity > 0.8) {
     score -= 10;
     details.push('Unusually high ratio of adjectives to nouns, often indicative of exaggerated claims (-10 points).');
  }

  // 4. Boilerplate / Duplication detection using NLP sentence boundary detection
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
