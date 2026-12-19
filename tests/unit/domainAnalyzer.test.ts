import { describe, it, expect, vi, beforeEach } from 'vitest';
import tls from 'tls';
import whois from 'whois-json';
import { analyzeDomain } from '../../src/analyzers/domain.js';

vi.mock('whois-json');

describe('analyzeDomain', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('returns score 0 for invalid URL formats', async () => {
    const result = await analyzeDomain('invalid-url-string');
    expect(result.dataAvailable).toBe(false);
    expect(result.score).toBe(0);
    expect(result.details[0]).toContain('Failed to analyze domain');
  });

  it('penalizes high-risk TLDs like .xyz', async () => {
    vi.mocked(whois).mockResolvedValue({ creationDate: '2020-01-01' } as any);
    const result = await analyzeDomain('https://example.xyz');
    expect(result.dataAvailable).toBe(true);
    expect(result.details.some((d) => d.includes('Uses a high-risk TLD (.xyz)'))).toBe(true);
  });

  it('rewards trusted TLDs like .gov', async () => {
    vi.mocked(whois).mockResolvedValue({ creationDate: '2020-01-01' } as any);
    const result = await analyzeDomain('https://example.gov');
    expect(result.dataAvailable).toBe(true);
    expect(result.details.some((d) => d.includes('Uses a highly trusted TLD (.gov)'))).toBe(true);
  });

  it('penalizes deep subdomains (> 3 parts)', async () => {
    vi.mocked(whois).mockResolvedValue({ creationDate: '2020-01-01' } as any);
    const result = await analyzeDomain('https://a.b.c.example.com');
    expect(result.dataAvailable).toBe(true);
    expect(result.details.some((d) => d.includes('Deep subdomain structure detected'))).toBe(true);
  });

  it('penalizes unusually long domain names (> 30 chars)', async () => {
    vi.mocked(whois).mockResolvedValue({ creationDate: '2020-01-01' } as any);
    const longDomain = 'a'.repeat(32);
    const result = await analyzeDomain(`https://${longDomain}.com`);
    expect(result.dataAvailable).toBe(true);
    expect(result.details.some((d) => d.includes('Unusually long domain name'))).toBe(true);
  });

  it('penalizes excessive hyphens in main domain', async () => {
    vi.mocked(whois).mockResolvedValue({ creationDate: '2020-01-01' } as any);
    const result = await analyzeDomain('https://my-super-cheap-online-shop.com');
    expect(result.dataAvailable).toBe(true);
    expect(result.details.some((d) => d.includes('Excessive use of hyphens'))).toBe(true);
  });

  it('heavily penalizes insecure HTTP protocol', async () => {
    vi.mocked(whois).mockResolvedValue({ creationDate: '2020-01-01' } as any);
    const result = await analyzeDomain('http://example.com');
    expect(result.dataAvailable).toBe(true);
    expect(result.details.some((d) => d.includes('Uses insecure HTTP protocol'))).toBe(true);
  });

  it('handles valid TLS certificate with premium CA issuer and long duration', async () => {
    vi.mocked(whois).mockResolvedValue({
      creationDate: '2015-01-01T00:00:00Z',
      registrarRegistrationExpirationDate: '2030-01-01T00:00:00Z',
    } as any);

    const validToDate = new Date(Date.now() + 400 * 24 * 60 * 60 * 1000).toUTCString();

    vi.spyOn(tls, 'connect').mockImplementation((...args: any[]) => {
      const callback = args.find(a => typeof a === 'function');
      const mockSocket: any = {
        authorized: true,
        getPeerCertificate: () => ({
          valid_to: validToDate,
          issuer: { O: 'DigiCert Inc' },
        }),
        on: vi.fn(),
        setTimeout: vi.fn(),
        end: vi.fn(),
        destroy: vi.fn(),
      };
      if (callback) setTimeout(callback, 0);
      return mockSocket;
    });

    const result = await analyzeDomain('https://example.com');
    expect(result.details.some((d) => d.includes('premium/Enterprise CA (DigiCert Inc)'))).toBe(true);
    expect(result.details.some((d) => d.includes('TLS certificate is registered for a long duration'))).toBe(true);
  });

  it('handles TLS certificate expiring within 7 days', async () => {
    vi.mocked(whois).mockResolvedValue({ creationDate: '2020-01-01' } as any);

    const soonExpiringDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toUTCString();

    vi.spyOn(tls, 'connect').mockImplementation((...args: any[]) => {
      const callback = args.find(a => typeof a === 'function');
      const mockSocket: any = {
        authorized: true,
        getPeerCertificate: () => ({
          valid_to: soonExpiringDate,
          issuer: { O: 'Let\'s Encrypt' },
        }),
        on: vi.fn(),
        setTimeout: vi.fn(),
        end: vi.fn(),
        destroy: vi.fn(),
      };
      if (callback) setTimeout(callback, 0);
      return mockSocket;
    });

    const result = await analyzeDomain('https://example.com');
    expect(result.details.some((d) => d.includes('TLS certificate is expiring very soon'))).toBe(true);
  });

  it('handles invalid or untrusted TLS certificates', async () => {
    vi.mocked(whois).mockResolvedValue({ creationDate: '2020-01-01' } as any);

    vi.spyOn(tls, 'connect').mockImplementation((...args: any[]) => {
      const callback = args.find(a => typeof a === 'function');
      const mockSocket: any = {
        authorized: false,
        getPeerCertificate: () => ({}),
        on: vi.fn(),
        setTimeout: vi.fn(),
        end: vi.fn(),
        destroy: vi.fn(),
      };
      if (callback) setTimeout(callback, 0);
      return mockSocket;
    });

    const result = await analyzeDomain('https://example.com');
    expect(result.details.some((d) => d.includes('TLS certificate is invalid or untrusted'))).toBe(true);
  });

  it('handles WHOIS data for new domains (< 30 days and < 180 days) and expiring domains', async () => {
    const twentyDaysAgo = new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString();
    const tenDaysInFuture = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();

    vi.mocked(whois).mockResolvedValue({
      creationDate: twentyDaysAgo,
      expires: tenDaysInFuture,
    } as any);

    const result = await analyzeDomain('https://example.com');
    expect(result.details.some((d) => d.includes('Domain is very new'))).toBe(true);
    expect(result.details.some((d) => d.includes('Domain is expiring very soon'))).toBe(true);
  });

  it('handles WHOIS lookup errors and missing creation dates gracefully', async () => {
    vi.mocked(whois).mockRejectedValue(new Error('WHOIS server timeout'));

    const result = await analyzeDomain('https://example.com');
    expect(result.details.some((d) => d.includes('WHOIS lookup unavailable'))).toBe(true);
  });
});
