export const landingPageTemplate = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>TrustScore - Website Trust & Security Audit</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg-main: #f8fafc;
      --card-bg: #ffffff;
      --text-main: #0f172a;
      --text-muted: #64748b;
      --border-color: #e2e8f0;
      --primary: #2563eb;
    }

    * { box-sizing: border-box; }

    body { 
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif; 
      background-color: var(--bg-main);
      color: var(--text-main); 
      display: flex; 
      flex-direction: column;
      justify-content: center; 
      align-items: center; 
      min-height: 100vh; 
      margin: 0; 
      padding: 2rem 1rem;
      line-height: 1.5;
      -webkit-font-smoothing: antialiased;
    }

    .container { 
      background: var(--card-bg);
      padding: 3rem 2.5rem; 
      border-radius: 1.25rem; 
      border: 1px solid var(--border-color);
      box-shadow: 0 10px 30px -5px rgba(0, 0, 0, 0.05), 0 4px 6px -2px rgba(0, 0, 0, 0.02);
      text-align: center; 
      width: 100%;
      max-width: 560px;
      animation: fadeInUp 0.6s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .shield-box {
      width: 64px;
      height: 64px;
      background: #eff6ff;
      border: 1px solid #dbeafe;
      border-radius: 1rem;
      margin: 0 auto 1.5rem auto;
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--primary);
    }

    h1 { 
      margin: 0 0 0.5rem 0; 
      font-weight: 800;
      font-size: 2.1rem;
      color: var(--text-main);
      letter-spacing: -0.02em;
    }

    p {
      color: var(--text-muted);
      margin-bottom: 2.25rem;
      font-size: 1rem;
      line-height: 1.5;
    }

    .input-group {
      position: relative;
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    input[type="text"] { 
      padding: 1.1rem 1.1rem 1.1rem 2.8rem; 
      border-radius: 0.625rem; 
      border: 1px solid #cbd5e1; 
      background: #ffffff;
      color: var(--text-main);
      font-size: 1rem;
      outline: none; 
      transition: all 0.2s;
      width: 100%;
      box-sizing: border-box;
    }

    input[type="text"]:focus {
      border-color: var(--primary);
      box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
    }

    .url-icon {
      position: absolute;
      left: 1rem;
      top: 1.1rem;
      color: #94a3b8;
    }

    button { 
      padding: 1.1rem; 
      background: var(--primary);
      color: #ffffff; 
      border: none; 
      border-radius: 0.625rem; 
      cursor: pointer; 
      font-weight: 700; 
      font-size: 1rem;
      transition: all 0.2s ease; 
      box-shadow: 0 4px 12px rgba(37, 99, 235, 0.25);
      width: 100%;
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 0.5rem;
    }

    button:hover { 
      background: #1d4ed8;
      box-shadow: 0 6px 16px rgba(37, 99, 235, 0.35);
      transform: translateY(-1px);
    }

    /* Features Grid */
    .features-list {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 0.75rem;
      margin-top: 2rem;
      text-align: left;
      border-top: 1px solid var(--border-color);
      padding-top: 1.5rem;
    }

    .feature-item {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 0.85rem;
      color: var(--text-muted);
      font-weight: 500;
    }

    .feature-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--primary);
    }

    /* Loading Steps */
    .loading-container {
      display: none;
      margin-top: 2rem;
      text-align: left;
    }

    .step {
      display: flex;
      align-items: center;
      gap: 0.85rem;
      color: var(--text-muted);
      margin-bottom: 1rem;
      font-weight: 500;
      font-size: 0.95rem;
      opacity: 0.5;
      transition: all 0.3s;
    }

    .step.active {
      color: var(--text-main);
      opacity: 1;
      font-weight: 600;
    }

    .step.done {
      color: var(--primary);
      opacity: 1;
    }

    .step-icon {
      width: 24px;
      height: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .spinner {
      width: 18px;
      height: 18px;
      border: 2px solid #e2e8f0;
      border-top-color: var(--primary);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    .landing-footer {
      margin-top: 2rem;
      text-align: center;
      color: var(--text-muted);
      font-size: 0.85rem;
      max-width: 500px;
    }

    .landing-footer a {
      color: var(--primary);
      text-decoration: none;
      font-weight: 600;
    }

    @keyframes spin { 100% { transform: rotate(360deg); } }
    @keyframes fadeInUp {
      from { opacity: 0; transform: translateY(15px); }
      to { opacity: 1; transform: translateY(0); }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="shield-box">
      <svg width="32" height="32" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path>
      </svg>
    </div>
    <h1>TrustScore Audit</h1>
    <p>Analyze any website to evaluate domain reputation, SSL security, structural integrity, and content authenticity.</p>
    
    <form action="/report" method="GET" id="analyzeForm">
      <div class="input-group">
        <svg class="url-icon" width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"></path></svg>
        <input type="text" name="url" id="urlInput" placeholder="https://example.com" required autocomplete="off" />
        <button type="submit" id="submitBtn">
          Generate Audit Report 
          <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3"></path></svg>
        </button>
      </div>
      <div id="errorMsg" style="display: none; color: #dc2626; font-size: 0.85rem; margin-top: 0.5rem; text-align: left; font-weight: 600;">
        ⚠️ Please enter a valid website URL (e.g. example.com).
      </div>

      <div class="features-list">
        <div class="feature-item"><div class="feature-dot"></div> Domain & SSL Security</div>
        <div class="feature-item"><div class="feature-dot"></div> Content Quality Check</div>
        <div class="feature-item"><div class="feature-dot"></div> Technical Structure</div>
        <div class="feature-item"><div class="feature-dot"></div> Schema & Identity</div>
      </div>
    </form>
    
    <div class="loading-container" id="loadingContainer">
      <div class="step active" id="step1">
        <div class="step-icon"><div class="spinner"></div></div>
        Fetching domain and security headers...
      </div>
      <div class="step" id="step2">
        <div class="step-icon"></div>
        Evaluating content & structural trust...
      </div>
      <div class="step" id="step3">
        <div class="step-icon"></div>
        Compiling audit report...
      </div>
    </div>
  </div>

  <div class="landing-footer">
    <div><strong>TrustScore</strong> is an open-source website audit package.</div>
    <div style="margin-top: 0.3rem;">Crafted with ❤️ by <a href="https://codemedialabs.in" target="_blank" rel="noopener">Code Media Labs</a></div>
  </div>

  <script>
    const form = document.getElementById('analyzeForm');
    const input = document.getElementById('urlInput');
    const errorMsg = document.getElementById('errorMsg');

    function checkValidUrl(str) {
      if (!str || typeof str !== 'string') return false;
      let val = str.trim();
      if (val.includes(' ') || val.length < 3) return false;
      if (!/^https?:\\/\\//i.test(val)) val = 'https://' + val;
      try {
        const u = new URL(val);
        if (u.hostname === 'localhost' || u.hostname === '127.0.0.1') return true;
        if (!u.hostname.includes('.') || u.hostname.startsWith('.') || u.hostname.endsWith('.') || u.hostname.includes('..')) return false;
        const parts = u.hostname.split('.');
        const tld = parts[parts.length - 1];
        return tld && tld.length >= 2 && /^[a-z0-9-]+$/i.test(tld);
      } catch {
        return false;
      }
    }
    
    input.addEventListener('input', () => {
      const val = input.value.trim();
      if (val && !checkValidUrl(val)) {
        input.style.borderColor = '#dc2626';
        errorMsg.style.display = 'block';
      } else {
        input.style.borderColor = '';
        errorMsg.style.display = 'none';
      }
    });

    form.addEventListener('submit', function(e) {
      const val = input.value.trim();
      if (!checkValidUrl(val)) {
        e.preventDefault();
        input.style.borderColor = '#dc2626';
        errorMsg.style.display = 'block';
        return false;
      }

      form.style.display = 'none';
      document.getElementById('loadingContainer').style.display = 'block';
      
      const checkIcon = '<svg width="20" height="20" fill="none" stroke="#2563eb" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"></path></svg>';
      const spinner = '<div class="spinner"></div>';
      
      setTimeout(() => {
        document.getElementById('step1').className = 'step done';
        document.getElementById('step1').querySelector('.step-icon').innerHTML = checkIcon;
        document.getElementById('step2').className = 'step active';
        document.getElementById('step2').querySelector('.step-icon').innerHTML = spinner;
      }, 1500);
      
      setTimeout(() => {
        document.getElementById('step2').className = 'step done';
        document.getElementById('step2').querySelector('.step-icon').innerHTML = checkIcon;
        document.getElementById('step3').className = 'step active';
        document.getElementById('step3').querySelector('.step-icon').innerHTML = spinner;
      }, 3500);
    });
  </script>
</body>
</html>
`;

// Helper SVG icons
const SVG_ICONS = {
  lock: `<svg width="20" height="20" fill="none" stroke="#2563eb" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>`,
  document: `<svg width="20" height="20" fill="none" stroke="#2563eb" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>`,
  structure: `<svg width="20" height="20" fill="none" stroke="#2563eb" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5m0 0v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path></svg>`,
  star: `<svg width="20" height="20" fill="none" stroke="#2563eb" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"></path></svg>`,
  link: `<svg width="20" height="20" fill="none" stroke="#2563eb" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"></path></svg>`,

  // Badge icons
  check: `<svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"></path></svg>`,
  alert: `<svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>`,
  xCircle: `<svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>`,
};

export const generateReportHtml = (result: any, targetUrl: string) => {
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
      lower.includes('concise, standard readability')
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

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>TrustScore Site Audit - ${targetUrl}</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js"></script>
  <style>
    :root {
      --bg-main: #f8fafc;
      --card-bg: #ffffff;
      --text-main: #0f172a;
      --text-muted: #64748b;
      --border-color: #e2e8f0;
      --primary: #2563eb;
      --pass-color: #059669;
      --warn-color: #d97706;
      --fail-color: #dc2626;
    }

    * { box-sizing: border-box; }

    body { 
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif; 
      background-color: var(--bg-main); 
      color: var(--text-main); 
      margin: 0; 
      padding: 0; 
      line-height: 1.5;
      -webkit-font-smoothing: antialiased;
    }

    /* Sticky Top Control Bar (Screen only) */
    .top-navbar {
      position: sticky;
      top: 0;
      background: rgba(255, 255, 255, 0.95);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--border-color);
      padding: 0.85rem 2rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      z-index: 100;
      box-shadow: 0 1px 4px rgba(0,0,0,0.05);
    }

    .brand-title {
      font-weight: 800;
      font-size: 1.25rem;
      color: #0f172a;
      display: flex;
      align-items: center;
      gap: 0.6rem;
    }

    .nav-actions {
      display: flex;
      gap: 0.75rem;
      align-items: center;
    }

    .btn {
      padding: 0.65rem 1.25rem;
      border-radius: 0.5rem;
      font-weight: 600;
      font-size: 0.9rem;
      cursor: pointer;
      transition: all 0.2s ease;
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      text-decoration: none;
      border: 1px solid transparent;
    }

    .btn-secondary {
      background: #ffffff;
      color: #334155;
      border-color: #cbd5e1;
    }
    .btn-secondary:hover {
      background: #f1f5f9;
      color: #0f172a;
    }

    .btn-primary {
      background: #2563eb;
      color: #ffffff;
    }
    .btn-primary:hover {
      background: #1d4ed8;
      box-shadow: 0 4px 12px rgba(37, 99, 235, 0.25);
    }

    /* Main Expansive Container */
    .report-wrapper {
      max-width: 1240px;
      margin: 1.5rem auto;
      padding: 0 1.5rem;
    }

    .report-card {
      background: var(--card-bg);
      border: 1px solid var(--border-color);
      border-radius: 1rem;
      box-shadow: 0 4px 20px -2px rgba(0, 0, 0, 0.03);
      padding: 2rem 2.5rem;
      margin-bottom: 2rem;
    }

    /* Executive Header */
    .audit-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 1px solid var(--border-color);
      padding-bottom: 1.5rem;
      margin-bottom: 2rem;
      flex-wrap: wrap;
      gap: 1.5rem;
    }

    .target-info h1 {
      margin: 0 0 0.4rem 0;
      font-size: 1.85rem;
      font-weight: 800;
      color: #0f172a;
      letter-spacing: -0.02em;
    }

    .target-url-link {
      font-family: monospace;
      color: var(--primary);
      font-size: 1.1rem;
      word-break: break-all;
      text-decoration: none;
      font-weight: 600;
    }

    .audit-timestamp {
      color: var(--text-muted);
      font-size: 0.875rem;
      margin-top: 0.4rem;
    }

    .risk-badge {
      display: inline-flex;
      align-items: center;
      padding: 0.4rem 1rem;
      border-radius: 9999px;
      font-weight: 700;
      font-size: 0.85rem;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      background: ${statusTheme.bgColor};
      color: ${statusTheme.color};
      border: 1px solid ${statusTheme.borderColor};
    }

    /* Hero Grid */
    .hero-grid {
      display: grid;
      grid-template-columns: 220px 1fr;
      gap: 2rem;
      align-items: center;
      background: #f8fafc;
      border: 1px solid var(--border-color);
      border-radius: 0.875rem;
      padding: 1.75rem;
      margin-bottom: 2.5rem;
    }

    @media (max-width: 768px) {
      .hero-grid { grid-template-columns: 1fr; text-align: center; }
    }

    .gauge-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }

    .gauge-svg {
      transform: rotate(-90deg);
      width: 140px;
      height: 140px;
    }

    .gauge-bg {
      fill: none;
      stroke: #e2e8f0;
      stroke-width: 9;
    }

    .gauge-fill {
      fill: none;
      stroke: ${statusTheme.color};
      stroke-width: 9;
      stroke-linecap: round;
      stroke-dasharray: ${circumference};
      stroke-dashoffset: ${circumference};
      animation: fillGauge 1.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }

    .gauge-center-text {
      position: absolute;
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .score-value {
      font-size: 3rem;
      font-weight: 800;
      line-height: 1;
      color: #0f172a;
    }

    .score-max {
      font-size: 0.75rem;
      color: var(--text-muted);
      font-weight: 700;
      text-transform: uppercase;
      margin-top: 0.2rem;
    }

    .summary-content h2 {
      margin: 0 0 0.4rem 0;
      font-size: 1.25rem;
      color: #0f172a;
      font-weight: 700;
    }

    .summary-verdict {
      color: #334155;
      font-size: 1.05rem;
      margin-bottom: 1.25rem;
      line-height: 1.5;
    }

    /* Executive Stat Cards Row */
    .stat-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
      gap: 1rem;
    }

    .stat-card {
      background: #ffffff;
      border: 1px solid var(--border-color);
      border-radius: 0.625rem;
      padding: 0.85rem 1rem;
      text-align: center;
    }

    .stat-card .val {
      font-size: 1.4rem;
      font-weight: 800;
      line-height: 1.2;
    }

    .stat-card .lbl {
      font-size: 0.75rem;
      color: var(--text-muted);
      font-weight: 700;
      text-transform: uppercase;
      margin-top: 0.2rem;
    }

    /* Category Section */
    .section-title {
      font-size: 1.35rem;
      font-weight: 800;
      color: #0f172a;
      margin: 0 0 1.5rem 0;
      padding-bottom: 0.75rem;
      border-bottom: 2px solid var(--border-color);
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .category-card {
      background: #ffffff;
      border: 1px solid var(--border-color);
      border-radius: 0.75rem;
      padding: 1.5rem 1.75rem;
      margin-bottom: 1.5rem;
      transition: box-shadow 0.2s ease;
    }

    .category-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.5rem;
      gap: 1rem;
    }

    .category-name-group {
      display: flex;
      align-items: center;
      gap: 0.65rem;
    }

    .category-icon-box {
      width: 36px;
      height: 36px;
      background: #eff6ff;
      border-radius: 0.5rem;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .category-name {
      font-size: 1.15rem;
      font-weight: 700;
      color: #0f172a;
      margin: 0;
    }

    .category-weight {
      font-size: 0.8rem;
      color: var(--text-muted);
      font-weight: 500;
      margin-left: 0.5rem;
    }

    .category-score-badge {
      font-size: 1.1rem;
      font-weight: 800;
      padding: 0.3rem 0.8rem;
      border-radius: 0.5rem;
    }

    .category-description {
      font-size: 0.875rem;
      color: var(--text-muted);
      margin-bottom: 1rem;
    }

    /* Horizontal Bar Matrix */
    .bar-track {
      height: 9px;
      background: #e2e8f0;
      border-radius: 5px;
      overflow: hidden;
      margin-bottom: 1.25rem;
    }

    .bar-fill {
      height: 100%;
      border-radius: 5px;
      transition: width 1.2s cubic-bezier(0.16, 1, 0.3, 1);
    }

    /* Structured Audit Findings List */
    .findings-list {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .finding-item {
      display: flex;
      align-items: flex-start;
      gap: 0.85rem;
      font-size: 0.95rem;
      color: #334155;
      background: #f8fafc;
      padding: 0.65rem 0.9rem;
      border-radius: 0.5rem;
      border: 1px solid #f1f5f9;
    }

    .badge {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      padding: 0.2rem 0.6rem;
      border-radius: 0.375rem;
      font-size: 0.725rem;
      font-weight: 800;
      letter-spacing: 0.03em;
      flex-shrink: 0;
    }

    .badge-pass { background: #dcfce7; color: #166534; border: 1px solid #bbf7d0; }
    .badge-warn { background: #fef3c7; color: #92400e; border: 1px solid #fde68a; }
    .badge-fail { background: #fee2e2; color: #991b1b; border: 1px solid #fca5a5; }

    /* Global Warnings Box */
    .global-warnings-card {
      background: #fffbeb;
      border: 1px solid #fde68a;
      border-radius: 0.75rem;
      padding: 1.25rem 1.5rem;
      margin-bottom: 2rem;
    }

    .global-warnings-title {
      font-weight: 700;
      color: #92400e;
      margin: 0 0 0.75rem 0;
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 1.05rem;
    }

    .warning-item {
      color: #78350f;
      font-size: 0.95rem;
      margin-bottom: 0.4rem;
      display: flex;
      align-items: flex-start;
      gap: 0.5rem;
    }
    .warning-item:last-child { margin-bottom: 0; }

    /* Footer */
    .report-footer {
      text-align: center;
      padding-top: 1.75rem;
      border-top: 1px solid var(--border-color);
      color: var(--text-muted);
      font-size: 0.85rem;
    }

    @keyframes fillGauge { to { stroke-dashoffset: ${strokeDashoffset}; } }

    /* Screen Native Print Styling (@media print) */
    @media print {
      body {
        background-color: #ffffff !important;
        color: #000000 !important;
      }
      .top-navbar, .no-print {
        display: none !important;
      }
      .report-wrapper {
        max-width: 100% !important;
        margin: 0 !important;
        padding: 0 !important;
      }
      .report-card {
        border: none !important;
        box-shadow: none !important;
        padding: 0 !important;
      }
      .category-card {
        border: 1px solid #cbd5e1 !important;
        box-shadow: none !important;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }
    /* Temporary PDF capture mode styling */
    body.is-generating-pdf .top-navbar, body.is-generating-pdf .no-print {
      display: none !important;
    }
    body.is-generating-pdf .report-wrapper {
      max-width: 100% !important;
      margin: 0 !important;
      padding: 0 !important;
    }
    body.is-generating-pdf .report-card {
      border: none !important;
      box-shadow: none !important;
      padding: 0.5rem !important;
    }
  </style>
</head>
<body>
  <!-- Top Action Bar -->
  <header class="top-navbar no-print">
    <div class="brand-title">
      <svg width="22" height="22" fill="none" stroke="#2563eb" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path></svg>
      TrustScore Audit
    </div>
    <div class="nav-actions">
      <a href="/" class="btn btn-secondary">
        <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path></svg>
        Analyze Another URL
      </a>
      <button onclick="window.print()" class="btn btn-secondary">
        <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"></path></svg>
        Print Report
      </button>
      <button onclick="downloadPDF()" class="btn btn-primary">
        <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
        Download PDF
      </button>
    </div>
  </header>

  <div class="report-wrapper">
    <div class="report-card" id="mainReportCard">
      
      <!-- Header -->
      <div class="audit-header">
        <div class="target-info">
          <h1>Website Trust & Security Audit</h1>
          <a href="${targetUrl}" target="_blank" rel="noopener" class="target-url-link">${targetUrl}</a>
          <div class="audit-timestamp">Generated on ${dateFormatted}</div>
        </div>
        <div class="risk-badge">${statusTheme.riskLabel}</div>
      </div>

      <!-- Hero Summary -->
      <div class="hero-grid">
        <div class="gauge-container">
          <div style="position: relative; display: flex; align-items: center; justify-content: center;">
            <svg class="gauge-svg" viewBox="0 0 100 100">
              <circle class="gauge-bg" cx="50" cy="50" r="45"></circle>
              <circle class="gauge-fill" cx="50" cy="50" r="45"></circle>
            </svg>
            <div class="gauge-center-text">
              <div class="score-value">${result.score}</div>
              <div class="score-max">OUT OF 100</div>
            </div>
          </div>
        </div>
        <div class="summary-content">
          <h2>Summary</h2>
          <div class="summary-verdict">${statusTheme.verdict}</div>
          
          <div class="stat-row">
            <div class="stat-card">
              <div class="val" style="color: #059669;">${passCount}</div>
              <div class="lbl">Passed</div>
            </div>
            <div class="stat-card">
              <div class="val" style="color: #d97706;">${warnCount}</div>
              <div class="lbl">Notices</div>
            </div>
            <div class="stat-card">
              <div class="val" style="color: #dc2626;">${failCount}</div>
              <div class="lbl">Failed</div>
            </div>
            <div class="stat-card">
              <div class="val" style="color: #2563eb; text-transform: capitalize;">${result.confidence}</div>
              <div class="lbl">Confidence</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Global Warnings if any -->
      ${
        result.warnings && result.warnings.length > 0
          ? `
      <div class="global-warnings-card">
        <div class="global-warnings-title">
          ${SVG_ICONS.alert} Important System Notices
        </div>
        ${result.warnings
          .map(
            (w: string) => `
          <div class="warning-item">
            <span>•</span>
            <div>${w}</div>
          </div>
        `
          )
          .join('')}
      </div>
      `
          : ''
      }

      <!-- Detailed Categories -->
      <div class="section-title">
        <span>Detailed Category Evaluation</span>
      </div>

      ${processedBuckets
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
                  <span>${item.text}</span>
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        `;
        })
        .join('')}

      <!-- Footer -->
      <div class="report-footer">
        <div><strong>TrustScore</strong> is an open-source package designed to analyze website trust based on domain infrastructure, content quality, structural integrity, review authenticity, and schema verification.</div>
        <div style="margin-top: 0.5rem; font-weight: 500;">Crafted with ❤️ by <a href="https://codemedialabs.in" target="_blank" rel="noopener" style="color: #2563eb; text-decoration: none; font-weight: 700;">Code Media Labs</a></div>
      </div>

    </div>
  </div>

  <script>
    // Animate progress bars on load
    window.addEventListener('DOMContentLoaded', () => {
      setTimeout(() => {
        document.querySelectorAll('.bar-fill').forEach(el => {
          el.style.width = el.getAttribute('data-width');
        });
      }, 100);
    });

    // Robust PDF Generator using live DOM with temporary print isolation
    async function downloadPDF() {
      const btn = event.currentTarget;
      const originalText = btn.innerHTML;
      btn.innerHTML = '<svg class="spinner" width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v1m0 14v1m8-8h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707"></path></svg> Generating PDF...';
      btn.disabled = true;

      // 1. Scroll to top so canvas origin is (0, 0)
      window.scrollTo(0, 0);

      // 2. Temporarily isolate report card
      document.body.classList.add('is-generating-pdf');

      // Ensure all progress bars are at full width
      document.querySelectorAll('.bar-fill').forEach(el => {
        el.style.width = el.getAttribute('data-width');
      });

      const element = document.getElementById('mainReportCard');

      const opt = {
        margin:       [0.3, 0.3, 0.3, 0.3],
        filename:     'trustscore-audit-${targetUrl.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.pdf',
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { 
          scale: 2, 
          useCORS: true, 
          backgroundColor: '#ffffff',
          scrollY: 0,
          scrollX: 0
        },
        jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' },
        pagebreak:    { mode: ['avoid-all', 'css', 'legacy'] }
      };

      try {
        await html2pdf().set(opt).from(element).save();
      } catch (err) {
        console.error('PDF Generation Error:', err);
      } finally {
        document.body.classList.remove('is-generating-pdf');
        btn.innerHTML = originalText;
        btn.disabled = false;
      }
    }
  </script>
</body>
</html>
  `;
};
