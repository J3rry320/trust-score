import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/server.js';

vi.mock('whois-json', () => ({
  default: vi.fn().mockResolvedValue({ creationDate: '1995-08-14T04:00:00Z' }),
}));

describe('express web server dashboard routes', () => {
  const app = createApp();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('GET / serves landing page template HTML', async () => {
    const response = await request(app).get('/');
    expect(response.status).toBe(200);
    expect(response.text).toContain('<!DOCTYPE html>');
  });

  it('GET /settings serves settings page HTML', async () => {
    const response = await request(app).get('/settings');
    expect(response.status).toBe(200);
    expect(response.text).toContain('Settings');
  });

  it('GET /api/config returns config JSON object', async () => {
    const response = await request(app).get('/api/config');
    expect(response.status).toBe(200);
    expect(typeof response.body).toBe('object');
  });

  it('POST /api/config updates configuration JSON', async () => {
    const response = await request(app)
      .post('/api/config')
      .send({ aiProvider: 'openai', apiKey: 'test-key-123' });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  it('GET /api/analyze returns 400 for missing or invalid url query parameter', async () => {
    const response = await request(app).get('/api/analyze?url=invalid-url-str');
    expect(response.status).toBe(400);
    expect(response.body.error).toContain('Please enter a valid website URL');
  });

  it('GET /api/analyze returns 200 and audit result JSON for valid URL', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      url: 'https://example.com',
      text: async () => '<html><body><h1>Test Site</h1></body></html>',
      headers: new Headers(),
      status: 200,
    });

    const response = await request(app).get('/api/analyze?url=example.com');
    expect(response.status).toBe(200);
    expect(response.body.score).toBeGreaterThanOrEqual(0);
    expect(response.body.buckets).toBeDefined();
  });

  it('GET /report returns 400 HTML page for invalid URL', async () => {
    const response = await request(app).get('/report?url=invalid-url-str');
    expect(response.status).toBe(400);
    expect(response.text).toContain('Invalid Website URL');
  });

  it('GET /report returns 200 HTML report for valid URL', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      url: 'https://example.com',
      text: async () => '<html><body><h1>Test Site</h1></body></html>',
      headers: new Headers(),
      status: 200,
    });

    const response = await request(app).get('/report?url=example.com');
    expect(response.status).toBe(200);
    expect(response.text).toContain('<!DOCTYPE html>');
    expect(response.text).toContain('example.com');
  });
});
