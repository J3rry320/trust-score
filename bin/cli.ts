#!/usr/bin/env node
import { Command } from 'commander';
import { analyze } from '../src/index.js';
import { startServer } from '../src/server.js';
import chalk from 'chalk';
import boxen from 'boxen';
import ora from 'ora';
import readline from 'readline';
import { loadConfig, saveConfig, getConfigPath } from '../src/utils/config.js';

const program = new Command();

const BUCKET_LABELS: Record<string, string> = {
  domainTrust: '🔒 Domain Trust',
  contentQuality: '📝 Content Quality',
  structuralTrust: '🏗️ Structural Trust',
  reviewAuthenticity: '⭐ Review Authenticity',
  schemaAuthenticity: '🔗 Schema Authenticity',
  imageIntelligence: '🖼️ Image Intelligence',
};

// Helper to draw a progress bar
function drawBar(score: number = 0): string {
  const safeScore = Math.max(0, Math.min(100, Number(score) || 0));
  const totalBars = 20;
  const filledBars = Math.round((safeScore / 100) * totalBars);
  const emptyBars = Math.max(0, totalBars - filledBars);

  let colorFn = chalk.red;
  if (safeScore >= 80) colorFn = chalk.green;
  else if (safeScore >= 50) colorFn = chalk.yellow;

  const filledStr = colorFn('█'.repeat(filledBars));
  const emptyStr = chalk.gray('░'.repeat(emptyBars));
  return `[${filledStr}${emptyStr}]`;
}

function getVerdict(score: number): { text: string; color: typeof chalk.green } {
  if (score >= 80) return { text: '✅ This site appears highly trustworthy.', color: chalk.green };
  if (score >= 50) return { text: '⚠️ Exercise caution, some trust signals are missing or weak.', color: chalk.yellow };
  return { text: '❌ This site shows significant red flags. Proceed with extreme caution.', color: chalk.red };
}

function formatDetailLine(detail: string): string {
  const lower = detail.toLowerCase();

  // Severe failures & penalty deductions > 20
  if (
    lower.includes('(-20 points)') ||
    lower.includes('(-25 points)') ||
    lower.includes('(-30 points)') ||
    lower.includes('(-40 points)') ||
    lower.includes('(-50 points)') ||
    lower.includes('whois lookup failed') ||
    lower.includes('failed to analyze') ||
    lower.includes('invalid') ||
    lower.includes('insecure') ||
    lower.includes('missing privacy policy and terms')
  ) {
    return chalk.red(`  ✗ ${detail}`);
  }

  // Warnings / Notices / Minor Deductions
  if (
    lower.includes('(-10 points)') ||
    lower.includes('(-15 points)') ||
    lower.includes('unusually high') ||
    lower.includes('low volume') ||
    lower.includes('low number') ||
    lower.includes('suspiciously') ||
    lower.includes('could not determine') ||
    lower.includes('no obvious') ||
    lower.includes('no physical') ||
    lower.includes('no contact info') ||
    lower.includes('no social') ||
    lower.includes('no schema') ||
    lower.includes('no organizational') ||
    lower.includes('no structured review') ||
    lower.includes('no exif metadata') ||
    lower.includes('deep image analysis enabled')
  ) {
    return chalk.yellow(`  ⚠ ${detail}`);
  }

  // Default Pass
  return chalk.green(`  ✓ ${detail}`);
}

program
  .name('trustscore')
  .description('Analyze any webpage and generate a 0-100 trust score using heuristics.')
  .version('v1');

program
  .command('web')
  .description('Start the TrustScore web dashboard')
  .option('-p, --port <number>', 'Port to listen on', '3000')
  .action((options) => {
    console.log(
      boxen(chalk.cyan.bold('🛡️ TrustScore Web Dashboard'), {
        padding: 1,
        margin: 1,
        borderStyle: 'round',
        borderColor: 'cyan',
      })
    );
    console.log(chalk.gray('Starting server...'));
    startServer(parseInt(options.port, 10));
  });

