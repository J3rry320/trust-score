import tls, { PeerCertificate } from 'tls';
import whois from 'whois-json';
import { BucketResult } from '../core/types.js';

const RISKY_TLDS = [
  '.xyz',
  '.top',
  '.click',
  '.tk',
  '.ml',
  '.gq',
  '.cf',
  '.buzz',
  '.vip',
  '.work',
  '.loan',
];
const TRUSTED_TLDS = ['.gov', '.edu', '.mil'];

const PREMIUM_CA_ISSUERS = [
  'DigiCert',
  'GlobalSign',
  'Entrust',
  'Sectigo',
  'Symantec',
  'GeoTrust',
  'Thawte',
];

export async function analyzeDomain(url: string): Promise<BucketResult> {
  let score = 100;
  const weight = 25;
  const details: string[] = [];

  try {
    const parsedUrl = new URL(url);
    const domain = parsedUrl.hostname;

    // 1. Structural / Entropy Checks
    const parts = domain.split('.');
    const tld = '.' + parts[parts.length - 1];

    // Subdomain Depth
    // A standard domain like example.com has 2 parts. www.example.com has 3 parts.
    // If there are more than 3 parts, penalize for deep subdomains.
    const TWO_LEVEL_CCTLDS = ['.co.uk', '.com.au', '.co.in', '.co.jp', '.co.nz', '.com.br', '.com.sg', '.org.uk', '.net.au', '.ac.uk', '.gov.uk', '.co.za'];
    const domainStr = '.' + parts.slice(-2).join('.');
    const hasTwoLevelCcTLD = TWO_LEVEL_CCTLDS.includes(domainStr.toLowerCase());
    const effectiveDepth = hasTwoLevelCcTLD ? parts.length - 1 : parts.length;
    
    if (effectiveDepth > 3) {
      const excess = effectiveDepth - 3;
      score -= 10 * excess;
      details.push(`Deep subdomain structure detected (-${10 * excess} points).`);
    }

    // Domain length
    const mainDomain = hasTwoLevelCcTLD
      ? (parts.length >= 3 ? parts[parts.length - 3] : parts[0])
      : (parts.length >= 2 ? parts[parts.length - 2] : parts[0]);
    if (mainDomain.length > 30) {
      score -= 20;
      details.push(`Unusually long domain name (${mainDomain.length} chars) (-20 points).`);
    }

    // Hyphens/Numbers
    const hyphenCount = (mainDomain.match(/-/g) || []).length;
    if (hyphenCount >= 3) {
      score -= 15;
      details.push(`Excessive use of hyphens in domain name (-15 points).`);
    }

    // TLD Reputation
    if (RISKY_TLDS.includes(tld)) {
      score -= 30;
      details.push(`Uses a high-risk TLD (${tld}) (-30 points).`);
    } else if (TRUSTED_TLDS.includes(tld)) {
      score += 20; // Will be capped at 100
      details.push(`Uses a highly trusted TLD (${tld}).`);
    }

    // 2. SSL/TLS Check
    if (parsedUrl.protocol === 'https:') {
      details.push('Uses secure HTTPS protocol.');

      try {
        const tlsResult = await new Promise<{ valid: boolean; cert?: PeerCertificate }>(
          (resolve) => {
            const socket = tls.connect(
              {
                host: domain,
                port: 443,
                servername: domain,
                rejectUnauthorized: true,
              },
              () => {
                const valid = socket.authorized;
                const cert = socket.getPeerCertificate();
                resolve({ valid, cert });
                socket.end();
              }
            );
            socket.on('error', () => resolve({ valid: false }));
            socket.on('timeout', () => {
              resolve({ valid: false });
              socket.destroy();
            });
            socket.setTimeout(3000, () => {
              resolve({ valid: false });
              socket.destroy();
            });
          }
        );

        if (tlsResult.valid) {
          details.push('TLS certificate is valid and trusted.');

          if (tlsResult.cert) {
            const cert = tlsResult.cert;

            // Expiry Check
            const validTo = new Date(cert.valid_to);
            if (!isNaN(validTo.getTime())) {
              const daysToExpiry = (validTo.getTime() - Date.now()) / (1000 * 60 * 60 * 24);

              if (daysToExpiry < 7) {
                score -= 15;
                details.push(
                  `TLS certificate is expiring very soon (in ${Math.floor(daysToExpiry)} days) (-15 points).`
                );
              } else if (daysToExpiry > 300) {
                details.push(`TLS certificate is registered for a long duration.`);
              }
            } else {
              details.push('Could not determine TLS certificate expiry date.');
            }

            // Issuer Check
            const issuerOrg = cert.issuer?.O || '';
            const isPremiumCA = PREMIUM_CA_ISSUERS.some((ca) => issuerOrg.includes(ca));
            if (isPremiumCA) {
              score += 10;
              details.push(`TLS certificate issued by a premium/Enterprise CA (${issuerOrg}).`);
            }
          }
        } else {
          score -= 30;
          details.push('TLS certificate is invalid or untrusted (-30 points).');
        }
      } catch {
        score -= 30;
        details.push('Failed to verify TLS certificate (-30 points).');
      }
    } else {
      score -= 50;
      details.push('Uses insecure HTTP protocol (-50 points).');
    }

    // 3. WHOIS Age and Expiry Check
    try {
      const whoisPromise = whois(domain);
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('WHOIS lookup timed out (3s)')), 3000)
      );

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const whoisData: any = await Promise.race([whoisPromise, timeoutPromise]);

      const creationDateStr = whoisData?.creationDate || whoisData?.CreationDate;
      if (creationDateStr) {
        const creationDate = new Date(creationDateStr);
        const ageInDays = (Date.now() - creationDate.getTime()) / (1000 * 60 * 60 * 24);

        if (ageInDays < 30) {
          score -= 40;
          details.push(`Domain is very new (${Math.floor(ageInDays)} days old) (-40 points).`);
        } else if (ageInDays < 180) {
          score -= 20;
          details.push(
            `Domain is relatively new (${Math.floor(ageInDays)} days old) (-20 points).`
          );
        } else {
          details.push(`Domain is well-established (${Math.floor(ageInDays)} days old).`);
        }
      } else {
        details.push('Could not determine domain creation date from WHOIS. Age excluded from scoring.');
      }

      // Expiry Check
      const expiryDateStr =
        whoisData?.registrarRegistrationExpirationDate ||
        whoisData?.RegistryExpiryDate ||
        whoisData?.expires ||
        whoisData?.expiresDate;
      if (expiryDateStr) {
        const expiryDate = new Date(expiryDateStr);
        const daysToExpiry = (expiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24);

        if (daysToExpiry < 30 && daysToExpiry > 0) {
          score -= 25;
          details.push(
            `Domain is expiring very soon (in ${Math.floor(daysToExpiry)} days), indicative of burn-and-churn (-25 points).`
          );
        }
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
      details.push(`WHOIS lookup unavailable: ${error.message || 'Unknown error'}. Domain age excluded from scoring.`);
      // No penalty — age data is simply excluded
    }

    // Normalize score
    score = Math.max(0, Math.min(100, score));

    return {
      score,
      weight,
      details,
      dataAvailable: true,
    };
  } catch {
    return {
      score: 0,
      weight: 25,
      details: ['Failed to analyze domain. Invalid URL.'],
      dataAvailable: false,
    };
  }
}
