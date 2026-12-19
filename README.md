# trustscore

> Analyze any webpage and generate a 0-100 trust score using heuristics, with optional LLM-powered refinement.

A project by **Code Media Labs**. Hire us at [codemedialabs.in/contact](https://codemedialabs.in/contact).

[https://github.com/J3rry320/trustscore](https://github.com/J3rry320/trustscore)

`trustscore` is an open-source package that fetches a URL and grades its credibility based on domain age, SSL certificates, content readability, manipulative language, structural elements, and available reviews.

**Zero AI dependencies required.** Heuristics alone produce a highly usable score. An optional AI refinement step can be enabled if you plug in your own API key (OpenAI, Anthropic, Groq, or local Ollama).

## Installation

```bash
npm install trustscore
```

## Quick Start (Programmatic API)

```typescript
import { analyze } from 'trustscore';

const result = await analyze('https://example.com');

console.log(`Score: ${result.score}/100`);
console.log(`Confidence: ${result.confidence}`);
```

### With Optional AI Refinement

```typescript
const result = await analyze('https://example.com', {
  aiProvider: {
    type: 'anthropic', // 'openai' | 'anthropic' | 'groq' | 'ollama'
    apiKey: process.env.ANTHROPIC_API_KEY
  }
});

console.log(`AI Adjusted Score: ${result.aiRefinement?.adjustedScore}`);
console.log(`Rationale: ${result.aiRefinement?.rationale}`);
```

## CLI Usage

You can use the CLI without installing via `npx`:

```bash
npx trustscore analyze https://example.com
```

With AI refinement and JSON output:

```bash
npx trustscore analyze https://example.com --provider groq --api-key $GROQ_API_KEY --json
```

## Scoring Methodology
See [SCORING.md](./docs/SCORING.md) for a detailed breakdown of the weighting and rules used.

## Roadmap (v2)
- Reverse image search / stock photo detection
- Headless browser rendering for JS-heavy sites
- Historical Wayback Machine diffing

## Contributing
See [CONTRIBUTING.md](./CONTRIBUTING.md).

## License
MIT