program
  .command('configure')
  .alias('config')
  .description('Configure default AI LLM provider, API key, and model settings')
  .option('-p, --provider <type>', 'AI Provider (openai, anthropic, groq, ollama)')
  .option('-k, --api-key <key>', 'API Key')
  .option('-m, --model <model>', 'Model name')
  .option('-b, --base-url <url>', 'Base URL for Ollama / proxy')
  .option('--show', 'Display current saved configuration')
  .action(async (options) => {
    if (options.show) {
      const current = loadConfig();
      const maskedKey = current.apiKey ? `${current.apiKey.substring(0, 5)}...${current.apiKey.slice(-4)}` : 'None';
      console.log(boxen(
        `${chalk.bold.cyan('⚙️ Current TrustScore Configuration')}\n\n` +
        `Config File: ${chalk.gray(getConfigPath())}\n\n` +
        `AI Provider : ${current.aiProvider ? chalk.green(current.aiProvider) : chalk.gray('Disabled')}\n` +
        `API Key     : ${chalk.yellow(maskedKey)}\n` +
        `Model       : ${current.model ? chalk.white(current.model) : chalk.gray('Default')}\n` +
        `Base URL    : ${current.baseUrl ? chalk.white(current.baseUrl) : chalk.gray('Default')}`,
        { padding: 1, borderStyle: 'round', borderColor: 'cyan' }
      ));
      return;
    }

    if (options.provider || options.apiKey || options.model || options.baseUrl) {
      saveConfig({
        aiProvider: options.provider as any,
        apiKey: options.apiKey,
        model: options.model,
        baseUrl: options.baseUrl,
      });
      console.log(chalk.green(`\n✅ Configuration updated and saved to ${getConfigPath()}\n`));
      return;
    }

    // Interactive prompt
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const question = (query: string) => new Promise<string>((resolve) => rl.question(query, resolve));

    console.log(boxen(chalk.bold.cyan('⚙️ Interactive TrustScore Configuration'), { padding: 1, borderStyle: 'round', borderColor: 'cyan' }));
    
    const current = loadConfig();
    console.log(chalk.gray('Press Enter to keep current value.\n'));

    const providerInput = await question(chalk.bold(`1. AI Provider (openai/anthropic/groq/ollama/none) [${current.aiProvider || 'none'}]: `));
    const selectedProvider = providerInput.trim().toLowerCase();
    
    let aiProvider = current.aiProvider;
    if (selectedProvider === 'none') aiProvider = '';
    else if (['openai', 'anthropic', 'groq', 'ollama'].includes(selectedProvider)) aiProvider = selectedProvider as any;

    const apiKeyInput = await question(chalk.bold(`2. API Key [${current.apiKey ? '********' : 'none'}]: `));
    const apiKey = apiKeyInput.trim() || current.apiKey;

    const modelInput = await question(chalk.bold(`3. Model Name [${current.model || 'default'}]: `));
    const model = modelInput.trim() || current.model;

    const baseUrlInput = await question(chalk.bold(`4. Base URL (Ollama/proxy) [${current.baseUrl || 'none'}]: `));
    const baseUrl = baseUrlInput.trim() || current.baseUrl;

    rl.close();

    saveConfig({
      aiProvider,
      apiKey,
      model,
      baseUrl,
    });

    console.log(chalk.green(`\n✅ Configuration saved successfully to ${getConfigPath()}\n`));
  });

