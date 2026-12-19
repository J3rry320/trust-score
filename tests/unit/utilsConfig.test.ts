import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import { loadConfig, saveConfig, getConfigPath } from '../../src/utils/config.js';

describe('config utils', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns valid config file path', () => {
    const configPath = getConfigPath();
    expect(configPath).toContain('.trustscorerc.json');
  });

  it('loadConfig returns empty object if config file does not exist or errors', () => {
    vi.spyOn(fs, 'existsSync').mockReturnValue(false);
    expect(loadConfig()).toEqual({});
  });

  it('loadConfig returns parsed config object when file exists', () => {
    vi.spyOn(fs, 'existsSync').mockReturnValue(true);
    vi.spyOn(fs, 'readFileSync').mockReturnValue(JSON.stringify({ aiProvider: 'openai', apiKey: 'test-key' }));

    const config = loadConfig();
    expect(config.aiProvider).toBe('openai');
    expect(config.apiKey).toBe('test-key');
  });

  it('saveConfig cleans empty keys and writes JSON to config file', () => {
    vi.spyOn(fs, 'existsSync').mockReturnValue(false);
    const writeSpy = vi.spyOn(fs, 'writeFileSync').mockImplementation(() => {});

    saveConfig({
      aiProvider: 'groq',
      apiKey: 'groq-key',
      model: '',
      baseUrl: undefined,
    });

    expect(writeSpy).toHaveBeenCalled();
    const writtenData = JSON.parse(writeSpy.mock.calls[0][1] as string);
    expect(writtenData.aiProvider).toBe('groq');
    expect(writtenData.apiKey).toBe('groq-key');
    expect(writtenData.model).toBeUndefined();
  });

  it('saveConfig throws error attached with cause when write fails', () => {
    vi.spyOn(fs, 'existsSync').mockReturnValue(false);
    vi.spyOn(fs, 'writeFileSync').mockImplementation(() => {
      throw new Error('Permission denied');
    });

    expect(() => saveConfig({ aiProvider: 'openai' })).toThrow('Failed to save config');
  });
});
