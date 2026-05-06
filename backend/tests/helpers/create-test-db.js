import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createDatabase, closeDatabase } from '../../src/db/sqlite.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '../../..');

function readSql(relativePath) {
  return fs.readFileSync(path.resolve(repoRoot, relativePath), 'utf8');
}

export function createSeededTestDatabase() {
  const db = createDatabase({ dbPath: ':memory:' });

  db.exec(readSql('database/sqlite/001_init.sql'));
  db.exec(readSql('database/sqlite/002_seed_demo.sql'));

  return db;
}

export { closeDatabase };
