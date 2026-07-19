import fs from 'fs';
import path from 'path';
import os from 'os';

export interface TrustScoreConfig {
  aiProvider?: 'openai' | 'anthropic' | 'groq' | 'ollama' | '';
  apiKey?: string;
  model?: string;
  baseUrl?: string;
}

const CONFIG_FILE = path.join(os.homedir(), '.trustscorerc.json');

export function getConfigPath(): string {
  return CONFIG_FILE;
}

export function loadConfig(): TrustScoreConfig {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const data = fs.readFileSync(CONFIG_FILE, 'utf-8');
      return JSON.parse(data);
    }
  } catch {
    // Return empty on error
  }
  return {};
}

export function saveConfig(config: TrustScoreConfig): void {
  try {
    const existing = loadConfig();
    const updated = { ...existing, ...config };
    
    // Clean up empty keys
    (Object.keys(updated) as Array<keyof TrustScoreConfig>).forEach(key => {
      if (updated[key] === '' || updated[key] === undefined) {
        delete updated[key];
      }
    });

    fs.writeFileSync(CONFIG_FILE, JSON.stringify(updated, null, 2), 'utf-8');
  } catch (error: any) {
    throw new Error(`Failed to save config to ${CONFIG_FILE}: ${error.message}`, { cause: error });
  }
}
