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
    
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return false;
    }

    const hostname = parsed.hostname;
    
    if (!hostname) return false;
    if (hostname === 'localhost' || hostname === '127.0.0.1') return false;
    
    // Block private IP ranges
    const ipv4Match = hostname.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (ipv4Match) {
      const [, a, b] = ipv4Match.map(Number);
      if (a === 10) return false; // 10.0.0.0/8
      if (a === 172 && b >= 16 && b <= 31) return false; // 172.16.0.0/12
      if (a === 192 && b === 168) return false; // 192.168.0.0/16
      if (a === 0) return false; // 0.0.0.0/8
      if (a === 169 && b === 254) return false; // 169.254.0.0/16
    }
    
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
