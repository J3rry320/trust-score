import { describe, it, expect } from 'vitest';
import { isValidUrl } from '../../src/utils/urlValidator.js';

describe('isValidUrl', () => {
  it('validates standard http and https URLs', () => {
    expect(isValidUrl('https://example.com')).toBe(true);
    expect(isValidUrl('http://example.com/page?query=1')).toBe(true);
    expect(isValidUrl('example.com')).toBe(true);
    expect(isValidUrl('sub.domain.co.uk')).toBe(true);
  });

  it('rejects localhost and private IP addresses for SSRF protection', () => {
    expect(isValidUrl('localhost')).toBe(false);
    expect(isValidUrl('http://localhost:3000')).toBe(false);
    expect(isValidUrl('127.0.0.1')).toBe(false);
  });

  it('rejects invalid or empty inputs', () => {
    expect(isValidUrl('')).toBe(false);
    expect(isValidUrl('   ')).toBe(false);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect(isValidUrl(null as any)).toBe(false);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect(isValidUrl(123 as any)).toBe(false);
  });

  it('rejects spaces, short inputs, or malformed domain names', () => {
    expect(isValidUrl('http://ex ample.com')).toBe(false);
    expect(isValidUrl('a')).toBe(false);
    expect(isValidUrl('nodot')).toBe(false);
    expect(isValidUrl('.startdot.com')).toBe(false);
    expect(isValidUrl('enddot.com.')).toBe(false);
    expect(isValidUrl('double..dot.com')).toBe(false);
    expect(isValidUrl('http://domain.c')).toBe(false);
  });
});
