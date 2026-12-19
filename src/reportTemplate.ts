import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

function escapeHtml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

function loadTemplate(filename: string): string {
  const possiblePaths: string[] = [];

  try {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    possiblePaths.push(path.join(__dirname, 'templates', filename));
    possiblePaths.push(path.join(__dirname, '..', 'templates', filename));
  } catch {
    console.log('Error reading the Html file');
  }

  possiblePaths.push(path.join(process.cwd(), 'src', 'templates', filename));
  possiblePaths.push(path.join(process.cwd(), 'dist', 'src', 'templates', filename));
  possiblePaths.push(path.join(process.cwd(), 'dist', 'templates', filename));

  for (const p of possiblePaths) {
    if (fs.existsSync(p)) {
      return fs.readFileSync(p, 'utf-8');
    }
  }

  throw new Error(`Template file ${filename} not found in paths: ${possiblePaths.join(', ')}`);
}

export const getLandingPageTemplate = () => loadTemplate('landing.html');
export const landingPageTemplate = getLandingPageTemplate();

// SVG Icons
const SVG_ICONS = {
  lock: `<svg width="20" height="20" fill="none" stroke="#2563eb" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>`,
  document: `<svg width="20" height="20" fill="none" stroke="#2563eb" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>`,
  structure: `<svg width="20" height="20" fill="none" stroke="#2563eb" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5m0 0v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path></svg>`,
  star: `<svg width="20" height="20" fill="none" stroke="#2563eb" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"></path></svg>`,
  link: `<svg width="20" height="20" fill="none" stroke="#2563eb" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"></path></svg>`,
  image: `<svg width="20" height="20" fill="none" stroke="#2563eb" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>`,

  // Badge icons
  check: `<svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"></path></svg>`,
  alert: `<svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>`,
  xCircle: `<svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>`,
};

export const generateSettingsPageHtml = (config: any = {}) => {
  const settingsHtml = loadTemplate('settings.html');
  return settingsHtml
    .replace('{{provider_none_selected}}', !config.aiProvider ? 'selected' : '')
    .replace('{{provider_openai_selected}}', config.aiProvider === 'openai' ? 'selected' : '')
    .replace('{{provider_anthropic_selected}}', config.aiProvider === 'anthropic' ? 'selected' : '')
    .replace('{{provider_groq_selected}}', config.aiProvider === 'groq' ? 'selected' : '')
    .replace('{{provider_ollama_selected}}', config.aiProvider === 'ollama' ? 'selected' : '')
    .replace('{{apiKey}}', config.apiKey || '')
    .replace('{{model}}', config.model || '')
    .replace('{{baseUrl}}', config.baseUrl || '');
};