program
  .argument('[url]', 'URL of the webpage to analyze (default behavior)')
  .option('--json', 'Output results in JSON format')
  .option('--provider <type>', 'AI Provider (openai, anthropic, groq, ollama)')
  .option('--api-key <key>', 'API Key for the AI Provider')
  .option('--model <model>', 'Model name for the AI Provider')
  .option('--base-url <url>', 'Base URL for Ollama or custom endpoints')
  .option('--deep-images', 'Fetch EXIF data for images (Slower but more accurate)')
  .action(async (url, options) => {
    // If no arguments were passed, display help
    if (!url && !process.argv.includes('web')) {
      program.help();
      return;
    }
    
    // Ignore if 'web' was somehow matched here, commander handles it above
    if (url === 'web') return;

    let aiProvider;
    
    if (options.provider) {
      aiProvider = {
        type: options.provider as 'openai' | 'anthropic' | 'groq' | 'ollama',
        apiKey: options.apiKey || process.env[`${options.provider.toUpperCase()}_API_KEY`],
        model: options.model,
        baseUrl: options.baseUrl
      };
    }

    let spinner;

    try {
      if (!options.json) {
        console.log(
          boxen(
            `${chalk.bold.cyan('🛡️ TrustScore v1')}\n${chalk.gray(`Analyzing ${url} ...`)}`,
            { padding: 1, margin: { top: 1, bottom: 1 }, borderStyle: 'round', borderColor: 'cyan' }
          )
        );
        spinner = ora('Fetching page and running analyzers...').start();
      }

      const result = await analyze(url, { 
        aiProvider,
        deepImages: options.deepImages
      });

      if (spinner) spinner.succeed('Analysis complete\n');

      if (options.json) {
        console.log(JSON.stringify(result, null, 2));
        return;
      }

      // Display overall score in a box
      const verdict = getVerdict(result.score);
      const verdictBox = boxen(
        `${chalk.bold('Score:')} ${verdict.color.bold(`${result.score}/100`)}  ·  ${chalk.gray(`Confidence: ${result.confidence}`)}\n\n${verdict.color(verdict.text)}`,
        { padding: 1, margin: { bottom: 1 }, borderStyle: 'round', borderColor: result.score >= 80 ? 'green' : result.score >= 50 ? 'yellow' : 'red' }
      );
      
      console.log(verdictBox);

      // Warning summary (if critical)
      if (result.warnings && result.warnings.length > 0) {
        const warningText = result.warnings.map((w: string) => `! ${w}`).join('\n');
        console.log(boxen(chalk.yellow(warningText), { title: 'Global Warnings', padding: 1, margin: { bottom: 1 }, borderColor: 'yellow' }));
      }

      for (const [key, bucket] of Object.entries(result.buckets)) {
        const label = BUCKET_LABELS[key] || key;
        const scoreStr = String(bucket.score).padStart(3, ' ');
        console.log(`${chalk.bold(label)}  ${chalk.gray('.'.repeat(Math.max(0, 30 - label.length)))}  ${chalk.bold(`${scoreStr}/100`)}`);
        console.log(`   ${drawBar(bucket.score as number)}`);
        
        (bucket.details as string[]).forEach(d => console.log(formatDetailLine(d)));
        console.log(); // blank line
      }

      if (result.aiRefinement) {
        const ai = result.aiRefinement;
        let aiBody = `${chalk.bold.magenta('🤖 Executive AI Qualitative Audit')}\n`;
        aiBody += `Adjusted Score: ${chalk.bold.magenta(`${ai.adjustedScore}/100`)}\n\n`;
        aiBody += `${chalk.gray(ai.summary || ai.rationale)}\n\n`;
        
        if (ai.keyStrengths && ai.keyStrengths.length > 0) {
          aiBody += `${chalk.bold.green('🟢 Key Trust Strengths:')}\n`;
          ai.keyStrengths.forEach((s: string) => { aiBody += `  ${chalk.green('✓')} ${s}\n`; });
          aiBody += `\n`;
        }

        if (ai.keyRisks && ai.keyRisks.length > 0) {
          aiBody += `${chalk.bold.red('🔴 Identified Risk Factors:')}\n`;
          ai.keyRisks.forEach((r: string) => { aiBody += `  ${chalk.red('✗')} ${r}\n`; });
          aiBody += `\n`;
        }

        if (ai.sentimentAnalysis) {
          aiBody += `${chalk.cyan(`Tone: ${ai.sentimentAnalysis.tone.toUpperCase()}  ·  Promotional Push: ${ai.sentimentAnalysis.promotionalPush.toUpperCase()}`)}`;
        }

        console.log(boxen(aiBody.trim(), { padding: 1, borderColor: 'magenta', borderStyle: 'round' }));
      }

      console.log(
        chalk.gray('─'.repeat(70)) + '\n' +
        chalk.gray(' 🛡️ TrustScore is an open-source website audit package.\n') +
        chalk.gray(' Crafted with ❤️ by ') + chalk.cyan.bold('Code Media Labs') + chalk.gray(' (') + chalk.cyan.underline('https://codemedialabs.in') + chalk.gray(')\n')
      );

    } catch (error: any) {
      if (spinner) spinner.fail('Analysis failed');
      console.error(chalk.red.bold('Error analyzing URL:'), error.message);
      process.exit(1);
    }
  });

program.parse();
