import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { getEnv } from '../src/config/env.js';
import { closeDatabase, createDatabase } from '../src/db/sqlite.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '../..');

function readSqlFile(relativePath) {
  return fs.readFileSync(path.resolve(repoRoot, relativePath), 'utf8');
}

function parseFlags(argv) {
  const flags = new Set(argv.slice(2));

  return {
    reset: flags.has('--reset'),
    withSeed: flags.has('--with-seed')
  };
}

function resetDatabase(dbPath) {
  if (dbPath === ':memory:' || !fs.existsSync(dbPath)) {
    return;
  }

  fs.rmSync(dbPath);
}

function applySql(db, filePath) {
  db.exec(readSqlFile(filePath));
  console.log(`[db:init] applied ${filePath}`);
}

function main() {
  const { reset, withSeed } = parseFlags(process.argv);
  const env = getEnv();

  if (reset) {
    resetDatabase(env.sqliteDbPath);
    console.log(`[db:init] reset ${env.sqliteDbPath}`);
  }

  const db = createDatabase({ dbPath: env.sqliteDbPath });

  try {
    applySql(db, 'database/sqlite/001_init.sql');

    if (withSeed) {
      applySql(db, 'database/sqlite/002_seed_demo.sql');
    }

    console.log(`[db:init] sqlite ready at ${env.sqliteDbPath}`);
  } finally {
    closeDatabase(db);
  }
}

main();
