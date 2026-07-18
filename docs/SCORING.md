# Scoring Methodology

The final 0-100 score is a weighted average of up to five buckets. The system uses an **intelligent adaptive scorer** to dynamically assign weights based on the specific type of webpage being analyzed.

## Adaptive Weights
- **Domain Trust**: Base 25% (scales up if schema/reviews are missing)
- **Content Quality**: Base 25% (scales up if schema/reviews are missing)
- **Technical & Structural Trust**: Base 25% (scales up if schema/reviews are missing)
- **Review Authenticity**: Up to 25% if aggregate review/rating schema is present.
- **Schema Authenticity**: Up to 15% if general organizational schema is present.

If both Review and Schema Authenticity data are present, weights adjust dynamically (e.g., 15% Review, 10% Schema) to provide a balanced analysis.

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
- **Readability**: Very low readability (< grade 4) loses 15 points. Very high (> grade 16) loses 10 points.
- **Urgency Lexicon**: High density of manipulative words (e.g., "act now") loses 20 points.
- **Superlative Lexicon**: High density of exaggerated claims (e.g., "miracle") loses 15 points.
- **Linguistic Red Flags**: High ratio of adjectives to nouns, or excessive use of imperative verbs mixed with urgency, loses points.
- **Duplication**: Repetitive boilerplate sentences (detected via NLP sentence boundary analysis) lose 20 points.

### 3. Review Authenticity
- Extracts Schema.org `AggregateRating` and `Review` tags (supports JSON-LD arrays and Microdata).
- **Low Volume**: < 5 reviews loses 10 points.
- **Suspicious Score**: Average > 4.9 with volume loses 15 points. Average < 3.0 loses 30 points.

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
- **Image Intelligence**:
  - **Alt Text**: Penalizes for missing alt text (-10 points) or excessively long keyword stuffing (-10 points).
  - **Placeholders**: Penalizes reliance on dummy image domains like `dummyimage.com` (-20 points).
  - **Filenames**: Penalizes lazy, messy filenames like `screenshot` or `whatsapp` (-10 points).
  - **Hotlinking**: Penalizes heavy reliance on external images from non-CDN/non-free hosts (-15 points).
  - **EXIF (Deep Mode)**: With `--deep-images`, fetches images and checks for EXIF data (+15 points if found).

## AI Refinement (Optional)
If an AI provider is configured, it is fed a text snippet and the heuristic score. The AI can adjust the final score by a maximum of **±15 points**. This hard cap ensures the score remains grounded in the heuristics and prevents prompt-injection manipulation.
