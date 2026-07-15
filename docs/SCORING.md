# Scoring Methodology

The final 0-100 score is a weighted average of four main buckets. If review data is unavailable, its weight is redistributed across the remaining three.

## Weights
- **Domain Trust**: 25%
- **Content Quality**: 25%
- **Review Authenticity**: 25%
- **Technical & Structural Trust**: 25%

## Buckets

### 1. Domain Trust
- **HTTPS**: Enforces secure protocols (-50 for HTTP).
- **Domain Age**: Checks WHOIS. Newer than 30 days (-40 points). Newer than 180 days (-20 points).

### 2. Content Quality
- **Readability**: Very low readability (< grade 4) loses 15 points. Very high (> grade 16) loses 10 points.
- **Urgency Lexicon**: High density of manipulative words (e.g., "act now") loses 20 points.
- **Superlative Lexicon**: High density of exaggerated claims (e.g., "miracle") loses 15 points.
- **Duplication**: Repetitive boilerplate sentences lose 20 points.

### 3. Review Authenticity
- Extracts Schema.org `AggregateRating`.
- **Low Volume**: < 5 reviews loses 10 points.
- **Suspicious Score**: Average > 4.9 with volume loses 15 points. Average < 3.0 loses 30 points.

### 4. Technical & Structural Trust
- **Contact Info**: Missing email/phone/contact link loses 20 points.
- **Legal Pages**: Missing Privacy and Terms loses 25 points.
- **Mixed Content**: HTTP images on HTTPS loses 15 points.
- **Favicon**: Missing favicon loses 5 points.

## AI Refinement (Optional)
If an AI provider is configured, it is fed a text snippet and the heuristic score. The AI can adjust the final score by a maximum of **±15 points**. This hard cap ensures the score remains grounded in the heuristics and prevents prompt-injection manipulation.
