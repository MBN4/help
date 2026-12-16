import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const file = resolve(__dirname, '../../../packages/database/.env');
if (existsSync(file)) process.loadEnvFile(file);

export function requiredSetting(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`Missing ${key}. See the local setup guide.`);
  return value;
}