export const generateReportHtml = (result: any, targetUrl: string) => {
  const reportHtml = loadTemplate('report.html');
  const BUCKET_METADATA: Record<string, { name: string; iconSvg: string; description: string }> = {
    domainTrust: {
      name: 'Domain & Infrastructure Trust',
      iconSvg: SVG_ICONS.lock,
      description: 'Evaluates SSL/TLS security, domain authority, and WHOIS registration.',
    },
    contentQuality: {
      name: 'Content & Language Quality',
      iconSvg: SVG_ICONS.document,
      description: 'Analyzes readability, keyword stuffing, and manipulative language patterns.',
    },
    structuralTrust: {
      name: 'Structural & Technical Trust',
      iconSvg: SVG_ICONS.structure,
      description: 'Checks contact disclosures, legal policies, mixed content, and metadata.',
    },
    reviewAuthenticity: {
      name: 'Review Authenticity',
      iconSvg: SVG_ICONS.star,
      description:
        'Validates schema-markup reviews, rating distribution, and sentiment indicators.',
    },
    schemaAuthenticity: {
      name: 'Schema & Identity Verification',
      iconSvg: SVG_ICONS.link,
      description: 'Verifies structured Organization data, business address, and social profiles.',
    },
    imageIntelligence: {
      name: 'Image Intelligence & Media Trust',
      iconSvg: SVG_ICONS.image,
      description: 'Evaluates alt text health, placeholder detection, hotlinking, and EXIF metadata.',
    },
  };

  // Robust detail classifier preventing false-positives & false-negatives
  const categorizeDetail = (detailText: string) => {
    const lower = detailText.toLowerCase();

    // Explicit positive security/quality pass statements
    if (
      lower.startsWith('no manipulative') ||
      lower.startsWith('no mixed content') ||
      lower.includes('valid and trusted') ||
      lower.includes('uses secure https') ||
      lower.includes('valid favicon') ||
      lower.includes('standard readability') ||
      lower.includes('concise, standard readability') ||
      lower.includes('original exif') ||
      lower.includes('(+15 points)')
    ) {
      return { type: 'PASS', label: 'PASS', badgeClass: 'badge-pass', iconSvg: SVG_ICONS.check };
    }

    // Severe failures & insufficient data states
    if (
      lower.includes('too little text') ||
      lower.includes('too short') ||
      lower.includes('insufficient text') ||
      lower.includes('failed') ||
      lower.includes('invalid') ||
      lower.includes('insecure') ||
      lower.includes('missing privacy policy and terms') ||
      lower.includes('(-25 points)') ||
      lower.includes('(-30 points)') ||
      lower.includes('(-40 points)') ||
      lower.includes('(-50 points)')
    ) {
      return { type: 'FAIL', label: 'FAIL', badgeClass: 'badge-fail', iconSvg: SVG_ICONS.xCircle };
    }

    // Warnings / Notices / Missing Optional Data
    if (
      lower.includes('(-') || // Any point deduction
      lower.includes('unusually high') ||
      lower.includes('low number of') ||
      lower.includes('suspiciously') ||
      lower.includes('could not determine') ||
      lower.includes('no obvious') ||
      lower.includes('no physical') ||
      lower.includes('no contact info') ||
      lower.includes('no social') ||
      lower.includes('no schema') ||
      lower.includes('no organizational') ||
      lower.includes('no structured review') ||
      lower.includes('no exif')
    ) {
      return { type: 'WARN', label: 'NOTICE', badgeClass: 'badge-warn', iconSvg: SVG_ICONS.alert };
    }

    // Default to PASS
    return { type: 'PASS', label: 'PASS', badgeClass: 'badge-pass', iconSvg: SVG_ICONS.check };
  };

  // Pre-process buckets and calculate EXACT counts once!
  let passCount = 0;
  let warnCount = 0;
  let failCount = 0;

  const processedBuckets = Object.entries(result.buckets).map(([key, bucket]: [string, any]) => {
    const meta = BUCKET_METADATA[key] || {
      name: key,
      iconSvg: SVG_ICONS.lock,
      description: 'Category evaluation.',
    };
    const processedDetails = (bucket.details || []).map((detailText: string) => {
      const cat = categorizeDetail(detailText);
      if (cat.type === 'FAIL') failCount++;
      else if (cat.type === 'WARN') warnCount++;
      else passCount++;
      return { text: detailText, ...cat };
    });

    return {
      key,
      score: bucket.score,
      weight: bucket.weight,
      details: processedDetails,
      ...meta,
    };
  });

  let statusTheme = {
    color: '#059669', // Emerald
    bgColor: '#ecfdf5',
    borderColor: '#a7f3d0',
    riskLabel: 'LOW RISK',
    verdict:
      'This website demonstrates strong trust signals and complies with security best practices.',
  };

  if (result.score < 50) {
    statusTheme = {
      color: '#dc2626', // Red
      bgColor: '#fef2f2',
      borderColor: '#fecaca',
      riskLabel: 'HIGH RISK',
      verdict:
        'Significant trust deficiencies detected. Exercise extreme caution before engaging or submitting data.',
    };
  } else if (result.score < 80) {
    statusTheme = {
      color: '#d97706', // Amber
      bgColor: '#fffbeb',
      borderColor: '#fde68a',
      riskLabel: 'MODERATE RISK',
      verdict:
        'Some trust indicators are weak or unverified. Review identified notices before proceeding.',
    };
  }

  const dateFormatted = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const circumference = 2 * Math.PI * 45;
  const strokeDashoffset = circumference - (result.score / 100) * circumference;

  // Build Global Warnings HTML
  let globalWarningsHtml = '';
  if (result.warnings && result.warnings.length > 0) {
    globalWarningsHtml = `
      <div class="global-warnings-card">
        <div class="global-warnings-title">
          ${SVG_ICONS.alert}
          <span>Global Audit Warnings & System Notices</span>
        </div>
        ${result.warnings
          .map(
            (w: string) => `
          <div class="warning-item">
            <span>•</span>
            <span>${escapeHtml(w)}</span>
          </div>
        `
          )
          .join('')}
      </div>
    `;
  }

  // Build AI Refinement Box HTML
  let aiRefinementHtml = '';
  if (result.aiRefinement) {
    const ai = result.aiRefinement;
    const strengthsHtml = (ai.keyStrengths || []).map((s: string) => `
      <div style="display: flex; align-items: flex-start; gap: 0.5rem; margin-bottom: 0.4rem; font-size: 0.9rem; color: #166534;">
        <span style="color: #059669; font-weight: bold;">✓</span>
        <span>${escapeHtml(s)}</span>
      </div>
    `).join('');

    const risksHtml = (ai.keyRisks || []).map((r: string) => `
      <div style="display: flex; align-items: flex-start; gap: 0.5rem; margin-bottom: 0.4rem; font-size: 0.9rem; color: #991b1b;">
        <span style="color: #dc2626; font-weight: bold;">✗</span>
        <span>${escapeHtml(r)}</span>
      </div>
    `).join('');

    let sentimentBadgesHtml = '';
    if (ai.sentimentAnalysis) {
      sentimentBadgesHtml = `
        <div style="display: flex; gap: 0.5rem; margin-top: 1rem; flex-wrap: wrap;">
          <span style="background: #f3e8ff; color: #6b21a8; border: 1px solid #e9d5ff; padding: 0.25rem 0.75rem; border-radius: 9999px; font-size: 0.75rem; font-weight: 700;">
            Tone: ${ai.sentimentAnalysis.tone.toUpperCase()}
          </span>
          <span style="background: #f3e8ff; color: #6b21a8; border: 1px solid #e9d5ff; padding: 0.25rem 0.75rem; border-radius: 9999px; font-size: 0.75rem; font-weight: 700;">
            Promotional Push: ${ai.sentimentAnalysis.promotionalPush.toUpperCase()}
          </span>
        </div>
      `;
    }

    aiRefinementHtml = `
      <div class="category-card" style="border-left: 4px solid #8b5cf6; background: #faf5ff; margin-bottom: 2rem;">
        <div class="category-header">
          <div class="category-name-group">
            <div class="category-icon-box" style="background: #f3e8ff;">
              <svg width="20" height="20" fill="none" stroke="#8b5cf6" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
            </div>
            <div>
              <h3 class="category-name" style="color: #6b21a8;">Executive AI Qualitative Audit</h3>
            </div>
          </div>
          <div class="category-score-badge" style="color: #6b21a8; background: #f3e8ff; border: 1px solid #e9d5ff;">
            Adjusted Score: ${ai.adjustedScore} / 100
          </div>
        </div>
        
        <div style="color: #4c1d95; font-size: 0.95rem; line-height: 1.5; margin-bottom: 1.25rem;">
          ${escapeHtml(ai.summary || ai.rationale)}
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1.25rem; background: #ffffff; padding: 1.25rem; border-radius: 0.625rem; border: 1px solid #e9d5ff;">
          <div>
            <div style="font-weight: 800; font-size: 0.8rem; text-transform: uppercase; color: #059669; margin-bottom: 0.5rem; letter-spacing: 0.03em;">
              🟢 Key Trust Strengths
            </div>
            ${strengthsHtml || '<div style="color: #64748b; font-size: 0.85rem;">None noted.</div>'}
          </div>
          <div>
            <div style="font-weight: 800; font-size: 0.8rem; text-transform: uppercase; color: #dc2626; margin-bottom: 0.5rem; letter-spacing: 0.03em;">
              🔴 Identified Risk Factors
            </div>
            ${risksHtml || '<div style="color: #64748b; font-size: 0.85rem;">None identified.</div>'}
          </div>
        </div>

        ${sentimentBadgesHtml}
      </div>
    `;
  }

  // Build Category Cards HTML
  const categoryCardsHtml = processedBuckets
    .map((bucket: any) => {
      let bColor = '#059669';
      let bBg = '#ecfdf5';
      if (bucket.score < 50) {
        bColor = '#dc2626';
        bBg = '#fef2f2';
      } else if (bucket.score < 80) {
        bColor = '#d97706';
        bBg = '#fffbeb';
      }

      return `
      <div class="category-card">
        <div class="category-header">
          <div class="category-name-group">
            <div class="category-icon-box">${bucket.iconSvg}</div>
            <div>
              <h3 class="category-name">${bucket.name} <span class="category-weight">(Weight: ${bucket.weight}%)</span></h3>
            </div>
          </div>
          <div class="category-score-badge" style="color: ${bColor}; background: ${bBg}; border: 1px solid ${bColor}30;">
            ${bucket.score} / 100
          </div>
        </div>
        <div class="category-description">${bucket.description}</div>
        
        <div class="bar-track">
          <div class="bar-fill" style="width: 0%; background: ${bColor};" data-width="${bucket.score}%"></div>
        </div>

        <div class="findings-list">
          ${bucket.details
            .map(
              (item: any) => `
            <div class="finding-item">
              <span class="badge ${item.badgeClass}">${item.iconSvg} ${item.label}</span>
              <span>${escapeHtml(item.text)}</span>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `;
    })
    .join('');

  const safeTargetUrl = escapeHtml(targetUrl);

  return reportHtml
    .replace(/\{\{targetUrl\}\}/g, safeTargetUrl)
    .replace(/\{\{dateFormatted\}\}/g, dateFormatted)
    .replace(/\{\{riskLabel\}\}/g, statusTheme.riskLabel)
    .replace(/\{\{riskColor\}\}/g, statusTheme.color)
    .replace(/\{\{riskBgColor\}\}/g, statusTheme.bgColor)
    .replace(/\{\{riskBorderColor\}\}/g, statusTheme.borderColor)
    .replace(/\{\{verdictText\}\}/g, statusTheme.verdict)
    .replace(/\{\{score\}\}/g, String(result.score))
    .replace(/\{\{strokeDashoffset\}\}/g, String(strokeDashoffset))
    .replace(/\{\{circumference\}\}/g, String(circumference))
    .replace(/\{\{passCount\}\}/g, String(passCount))
    .replace(/\{\{warnCount\}\}/g, String(warnCount))
    .replace(/\{\{failCount\}\}/g, String(failCount))
    .replace('{{{globalWarningsHtml}}}', globalWarningsHtml)
    .replace('{{{aiRefinementHtml}}}', aiRefinementHtml)
    .replace('{{{categoryCardsHtml}}}', categoryCardsHtml);
};
