export function isValidUrl(input: string): boolean {
  if (!input || typeof input !== 'string') return false;
  let urlStr = input.trim();
  
  // Basic sanity checks
  if (urlStr.includes(' ') || urlStr.length < 3) return false;
  
  if (!/^https?:\/\//i.test(urlStr)) {
    urlStr = `https://${urlStr}`;
  }

  try {
    const parsed = new URL(urlStr);
    const hostname = parsed.hostname;
    
    if (!hostname) return false;
    if (hostname === 'localhost' || hostname === '127.0.0.1') return true;
    
    // Check hostname format
    if (!hostname.includes('.')) return false;
    if (hostname.startsWith('.') || hostname.endsWith('.') || hostname.includes('..')) return false;

    // Validate TLD
    const parts = hostname.split('.');
    const tld = parts[parts.length - 1];
    if (!tld || tld.length < 2 || !/^[a-z0-9-]+$/i.test(tld)) return false;

    return true;
  } catch {
    return false;
  }
}
