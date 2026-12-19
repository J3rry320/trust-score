# Scoring Methodology

The final 0-100 score is a weighted average of six dedicated buckets. The system uses an **intelligent adaptive scorer** to dynamically assign weights based on the specific type of webpage being analyzed.

## Adaptive Weights
- **Domain Trust**: 20-25%
- **Content Quality**: 20-25%
- **Technical & Structural Trust**: 20-25%
- **Image Intelligence**: 14-25%
- **Review Authenticity**: Up to 20% if aggregate review/rating schema is present.
- **Schema Authenticity**: Up to 15% if general organizational schema is present.

If both Review and Schema Authenticity data are present, weights adjust dynamically to provide a balanced analysis across all 6 buckets.

## Buckets

### 1. Domain Trust
- **TLD Reputation**: Penalizes high-risk TLDs (e.g., `.xyz`, `.tk`) by -30 points, and rewards trusted TLDs (e.g., `.gov`, `.edu`) by +20 points.
- **Structural Entropy**: Penalizes extremely long domains (>30 chars), excessive hyphens, and deeply nested subdomains.
- **HTTPS & TLS**: Enforces secure protocols (-50 for HTTP). Validates certificate trust (-30 for invalid).
  - **Expiry Check**: Penalizes certificates expiring in < 7 days (-15 points).
  - **Premium Issuer**: Rewards EV/OV certificates from premium CAs like DigiCert or GlobalSign (+10 points).
- **Domain Age & Expiration**: Checks WHOIS data.
  - **New Domains**: Newer than 30 days (-40 points). Newer than 180 days (-20 points).
  - **Burn & Churn**: Domains expiring in < 30 days are heavily penalized (-25 points).

### 2. Content Quality (Powered by Compromise NLP)
- **Readability**: Low readability (< grade 3 or ease > 95) or overly complex/dense readability (> grade 20) loses 10 points.
- **Vocabulary Diversity**: Low Type-Token Ratio (< 35% unique words on texts > 150 words), indicative of repetitive bot text, loses 10 points.
- **Keyword Stuffing**: High phrase repetition detected via 2-gram / 3-gram frequency analysis (> 3.5% phrase density) loses 15 points.
- **Scam & Phishing Triggers**: High-risk scam phrases ("double your money", "guaranteed profit/returns", "risk-free investment", "send bitcoin") lose 20 points.
- **Typography & Formatting Anomalies**: Excessive ALL CAPS shouting (> 18% uppercase letters) loses 10 points. Excessive dramatic punctuation (`!!!`, `$$$`, `???`) loses 10 points.
- **Urgency Lexicon**: High density of urgency/pressure language (e.g. "act now", "limited time") loses 20 points.
- **Superlative Lexicon**: High density of exaggerated claims (e.g. "miracle", "secret") loses 15 points.
- **Linguistic Red Flags**: High ratio of adjectives to nouns (> 0.8) loses 10 points.
- **Duplication**: Repetitive boilerplate sentences (detected via NLP sentence boundary analysis) lose 20 points.

### 3. Review Authenticity
- **Multi-Source Extraction**: Parses Schema.org `AggregateRating` and `Review` tags from nested JSON-LD arrays (`Product`, `LocalBusiness`, `Organization`, `Service`, `SoftwareApplication`, etc.), Microdata, and falls back to HTML DOM star ratings and testimonial elements.
- **Scale Normalization**: Automatically normalizes non-standard rating scales (e.g. 10-point or 100-point scales) down to a standard 5.0 rating scale.
- **Third-Party Verification**: Detects integrated widgets and badges from 12 major verified review platforms (Trustpilot, Google Customer Reviews, BBB, Yotpo, Judge.me, Okendo, Stamped.io, Bazaarvoice, Loox, Feefo, Sitejabber, ResellerRatings) to validate high ratings and award verification trust confirmation.
- **Volume & Rating Scoring**:
  - **Low Volume**: < 5 reviews loses 10 points.
  - **Suspicious Score**: Rating ≥ 4.9 with volume > 10 without verified third-party platform integration loses 15 points.
  - **Poor / Mediocre Ratings**: Rating < 3.0 loses 30 points; rating 3.0 to 3.9 loses 10 points.
- **Fraud & Anomaly Detection**:
  - **Duplicate Content**: Duplicate review text copied across reviews loses 15 points.
  - **Generic Spam / Brevity**: High proportion (> 50%) of ultra-short (< 15 chars) generic reviews loses 10 points.
  - **Date Clustering**: Unnatural review date clustering (all reviews published on the exact same date) loses 10 points.

### 4. Schema Authenticity
- Extracts Schema.org `Organization`, `LocalBusiness`, `ProfessionalService`, etc.
- Validates the presence of a real-world footprint:
  - **Address**: Checks for physical locations (-10 points if missing).
  - **Contact**: Checks for phone or email contact points (-10 points if missing).
  - **Social Profiles**: Checks `sameAs` for linked social profiles (-10 points if missing).

### 5. Technical & Structural Trust
- **Contact Info**: Missing email/phone/contact link in HTML loses 20 points.
- **Legal Pages**: Missing Privacy and Terms loses 25 points.
- **Mixed Content**: HTTP images on HTTPS loses 15 points.
- **Favicon**: Missing favicon loses 5 points.

### 6. Image Intelligence & Media Trust (Reported via `--deep-images`)
- **Alt Text Health**: Penalizes for missing alt text (> 50% missing, -10 points) or excessively long keyword stuffing (-10 points).
- **Placeholders**: Penalizes reliance on dummy image domains like `dummyimage.com` (-20 points).
- **Lazy Filenames**: Penalizes lazy filenames like `screenshot` or `untitled` (-10 points).
- **Hotlinking**: Penalizes heavy reliance on external images from non-CDN/non-free hosts (-15 points).
- **EXIF Metadata (Deep Mode)**: When `--deep-images` is enabled, fetches sampled images and verifies original EXIF camera metadata (+15 points positive trust signal if found).

## AI Refinement (Optional)
If an AI provider is configured, it is fed a text snippet and the heuristic score. The AI can adjust the final score by a maximum of **±15 points**. This hard cap ensures the score remains grounded in the heuristics and prevents prompt-injection manipulation.
