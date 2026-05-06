import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '../..');

function parsePort(value, fallback) {
  const parsed = Number.parseInt(value ?? '', 10);

  if (Number.isNaN(parsed) || parsed <= 0) {
    return fallback;
  }

  return parsed;
}

export function getEnv() {
  return {
    nodeEnv: process.env.NODE_ENV ?? 'development',
    port: parsePort(process.env.PORT, 3000),
    serviceName: process.env.SERVICE_NAME ?? 'union-management-backend',
    sqliteDbPath:
      process.env.SQLITE_DB_PATH ?? path.resolve(backendRoot, 'data/dev.sqlite')
  };
}
